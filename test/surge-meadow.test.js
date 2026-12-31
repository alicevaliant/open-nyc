import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { places } from '../src/geo.js'
import { reflections } from '../src/reflections.js'
import { readPark } from '../src/relief.js'
import { parkDraw, terrainSectors } from '../src/terrain.js'

function indexed(position, index) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  return new THREE.Mesh(geometry)
}

// Check the vertices of every omitted triangle independently in clip space.
function verify(object, camera, range) {
  const g = object.geometry
  object.onBeforeRender(null, null, camera, g, object.material)
  const { start, count } = g.drawRange
  assert.ok(start >= range.start && count >= 0 && start + count <= range.start + range.count)
  assert.equal(start % 3 + count % 3, 0)
  const clip = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const v = new THREE.Vector4()
  for (let i = range.start; i < range.start + range.count; i += 3) {
    if (i >= start && i < start + count) continue
    let outside = 15
    for (let j = i; j < i + 3; j++) {
      const p = g.attributes.position.array, k = g.index.array[j] * 3
      v.set(p[k], p[k + 1], p[k + 2], 1).applyMatrix4(clip)
      outside &= (v.x < -v.w) | ((v.x > v.w) << 1) | ((v.y < -v.w) << 2) | ((v.y > v.w) << 3)
    }
    assert.notEqual(outside, 0)
  }
  object.onAfterRender()
  assert.equal(g.drawRange.start, range.start)
  assert.equal(g.drawRange.count, range.count)
  assert.equal(g.index.version, 0)
  assert.equal(g.attributes.position.version, 0)
  return count
}

test('park draw keeps all potentially visible triangles across relief levels, turns and still crops', () => {
  const survey = readPark(gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))))
  const strips = terrainSectors(survey)
  strips.next()
  const { position, index, ranges } = strips.next().value
  const surface = indexed(position, index)
  const budget = parkDraw(surface, 72)
  const { x, z, streetView } = places.find((p) => p.walk === 'balto')
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.14, 10000)
  camera.position.set(x, streetView.deck + 1.68, z)
  camera.rotation.set(-streetView.pitch, -streetView.yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  budget(ranges[0])
  const submitted = verify(surface, camera, ranges[0])
  assert.ok(submitted > 0 && submitted < ranges[0].count / 2)
  const mirror = reflections({ setRenderTarget() {}, render() {} }, new THREE.Scene())
  const uniforms = { mirrorMap: {}, mirrorSize: { value: new THREE.Vector2() } }
  const reflected = mirror.aim(camera)
  mirror.draw(uniforms, [], { width: 1600, height: 1000 })
  verify(surface, reflected, ranges[0])
  assert.equal(verify(surface, camera, ranges[0]), submitted)
  mirror.dispose(uniforms)
  for (const range of ranges) {
    budget(range)
    camera.rotation.y += Math.PI
    camera.updateMatrixWorld()
    verify(surface, camera, range)
    camera.setViewOffset(1600, 1000, 899.5, 125.25, 700, 500)
    verify(surface, camera, range)
    camera.clearViewOffset()
  }
})

test('empty and interrupted park draws never narrow the next pass or leak past a fixture band', () => {
  const positions = new Float32Array(9 * 7)
  for (let i = 0; i < 7; i++) {
    const x = i === 6 ? 0 : i + 20
    positions.set([x, 0, -2, x + 1, 0, -2, x, 1, -2], 9 * i)
  }
  const object = indexed(positions, Uint16Array.from({ length: 21 }, (_, i) => i))
  const g = object.geometry, camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
  const budget = parkDraw(object, 2)
  const before = () => object.onBeforeRender(null, null, camera, g, object.material)
  before()
  assert.equal(g.drawRange.count, 3)
  object.onAfterRender()
  assert.equal(g.drawRange.count, Infinity)
  const band = { start: 3, count: 15 }
  budget(band)
  before()
  assert.equal(g.drawRange.count, 0)
  for (const stage of ['DEPTH', 'PLATE']) {
    object.onBeforeRender(null, null, camera, g, { defines: { [stage]: 1 } })
    assert.equal(g.drawRange.start, band.start)
    assert.equal(g.drawRange.count, band.count)
    object.onAfterRender()
  }
  camera.lookAt(23, 0, -2)
  camera.updateMatrixWorld()
  assert.equal(verify(object, camera, band), band.count)
})
