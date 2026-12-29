import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

// One city outline joins the shrine and the Watson House. Plan coordinates
// below use positive depth into the lot; rowFrame uses positive projection.
function mass({ face }, plan, h, tint, skip = []) {
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map(j => [plan[j][0], h, -plan[j][1]]), 0x807d77, 5)
  }
  for (const [i, [x, d]] of plan.entries()) {
    if (skip.includes(i)) continue
    const [r, e] = plan[(i + 1) % plan.length]
    face([[x, -0.48, -d], [r, -0.48, -e], [r, h, -e], [x, h, -d]], tint, 0, 0.87)
  }
}

function rear(f) {
  const { box } = f
  const back = [18.34, 16], corner = [11.43, 28.55]
  mass(f, [[11.54, 16], back, corner, [6.16, 28.03], [4.53, 27.25], [6.85, 21.34], [6.3, 20.38], [11.54, 20.8]], 1.74, 0x918778)
  mass(f, [[6.45, 20.3], [10.94, 20.45], [11.43, 26.03], [5.1, 26.03]], 11.94, brick)
  mass(f, [[6.16, 28.03], corner, [14.1, 30.32], [9.41, 40.12], [2.27, 37.21]], 6.665, brick)
  mass(f, [[0, 0], [11.54, 0], [11.54, 20.8], [6.85, 21.34], [-0.87, 19.65]], 10.46, brick, [0])
  box(2.15, 10.42, -19.12, 6.01, 12.955, -13.4, brick)
  box(3.75, 10.42, -13.65, 7.08, 13.765, -10.15, 0x84807e)
}

const brick = 0x984537, ash = 0xb4a99d, light = 0xe1dbc9, white = 0xf4eee0
const iron = 0x28272a, pane = 0x526070, dark = 0x4b4541

function panel({ face }, x, y, r, h, z, tint, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], tint, kind)
}

function ellipse({ face }, x, y, a, b, z, tint, kind = 0, rim = light) {
  const point = (i, w, h, d) => [x + w * Math.cos(i * Math.PI / 10), y + h * Math.sin(i * Math.PI / 10), d]
  for (let i = 0; i < 20; i++) {
    face([[x, y, z], point(i, a, b, z), point(i + 1, a, b, z)], tint, kind)
    face([point(i, a, b, z), point(i + 1, a, b, z), point(i + 1, a + 0.09, b + 0.1, z + 0.08), point(i, a + 0.09, b + 0.1, z + 0.08)], rim)
  }
}

function sash(f, x, y, h, width, bars = 3) {
  const l = x - width / 2, r = x + width / 2
  panel(f, l, y, r, h, 0.024, pane, 9.375)
  for (let i = 0; i <= bars; i++) {
    const u = l + i * width / bars
    panel(f, u - 0.021, y, u + 0.021, h, 0.052, light)
  }
  const rows = h - y > 2.3 ? 6 : 4
  for (let j = 0; j <= rows; j++) {
    const t = y + (h - y) * j / rows, b = j === rows / 2 ? 0.039 : 0.019
    panel(f, l, t - b, r, t + b, 0.06, light)
  }
  for (const u of [l, r]) f.box(u - 0.045, y, 0, u + 0.045, h, 0.099, light)
  f.box(l - 0.15, y - 0.097, -0.02, r + 0.15, y, 0.15, ash)
  f.face([[l - 0.06, h, 0.08], [r + 0.06, h, 0.08], [r + 0.16, h + 0.28, 0.08], [l - 0.16, h + 0.28, 0.08]], ash)
  f.face([[x - 0.089, h, 0.09], [x + 0.089, h, 0.09], [x + 0.13, h + 0.35, 0.09], [x - 0.13, h + 0.35, 0.09]], light)
}

function door(f, x, y, h, w) {
  const { box } = f
  box(x - w, y, 0, x + w, h, 0.065, light)
  for (const sign of [-1, 1]) {
    const c = x + sign * w / 2
    for (const offset of [0.23, 0.55, 0.87]) {
      const t = y + offset * (h - y)
      panel(f, c - w * 0.38, t - 0.25, c + w * 0.38, t + 0.25, 0.086, ash)
      panel(f, c - w * 0.32, t - 0.21, c + w * 0.32, t + 0.21, 0.094, white)
    }
    box(x + sign * 0.085 - 0.02, y + 0.93, 0.067, x + sign * 0.085 + 0.02, y + 1.28, 0.15, iron)
  }
  panel(f, x - w, h, x + w, h + 0.46, 0.06, pane, 9.375)
  for (let i = -2; i <= 2; i++) panel(f, x + i * w / 3 - 0.02, h, x + i * w / 3 + 0.02, h + 0.46, 0.094, light)
  for (const u of [x - w, x + w]) box(u - 0.1, y, 0, u + 0.1, h + 0.47, 0.18, light)
  box(x - w - 0.16, h + 0.46, 0, x + w + 0.16, h + 0.61, 0.22, light)
}

function rail(f, l, r, y, z) {
  const n = Math.ceil((r - l) / 0.155)
  for (let i = 0; i <= n; i++) {
    const x = l + (r - l) * i / n
    panel(f, x - 0.019, y, x + 0.019, y + 0.96, z, iron)
  }
  for (const t of [y + 0.13, y + 0.91]) f.box(l, t, z - 0.027, r, t + 0.047, z + 0.027, iron)
}

function steeple(f) {
  const { face, box } = f
  const cx = 5.95
  box(4.37, 10.45, -3.09, 7.53, 17.24, 0.035, white)
  for (const [h, w] of [[12.7, 1.66], [13.72, 1.69], [16.68, 1.71], [16.86, 1.79], [17.21, 1.69]]) {
    box(cx - w, h, -3.2, cx + w, h + 0.115, 0.24, light)
  }
  for (const u of [4.55, 4.91, 6.99, 7.35]) {
    box(u - 0.094, 13.84, 0.01, u + 0.094, 16.62, 0.17, light)
    box(u - 0.146, 16.51, 0.01, u + 0.146, 16.66, 0.208, white)
  }
  ellipse(f, cx, 15.54, 0.51, 0.53, 0.083, iron, 0, ash)
  panel(f, cx - 0.51, 13.95, cx + 0.51, 15.54, 0.176, iron)
  for (let i = 0; i < 18; i++) {
    const y = 13.99 + i * 0.116
    const a = Math.sqrt(0.51 ** 2 - Math.max(0, y - 15.54) ** 2)
    box(cx - a, y, 0.172, cx + a, y + 0.038, 0.24, 0x85888a)
  }
  const tier = (r, y) => [[cx - r, y, r - 1.45], [cx + r, y, r - 1.45], [cx + r, y, -r - 1.45], [cx - r, y, -r - 1.45]]
  const crown = [[1.5, 17.32], [0.98, 17.54], [0.74, 17.85], [0.58, 18.51]]
  for (let i = 1; i < crown.length; i++) {
    const low = tier(...crown[i - 1]), high = tier(...crown[i])
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face([low[j], low[k], high[k], high[j]], white, 0, j % 2 ? 0.78 : 1)
    }
  }
  box(5.28, 18.48, -2.11, 6.62, 18.61, -0.8, light)
  box(5.88, 18.61, -1.41, 6.02, 21.52, -1.23, 0xd9ad43)
  box(5.23, 20.93, -1.42, 6.67, 21.07, -1.21, 0xf0c051)
}

function shrine(f) {
  const { box, face } = f, x = 5.91
  panel(f, 0, -0.48, 11.54, 1.52, 0, ash)
  panel(f, 0, 1.52, 11.54, 10.46, 0, brick)
  for (const u of [1.735, 9.66]) sash(f, u, 5.82, 7.79, 0.78, 2)
  // Raised entrance with alternating quoins and a relief above it.
  door(f, 1.57, 0.04, 2.44, 0.68)
  door(f, x, 1.435, 3.99, 0.735)
  for (const s of [-1, 1]) {
    const u = x + s * 1.02, lamp = x + s * 1.82, slab = x + s * 4.03
    box(u - 0.19, 1.43, -0.02, u + 0.19, 5.69, 0.169, ash)
    for (let j = 0; j < 4; j++) box(u - 0.325, 1.64 + 0.83 * j, 0.095, u + 0.325, 2.04 + 0.83 * j, 0.35, light)
    box(lamp - 0.046, 3.23, -0.01, lamp + 0.046, 3.91, 0.42, iron)
    box(lamp - 0.147, 3.52, 0.19, lamp + 0.147, 3.89, 0.45, 0xffd291, 9)
    box(lamp - 0.187, 3.89, 0.14, lamp + 0.187, 3.98, 0.5, iron)
    box(slab - 0.48, 3.54, 0, slab + 0.48, 4.95, 0.1, ash)
    ellipse(f, slab, 4.23, 0.28, 0.46, 0.13, 0x8f8375)
  }
  box(4.5, 5.45, -0.02, 7.32, 5.64, 0.44, ash)
  box(4.38, 5.64, -0.04, 7.44, 5.83, 0.56, light)
  ellipse(f, x, 8.25, 0.71, 0.76, 0.06, dark, 0, ash)
  panel(f, x - 0.71, 5.83, x + 0.71, 8.25, 0.165, dark)
  for (const u of [5.12, 6.7]) box(u - 0.08, 5.83, 0, u + 0.08, 8.25, 0.21, ash)
  // Pale standing figure, deliberately no facial detail.
  face([[5.56, 6, 0.28], [6.26, 6, 0.28], [6.11, 7.83, 0.28], [5.71, 7.83, 0.28]], white)
  ellipse(f, x, 7.995, 0.11, 0.155, 0.29, white)
  for (const s of [-1, 1]) face([[x, 7.7, 0.29], [x + s * 0.45, 7.92, 0.29], [x + s * 0.4, 7.68, 0.29], [x, 7.46, 0.29]], light)
  box(4.2, -0.42, -0.06, 8.28, 1.435, 1.5, 0x9f9383)
  rail(f, 4.25, 8.28, 1.435, 1.41)
  for (const y of [0.4, 0.82, 1.24]) panel(f, 4.2, y, 8.28, y + 0.025, 1.51, 0x766e61)
  panel(f, 5.66, 0.27, 6.36, 0.88, 1.52, dark)
  for (let i = 0; i < 5; i++) panel(f, 5.69 + i * 0.15, 0.27, 5.72 + i * 0.15, 0.88, 1.55, iron)
  for (let i = 0; i < 9; i++) {
    const u = 8.28 + 0.315 * i, y = 1.435 * (9 - i) / 9
    box(u, -0.41, 0, u + 0.315, y, 1.5, ash)
    box(u, y, 1.405, u + 0.035, y + 0.96, 1.44, iron)
    face([[u, y + 0.95, 1.42], [u + 0.315, y + 0.79, 1.42], [u + 0.315, y + 0.85, 1.42], [u, y + 1.01, 1.42]], iron)
  }
  box(-0.03, 9.56, -0.2, 11.55, 9.97, 0.16, ash)
  box(-0.09, 10.12, -0.36, 11.59, 10.24, 0.42, light)
  for (let i = 0; i < 48; i++) box(i * 0.24, 10, 0, i * 0.24 + 0.14, 10.12, 0.29, ash)
  for (const s of [-1, 1]) {
    const u = x + s * 3.21
    face([[x, 10.24, 0.06], [u, 10.24, 0.06], [x, 11.87, 0.06]], brick)
    face([[x, 11.82, 0.38], [u, 10.14, 0.38], [u, 10.43, 0.38], [x, 12.11, 0.38]], light)
    face([[x, 12.11, 0.38], [u, 10.43, 0.38], [u, 10.43, -0.12], [x, 12.11, -0.12]], ash)
    for (let i = 0; i < 6; i++) {
      const t = i / 6, next = t + 1 / 6
      const p = t => [x + s * (3.14 - 1.61 * t), 10.45 + 2.32 * t ** 3, -0.47]
      const a = p(t), b = p(next)
      face([a, b, [b[0], 10.41, b[2]], [a[0], 10.41, a[2]]], brick)
    }
    const l = s < 0 ? 0 : 9.11
    for (let i = 0; i < 8; i++) box(l + i * 0.29, 10.45, -0.21, l + i * 0.29 + 0.13, 11.03, 0, ash)
    box(l, 11.03, -0.23, l + 2.24, 11.12, 0.06, light)
  }
  ellipse(f, x, 10.86, 0.29, 0.29, 0.11, dark)
  steeple(f)
}

const bow = x => -3.692 + 0.02979 * (x - 17) + 0.03525 * (x - 17) ** 2

function shaft(f, x) {
  const { box, face } = f, z = -bow(x) - 0.4
  box(x - 0.23, 1.65, z - 0.23, x + 0.23, 5.13, z + 0.23, white)
  box(x - 0.315, 5.13, z - 0.315, x + 0.315, 5.31, z + 0.315, light)
  for (const [y, h, w] of [[5.58, 5.74, 0.29], [12.22, 12.35, 0.28], [12.35, 12.48, 0.36]]) {
    box(x - w, y, z - w, x + w, h, z + w, light)
  }
  const point = (t, h, r) => [x + r * Math.cos(t), h, z + r * Math.sin(t)]
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * i / 7, b = Math.PI * (i + 1) / 7
    face([point(a, 5.74, 0.24), point(b, 5.74, 0.24), point(b, 12.22, 0.19), point(a, 12.22, 0.19)], white, 0, 0.88 - 0.15 * Math.cos(a))
  }
  for (const sign of [-1, 1]) ellipse(f, x + sign * 0.26, 12.29, 0.049, 0.049, z + 0.297, ash)
}

function roof(f, { slope: [a, b, c, e] }, edge) {
  const { box, face } = f
  const pitch = (x, d) => a + b * (x - 17) + c * d + e * (x - 17) ** 2
  const section = x => {
    const rear = Math.min(4.23 + 0.36 * Math.max(0, x - 17), 0.746 + (26.735 - x) * 1.8167)
    const front = bow(x) + 0.57
    return [[x, 13.14, -front], [x, pitch(x, front), -front], [x, pitch(x, rear), -rear], [x, 13.14, -rear]]
  }
  const xs = Array.from({length: 25}, (_, i) => 11.54 + 15.19 * i / 24)
  const ridge = xs.filter(x => x <= 23.6).map(x => [x, -section(x)[2][2]])
  mass(f, [...ridge, [18.34, 16], [11.54, 16]], 17.04, brick)
  mass(f, [[18.45, 4.8], [23.36, 6.56], [21.87, 9.17], [18.45, 9.17]], 18.21, brick)
  box(17.43, 17, -10.68, 20.9, 19.67, -8.93, 0x8e8074)
  for (const [x, d, h] of [[11.86, 0.85, 19.38], [18.68, 1.78, 19.61]]) {
    box(x - 0.39, 15.6, -d - 0.89, x + 0.39, h, -d + 0.89, brick)
    box(x - 0.465, h - 0.105, -d - 1, x + 0.465, h, -d + 1, light)
  }
  face(section(xs[0]), brick)
  face(section(xs.at(-1)), brick)
  for (let i = 1; i < xs.length; i++) {
    const l = xs[i - 1], r = xs[i], A = section(l), B = section(r)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face([A[j], B[j], B[k], A[k]], j === 1 ? 0x60616a : brick, j === 1 ? 5 : 0)
    }
    const g = edge([l, bow(l)], [r, bow(r)]), w = g.length
    g.box(0, 12.46, Math.max(-5, bow(l) - 0.72 - (26.73 - r) * 1.81), w, 13.16, -0.195, light)
    g.box(0, 13.12, -0.69, w, 13.29, 0.13, white)
    g.box(0, 13.35, -0.57, w, 13.58, 0.21, white)
    g.box(0, 14.19, -0.17, w, 14.38, 0.11, white)
    for (let j = 0; j < 3; j++) {
      const u = (j + 0.5) * w / 3
      g.box(u - 0.054, 13.265, -0.14, u + 0.054, 13.35, 0.098, ash)
      const t = i % 4 === 1 ? 0.104 : 0.04
      g.box(u - t, 13.58, -0.115, u + t, 14.19, 0.026, light)
    }
  }
}

function stairs(f) {
  const { box, face } = f
  panel(f, 19.18, -0.33, 21.14, 1.54, 4.54, ash)
  ellipse(f, 20.17, 0.64, 0.74, 0.69, 4.57, iron, 0, ash)
  panel(f, 19.43, -0.05, 20.91, 0.65, 4.675, iron)
  for (let j = 0; j < 7; j++) panel(f, 19.63 + j * 0.18, 0, 19.66 + j * 0.18, 1.1, 4.686, dark)
  box(19.25, -0.4, 1.73, 21.09, 1.65, 4.53, ash)
  rail(f, 19.25, 21.09, 1.65, 4.42)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const l = 20.17 + sign * (0.92 + 0.307 * i), r = l + sign * 0.307, h = 1.65 - 0.165 * i
      box(Math.min(l,r), -0.31, 2.99, Math.max(l,r), h, 4.53, ash)
      box(l, h, 4.4, l + 0.042, h + 0.94, 4.44, iron)
      face([[l, h + 0.94, 4.42], [r, h + 0.775, 4.42], [r, h + 0.833, 4.42], [l, h + 0.998, 4.42]], iron)
    }
  }
}

function watson(f, edge, fit) {
  const plan = [[11.54, -2.42], [14.55, -2.44], [14.55, 0.42], [17.68, 0.42], [17.68, -1.63], [20.28, -1.98], [26.73, 0.75], [18.34, 16], [11.54, 16]]
  mass(f, plan, 13.15, brick)
  for (const [j, x, y, h] of [[0, 1.61, 5.94, 8.89], [3, 1.1, 6.4, 8.88], [4, 1.26, 6.25, 9.03], [5, 1.97, 6.46, 9.15], [5, 5.07, 6.46, 9.15]]) {
    const g = edge(plan[j], plan[j + 1])
    sash(g, x, y, h, 1.06)
    sash(g, x, 10.64, 12.36, 0.97)
    if (j === 3) door(g, x, 1.65, 4.03, 0.61)
    else if (j !== 5) sash(g, x, 2.22, 4.61, 1.08)
    if (j === 4 || j === 5) g.box(x - 0.55, 9.65, -0.02, x + 0.55, 10.08, 0.11, ash)
  }
  const side = edge([11.54, 16], plan[0])
  for (const [y, r] of [[3.11, 0.98], [7.47, 0.98], [11.79, 0.82], [14.28, 0.48]]) {
    const x = 17.26
    ellipse(side, x, y, 0.48, r, 0.06, pane, 9.375)
    panel(side, x - 0.025, y - r, x + 0.025, y + r, 0.08, white)
    panel(side, x - 0.48, y - 0.033, x + 0.48, y + 0.033, 0.08, white)
  }
  for (const x of [10.34, 12.18, 14.17]) sash(side, x, 13.19, 14.9, 0.95)
  // Project the slab and railing in short chords rather than flattening the bow.
  for (let i = 0; i < 12; i++) {
    const l = 11.54 + i * 0.75, r = l + 0.75
    const g = edge([l, bow(l) + 0.16], [r, bow(r) + 0.16])
    g.box(0, -0.48, -4.63, g.length, 1.65, 0, ash)
    g.box(0, 5.29, -4.04, g.length, 5.57, 0.04, white)
    g.box(0, 5.56, -0.95, g.length, 5.65, 0.13, ash)
    for (let k = 1; k <= 5; k++) {
      const h = k * 0.31
      panel(g, 0, h, g.length, h + 0.019, 0.012, 0x897f71)
    }
    if (i < 10) {
      rail(g, 0, g.length, 1.65, 0)
      rail(g, 0, g.length, 5.65, 0)
    }
  }
  f.box(11.49, -0.15, 2.6, 11.59, 12.56, 2.7, light)
  for (const x of fit.columns) shaft(f, x)
  stairs(f)
  roof(f, fit, edge)
}

export function draw(batch, { ring: [a, b], fit }) {
  const f = rowFrame(batch, a, b, -0.68)
  const dx = (b[0] - a[0]) / f.length, dz = (b[1] - a[1]) / f.length
  const point = ([x, d]) => [a[0] + dx * x + dz * d, a[1] + dz * x - dx * d]
  const edge = (l, r) => rowFrame(batch, point(l), point(r), -0.68)
  rear(f)
  shrine(f)
  watson(f, edge, fit)
}
