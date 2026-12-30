import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xcdb08c, stone = 0xe0cfac, light = 0xefe1c4, shadow = 0x796456
const trim = 0xb3997b, roof = 0x827b75, patina = 0x659888

function mass({ face }, loop, base, top, color = brick) {
  const at = ([x, z], y) => [x, y, z]
  let p = loop.at(-1)
  for (const q of loop) {
    const tone = q[1] > p[1] ? 0.89 : 0.96
    face([at(p, base), at(q, base), at(q, top), at(p, top)], color, 0, tone)
    p = q
  }
  const ids = earcut(loop.flat())
  for (let i = 0; i < ids.length; i += 3)
    face(ids.slice(i, i + 3).map(n => at(loop[n], top)), roof, 5)
}

// Retract only the outside walls; the map's courts continue up through the roof.
function setbacks(f, outline) {
  mass(f, outline, -0.55, 44.3)
  const [, b, c] = outline
  const south = [[0, 0], [14.94, 0], [14.94, -1.36], [43, -1.36], [43, 0], b]
  const east = [[57.9, -15], [56.32, -15], [56.32, -47], [57.81, -47], c]
  mass(f, [...south, ...east, ...outline.slice(3)], 44.3, 50.9)
  mass(f, [[2.6, -2.16], [14.9, -2.16], [14.9, -1.36], [43, -1.36], [43, -2.16],
    [55.7, -2.16], [55.7, -15], [56.32, -15], [56.32, -47], [55.7, -47],
    [55.7, -60.5], [2.8, -60.5], [2.8, -47.08], ...outline.slice(5, 23), [2.6, -14.98]], 50.9, 57.7)
  for (const [base, top, front, right, rear] of [
    [57.7, 64.5, -4.74, 52.24, -58.1],
    [64.5, 68, -6.16, 51.66, -56],
    [68, 71.94, -7.53, 49.94, -54.5],
  ]) {
    mass(f, [[6.6, front], [right, front], [right, rear], [6.6, rear], [6.6, -47.07],
      [6.6, -35.11], ...outline.slice(7, 21), [6.6, -26.94]], base, top)
  }
  for (const [x, h] of [[17.25, 75.2], [30.5, 74.2], [37.4, 74.95]]) {
    f.box(x, 71.9, -12.4, x + 3.01, h, -8, brick)
    f.box(x - 0.12, h, -12.53, x + 3.13, h + 0.27, -7.88, shadow)
  }
}

function rect(f, l, b, r, t, d, color, kind = 0) {
  f.face([[l, b, d], [r, b, d], [r, t, d], [l, t, d]], color, kind)
}

// The clipped corners and stepped cornices follow the visible tower silhouettes.
// Each square hip has its own LiDAR fit; repeat the blind arch on the return.
function tower(f, cx, cz, apex, slope) {
  const { face, box } = f
  const corners = [[-0.56, 1], [0.56, 1], [1, 0.56], [1, -0.56], [0.56, -1], [-0.56, -1], [-1, -0.56], [-1, 0.56]]
  const path = (r, y) => corners.map(([x, z]) => [cx + r * x, y, cz + r * z])
  let ring = path(4.94, 57.68)
  const tier = (r, y, color) => {
    const next = path(r, y)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      face([ring[i], ring[j], next[j], next[i]], color, 0, [1, 0.85, 0.91, 0.8][i % 4])
    }
    ring = next
  }
  for (const args of [
    [4.94, 73.9, brick], [5.23, 74.06, shadow], [5.23, 74.42, stone], [4.85, 74.54, trim],
    [4.85, 75.3, stone], [5.06, 75.32, shadow], [5.06, 75.65, light], [4.72, 75.7, trim],
    [4.72, 81.69, brick], [5.03, 81.89, shadow], [5.03, 82.24, light], [4.52, 82.44, trim],
    [4.52, 85.15, brick], [4.76, 85.18, shadow], [4.76, apex - slope * 4.76, stone],
  ]) tier(...args)
  for (let i = 0; i < 8; i++) face([ring[i], ring[(i + 1) % 8], [cx, apex, cz]], patina, 5)
  box(cx - 0.41, apex - 0.53, cz - 0.41, cx + 0.41, 92.39, cz + 0.41, patina)
  box(cx - 0.54, 92.38, cz - 0.54, cx + 0.54, 92.59, cz + 0.54, 0x477363)
  for (const side of [false, true]) {
    const p = (x, y, d) => side ? [cx + d, y, cz - x] : [cx + x, y, cz + d]
    const panel = (l, y, r, h, d, color) => face([p(l, y, d), p(r, y, d), p(r, h, d), p(l, h, d)], color)
    const post = (l, y, r, h, back, front, color) => {
      if (side) box(cx + back, y, cz - r, cx + front, h, cz - l, color)
      else box(cx + l, y, cz + back, cx + r, h, cz + front, color)
    }
    for (const y of [68.42, 68.83, 73.18]) {
      post(-2.72, y, 2.72, y + 0.18, 4.76, 5.08, shadow)
      post(-2.72, y + 0.18, 2.72, y + 0.28, 4.76, 5.14, stone)
    }
    for (const x of [-2.27, 2.27]) {
      post(x - 0.24, 75.6, x + 0.24, 81.58, 4.52, 5.03, stone)
      for (const y of [75.6, 81.27]) post(x - 0.37, y, x + 0.37, y + 0.35, 4.56, 5.26, light)
    }
    const arc = (y, inner, outer, z, color, full = false) => {
      const pt = (i, r) => p(r * Math.cos(Math.PI * i / 12), y + r * Math.sin(Math.PI * i / 12), z)
      for (let i = 0; i < (full ? 24 : 12); i++)
        face([pt(i, inner), pt(i, outer), pt(i + 1, outer), pt(i + 1, inner)], color)
    }
    for (const x of [-1.89, 1.64]) panel(x, 75.8, x + 0.25, 79.05, 4.8, shadow)
    panel(-1.64, 76.75, 1.64, 79.05, 4.76, trim)
    arc(79.05, 0.01, 1.64, 4.76, trim)
    arc(79.05, 1.64, 1.89, 4.8, shadow)
    arc(79.05, 1.89, 2.12, 4.88, light)
    panel(-1.79, 75.7, 1.79, 76.69, 4.82, shadow)
    for (let i = -3; i <= 3; i++) panel(0.46 * i - 0.1, 75.72, 0.46 * i + 0.1, 76.57, 4.93, light)
    post(-1.91, 76.55, 1.91, 76.75, 4.7, 5.08, stone)
    post(-0.19, 80.74, 0.19, 81.52, 4.6, 5.04, light)
    arc(84.12, 0.04, 0.76, 4.83, shadow, true)
    arc(84.12, 0.76, 1.02, 4.91, light, true)
    for (const s of [-1, 1]) face([p(0, 83, 5.1), p(2.42 * s, 82.24, 5.1), p(2.42 * s, 82.62, 5.1), p(0, 83.47, 5.1)], stone)
    post(-1.31, 85.11, 1.31, 87.41, 3.65, 4.82, brick)
    post(-1.41, 87.41, 1.41, 87.63, 3.6, 4.92, stone)
  }
}

function windowLight(f, x, y, d, pane, fine) {
  rect(f, x - 0.492, y, x + 0.492, y + 2.02, d + 0.048, pane, 9.375)
  rect(f, x - 0.52, y + 1.42, x + 0.52, y + 1.5, d + 0.089, stone)
  if (fine) {
    rect(f, x - 0.038, y, x + 0.038, y + 2, d + 0.096, stone)
    rect(f, x - 0.62, y - 0.19, x + 0.62, y, d + 0.12, light)
  }
}

// Projected stations, left to right. Only the upper courses can be seen above
// the tree line. Below them continue the axes, not an invented entry scheme.
const southBays = [2.3, 4, 5.9, 7.6, 9.3, 11.3, 12.55, 13.8, 16.55, 19, 21.25,
  23.3, 25.4, 26.75, 28.1, 31.1, 33.3, 36.8, 39.1, 41.6, 44.3, 45.55, 46.8, 49, 50.9, 53.2, 55.1]

const upperBays = [...southBays.slice(0, 8), 16.46, 18.8, 20.92, 23.04, 24.59, 27.36,
  29.12, 30.99, 33.52, 36.91, 38.98, 41.59, ...southBays.slice(20)]

function frontage(f) {
  const { box, length: w } = f
  for (let i = 0; i < 14; i++) {
    const y = 4.9 + 3.24 * i + (i > 11 ? 0.53 : 0)
    const bays = i > 11 ? upperBays : southBays
    for (const [j, x] of bays.entries()) {
      const inset = x > 15 && x < 43 && i > 11
      const pane = [0x53606a, 0x61707a, 0x859095, 0x4c5659][(j + 3 * i) % 4]
      windowLight(f, x, y, inset ? -1.36 : 0, pane, i >= 7)
    }
  }
  for (const [y, depth] of [[30, 0.28], [39.8, 0.34], [43.4, 0.45]]) {
    box(0, y, -0.02, w, y + 0.17, depth, shadow)
    box(0, y + 0.17, -0.02, w, y + 0.54, depth + 0.09, stone)
  }
  for (const [a, b] of [[0, 14.93], [43, w]]) {
    box(a, 50.12, -0.22, b, 50.41, 0.38, shadow)
    box(a, 50.41, -0.22, b, 50.97, 0.52, stone)
    for (const x of [a + 0.46, b - 0.46]) {
      box(x - 0.37, 50.92, -0.72, x + 0.37, 52.12, 0.13, trim)
      box(x - 0.5, 52.12, -0.85, x + 0.5, 52.4, 0.22, light)
    }
  }
  // Paired projecting triplets with a triangular crest and a contrasting frieze.
  for (const center of [12.55, 45.55]) {
    for (const x of [center - 1.99, center + 1.99]) {
      box(x - 0.15, 39.74, 0, x + 0.15, 50.58, 0.36, stone)
      box(x - 0.28, 49.77, 0, x + 0.28, 50.12, 0.45, trim)
    }
    for (const y of [43.04, 46.3, 49.73]) {
      box(center - 2.1, y, 0.06, center + 2.1, y + 0.32, 0.45, shadow)
      for (let i = -2; i <= 2; i++) {
        const x = center + i * 0.74
        box(x - 0.14, y + 0.07, 0.45, x + 0.14, y + 0.3, 0.57, stone)
      }
    }
    f.face([[center - 2, 46.61, 0.49], [center + 2, 46.61, 0.49], [center, 47.23, 0.49]], shadow)
  }
  // Open balustrade on the lower middle terrace.
  box(15, 44.3, -0.3, 43, 44.42, 0.05, stone)
  for (let i = 0; i <= 50; i++) {
    const x = 15.13 + i * 0.553
    rect(f, x - 0.104, 44.41, x + 0.104, 45.05, -0.04, light)
  }
  box(15, 45.05, -0.28, 43, 45.21, 0.07, stone)
  for (const y of [51.1, 54.4]) {
    for (const x of [4.2, 6.1, 11.5, 13.3, 45, 48, 51.1, 53.6]) windowLight(f, x, y, -2.16, 0x59626a, true)
    for (const x of [16.65, 18.9, 21.3, 23.7, 26.6, 28, 29.4, 32.1, 34.57, 36.9, 39.2, 41.5])
      windowLight(f, x, y, -1.36, 0x536169, true)
  }
  for (const y of [58.3, 61.55, 65.05, 68.5]) {
    const d = y < 64 ? -4.74 : y < 68 ? -6.16 : -7.53
    for (const x of [16.3, 19.4, 22.4, 25.7, 28.8, 32, 36, 39.1, 42])
      windowLight(f, x, y, d, 0x626b72, true)
    for (const x of [8.2, 10.8, 46.8, 49.63]) windowLight(f, x, y, x < 15 ? -4.65 : -4.47, 0x5c6671, true)
  }
  for (const [y, d, a, b] of [[57.6, -1.36, 14.9, 43], [64.42, -4.74, 14.5, 43],
    [67.8, -6.16, 14.5, 29.9], [71.8, -7.53, 14.5, 43]]) {
    box(a, y, d - 0.31, b, y + 0.26, d + 0.64, shadow)
    box(a, y + 0.26, d - 0.31, b, y + 0.46, d + 0.68, light)
  }
  // The left tower alone has the tall projecting, blind shaft on this side.
  box(7.64, 50.9, -5.16, 11.42, 72.4, -1.67, brick)
  for (const x of [7.84, 9.1, 10.36]) rect(f, x, 58, x + 0.94, 71.7, -1.62, trim)
  f.face([[7.44, 72.4, -1.5], [11.6, 72.4, -1.5], [11.6, 73.84, -4.64], [7.44, 73.84, -4.64]], stone)
}

function parkReturn(f) {
  const { length: w, box } = f
  for (const y of [30, 39.8, 43.4]) {
    box(0, y, -0.08, w, y + 0.17, 0.21, shadow)
    box(0, y + 0.17, -0.08, w, y + 0.52, 0.27, stone)
  }
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 26; j++) {
      const x = 2.13 + j * 2.31, y = 4.9 + i * 3.24
      const center = x > 15 && x < 47
      const d = i < 12 ? 0 : center ? -1.48 : i < 14 ? 0 : -2.05
      windowLight(f, x, y, d, 0x52606a, false)
    }
  }
}

export function draw(batch, { ring }) {
  const [a, b, c] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const s = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = (b[0] - a[0]) / s, v = (b[1] - a[1]) / s
  const outline = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  setbacks(f, outline)
  tower(f, 9.56, -9.59, 90.1, 0.874)
  tower(f, 48.23, -9.41, 89.99, 0.841)
  tower(f, 48.19, -52.3, 90.04, 0.869)
  frontage(f)
  parkReturn(rowFrame(batch, b, c, -0.68))
}
