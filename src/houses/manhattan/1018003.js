import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// East 22nd Street. The two open courts and splayed wall returns are part of
// one shell. Leave the street face open for the recessed window and door bays.
function shell(f, { ring, fit }) {
  const [x, z] = ring[0]
  const u = (ring[1][0] - x) * TILE / 4096 / f.length
  const v = (ring[1][1] - z) * TILE / 4096 / f.length
  const edge = ring.map(([a, b]) => [
    ((a - x) * u + (b - z) * v) * TILE / 4096,
    fit.level,
    ((b - z) * u - (a - x) * v) * TILE / 4096,
  ])
  const ix = earcut(edge.flatMap(([x, , z]) => [x, z]))
  for (let i = 0; i < ix.length; i += 3)
    f.face(ix.slice(i, i + 3).map(j => edge[j]), 0x8c8880, 5)
  const foot = ([x, , z]) => [x, -1.35, z]
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i], b = edge[(i + 1) % edge.length]
    f.face([foot(a), foot(b), b, a], brick, 0, i === 7 ? 0.88 : 0.75)
  }
  const [l, r, near, far, h] = fit.bulkhead
  f.box(l, fit.level, -far, r, h - 0.13, -near, brick)
  f.box(l - 0.05, h - 0.13, -far - 0.05, r + 0.05, h, 0.05 - near, 0x726d66, 5)
}

const brick = 0x924335, stone = 0xe1d5bc, carving = 0xb9a686, ivory = 0xf2e6cd
const frame = 0x2e2524, iron = 0x413936, rail = 0xb49b7e

function openings({ face, box, length }, { level, centers, tops }) {
  const wall = [[0, -1.35], [length, -1.35], [length, level], [0, level]]
  const holes = []
  function panel(l, b, r, t, z, color, kind = 0) {
    face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
  }
  for (const [j, top] of tops.entries()) {
    const y = [0.73, 4.12, 7.4, 10.9, 14.13, 17.25][j]
    for (const [i, x] of centers.entries()) {
      // Existing storefront occupies both ground-floor bays on the left.
      if (!j && i < 2) continue
      const door = i === 2 && !j
      const radius = door ? 0.84 : i === 2 ? 0.49 : j === 5 ? 0.91 : 1.015
      const l = x - radius, r = x + radius, b = door ? 0.005 : y, h = door ? top - 0.63 : top
      const loop = [[l, b], [r, b], [r, h]]
      if (door) {
        const point = (k, delta) => {
          const a = Math.PI * k / 16
          return [x + (radius + delta) * Math.cos(a), h + (0.63 + delta) * Math.sin(a)]
        }
        for (let k = 0; k < 16; k++) {
          const a = point(k, 0), c = point(k + 1, 0)
          loop.push(c)
          face([[x, h, -0.23], [...a, -0.23], [...c, -0.23]], frame)
          face([[...a, 0.12], [...c, 0.12], [...point(k + 1, 0.16), 0.12], [...point(k, 0.16), 0.12]], ivory)
        }
        box(l - 0.2, h - 0.075, -0.02, r + 0.2, h, 0.16, carving)
      } else loop.push([l, h])
      holes.push(wall.length)
      wall.push(...loop)
      for (const [k, a] of loop.entries()) {
        const c = loop[(k + 1) % loop.length]
        face([[...a, 0], [...c, 0], [...c, -0.24], [...a, -0.24]], carving)
      }
      panel(l, b, r, h, -0.24, frame)
      for (const u of [l - 0.23, r]) {
        box(u, b - 0.1, -0.01, u + 0.23, h + (door ? 0 : 0.23), 0.092, stone)
        for (let t = b + 0.33; t < h; t += 0.45) panel(u, t, u + 0.23, t + 0.012, 0.097, carving)
      }
      if (door) {
        for (const u of [l, x]) {
          box(u + 0.03, 0.24, -0.24, u + 0.81, 2.24, -0.18, 0x452f23)
          panel(u + 0.11, 0.7, u + 0.73, 2.15, -0.16, 0x2b3433, 9.375)
          box(u + 0.44, 1, -0.18, u + 0.48, 1.34, -0.075, 0xcda161)
        }
        box(l, -0.12, -0.24, r, 0.12, 0.45, carving)
        continue
      }
      box(l, h, -0.02, r, h + 0.23, 0.095, stone)
      box(l - 0.235, b - 0.11, -0.24, r + 0.235, b, 0.14, stone)
      const edges = i === 2 ? [l, r] : [l, l + 0.53, r - 0.53, r]
      const glass = [0x4c565d, 0x63747d, 0x465360, 0x808990][(2 * i + j) % 4]
      for (let k = 1; k < edges.length; k++) {
        const u = edges[k - 1] + 0.05, v = edges[k] - 0.05
        panel(u, b + 0.08, v, h - 0.1, -0.2, glass, 9.375)
        if (k > 1) box(u - 0.1, b, -0.24, u, h, -0.15, frame)
      }
      const mid = (b + h) / 2
      box(l, mid, -0.24, r, mid + 0.07, -0.135, frame)
      if (j === 2 || j === 3) {
        if (i === 2) continue
        const cap = j === 2 ? 10.79 : 14.02
        box(l - 0.23, h + 0.23, -0.01, r + 0.23, cap, 0.082, stone)
        const cy = (h + 0.23 + cap) / 2
        panel(l - 0.09, cy - 0.31, r + 0.09, cy + 0.31, 0.09, carving)
        for (const u of [x - 0.65, x, x + 0.65]) {
          face([[u - 0.32, cy, 0.115], [u, cy + 0.25, 0.15], [u + 0.32, cy, 0.115], [u, cy - 0.25, 0.15]], ivory)
        }
      }
    }
  }
  const ix = earcut(wall.flat(), holes)
  for (let i = 0; i < ix.length; i += 3) {
    const pts = ix.slice(i, i + 3).map(k => [...wall[k], 0])
    face(pts, brick)
  }
  // Ground-floor stone skin stops at each jamb, leaving reveals open.
  let left = 0
  for (const [i, x] of centers.entries()) {
    if (i < 2) continue
    const r = i === 2 ? 0.84 : 1.015
    panel(left, -1.35, x - r, 3.81, 0.018, stone)
    panel(x - r, 3.05, x + r, 3.81, 0.018, stone)
    if (i !== 2) panel(x - r, -1.35, x + r, 0.73, 0.018, stone)
    left = x + r
  }
  panel(left, -1.35, length, 3.81, 0.018, stone)
  for (const [b, t, d] of [[3.81, 3.93, 0.22], [6.77, 7.15, 0.13], [7.15, 7.24, 0.29],
    [16.45, 17.03, 0.14], [17.03, 17.12, 0.28]]) box(0, b, -0.01, length, t, d, stone)
}

function crown({ box, length }, { centers, level }) {
  box(0, level, -0.38, length, 20.45, 0, brick)
  box(0, 20.45, -0.4, length, 20.55, 0.045, stone)
  for (const [i, x] of centers.entries()) {
    if (i === 2) continue
    for (const [j, r] of [1.47, 1.02, 0.56].entries()) {
      const b = 20.55 + j * 0.62, top = j === 2 ? 22.45 : b + 0.62
      box(x - r, b, -0.38, x + r, top - 0.11, 0, brick)
      box(x - r - 0.045, top - 0.11, -0.43, x + r + 0.045, top, 0.074, stone)
    }
    box(x - 0.36, 19.42, -0.015, x + 0.36, 20.4, 0.076, stone)
    box(x - 0.16, 19.58, 0.07, x + 0.16, 20.2, 0.09, carving)
  }
}

function escapes({ box, face, length }) {
  function railings(l, r, y, z, color, step) {
    for (const dy of [0.14, 0.91]) box(l, y + dy, z - 0.045, r, y + dy + 0.044, z, color)
    for (let x = l; x < r; x += step) {
      face([[x, y, z], [x + 0.028, y, z], [x + 0.028, y + 0.96, z], [x, y + 0.96, z]], color)
      face([[x, y, z], [x, y, z - 0.025], [x, y + 0.96, z - 0.025], [x, y + 0.96, z]], color)
    }
  }
  const levels = [3.99, 7.28, 10.77, 13.99, 17.15]
  for (const dir of [1, -1]) {
    const x = dir === 1 ? 2.42 : length - 2.42
    for (const [j, y] of levels.entries()) {
      const extension = j === 0 || j === 4 ? 3.48 : 0
      const l = x - 1.38 - (dir < 0 ? extension : 0), r = x + 1.38 + (dir > 0 ? extension : 0)
      box(l, y - 0.09, -0.01, r, y, 1.07, rail)
      railings(l, r, y, 1.07, rail, 0.16)
      for (const u of [l, r]) {
        box(u - 0.019, y + 0.91, 0, u + 0.019, y + 0.954, 1.07, rail)
        for (const z of [0.2, 0.4, 0.6, 0.8]) box(u - 0.014, y, z, u + 0.014, y + 0.91, z + 0.025, rail)
        face([[u, y - 0.68, 0], [u, y - 0.57, 0], [u, y, 1.03], [u, y, 0.91]], iron)
      }
      if (j === 4) continue
      const h = levels[j + 1]
      for (const z of [0.29, 0.91]) {
        face([[x - 1.03, y, z], [x - 0.85, y, z], [x + 1.03, h, z], [x + 0.85, h, z]], rail)
      }
      for (let i = 1; i < 15; i++) {
        const u = x - 0.94 + i * 1.88 / 15, t = y + i * (h - y) / 15
        box(u - 0.089, t, 0.29, u + 0.089, t + 0.036, 0.91, rail)
      }
    }
    if (dir > 0) continue
    for (const u of [x - 0.3, x + 0.3]) box(u, 3, 1.03, u + 0.045, 7.31, 1.14, rail)
    for (let y = 3.06; y < 7.3; y += 0.32) box(x - 0.3, y, 1.07, x + 0.3, y + 0.03, 1.12, rail)
    const l = length / 2 + 1.12, r = length
    box(l, -0.3, 0.59, r, 0.26, 0.75, iron)
    railings(l, r, 0.26, 0.73, iron, 0.106)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  openings(f, spec.fit)
  crown(f, spec.fit)
  escapes(f)
}
