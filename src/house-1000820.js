import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xc4b49c, light = 0xd8cab1, shadow = 0x877664, ash = 0xb4a48e
const dark = 0x2a2826, glass = 0x475460, returnWall = 0xa79985

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function windowRow(f, xs, radius, y, h, color, panes = 1, depth = 0.26) {
  const { face } = f
  let left = 0
  for (const x of xs) {
    const l = x - radius, r = x + radius
    panel(f, left, y, l, h, 0, color)
    for (const u of [l, r]) face([[u, y, 0], [u, h, 0], [u, h, -depth], [u, y, -depth]], shadow)
    for (const v of [y, h]) face([[l, v, 0], [r, v, 0], [r, v, -depth], [l, v, -depth]], v === y ? light : shadow)
    panel(f, l, y, r, h, -depth, glass, 9.375)
    for (const t of panes === 4 ? [0, 0.72, 1] : [0, 0.36, 0.72, 1]) {
      const v = y + t * (h - y - 0.075)
      panel(f, l, v, r, v + 0.075, 0.04 - depth, dark)
    }
    for (let i = 1; i < panes; i++) {
      const u = l + i * 2 * radius / panes
      panel(f, u - 0.06, y, u + 0.06, h, 0.063 - depth, dark)
    }
    left = r
  }
  panel(f, left, y, f.length, h, 0, color)
}

function plaque({ box, face }, x, y, w) {
  box(x - w, y - 0.77, -0.04, x + w, y + 0.77, 0.13, shadow)
  const oval = (i, scale, d) => [x + w * scale * Math.sin(i * Math.PI / 8), y + 0.66 * scale * Math.cos(i * Math.PI / 8), d]
  for (let i = 0; i < 16; i++) {
    face([oval(i, 0.91, 0.14), oval(i + 1, 0.91, 0.14), oval(i + 1, 0.69, 0.29), oval(i, 0.69, 0.29)], i % 2 ? light : stone)
    face([oval(i, 0.69, 0.29), oval(i + 1, 0.69, 0.29), [x, y, 0.21]], ash)
  }
  box(x - 0.19, y + 0.49, 0.14, x + 0.19, y + 0.69, 0.32, light)
}

function pier(f, l, r) {
  const { box, face } = f, w = r - l
  box(l, -0.14, -0.09, r, 10.56, 0.16, stone)
  for (let j = 0; j < 31; j++) {
    const y = j * 0.34, u = l + w * (j % 2 ? 0.36 : 0.64)
    panel(f, l, y, r, y + 0.022, 0.189, shadow)
    panel(f, u, y + 0.022, u + 0.02, y + 0.34, 0.19, shadow)
  }
  for (const x of [l, r - 0.09]) box(x, 0, 0.12, x + 0.09, 10.65, 0.24, light)
  box(l, 10.56, -0.02, r, 11.85, 0.23, ash)
  box(l, 10.49, 0.11, r, 10.63, 0.36, light)
  for (let i = 0; i < 5; i++) {
    const x = l + w * (i + 0.5) / 5, s = (i - 2) * w / 31
    const a = [x - s, 10.62, 0.26], b = [x, 11.78, 0.41], c = [x, 11.32, 0.47]
    for (const sign of [-1, 1]) {
      const v = [x + sign * w / 10, 11.44, 0.24]
      face([v, a, c], sign > 0 ? stone : light)
      face([v, c, b], sign > 0 ? light : stone)
    }
  }
}

// Broad Street's central low mass remains a separate map feature. The camera
// cuts through the lowest storey, so close the two exposed bases without signs.
function base(f, xs) {
  const { box, length: w } = f
  panel(f, 0, -1.35, w, 4.65, 0, ash)
  for (const y of [4.65, 8.65]) {
    windowRow(f, [w / 2], w * 0.263, y, y + 2.69, stone, 4, 0.44)
    panel(f, 0, y + 2.69, w, y === 4.65 ? 8.65 : 12.64, 0, stone)
  }
  for (const x of [0.237, 0.3685, 0.5, 0.6315, 0.763]) {
    box(x * w - 0.056, 4.56, -0.41, x * w + 0.056, 8.65, 0.039, ash)
  }
  for (const [l, r] of [[0.02, 0.179], [0.821, 0.98]]) pier(f, l * w, r * w)
  for (const [y, h] of [[13.03, 14.79], [16.58, 18.66]]) {
    windowRow(f, xs, w * 0.095, y, h, stone, 2)
    panel(f, 0, h, w, y === 13.03 ? 16.58 : 19.98, 0, stone)
  }
  panel(f, 0, 12.64, w, 13.03, 0, stone)
  plaque(f, 0.101 * w, 13.92, 0.48)
  plaque(f, 0.899 * w, 13.92, 0.48)
  plaque(f, 0.5 * w, 17.59, 0.46)
  for (const x of [0.08 * w, 0.92 * w]) {
    box(x - 0.27, 16.54, -0.02, x + 0.27, 18.96, 0.22, ash)
    for (let j = 0; j < 5; j++) box(x - 0.29, 16.64 + 0.43 * j, 0.16, x + 0.29, 16.88 + 0.43 * j, 0.36, light)
  }
  for (const [y, d, h] of [[4.44, 0.29, 0.19], [11.85, 0.51, 0.23], [12.38, 0.32, 0.27], [15.34, 0.32, 0.14],
    [16, 0.61, 0.22], [16.29, 0.72, 0.23], [19.18, 0.31, 0.25]]) {
    box(0, y, -0.04, w, y + h, d, light)
  }
  for (let j = 0; j < 18; j++) {
    const u = (j + 0.5) * w / 18
    box(u - 0.1, 15.51, 0.02, u + 0.1, 16.02, 0.47, stone)
    box(u - 0.08, 12.17, 0.01, u + 0.08, 12.39, 0.23, light)
  }
}

function arcade(f, xs) {
  const { box, face, length: w } = f
  const sill = 61.32, spring = 67.54, r = w * 0.139
  let left = 0
  for (const x of xs) {
    const l = x - r, b = x + r
    panel(f, left, sill, l, 70.93, 0, stone)
    panel(f, l, sill, b, spring, -0.46, glass, 9.375)
    face([[l, sill, 0], [b, sill, 0], [b, sill, -0.46], [l, sill, -0.46]], light)
    for (const y of [61.34, 62.57, 63.02, 64.19, 66.74]) box(l, y, -0.47, b, y + 0.11, -0.28, dark)
    for (const u of [l, b]) face([[u, sill, 0], [u, spring, 0], [u, spring, -0.46], [u, sill, -0.46]], shadow)
    box(x - 0.066, sill, -0.47, x + 0.066, spring, -0.29, dark)
    const arc = (j, z, offset = 0) => [x - (r + offset) * Math.cos(j * Math.PI / 12), spring + (r + offset) * Math.sin(j * Math.PI / 12), z]
    for (let j = 0; j < 12; j++) {
      const a = arc(j, 0), b = arc(j + 1, 0), c = arc(j + 1, -0.46), d = arc(j, -0.46)
      face([a, b, [b[0], 70.93, 0], [a[0], 70.93, 0]], stone)
      face([a, b, c, d], shadow)
      face([[x, spring, -0.46], c, d], glass, 9.375)
      face([a, arc(j, 0.19, 0.25), arc(j + 1, 0.19, 0.25), b], j % 2 ? light : ash)
    }
    box(x - 0.145, spring + r - 0.18, -0.16, x + 0.145, spring + r + 0.46, 0.25, light)
    left = b
  }
  panel(f, left, sill, w, 70.93, 0, stone)
  for (const x of [0.127, 0.5, 0.873]) {
    box((x - 0.027) * w, 61.19, -0.06, (x + 0.027) * w, spring, 0.29, light)
    for (const y of [61.31, 66.89, 67.22]) box((x - 0.046) * w, y, -0.02, (x + 0.046) * w, y + 0.24, 0.39, stone)
  }
  windowRow(f, xs, w * 0.095, 70.93, 73.43, stone)
  panel(f, 0, 73.43, w, 75.9, 0, stone)
  for (const [y, h, d] of [[59.95, 60.21, 0.28], [60.38, 60.91, 0.6], [60.98, 61.32, 0.73],
    [69.58, 70, 0.24], [70.29, 70.81, 0.49], [73.64, 74.04, 0.28], [75.42, 75.9, 0.27]]) {
    box(0, y, -0.14, w, h, d, light)
  }
  for (let j = 0; j < 12; j++) {
    const x = w * (j + 0.5) / 12
    box(x - 0.15, 74.03, 0.02, x + 0.15, 75.48, 0.18, ash)
  }
}

function arm(f, fit) {
  const w = f.length, xs = fit.axes.map(t => t * w)
  base(f, xs)
  for (let j = 0; j < 11; j++) {
    const y = 19.98 + j * 3.615, h = y + 2.26
    windowRow(f, xs, w * 0.105, y, h, stone)
    panel(f, 0, h, w, j === 10 ? 61.32 : y + 3.615, 0, stone)
    for (const x of xs) {
      f.box(x - w * 0.111, y - 0.087, -0.08, x + w * 0.111, y, 0.062, light)
      for (let i = -2; i <= 2; i++) {
        const u = x + i * 0.038 * w
        panel(f, u - 0.012, h + 0.12, u + 0.012, h + 1.05, 0.035, shadow)
      }
    }
    for (let i = 0; i < 6; i++) {
      const v = y + i * 0.59
      for (const [l, r] of [[0, 0.212], [0.444, 0.563], [0.8, 1]]) panel(f, l * w, v, r * w, v + 0.026, 0.033, ash)
    }
  }
  for (const u of [0.055, 0.945]) {
    f.box((u - 0.019) * w, 19.48, -0.12, (u + 0.019) * w, 60.12, 0.148, light)
  }
  arcade(f, xs)
}

// The splayed walls of the light court remain on the exact inside edges,
// backed by the separate mapped podium up to 24 m.
function returns(f, i) {
  const w = f.length, outer = i === 7
  const xs = (i === 1 ? [0.14, 0.283, 0.586, 0.73] : i === 5 ? [0.27, 0.414, 0.717, 0.86] : outer ? [0.22, 0.44] : [0.5]).map(t => t * w)
  let bottom = -1.35
  for (let j = outer ? 3 : 2; j < 11; j++) {
    const y = 19.98 + j * 3.615
    panel(f, 0, bottom, w, y, 0, returnWall)
    windowRow(f, xs, 0.76, y, y + 2.26, returnWall)
    bottom = y + 2.26
  }
  panel(f, 0, bottom, w, 61.32, 0, returnWall)
  windowRow(f, xs, 0.85, 61.32, 68.08, returnWall, 2)
  panel(f, 0, 68.08, w, 70.93, 0, returnWall)
  windowRow(f, xs, 0.76, 70.93, 73.43, returnWall)
  panel(f, 0, 73.43, w, 75.9, 0, returnWall)
  for (const y of [60.55, 70.27, 75.45]) f.box(0, y, -0.05, w, y + 0.42, 0.42, stone)
}

function lid(f, plan, h) {
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map(k => [plan[k][0], h, -plan[k][1]]), 0x847f78, 5)
  }
}

export function draw(batch, { ring, fit }) {
  const a = ring[0], b = ring[7], frame = rowFrame(batch, a, b, -0.68)
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), co = Math.cos(t), si = Math.sin(t)
  const plan = ring.map(([x, z]) => [(x - a[0]) * co + (z - a[1]) * si, (x - a[0]) * si - (z - a[1]) * co]
    .map(v => v * TILE / 4096))
  for (const [i, p] of ring.entries()) {
    const f = rowFrame(batch, p, ring[(i + 1) % ring.length], -0.68)
    if (i === 0 || i === 6) arm(f, fit)
    else if (i <= 7) returns(f, i)
    else panel(f, 0, -1.35, f.length, fit.roof, 0, returnWall)
    if (i <= 7) panel(f, 0, 74.84, f.length, 75.9, -0.14, shadow)
  }
  lid(frame, plan, fit.roof)
  // Cut the rear step into the oblique party walls instead of placing a
  // rectangular block across the lower adjoining roof at the west end.
  const [x, d] = plan[9], [x1, d1] = plan[10], [x2, d2] = plan[12]
  const rear = [[x2 * 19 / d2, 19], [1.1, 19], [1.1, 24.65], [13.8, 24.65],
    [13.8, d + (13.8 - x) * (d1 - d) / (x1 - x)], plan[10], plan[11], plan[12]]
  lid(frame, rear, fit.step)
  for (const [i, [l, z]] of rear.entries()) {
    const [r, v] = rear[(i + 1) % rear.length]
    frame.face([[l, fit.roof, -z], [r, fit.roof, -v], [r, fit.step, -v], [l, fit.step, -z]], ash)
  }
}
