import { parkPoint } from './relief.js'

// The 4 m survey is divided into the same 512 m strips at every detail level.
// All three ranges retain every perimeter edge (and original height) so LOD
// can change independently with no cracks, skirts or extra terrain draw calls.
const spacing = 4,
  strip = 128,
  close = 120,
  middle = 620,
  maxRelief = 3332 // beyond this use the base park surface

function topology(cols, rows) {
  const w = cols - 1,
    h = rows - 1
  const ranges = []
  function emit(step, tri) {
    for (let r = 0; r < h; r += step) {
      const y = Math.min(r + step, h)
      for (let i = 0; i < w; i += step) {
        const x = Math.min(i + step, w)
        const a = r * cols + i,
          b = r * cols + x,
          c = y * cols + i,
          d = y * cols + x
        if (step === 1 || (r && i && y < h && x < w)) {
          tri(a, b, d)
          tri(d, c, a)
        } else {
          // The packed survey dimensions and strip sizes are even numbers
          // of cells, so coarse edge cells always have an interior sample.
          const p = ((r + y) >> 1) * cols + ((i + x) >> 1)
          const top = r === 0 ? 1 : x - i,
            right = x === w ? cols : (y - r) * cols,
            bottom = y === h ? 1 : x - i,
            left = i === 0 ? cols : (y - r) * cols
          for (let j = a; j < b; j += top) tri(p, j, j + top)
          for (let j = b; j < d; j += right) tri(p, j, j + right)
          for (let j = d; j > c; j -= bottom) tri(p, j, j - bottom)
          for (let j = c; j > a; j -= left) tri(p, j, j - left)
        }
      }
    }
  }
  const steps = [1, 2, 4]
  let size = 0
  for (const step of steps) {
    const start = size
    emit(step, () => (size += 3))
    ranges.push({ start, count: size - start })
  }
  const index = new Uint16Array(size)
  let k = 0
  for (const step of steps)
    emit(step, (a, b, c) => {
      index[k++] = a
      index[k++] = b
      index[k++] = c
    })
  return { index, ranges }
}

export function* terrainSectors({ field, cols, rows: total }) {
  const shapes = new Map()
  for (let start = 0; start < total - 1; start += strip) {
    const end = Math.min(total - 1, start + strip)
    const rows = end - start + 1
    if (!shapes.has(rows)) shapes.set(rows, topology(cols, rows))
    const n = cols * rows
    const position = new Float32Array(n * 3),
      detail = new Float32Array(n * 3)
    let minY = Infinity,
      maxY = -Infinity
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < cols; i++) {
        const k = r * cols + i,
          { x, z } = parkPoint(i * spacing, (r + start) * spacing),
          y = field[start * cols + k] / 5
        position[3 * k] = x
        position[3 * k + 1] = y
        position[3 * k + 2] = z
        detail[3 * k] = i / (cols - 1)
        detail[3 * k + 1] = (start + r) / (total - 1)
        detail[3 * k + 2] = 7
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    yield {
      position,
      detail,
      tint: new Uint8Array(n * 3),
      ...shapes.get(rows),
      uEnd: (cols - 1) * spacing,
      vStart: start * spacing,
      vEnd: end * spacing,
      minY,
      maxY,
    }
  }
}

const origin = parkPoint(0, 0),
  across = parkPoint(1, 0),
  along = parkPoint(0, 1)
export function terrainEye({ x, y, z }) {
  x -= origin.x
  z -= origin.z
  return {
    u: x * (across.x - origin.x) + z * (across.z - origin.z),
    v: x * (along.x - origin.x) + z * (along.z - origin.z),
    y,
  }
}

function planarDistanceSquared(sector, { u, v }) {
  const du = Math.max(0, -u, u - sector.uEnd),
    dv = Math.max(0, sector.vStart - v, v - sector.vEnd)
  return du * du + dv * dv
}

export function terrainDistanceSquared(sector, eye, headroom = 0) {
  const dy = Math.max(0, sector.minY - eye.y, eye.y - sector.maxY - headroom)
  return planarDistanceSquared(sector, eye) + dy * dy
}

export function terrainRange(sector, eye) {
  const d2 = planarDistanceSquared(sector, eye)
  // Only the relief cutoff uses altitude: directly below an overhead camera the
  // terrain is still exact, including water and the surveyed ground sampler.
  if (terrainDistanceSquared(sector, eye) > maxRelief * maxRelief) return null
  return sector.ranges[d2 < close * close ? 0 : d2 < middle * middle ? 1 : 2]
}
