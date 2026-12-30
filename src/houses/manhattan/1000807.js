import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, sill = 0x533c35, bronze = 0x28242a, brick = 0xa07a65

// Round only the two short Broadway chamfers. Endpoint and tangent length
// come from the mapped straight runs, not a radius applied to the whole lot.
function curve(ring) {
  const result = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    result.push(a)
    if (i !== 1 && i !== ring.length - 1) continue
    const b = ring[(i + 1) % ring.length]
    const prev = ring[i - 1], next = ring[(i + 2) % ring.length]
    const dx = a[0] - prev[0], dz = a[1] - prev[1], u = next[0] - b[0], v = next[1] - b[1]
    const f = ((b[0] - a[0]) * v - (b[1] - a[1]) * u) / (dx * v - dz * u)
    const c = [a[0] + dx * f, a[1] + dz * f]
    for (const t of [0.25, 0.5, 0.75]) {
      result.push(a.map((x, k) => x * (1 - t) ** 2 + 2 * t * (1 - t) * c[k] + b[k] * t ** 2))
    }
  }
  return result
}

export function draw(m, { ring, fit }) {
  const { height, rows, pitch, glass, frontPanes } = fit
  const path = curve(ring.map(p => p.map(x => x * TILE / 4096)))
  const normals = path.map(([x, z], i) => {
    const [u, v] = path[(i + 1) % path.length]
    const w = Math.hypot(u - x, v - z)
    return [(z - v) / w, (u - x) / w]
  })
  const back = path.map(([x, z], i) => {
    const [a, b] = normals[i], [c, d] = normals[(i + path.length - 1) % path.length]
    const k = 0.14 / (1 + a * c + b * d)
    return [x - (a + c) * k, z - (b + d) * k]
  })
  const frame = path.map((p, k) => p.map((x, axis) => 0.42 * x + 0.58 * back[k][axis]))
  const deck = path.map(([x, z]) => m.vertex(x, grade + height, z, 0x9c9186, 1, 5))
  for (const i of earcut(path.flat())) m.indices.push(deck[i])
  const base = height - rows * pitch
  for (let i = 0; i < path.length; i++) {
    const j = (i + 1) % path.length
    const w = Math.hypot(path[j][0] - path[i][0], path[j][1] - path[i][1])
    const panes = i === 0 ? frontPanes : Math.max(1, Math.round(w / 1.86))
    const shade = 0.83 + 0.16 * normals[i][0]
    const masonry = wallPlan(6, height + grade, 1, 6, rows + 1, 0, 'blank').code
    function band(y, h, start, end, tint, kind = 0, light = shade, l = 0, r = 1) {
      function at(t, level, profile) {
        const [x, z] = profile[i], [u, v] = profile[j]
        return m.vertex(x + (u - x) * t, grade + level, z + (v - z) * t, tint, light, kind,
          kind > 9 ? -w * t : w * t / 2.4)
      }
      m.quad(at(l, y, start), at(r, y, start), at(r, h, end), at(l, h, end))
    }
    function ribbon(y, h, tint) {
      band(y, h, back, back, tint, 9.375)
      for (let p = 0; p < panes; p++) {
        const t = p / panes
        band(y, h, frame, frame, bronze, 0, shade, t, t + 0.068 / w)
      }
    }
    band(-1.32, 0.39, path, path, sill)
    band(0.39, 0.39, path, back, sill)
    ribbon(0.39, base - 0.6, 0x334047)
    band(base - 0.6, base - 0.6, back, path, bronze)
    band(base - 0.6, base, path, path, brick, masonry)
    for (let row = 0; row < rows; row++) {
      const y = base + row * pitch, head = y + glass
      band(y, y, path, back, sill, 0, 1.1)
      ribbon(y, head, row < 10 ? 0x384550 : 0x51647a)
      band(head, head, back, path, bronze, 0, 0.64)
      band(head, head + 0.09, path, path, sill)
      band(head + 0.09, y + pitch, path, path, brick, masonry)
    }
  }
}
