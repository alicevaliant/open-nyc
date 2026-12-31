// Build collision data only for tiles sampled by a walker or glider.
// Index the rendered triangles, not a second approximate city. Cache by mesh
// lifetime and rebuild if a terrain adjustment moved the positions.
const cell = 32
const key = (i, j) => i * 65536 + j
function insert(buckets, left, right, top, bottom, value) {
  const lastX = Math.floor(right / cell),
    minZ = Math.floor(top / cell),
    lastZ = Math.floor(bottom / cell)
  for (let i = Math.floor(left / cell); i <= lastX; i++)
    for (let j = minZ; j <= lastZ; j++) {
      const id = key(i, j)
      let list = buckets.get(id)
      if (!list) buckets.set(id, (list = []))
      list.push(value)
    }
}
const carHalfLength = 2.38,
  carHalfWidth = 1.07
// The orientation is a unit vector; pad past the corner for roundoff.
const carReach = Math.hypot(carHalfLength, carHalfWidth) + 1e-6
function indexCars(cars, furniture = []) {
  const buckets = new Map()
  for (const car of [...cars, ...furniture])
    insert(buckets, car.x - carReach, car.x + carReach, car.z - carReach, car.z + carReach, car)
  return buckets
}
export function indexSurface(position, index, upperStart = Infinity, overhangs) {
  const buckets = new Map()
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3,
      b = index[k + 1] * 3,
      c = index[k + 2] * 3
    const x = position[a],
      z = position[a + 2]
    const u = position[b] - x,
      v = position[b + 2] - z,
      r = position[c] - x,
      s = position[c + 2] - z
    if (Math.abs(u * s - v * r) < 1e-5) continue // vertical faces
    insert(
      buckets,
      x + Math.min(0, u, r),
      x + Math.max(0, u, r),
      z + Math.min(0, v, s),
      z + Math.max(0, v, s),
      k,
    )
  }
  return (x, z, highest = -Infinity, previous = Infinity) => {
    const hits = buckets.get(key(Math.floor(x / cell), Math.floor(z / cell)))
    if (!hits) return highest
    for (const k of hits) {
      const a = index[k] * 3,
        b = index[k + 1] * 3,
        c = index[k + 2] * 3
      const h = position[a + 1],
        hb = position[b + 1],
        hc = position[c + 1]
      if (h <= highest && hb <= highest && hc <= highest) continue
      const dx = x - position[a],
        dz = z - position[a + 2]
      const u = position[b] - position[a],
        v = position[b + 2] - position[a + 2]
      const r = position[c] - position[a],
        s = position[c + 2] - position[a + 2]
      const det = u * s - v * r
      const f = (dx * s - dz * r) / det,
        g = (dz * u - dx * v) / det
      if (f >= -1e-6 && g >= -1e-6 && f + g <= 1.000001) {
        // Keep flight and the solid ramp approach on the upper level at Park Avenue.
        if (index[k] >= upperStart && previous < 2) continue
        // Walk beneath explicitly marked marquees from street level only.
        if (overhangs && previous < 0 && overhangs.some(([lo, hi]) => index[k] >= lo && index[k] < hi)) continue
        highest = Math.max(highest, h + (hb - h) * f + (hc - h) * g)
      }
    }
    return highest
  }
}
export function citySurface(view) {
  const cache = new WeakMap()
  let carSnapshot, carBuckets
  function sample({ geometry }, x, z, h, previous) {
    const pos = geometry.attributes.position
    let record = cache.get(geometry)
    // Survey roofs temporarily mask the base model. Keep the footprint solid
    // even if a replacement loads or is cleared in the middle of a walk.
    const indices = geometry.userData?.original ?? geometry.index.array
    if (record?.version !== pos.version || record.indices !== indices) {
      record = {
        version: pos.version,
        indices,
        query: indexSurface(pos.array, indices, geometry.userData?.upperStart, geometry.userData?.overhangs),
      }
      cache.set(geometry, record)
    }
    return record.query(x, z, h, previous)
  }
  return (x, z, previous) => {
    const tile = view.tileAt(x, z)
    if (!tile) return null
    const terrain = view.ground(x, z)
    let h = terrain || -2
    for (const mesh of tile) h = sample(mesh, x, z, h, previous)
    const { paving, cars } = view.street
    if (paving && paving.parent.visible && h < 2) {
      h = sample(paving, x, z, h)
      // streets publishes a new array when it refreshes the instances.
      if (cars !== carSnapshot) {
        carSnapshot = cars
        carBuckets = indexCars(cars, view.street.furniture)
      }
      const nearby = carBuckets.get(key(Math.floor(x / cell), Math.floor(z / cell)))
      if (nearby)
        for (const car of nearby) {
          const u = x - car.x,
            v = z - car.z
          if (
            Math.abs(u * car.dx + v * car.dz) < (car.depth ?? carHalfLength) &&
            Math.abs(v * car.dx - u * car.dz) < (car.width ?? carHalfWidth)
          )
            h = Math.max(h, car.top)
        }
    }
    if (view.bridges)
      for (const bridge of view.bridges) {
        const { min, max } = bridge.geometry.boundingBox
        if (x >= min.x && z >= min.z && x <= max.x && z <= max.z) h = sample(bridge, x, z, h)
      }
    return sample(view.landmarks, x, z, h)
  }
}
