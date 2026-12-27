import * as THREE from 'three'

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
    7,
    null,
    [0, -0.24, 0, 0.018],
    [0, -0.002, 0, 0.022, 0.025],
    [-0.002, 0.039, 0.003, 0.017, 0.003],
    [0.009, 0.18, -0.004, 0.015],
    [-0.014, 0.34, 0.018, 0.011],
    [0.056, 0.69, 0.042, 0],
  )
  // Stagger the crotches. Each elbow also sends a finer spur into a gap
  // between neighbouring leaf clumps.
  function fork(base, elbow, wrist, tip, spur) {
    limb(4, base, [...base, 0.012], [...elbow, 0.009], [...wrist, 0.005], [...tip, 0])
    limb(4, base, [...elbow, 0.006], [...spur, 0])
  }
  fork(
    [0.009, 0.18, -0.004],
    [0.083, 0.273, 0.011],
    [0.178, 0.34, -0.028],
    [0.248, 0.553, -0.048],
    [0.117, 0.435, 0.113],
  )
  fork(
    [0.001, 0.23, 0.003],
    [-0.068, 0.285, 0.084],
    [-0.099, 0.398, 0.156],
    [-0.21, 0.55, 0.183],
    [-0.19, 0.404, 0.049],
  )
  fork(
    [-0.007, 0.29, 0.011],
    [-0.063, 0.349, -0.085],
    [-0.077, 0.424, -0.162],
    [-0.155, 0.578, -0.241],
    [0.043, 0.481, -0.176],
  )
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('anchor', new THREE.Float32BufferAttribute(anchors, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

export const branches = skeleton()

// Only repack when crossing a grid line. Query cells reaching the outer
// fade first, then retain any tree visible from anywhere in this cell.
export const stemLimit = 175
const cell = 32,
  reach = Math.ceil(stemLimit / cell)
const key = (x, z) => x * 65536 + z
export function nearbyTrunks(mesh) {
  const target = mesh.instanceMatrix,
    all = target.clone(),
    cells = new Map()
  mesh.computeBoundingSphere() // Keep the full stand for park distance culling.
  for (let i = 0; i < all.count; i++) {
    const x = all.array[16 * i + 12],
      z = all.array[16 * i + 14]
    const k = key(Math.floor(x / cell), Math.floor(z / cell))
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(i)
  }
  target.setUsage(THREE.DynamicDrawUsage)
  let previous
  mesh.userData.near = (eye) => {
    const x = Math.floor(eye.x / cell),
      z = Math.floor(eye.z / cell)
    if (previous === key(x, z)) return
    previous = key(x, z)
    const cx = (x + 0.5) * cell,
      cz = (z + 0.5) * cell
    let count = 0
    for (let i = x - reach; i <= x + reach; i++)
      for (let j = z - reach; j <= z + reach; j++) {
        const indices = cells.get(key(i, j))
        if (!indices) continue
        for (const k of indices) {
          const dx = Math.max(0, Math.abs(all.array[k * 16 + 12] - cx) - cell / 2)
          const dz = Math.max(0, Math.abs(all.array[k * 16 + 14] - cz) - cell / 2)
          if (dx * dx + dz * dz <= stemLimit * stemLimit) target.copyAt(count++, all, k)
        }
      }
    mesh.count = count
    target.clearUpdateRanges()
    if (count) {
      target.addUpdateRange(0, count * 16)
      target.needsUpdate = true
    }
  }
}
