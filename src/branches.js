import * as THREE from 'three'
import { crownLimit, crownRangeSquared } from './crown.js'

// Cross sections run from buried roots to the leader, then out along each
// limb. Coordinates and radii are fractions of tree height. Build one indexed
// template; clone its small buffers so tiles can still dispose independently.
function skeleton() {
  const positions = [],
    normals = [],
    anchors = [],
    uv = [],
    index = []
  function limb(sides, anchor, ...nodes) {
    const axis = new THREE.Vector3(),
      across = new THREE.Vector3(),
      along = new THREE.Vector3()
    const points = nodes.map(([x, y, z]) => new THREE.Vector3(x, y, z))
    let length = 0,
      last
    for (const [i, center] of points.entries()) {
      const [, , , radius, flute = 0] = nodes[i]
      const start = positions.length / 3
      if (i) length += center.distanceTo(points[i - 1])
      axis.subVectors(points[i + 1] ?? center, points[i - 1] ?? center).normalize()
      across.set(axis.y, -axis.x, 0).normalize()
      along.crossVectors(axis, across)
      // Duplicate the seam, so the grain wraps around rather than stretching
      // backwards across the last face. The final ring closes to one point.
      for (let k = 0; k <= (radius ? sides : 0); k++) {
        const angle = (2 * Math.PI * k) / sides
        const n = across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(along, Math.sin(angle))
        const r = radius + flute * (0.5 + 0.5 * Math.cos(3 * angle))
        const point = center.clone().addScaledVector(n, r).toArray()
        positions.push(...point)
        anchors.push(...(anchor ?? point))
        normals.push(...(radius ? n : axis).toArray())
        uv.push(k / sides, length)
      }
      if (i)
        for (let k = 0; k < sides; k++) {
          const a = last + k,
            b = radius ? start + k : start
          index.push(a, a + 1, b)
          if (radius) index.push(b, a + 1, b + 1)
        }
      last = start
    }
  }
  limb(
    6,
    null,
    [0, -0.24, 0, 0.018],
    [0, -0.002, 0, 0.022, 0.025],
    [-0.002, 0.039, 0.003, 0.017, 0.003],
    [0.009, 0.18, -0.004, 0.015],
    [-0.014, 0.34, 0.018, 0.011],
    [0.038, 0.71, 0.066, 0],
  )
  // Three unequal arches support the stepped skirts of the crown. Spend
  // fewer sides on the finest wood so each arch can fork twice.
  function fork(base, elbow, wrist, tip, spur, twig) {
    limb(4, base, [...base, 0.012], [...elbow, 0.009], [...wrist, 0.005], [...tip, 0])
    limb(3, base, [...elbow, 0.006], [...spur, 0])
    limb(3, base, [...wrist, 0.004], [...twig, 0])
  }
  fork(
    [0.009, 0.18, -0.004],
    [0.061, 0.276, -0.009],
    [0.166, 0.315, 0.024],
    [0.26, 0.482, -0.04],
    [0.108, 0.476, -0.126],
    [0.257, 0.387, 0.104],
  )
  fork(
    [-0.001, 0.25, 0.006],
    [-0.088, 0.317, 0.065],
    [-0.088, 0.435, 0.167],
    [-0.178, 0.562, 0.236],
    [-0.224, 0.451, 0.02],
    [0.044, 0.535, 0.257],
  )
  fork(
    [-0.014, 0.34, 0.018],
    [-0.054, 0.407, -0.071],
    [-0.124, 0.528, -0.118],
    [-0.141, 0.653, -0.254],
    [0.054, 0.523, -0.218],
    [-0.236, 0.572, -0.127],
  )
  const leader = [-0.014, 0.34, 0.018]
  limb(3, leader, [...leader, 0.008], [0.137, 0.551, 0.109, 0])
  limb(3, leader, [...leader, 0.006], [-0.054, 0.573, 0.221, 0])
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('anchor', new THREE.Float32BufferAttribute(anchors, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

export const branches = skeleton()

// Scene hook: Three has updated the active camera (including wet mirrors and
// still patches), but has not uploaded the instance buffers yet. Object-level
// onBeforeRender is too late for anything except changing draw counts.
const clip = new THREE.Matrix4(), view = new THREE.Frustum()
export function prepareTrees(_renderer, scene, camera) {
  view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  scene.traverseVisible((o) => o.userData.prepareTrees?.(camera, view))
}

// Keep candidate IDs independent of the last draw. A stand can face another
// camera without another near() call, even when the last draw was empty.
const box = new THREE.Box3()
function layer(mesh, all, colors, treeDetail) {
  const candidates = [], drawn = []
  const material = mesh.material
  const attributes = [mesh.instanceMatrix]
  if (colors) attributes.push(mesh.instanceColor)
  for (const attr of attributes) {
    attr.setUsage(THREE.DynamicDrawUsage)
    // Three clears ranges after bufferSubData, not the initial bufferData.
    attr.onUpload(() => attr.clearUpdateRanges())
  }
  function pack(camera, frustum) {
    // Lit photographs swap in PLATE and DEPTH materials. Their shadows use
    // treeView rather than the rendering eye. Restore the entire cell pack.
    if (mesh.material !== material) frustum = null
    const eye = camera?.matrixWorld.elements
    const limit2 = crownRangeSquared(treeDetail.value)
    const m = all.array
    let count = 0, first, end = 0
    for (const k of candidates) {
      if (frustum) {
        const i = k * 16
        const x = m[i + 12], y = m[i + 13], z = m[i + 14], h = m[i + 5]
        // Only leaves collapse to a point. Even a fully tapered trunk can
        // still draw where the bend starts above its roots.
        if (colors && (x - eye[12]) ** 2 + (y - eye[13]) ** 2 + (z - eye[14]) ** 2 > limit2) continue
        // After bending, the two templates reach < .55 horizontally and
        // < 1.07 vertically. Allow for lifted forks, buried roots and rounding.
        const width = Math.sqrt(Math.max(m[i] ** 2 + m[i + 2] ** 2, m[i + 8] ** 2 + m[i + 10] ** 2))
        const r = 0.6 * width + 0.1
        box.min.set(x - r, y - Math.max(1, 0.1 * h) - 0.1, z - r)
        box.max.set(x + r, y + 1.1 * h + 2.4, z + r)
        if (!frustum.intersectsBox(box)) continue
      }
      if (drawn[count] !== k) {
        mesh.instanceMatrix.copyAt(count, all, k)
        if (colors) mesh.instanceColor.copyAt(count, colors, k)
        drawn[count] = k
        if (!end) first = count
        end = count + 1
      }
      count++
    }
    // Forget the suffix so clipped writes will be repeated on regrowth.
    drawn.length = mesh.count = count
    if (!end) return
    for (const attr of attributes) {
      const size = attr.itemSize, pending = attr.updateRanges[0]
      // A skipped pass can leave earlier changes waiting for this upload.
      if (pending) {
        const stop = Math.min(count * size, Math.max(end * size, pending.start + pending.count))
        pending.start = Math.min(first * size, pending.start)
        pending.count = stop - pending.start
      } else attr.addUpdateRange(first * size, (end - first) * size)
      attr.needsUpdate = true
    }
  }
  return { candidates, pack }
}

// Query cells reaching the outer fade only on grid crossings or detail
// changes. Retain every tree visible from anywhere in this cell.
export const stemLimit = 175
const cell = 32
const key = (x, z) => x * 65536 + z
export function nearbyTrunks(mesh, leaves, treeDetail) {
  const all = mesh.instanceMatrix.clone(), cells = new Map()
  const wood = layer(mesh, all, null, treeDetail)
  const foliage = layer(leaves, all, leaves.instanceColor.clone(), treeDetail)
  mesh.computeBoundingSphere() // Keep the full stand for park distance culling.
  for (let i = 0; i < all.count; i++) {
    const x = all.array[16 * i + 12],
      z = all.array[16 * i + 14]
    const k = key(Math.floor(x / cell), Math.floor(z / cell))
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(i)
  }
  let previous, previousDetail
  mesh.userData.prepareTrees = (camera, frustum) => {
    if (previous === undefined) return
    wood.pack(camera, frustum)
    foliage.pack(camera, frustum)
  }
  mesh.userData.near = (eye) => {
    const x = Math.floor(eye.x / cell),
      z = Math.floor(eye.z / cell)
    const detail = treeDetail.value
    if (previous === key(x, z) && previousDetail === detail) {
      // Stand distance checks re-enable the parent even on a cache hit.
      mesh.visible = wood.candidates.length > 0
      return
    }
    previous = key(x, z)
    previousDetail = detail
    const stem2 = stemLimit * stemLimit * detail,
      crown2 = crownLimit * crownLimit * detail,
      reach = Math.ceil(Math.sqrt(stem2) / cell)
    const cx = (x + 0.5) * cell,
      cz = (z + 0.5) * cell
    wood.candidates.length = foliage.candidates.length = 0
    for (let i = x - reach; i <= x + reach; i++)
      for (let j = z - reach; j <= z + reach; j++) {
        const indices = cells.get(key(i, j))
        if (!indices) continue
        for (const k of indices) {
          const dx = Math.max(0, Math.abs(all.array[k * 16 + 12] - cx) - cell / 2)
          const dz = Math.max(0, Math.abs(all.array[k * 16 + 14] - cz) - cell / 2)
          const d2 = dx * dx + dz * dz
          if (d2 <= stem2) wood.candidates.push(k)
          if (d2 <= crown2) foliage.candidates.push(k)
        }
      }
    wood.pack()
    foliage.pack()
    // Visibility belongs to the cell, not this camera. The next pass may
    // need a different subset even without crossing a cell boundary.
    mesh.visible = wood.candidates.length > 0
    leaves.visible = foliage.candidates.length > 0
  }
}
