import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { prepareTrees } from '../src/branches.js'
import { grove } from '../src/grove.js'
import { reflections } from '../src/reflections.js'

function stand(zs) {
  const scene = new THREE.Scene()
  scene.onBeforeRender = prepareTrees
  const camera = new THREE.PerspectiveCamera(48, 1, 0.14, 1000)
  const detail = { value: 1 }
  const trees = zs.map((z) => ({ x: 0, y: 0, z, height: 12 }))
  const group = grove(trees, new THREE.Texture(), { treeDetail: detail })
  scene.add(group)
  const [wood] = group.children, [leaves] = wood.children
  const original = leaves.instanceMatrix.array.slice(), colors = leaves.instanceColor.array.slice()
  const bounds = [wood, leaves].map((m) => m.boundingSphere.clone())
  wood.userData.near(camera.position)
  function draw(eye = camera) {
    eye.updateMatrixWorld()
    scene.onBeforeRender(null, scene, eye)
    return [wood, leaves].map((m, j) => {
      assert.ok(m.boundingSphere.equals(bounds[j]))
      return Array.from({ length: m.count }, (_, n) => {
        const z = m.instanceMatrix.array[16 * n + 14], i = zs.indexOf(z)
        assert.ok(i >= 0)
        for (let k = 0; k < 16; k++) assert.equal(m.instanceMatrix.array[16 * n + k], original[16 * i + k])
        if (j) for (let k = 0; k < 3; k++) assert.equal(m.instanceColor.array[3 * n + k], colors[3 * i + k])
        return z
      })
    })
  }
  return { draw, camera, wood, leaves, detail }
}

test('a camera turn repacks close trees before upload without losing the offscreen set', () => {
  const { draw, camera, wood, leaves } = stand([-50, -30, 40, 60, 90, 190])
  const attrs = [wood.instanceMatrix, leaves.instanceMatrix, leaves.instanceColor]
  const versions = () => attrs.map((a) => a.version)
  const front = draw()
  assert.deepEqual(front, [[-50, -30], [-50, -30]])
  const still = versions()
  draw()
  assert.deepEqual(versions(), still)
  camera.rotation.y = Math.PI / 2
  assert.deepEqual(draw(), [[], []])
  wood.userData.near(camera.position)
  assert.ok(wood.visible && leaves.visible)
  camera.rotation.y = Math.PI
  // The fully tapered trunk still bends; it isn't safe to cut it by distance.
  assert.deepEqual(draw(), [[40, 60, 90, 190], [40, 60, 90]])
  for (const a of attrs) {
    const n = a === wood.instanceMatrix ? 4 : 3
    assert.deepEqual(a.updateRanges, [{ start: 0, count: n * a.itemSize }])
  }
  camera.rotation.y = 0
  assert.deepEqual(draw(), front)
})

test('a different still pass restores the full cell even after an empty regular draw', () => {
  const { draw, camera, wood, leaves } = stand([-48, 42])
  camera.rotation.y = Math.PI / 2
  assert.deepEqual(draw(), [[], []])
  const bark = wood.material, foliage = leaves.material
  for (const stage of ['DEPTH', 'PLATE']) {
    wood.material = leaves.material = { defines: { [stage]: 1 } }
    assert.deepEqual(draw(), [[-48, 42], [-48, 42]])
    wood.material = bark
    leaves.material = foliage
    assert.deepEqual(draw(), [[], []])
  }
})

test('close crowns use the reflected world eye, 3D fade and current quality', () => {
  const { draw, camera, wood, detail } = stand([70, 72.75, 74, 100])
  camera.rotation.y = Math.PI
  assert.deepEqual(draw()[1], [70, 72.75, 74, 100])
  detail.value = 0.45
  wood.userData.near(camera.position)
  assert.deepEqual(draw()[1], [70, 72.75])
  const mirror = camera.clone()
  mirror.matrixAutoUpdate = mirror.matrixWorldAutoUpdate = false
  mirror.matrixWorld.makeScale(1, -1, 1).multiply(camera.matrixWorld)
  mirror.matrixWorld.elements[13] = -16
  mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert()
  assert.deepEqual(draw(mirror)[1], [70])
  assert.deepEqual(draw()[1], [70, 72.75])
})

test('a narrow view keeps overhanging foliage and a clipped mirror can see behind the direct view', () => {
  const { draw, camera } = stand([-20])
  camera.position.set(0, 10, 0)
  camera.fov = 4
  camera.updateProjectionMatrix()
  // This slice misses the entire base of the tree.
  assert.deepEqual(draw()[1], [-20])
  camera.position.y = 1
  camera.fov = 40
  camera.rotation.x = -Math.PI / 4
  camera.updateProjectionMatrix()
  assert.deepEqual(draw(), [[], []])
  const uniforms = { mirrorMap: {}, mirrorSize: { value: new THREE.Vector2() } }
  const mirror = reflections({ setRenderTarget() {}, render() {} }, new THREE.Scene())
  const eye = mirror.aim(camera)
  mirror.draw(uniforms, [], { width: 128, height: 128 })
  assert.deepEqual(draw(eye), [[-20], [-20]])
  mirror.dispose(uniforms)
  assert.deepEqual(draw(), [[], []])
})

test('fork anchors and irregular sprays stay inside the per-tree culling envelope after bending', () => {
  const { wood, leaves } = stand([-15])
  for (const mesh of [wood, leaves]) {
    const { position, anchor } = mesh.geometry.attributes
    // Folding interpolates between these endpoints. The radial bound below
    // is convex; taper towards zero cannot increase either term.
    for (const a of [position, anchor].filter(Boolean)) {
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i), y = a.getY(i), z = a.getZ(i)
        const rise = 0.5 * Math.abs(0.49 * x - 0.31 * z)
        const reach = Math.hypot(x, z) + 0.5 * Math.hypot(0.17, 0.24) * Math.max(0, y + rise - 0.04)
        assert.ok(reach <= 0.55)
        assert.ok(y + rise <= 1.07)
        if (mesh === leaves) assert.ok(y - rise >= 0)
      }
    }
  }
})
