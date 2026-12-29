import { rowFrame } from './row-frame.js'

// 117th Street faces the two towers. The same map feature also extends to
// 118th Street; retain the lower wing and link rather than extending the nave.
function body(f, { planes, rear, link, wing }) {
  const { face, box, length: w } = f
  box(-5.62, -0.4, -61.97, 32.05, rear, -48.96, wall)
  box(6.71, -0.4, -49.16, 19.59, link, -44.9, wall)
  box(-5.73, -0.4, -45.2, 0.07, wing, -33.02, wall)
  const [[a, b], [c, d]] = planes
  const ridge = (c - a) / (b - d)
  for (const [l, r, intercept, slope] of [[0, ridge, a, b], [ridge, w, c, d]]) {
    const p = (x, z) => [x, intercept + slope * x, z]
    const back = -44.96, front = -0.42
    face([p(l, front), p(r, front), p(r, back), p(l, back)], slate, 5, l ? 1 : 0.83)
    face([[l, -0.4, back], [r, -0.4, back], p(r, back), p(l, back)], wall, 0, 0.86)
    const x = l ? w : 0
    face([[x, -0.4, back], [x, -0.4, front], p(x, front), p(x, back)], wall, 0, 0.89)
    face([[l, -0.4, front], [r, -0.4, front], p(r, front), p(l, front)], wall)
  }
}

const wall = 0xb7a690, belt = 0xc8baaa, stone = 0xd8cbb9, shade = 0x877664
const dark = 0x322e2a, wood = 0x5a3e30, pane = 0x425261, copper = 0x6b9987, slate = 0x494d50

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// A round head with a recessed face, stone archivolt and a dark return.
function arch({ face }, x, y, r, z, t, depth, inside, rim, kind = 0, full = false) {
  const p = (i, radius, out) => [x + Math.cos(i * Math.PI / 12) * radius,
    y + Math.sin(i * Math.PI / 12) * radius, z + out]
  for (let j = 0; j < (full ? 24 : 12); j++) {
    if (inside) face([[x, y, z], p(j, r, 0), p(j + 1, r, 0)], inside, kind)
    face([p(j, r, 0), p(j + 1, r, 0), p(j + 1, r, depth), p(j, r, depth)], shade)
    face([p(j, r, depth), p(j, r + t, depth), p(j + 1, r + t, depth), p(j + 1, r, depth)], rim)
    face([p(j, r + t, depth), p(j + 1, r + t, depth), p(j + 1, r + t, -0.02), p(j, r + t, -0.02)], belt)
  }
}

function shaft({ box }, x, y, h, z, w) {
  box(x - w, y, z, x + w, h, z + 2 * w, belt)
  for (const t of [y, h - 0.17]) box(x - 1.6 * w, t, z - 0.03, x + 1.6 * w, t + 0.17, z + 2.55 * w, stone)
  box(x - w * 2, h - 0.07, z - 0.07, x + w * 2, h + 0.07, z + 3 * w, shade)
}

function windowBank(f, x, n, z) {
  const r = n === 3 ? 2.65 : 1.62, y = n === 3 ? 14.43 : 14.89
  arch(f, x, y, r, z, 0.16, 0.29, dark, stone)
  arch(f, x, y, r + 0.24, z - 0.01, 0.19, 0.21, null, belt)
  arch(f, x, y, r + 0.72, z - 0.04, 0.14, 0.15, null, shade)
  panel(f, x - r, 8.3, x + r, y, z, dark)
  f.box(x - r - 0.2, 8.13, z - 0.05, x + r + 0.2, 8.34, z + 0.35, stone)
  const step = 2 * r / n
  for (let i = 0; i <= n; i++) {
    const at = x - r + i * step, mid = at + step / 2
    shaft(f, at, 8.34, y, z + 0.07, 0.091)
    if (i === n) break
    const rad = step / 2 - 0.105
    panel(f, mid - rad, 8.36, mid + rad, y, z + 0.04, pane, 9.375)
    arch(f, mid, y, rad, z + 0.04, 0.09, 0.12, pane, belt, 9.375)
    for (let v = 9.7; v < y; v += 1.34) panel(f, mid - rad, v, mid + rad, v + 0.055, z + 0.08, dark)
  }
  arch(f, x, y + (n === 3 ? 1.42 : 0.82), n === 3 ? 1 : 0.61, z + 0.12, 0.1, 0.08, pane, belt, 9.375, true)
  if (n === 3) for (const dx of [-1.71, 1.71]) arch(f, x + dx, y + 1.1, 0.44, z + 0.11, 0.09, 0.09, pane, stone, 9.375, true)
}

function portal(f, x, z, main) {
  const { box, face } = f, r = main ? 1.56 : 0.99, y = main ? 4.64 : 4.54
  const w = r + (main ? 1.41 : 0.84), top = main ? 9.6 : 7.42
  const depth = main ? 1.06 : 0.67
  const point = (dx, h, d = depth) => [x + dx, h, z + d]
  panel(f, x - r, 1, x + r, y, z, dark)
  for (const dir of [-1, 1]) {
    const dx = x + dir * r / 2
    panel(f, dx - r * 0.48, 1.18, dx + r * 0.48, 4.01, z + 0.02, wood)
    for (const a of [1.37, 2.72]) panel(f, dx - r * 0.38, a, dx + r * 0.38, a + 1.1, z + 0.05, 0x49342b)
    box(x + dir * 0.16 - 0.04, 2.22, z + 0.07, x + dir * 0.16 + 0.04, 2.78, z + 0.17, 0xb59261)
    box(dx - r * 0.51, 4.02, z, dx + r * 0.51, 4.19, z + 0.11, belt)
  }
  const steps = main ? 4 : 3
  for (let n = 0; n < steps; n++) {
    const b = r + n * 0.24, t = z + 0.18 * n
    arch(f, x, y, b, t, 0.24, 0.2, n ? null : dark, n % 2 ? belt : stone)
    for (const dir of [-1, 1]) shaft(f, x + (b + 0.12) * dir, 1.07, y, t, 0.12)
  }
  for (const s of [-1, 1]) {
    const X = x + w * s
    face([point(0, y + r + (main ? 1 : 0.77), depth - 0.17), point(s * w, y, depth - 0.17), point(s * w, y + 1.4, depth - 0.17), point(0, top, depth - 0.17)], belt)
    face([point(0, top), point(s * w, y + 1.4), point(s * w, y + 1.69), point(0, top + 0.29)], stone)
    face([point(0, top + 0.29), point(s * w, y + 1.69), point(s * w, y + 1.69, -0.21), point(0, top + 0.29, -0.21)], shade)
    box(X - 0.28, 1, z - 0.1, X + 0.28, y + 1.46, z + depth, belt)
    box(X - 0.37, y + 1.35, z - 0.1, X + 0.37, y + 1.69, z + depth + 0.13, stone)
    finial(f, X, y + 1.69, z + depth - 0.27, 0.34, 1.14)
  }
}

function finial({ face }, x, y, z, r, h) {
  const p = i => [x + r * Math.cos(i * Math.PI / 4), y, z + r * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) face([p(i), p(i + 1), [x, y + h, z]], belt, 0, 0.88 + 0.17 * Math.sin(i))
}

function cross({ box }, x, y, z) {
  box(x - 0.14, y, z - 0.11, x + 0.14, y + 1.65, z + 0.11, shade)
  box(x - 0.46, y + 0.91, z - 0.13, x + 0.46, y + 1.21, z + 0.13, shade)
}

function tower(f, x) {
  const { face, box } = f
  box(x - 3.27, -0.4, -6.48, x + 3.27, 19.26, -0.11, wall)
  box(x - 3.05, 19.28, -6.19, x + 3.05, 25.72, -0.39, wall)
  for (const [y, h, out, c] of [[7.33, 7.54, 0.16, shade], [7.54, 7.88, 0.28, belt],
    [18.87, 19.14, 0.19, shade], [19.14, 19.51, 0.31, stone], [25.32, 25.63, 0, belt], [25.63, 25.89, 0.11, shade]]) {
    const r = y > 24 ? 3.23 : 3.33
    box(x - r, y, -6.63, x + r, h, out, c)
  }
  for (const s of [-1, 1]) {
    const X = x + s * 2.69
    box(X - 0.39, 1.01, -0.2, X + 0.39, 14.88, 0.17, belt)
    for (const z of [-5.92, -0.57]) {
      box(X - 0.44, 19.54, z - 0.44, X + 0.44, 26.45, z + 0.44, belt)
      box(X - 0.56, 26.34, z - 0.56, X + 0.56, 26.58, z + 0.56, stone)
      finial(f, X, 26.58, z, 0.68, 2.39)
    }
    const l = x + s * 0.8
    panel(f, l - 0.62, 20.32, l + 0.62, 23.16, -0.32, dark)
    arch(f, l, 23.16, 0.62, -0.32, 0.15, 0.14, dark, stone)
    for (let h = 20.38; h < 23.42; h += 0.27) panel(f, l - 0.57, h, l + 0.57, h + 0.093, -0.18, slate)
  }
  arch(f, x, 23.02, 1.6, -0.35, 0.17, 0.18, null, belt)
  const p = i => [x + Math.cos(i * Math.PI / 4) * 3.31, 25.86, -3.2 + Math.sin(i * Math.PI / 4) * 3.31]
  for (let i = 0; i < 8; i++) face([p(i), p(i + 1), [x, 34.26, -3.2]], copper, 5, 0.89 + 0.19 * Math.cos(i))
  cross(f, x, 34.12, -3.2)
  windowBank(f, x, 2, -0.04)
  portal(f, x, 0.03, false)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[5], -0.68)
  const { box, face, length: w } = f, mid = w / 2
  body(f, fit)
  box(6.48, 0, -1.15, w - 6.48, 19.45, -0.34, wall)
  for (const s of [-1, 1]) {
    const end = mid + s * 6.63
    face([[mid, 19.45, -0.34], [end, 19.45, -0.34], [mid, 24.86, -0.34]], wall)
    face([[end, 19.45, -1.16], [mid, 24.86, -1.16], [mid, 21.5, -1.16], [end, 18.32, -1.16]], wall)
    face([[mid, 24.86, -0.34], [end, 19.45, -0.34], [end, 20.02, -0.06], [mid, 25.43, -0.06]], belt)
    face([[mid, 25.43, -0.06], [end, 20.02, -0.06], [end, 19.45, -1.16], [mid, 24.86, -1.16]], shade)
    tower(f, mid + s * (mid - 3.27))
    const x = mid + 5.19 * s
    panel(f, x - 0.92, 1, x + 0.92, 4.42, -0.24, dark)
    arch(f, x, 4.42, 0.92, -0.24, 0.21, 0.34, dark, belt)
    for (const side of [-1, 1]) shaft(f, x + 1.03 * side, 1.13, 4.42, -0.2, 0.13)
    panel(f, x - 0.54, 9.5, x + 0.54, 11.33, -0.25, shade)
    arch(f, x, 11.33, 0.54, -0.25, 0.17, 0.23, shade, stone)
    box(x - 0.56, 9.34, -0.27, x + 0.56, 9.56, 0.21, belt)
    box(x - 0.22, 9.56, -0.22, x + 0.22, 10.89, 0.05, stone)
    box(x - 0.15, 10.89, -0.17, x + 0.15, 11.24, 0.02, belt)
  }
  // The near belfry flank is visible to the left of the main elevation.
  const side = rowFrame(batch, ring[17], ring[0], -0.68)
  windowBank(side, side.length - 3.24, 2, 0.07)
  cross(f, mid, 25.32, -0.53)
  for (const y of [7.45, 14.48]) box(6.48, y, -0.52, w - 6.48, y + 0.21, -0.32, belt)
  windowBank(f, mid, 3, -0.27)
  portal(f, mid, -0.29, true)
  for (let i = 0; i < 8; i++) box(0, -0.32, -0.5, w, (i + 1) * 0.151, 2.56 - 0.22 * i, belt)
}
