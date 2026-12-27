import { gradeBethesda } from './bethesda-grade.js'
// Aligned along Central Park's long axis; see scripts/park.py for the EPT transform.
const W = 864,
  L = 4136,
  cols = W / 4 + 1,
  rows = L / 4 + 1
const X = 3231.468189,
  Z = -7627.636771,
  c = 0.87462461,
  s = 0.48480078
export function parkPoint(u, v) {
  const a = u - W / 2,
    b = v - L / 2
  return { x: X + c * a + s * b, z: Z + s * a - c * b }
}
export function parkIndex(x, z) {
  // Packed peaks sit on integer boundaries; compensate for rounded axes.
  const i = Math.floor((x - X) * c + (z - Z) * s + W / 2 + 1e-5),
    j = Math.floor((x - X) * s - (z - Z) * c + L / 2 + 1e-5)
  return i < 0 || i >= W || j < 0 || j >= L ? -1 : j * W + i
}
export function readPark(bytes) {
  const field = Float32Array.from(bytes.subarray(0, cols * rows))
  const offset = cols * rows + W * L
  if (bytes.length < offset || (bytes.length - offset) % 6) throw Error('Invalid park survey')
  const surface = bytes.subarray(field.length, offset)
  // The survey includes the roof and a steep skirt over the Met steps. The
  // masonry and plaza now supply that grade. Flatten the 4m nodes as well
  // as cutting out the 1m ground cover, so walking and drawing agree.
  for (let v = 1768; v <= 1956; v++) surface.fill(0, v * W + 778, (v + 1) * W)
  for (let j = 1768 / 4; j <= 1956 / 4; j++) field.fill(0, j * cols + 194, (j + 1) * cols)
  gradeBethesda(field, cols, parkPoint)
  // City paths lie at -0.9 m, sidewalks at -1.02 m. Ease the last
  // metre of the approach into their grade in both drawing and walking.
  // Heights in the mesh field are in fifths of a metre.
  for (let k = 0; k < field.length; k++) if (field[k] < 20) field[k] = field[k] * 1.25 - 5
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  function ground(x, z) {
    const u = ((x - X) * c + (z - Z) * s + W / 2) / 4,
      v = ((x - X) * s - (z - Z) * c + L / 2) / 4
    if (u < 0 || v < 0 || u >= cols - 1 || v >= rows - 1) return 0
    const i = Math.floor(u),
      j = Math.floor(v),
      k = j * cols + i,
      a = u - i,
      b = v - j
    // Triangles share a diagonal from lower left to upper right in grid indices.
    const h = field[k],
      d = field[k + cols + 1]
    const level =
      (a > b
        ? h * (1 - a) + field[k + 1] * (a - b) + d * b
        : h * (1 - b) + field[k + cols] * (b - a) + d * a) / 5
    // Flat, empty cells surround the textured survey. Don't raise roads
    // or move buildings that have no park ground beneath them.
    return level <= -0.999999 ? 0 : level || Number.EPSILON
  }
  const trees = []
  for (let i = offset; i < bytes.length; i += 6) {
    const u = data.getUint16(i, true),
      v = data.getUint16(i + 2, true),
      height = data.getUint16(i + 4, true) / 10
    const { x, z } = parkPoint(u, v)
    trees.push({ x, z, y: ground(x, z), height, v })
  }
  return { ground, field, surface, trees, cols, rows, width: W, length: L }
}

// Each building gets one foundation elevation, including disconnected parts of
// grouped tile features. Leave the footings below grade to meet steep slopes.
export function liftBuildings(geometry, ground) {
  const { buildings } = geometry.userData
  if (!buildings?.length) return
  const pos = geometry.attributes.position
  const idx = geometry.userData.original || geometry.index.array
  const seen = new Set()
  for (let i = 0; i < buildings.length; i += 5) {
    const h = ground(buildings[i], buildings[i + 1])
    if (!h) continue
    for (let j = buildings[i + 2]; j < buildings[i + 3]; j++) {
      const k = idx[j]
      if (seen.has(k)) continue
      seen.add(k)
      const y = pos.getY(k)
      if (y > 0) pos.setY(k, h + y)
    }
  }
  if (seen.size) {
    pos.needsUpdate = true
    geometry.boundingSphere = null
  }
}
