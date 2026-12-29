import { rowFrame } from './row-frame.js'

// 336 Third Street: x runs NE along the long wall. Leave the lower wing and
// both chimney polygons in the tile, including their original heights.
const mortar = 0xc5b9a9, timber = 0x544740, ash = 0x7c7369, ivory = 0xe1dac8
const stone = [0x86776c, 0x907e72, 0xaa9889, 0x776e68, 0x988575, 0x756159, 0xaa897c]
const red = 0x9d5244, roof = 0xab584b, edge = 0x82473f
const bays = [2.02, 5.4, 8.88]

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Broken courses suggest the rubble's scale and color, not individual stones.
function wall(f, l, b, r, t) {
  panel(f, l, b, r, t, 0, mortar)
  const rows = Math.round((t - b) / 0.205)
  const h = (t - b) / rows
  for (let j = 0; j < rows; j++) {
    const n = Math.round((r - l) / 0.33 + 0.6 * Math.cos(j * 4))
    const w = (r - l) / n
    const seam = (i) => l + w * (i + (i && i < n ? 0.21 * Math.sin(j * 4 + i * 0.86) : 0))
    for (let i = 0; i < n; i++) {
      const x = seam(i) + 0.009, X = seam(i + 1) - 0.009
      const y = b + h * j + 0.01, Y = y + h - 0.02
      const k = (i * 17 + j * 5 + i * j * 3) % 13
      const z = 0.017 + (k % 4) * 0.005
      const a = [x, y + 0.045, z], c = [X - 0.045, y, z], d = [X, Y - 0.06, z], e = [x + 0.05, Y, z]
      const color = stone[k % stone.length]
      f.face([a, c, d, e], color)
      f.face([a, [x + 0.046, y, z], c], color)
      f.face([d, [X - 0.034, Y, z], e], color)
    }
  }
}

function arch(f, x, y) {
  // Shallow segment of radial brick above a horizontal lintel.
  const point = (angle, r) => [x + r * Math.sin(angle), y - 2 + r * Math.cos(angle), 0.059]
  for (let i = -7; i <= 7; i++) {
    const a = (i - 0.425) * 0.038, b = (i + 0.425) * 0.038
    f.face([point(a, 2.16), point(b, 2.16), point(b, 2.37), point(a, 2.37)], i % 3 ? 0x78473b : red)
  }
}

function opening(f, x, b, t, upper, door) {
  const l = x - 0.59, r = x + 0.59
  const trim = upper ? ash : ivory
  for (const a of [l, r]) {
    f.box(a - 0.045, b, -0.21, a + 0.045, t, 0.07, ivory)
  }
  f.box(l - 0.075, t - 0.045, -0.215, r + 0.075, t + 0.035, 0.08, trim)
  f.box(l - 0.08, b - 0.05, -0.215, r + 0.08, b + 0.035, 0.13, trim)
  if (!upper) arch(f, x, t)
  if (door) {
    panel(f, l, b, r, t, -0.2, 0x2b2524)
    f.box(x + 0.04, b, -0.16, r - 0.035, t, -0.09, 0x834637)
    for (let i = 0; i < 3; i++) f.box(x + 0.1, 0.18 + i * 0.7, -0.1, r - 0.1, 0.73 + i * 0.7, -0.07, red)
    f.box(l - 0.13, -1.14, -0.24, r + 0.13, 0.045, 0.34, ash)
    return
  }
  panel(f, l, b, r, t, -0.162, 0x49535a, 9.375)
  for (let i = 1; i < 4; i++) {
    const m = l + (r - l) * i / 4
    f.box(m - 0.016, b, -0.17, m + 0.016, t, -0.124, ivory)
  }
  const rows = upper ? 4 : 5
  for (let j = 1; j < rows; j++) {
    const y = b + (t - b) * j / rows
    f.box(l, y - 0.017, -0.16, r, y + 0.017, j === 2 ? -0.072 : -0.115, ivory)
  }
  for (const s of [-1, 1]) {
    const a = x + s * 0.91
    f.box(a - 0.257, b, 0.026, a + 0.257, t, 0.103, trim)
    for (let j = -1; j <= 1; j++) {
      const p = a + 0.167 * j
      f.box(p - 0.078, b + 0.06, 0.1, p + 0.078, t - 0.06, 0.112, upper ? 0x948b7e : 0xcbbba5)
    }
    for (const y of [b + 0.16, t - 0.16]) f.box(a - 0.218, y, 0.105, a + 0.218, y + 0.047, 0.126, upper ? timber : ivory)
  }
}

function shell(f) {
  const { length: w, face, box } = f
  const p = (x, y, d) => [x - 0.015 * d, y, -d]
  for (const x of [0, w]) {
    const a = p(x, 5.99, 0), b = p(x, 5.24, 6.908)
    face([p(x, -1.14, 0), p(x, -1.14, 6.908), b, a], stone[1])
    face([a, b, p(x, 9.03, 3.13)], stone[1])
  }
  panel(f, -0.104, -1.14, w - 0.104, 5.24, -6.908, stone[4])
  panel(f, 0, -1.14, w, -0.03, 0, ash)
  panel(f, 0, 5.51, w, 6.01, 0, timber)
  for (const [d, h] of [[-0.43, 5.61], [7.08, 5.1]]) {
    const line = (x, y, offset) => p(x, y + offset, y === h ? d : 3.13)
    const slope = (l, r, offset, color) => face([
      line(l, h, offset), line(r, h, offset), line(r, 9.05, offset), line(l, 9.05, offset),
    ], color, 0)
    slope(-0.12, w + 0.12, 0, roof)
    for (let i = 0; i <= 20; i++) {
      const x = w * i / 20
      slope(x - 0.019, x + 0.019, 0.042, 0xd48873)
      face([line(x, h, -0.01), line(x, h, 0.042), line(x, 9.05, 0.042), line(x, 9.05, -0.01)], edge)
    }
    box(-0.12 - 0.015 * d, h - 0.14, -d - 0.07, w + 0.12 - 0.015 * d, h + 0.015, -d + 0.06, edge)
  }
  box(-0.17, 8.98, -3.21, w + 0.07, 9.11, -3.05, red)
  box(-0.1, 5.37, -0.01, w + 0.1, 5.48, 0.43, timber)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.9)
  shell(f)
  for (const upper of [false, true]) {
    const start = upper ? 3 : -0.03, end = upper ? 5.51 : 3
    const t = upper ? 4.94 : 2.26
    let left = 0
    for (const x of bays) {
      const door = !upper && x === bays[0]
      const b = upper ? 3.56 : door ? start : 0.56
      wall(f, left, start, x - 0.59, end)
      if (!door) wall(f, x - 0.59, start, x + 0.59, b)
      wall(f, x - 0.59, t, x + 0.59, end)
      opening(f, x, b, t, upper, door)
      left = x + 0.59
    }
    wall(f, left, start, f.length, end)
  }
}
