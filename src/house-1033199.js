import { rowFrame } from './row-frame.js'

const wall = 0xa89b8a, coping = 0xd8cdb9, pale = 0xc1b29b, stone = 0xb7a78f
const deep = 0x725f50, pane = 0x253042, slate = 0x5b6265, iron = 0x393839

// x runs south along West End Avenue; d is depth along West 87th Street.
function shell({ face }) {
  const west = (d) => 0.188 * d / 30.819
  const back = (x) => 30.819 - 0.268 * (x - 0.188) / (18.039 - 0.188)
  const right = (d) => 22.904 + 0.268 * d / 17.851
  const point = ([x, d], h) => [x, h, -d]
  function patch(ring, height, ends, color = slate) {
    const top = ring.map(([x, d]) => point([x, d], height(x, d)))
    face(top, color, 5)
    for (const i of ends) {
      const j = (i + 1) % 4
      face([point(ring[i], -1.32), point(ring[j], -1.32), top[j], top[i]], wall, 0, i === 0 ? 1 : 0.86)
    }
  }
  // The ridge rises by more than a metre shortly before the transept.
  for (const [l, peak, r, y, pitch, d] of [[3.5, 8.9, 14.18, 21.55, 0.673, 0], [2.55, 8.75, 14.9, 22.77, 0.68, 8.35]]) {
    const roof = x => y - pitch * Math.abs(x - peak)
    const far = x => [x, d ? back(x) : 8.35]
    patch([[l, d], [peak, d], far(peak), far(l)], roof, [0, 2, 3])
    patch([[peak, d], [r, d], far(r), far(peak)], roof, [0, 1, 2])
  }
  patch([[0, 0], [3.5, 0], [3.5, 8.35], [west(8.35), 8.35]], x => 10.5 + 0.27 * x, [0, 3])
  // Steep return to a shallow roof at the south wing.
  for (const [d, y, e, h] of [[0, 13.08, 1.8, 15.58], [1.8, 15.58, 2.2, 15.91], [2.2, 15.91, 8.35, 16.44]]) {
    patch([[14.18, d], [right(d), d], [right(e), e], [14.18, e]], (_, t) => t === d ? y : h, d ? [1] : [0, 1])
  }
  const cross = (_, d) => 20.39 - 0.675 * Math.abs(d - 14.93)
  for (const [a, b] of [[8.35, 14.93], [14.93, 20.95]]) {
    patch([[west(a), a], [5.5, a], [5.5, b], [west(b), b]], cross, [0, 2, 3])
  }
  patch([[12, 8.35], [right(8.35), 8.35], [right(14.93), 14.93], [12, 14.93]], cross, [0, 1])
  patch([[12, 14.93], [right(14.93), 14.93], [23.172, 17.851], [12, 17.57]], cross, [1, 2])
  patch([[12, 17.57], [20.141, 17.69], [20.373, 20.946], [12, 20.95]], cross, [1, 2])
  patch([[14.9, 20.95], [18.128, 21.232], [18.039, 30.551], [14.9, back(14.9)]], x => 19.3 - 0.537 * x, [0, 1, 2])
  patch([[west(20.95), 20.95], [2.55, 20.95], [2.55, back(2.55)], [0.188, 30.819]], x => 10.26 + 0.35 * x, [2, 3])
  for (const [a, b] of [[24.8, 27.18], [27.18, 29.56]]) {
    patch([[west(a) - 0.45, a], [2.55, a], [2.55, b], [west(b) - 0.45, b]], (_, d) => 11.35 - 0.6 * Math.abs(d - 27.18), [0, 2, 3])
  }
}

// Look along the 87th Street wall. Its lights face out in the -x direction.
function side(f, x) {
  return {
    face: (q, ...args) => f.face(q.map(([t, y, z]) => [x - z, y, t]), ...args),
    box: (l, y, z, r, h, w, ...args) => f.box(x - w, y, l, x - z, h, r, ...args),
  }
}

function panel({ face }, l, y, r, h, z, c, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
}

// Two curves meet at the crown. Cut the inner return back to the glazing.
function arch({ face }, x, spring, r, rise, z, border, col, fill = false, n = 7) {
  for (const sign of [-1, 1]) {
    const edge = (i, a, out) => {
      const t = i / n
      return [x + sign * (r + a) * (1 - t * t), spring + (rise + a) * (1.43 * t - 0.43 * t * t), out]
    }
    for (let i = 0; i < n; i++) {
      const p = edge(i, 0, z), q = edge(i + 1, 0, z)
      face([p, q, edge(i + 1, border, z), edge(i, border, z)], col)
      if (!fill) continue
      const a = edge(i, 0, 0.058), b = edge(i + 1, 0, 0.058)
      face([a, b, [x, spring, 0.058]], pane, 9.375)
      face([a, b, q, p], deep)
      face([edge(i, border, 0), edge(i + 1, border, 0), edge(i + 1, border, z), edge(i, border, z)], stone)
    }
  }
}

function foil({ face }, x, y, radius) {
  const at = (i, bias) => {
    const a = i * Math.PI / 16, r = radius * (0.8 + 0.2 * Math.cos(4 * a)) + bias
    return [x + r * Math.cos(a), y + r * Math.sin(a), 0.148]
  }
  for (let i = 0; i < 32; i++) face([at(i, 0), at(i + 1, 0), at(i + 1, 0.07), at(i, 0.07)], stone)
}

function light(f, x, sill, spring, peak, radius, count) {
  const { box } = f, l = x - radius, r = x + radius, rise = peak - spring
  const great = count === 6, w = great ? 0.17 : 0.12, z = great ? 0.4 : 0.26
  panel(f, l, sill, r, spring, 0.058, pane, 9.375)
  arch(f, x, spring, radius, rise, z, w, pale, true, great ? 14 : 8)
  arch(f, x, spring, radius + 0.01, rise + 0.01, z + 0.03, 0.048, coping)
  box(l - w, sill, -0.04, l, spring, z, stone)
  box(r, sill, -0.04, r + w, spring, z, stone)
  box(l - w - 0.05, sill - 0.11, -0.05, r + w + 0.05, sill, z + 0.1, pale)
  const step = 2 * radius / count
  for (let y = sill + 0.65; y < spring; y += 0.73) panel(f, l, y, r, y + 0.028, 0.087, iron)
  for (let i = 0; i < count; i++) {
    const cx = l + step * (i + 0.5), h = spring - 0.26 * step
    arch(f, cx, h, step * 0.5 - 0.045, step * 0.48, 0.139, 0.085, pale, false, 4)
    if (i > 0) {
      const u = l + step * i, a = great && i % 2 === 0 ? 0.1 : 0.054
      const top = spring + (great ? i % 2 ? 0.54 : 0.8 : 0.27) * rise
      box(u - a, sill, 0.052, u + a, top, 0.145, pale)
      if (great && i % 2) arch(f, u, spring + 0.45, step - 0.07, 1.42, 0.158, 0.08, stone)
    }
  }
  if (great) {
    for (let i = 0; i < 3; i++) {
      const cx = l + step * (i * 2 + 1)
      foil(f, cx, spring + 1.15, 0.34)
      for (const t of [-1, 1]) panel(f, cx + 0.35 * t - 0.035, spring + 0.22, cx + 0.35 * t + 0.035, spring + 1.62, 0.125, stone)
    }
    foil(f, x, spring + 2.13, 0.31)
    for (const y of [sill + 1.3, sill + 1.56]) box(l, y, 0.036, r, y + 0.094, 0.185, stone)
  } else {
    foil(f, x, spring + 0.58 * rise, Math.min(0.27, 0.21 * rise))
    for (const sign of [-1, 1]) {
      const u = x + 0.48 * sign * radius
      panel(f, u - 0.033, spring, u + 0.033, spring + 0.72 * rise, 0.132, stone)
    }
  }
}

function masonry(f, l, r, h) {
  // Stagger narrow rows of projecting faces. Only the surveyed walls receive them.
  for (let i = 0; i < Math.floor(h / 0.305); i++) {
    const y = i * 0.305
    for (let x = l - (i % 2) * 0.65; x < r - 0.02; x += 1.35) {
      const a = Math.max(x, l), b = Math.min(x + 1.33, r)
      if (b <= a) continue
      const t = Math.floor(x * 6 + i * 2) % 5
      panel(f, a, y + 0.022, b, y + 0.299, 0.026, t === 0 ? 0x9b9084 : t === 2 ? 0xaba193 : 0xb3a698)
      panel(f, a, y + 0.02, b, y + 0.045, 0.031, 0x918679)
    }
  }
}

function cross({ box }, x, y, z) {
  box(x - 0.08, y - 0.06, z - 0.09, x + 0.08, y + 0.74, z + 0.09, stone)
  box(x - 0.23, y + 0.39, z - 0.082, x + 0.23, y + 0.53, z + 0.082, pale)
  for (const [u,v] of [[-0.21, 0.46], [0, 0.72], [0.21, 0.46]]) {
    box(x + u - 0.08, y + v - 0.09, z - 0.105, x + u + 0.08, y + v + 0.09, z + 0.105, stone)
  }
}

function gables(f) {
  const { face, box } = f
  for (const [cx, peak, width, pitch, depth] of [[8.9, 22, 5.38, 0.673, 0.36], [8.75, 23.15, 6.15, 0.68, -8.16]]) {
    for (const s of [-1, 1]) {
      const corner = (u, h, d) => [cx + s * u, peak - pitch * u + h, depth + d]
      const stripe = (y, h, z, c) => face([corner(0, y, z), corner(width, y, z), corner(width, h, z), corner(0, h, z)], c)
      stripe(-0.78, -0.18, 0, wall)
      stripe(-0.18, 0, 0.04, coping)
      stripe(-0.78, 0, -0.58, deep)
      face([corner(0, 0, 0.04), corner(width, 0, 0.04), corner(width, 0, -0.58), corner(0, 0, -0.58)], pale)
      face([corner(width, 0, 0.04), corner(width, -0.78, 0), corner(width, -0.78, -0.58), corner(width, 0, -0.58)], stone)
    }
    cross(f, cx, peak, depth - 0.09)
  }
  for (const x of [8.61, 9.19]) {
    box(x - 0.29, 19.34, -0.08, x + 0.29, 20.66, 0.267, pale)
    panel(f, x - 0.135, 19.42, x + 0.135, 20.5, 0.285, iron)
    arch(f, x, 20.5, 0.135, 0.2, 0.34, 0.098, pale)
  }
  for (const x of [16.17, 20.64]) {
    box(x - 1.1, 13, -1.62, x + 1.1, 14.63, -0.39, wall)
    panel(f, x - 0.92, 13.3, x + 0.92, 14.53, -0.35, pane, 9.375)
    box(x - 0.05, 13.28, -0.42, x + 0.05, 14.54, -0.33, stone)
    face([[x - 1.16, 14.63, -0.38], [x + 1.16, 14.63, -0.38], [x, 15.54, -0.38]], deep)
    for (const s of [-1, 1]) {
      const u = x + s * 1.25
      face([[u, 14.55, -0.28], [x, 15.58, -0.28], [x, 15.58, -1.94], [u, 14.55, -1.94]], slate, 5)
      face([[u, 14.55, -0.28], [x, 15.58, -0.28], [x, 15.45, -0.28], [u, 14.42, -0.28]], pale)
    }
  }
}

function portal(f) {
  const { box } = f
  const x = 20.66
  arch(f, x, 2.57, 1.09, 1.29, 0.26, 0.24, stone, true)
  arch(f, x, 2.57, 1.32, 1.51, 0.32, 0.088, pale)
  for (const s of [-1, 1]) {
    const u = x + s * 1.21
    box(u - 0.12, 0, 0, u + 0.12, 2.57, 0.26, stone)
    panel(f, x + s * 0.54 - 0.534, 0, x + s * 0.54 + 0.534, 2.58, 0.061, 0x473430)
    box(x + s * 0.14 - 0.026, 1, 0.07, x + s * 0.14 + 0.026, 1.36, 0.12, iron)
  }
  box(x - 1.17, 4.49, 0, x + 1.17, 5.73, 0.126, stone)
  for (const dx of [-0.56, 0, 0.56]) {
    panel(f, x + dx - 0.2, 4.66, x + dx + 0.2, 5.46, 0.14, iron)
    arch(f, x + dx, 5.46, 0.2, 0.2, 0.159, 0.07, pale)
  }
}

function parapet({ box }, l, r, n) {
  box(l, 9.58, -0.04, r, 9.75, 0.19, pale)
  box(l, 10.61, -0.4, r, 10.99, 0.18, wall)
  const w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const a = l + i * w + 0.14, b = a + w - 0.28
    box(a, 10.85, -0.39, b, 11.28, 0.2, stone)
    box(a - 0.06, 11.23, -0.45, b + 0.06, 11.36, 0.26, coping)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box } = f
  shell(f)
  const aisle = side(f, -0.005), clerestory = side(f, 3.5)
  masonry(f, 0, 3.5, 10.65)
  masonry(f, 3.5, 14.18, 17.9)
  masonry(f, 14.18, 22.9, 13)
  masonry(aisle, -8.35, 0, 10.6)
  gables(f)
  light(f, 8.9, 8.74, 14.48, 17.46, 2.46, 6)
  light(f, 1.94, 4.89, 7.52, 8.93, 0.97, 3)
  light(f, 16, 3.25, 9.06, 10.56, 1.16, 3)
  for (const x of [-6.1, -2.25]) {
    light(aisle, x, 4.46, 7.43, 8.72, 0.74, 2)
    light(clerestory, x, 11.28, 14.52, 15.88, 0.86, 2)
  }
  portal(f)
  parapet(aisle, -8.35, 0, 4)
  parapet(f, 0, 3.5, 2)
  box(3.39, -0.28, -0.1, 3.56, 18.22, 0.335, iron)
  box(14.18, 12.46, -0.32, 22.9, 12.99, 0.103, stone)
  box(14.18, 12.95, -0.4, 22.9, 13.1, 0.18, pale)
  for (const [y,h,z,c] of [[1.89, 2.08, 0.24, pale], [2.08, 2.32, 0.17, stone], [2.32, 2.41, 0.27, coping]]) {
    box(0, y, -0.07, 19.31, h, z, c)
    aisle.box(-8.35, y, -0.18, 0, h, z, c)
  }
  for (const y of [0.24, 1.13]) box(0, y, 0.59, 19, y + 0.056, 0.67, iron)
  for (let i = 0; i <= 100; i++) {
    const x = 0.19 * i
    box(x - 0.018, -0.21, 0.614, x + 0.018, i % 5 ? 1.25 : 1.36, 0.648, iron)
  }
}
