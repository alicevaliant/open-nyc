import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { turned } from '../../kit/profiles.js'
import { sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

// 336 Third Street: x runs NE along the long wall. Leave the lower wing and
// both chimney polygons in the tile, including their original heights.
const mortar = 0xc5b9a9, timber = 0x544740, ash = 0x7c7369, ivory = 0xe1dac8
const stone = [0x86776c, 0x907e72, 0xaa9889, 0x776e68, 0x988575, 0x756159, 0xaa897c]
const red = 0x9d5244, roof = 0xab584b, edge = 0x82473f
const bays = [2.02, 5.4, 8.88]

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
  // A shallow circular segment, not a half-ellipse. The light bed turns
  // under the brick and closes against the straight timber head.
  const point = (a, r, z) => [x + r * Math.sin(a), y - 2 + r * Math.cos(a), z]
  const rate = 0.0335
  const span = 9.5 * rate
  const section = a => {
    const lip = point(a, 2.15, 0.05)
    return [[lip[0], y + 0.025, 0.05], lip, point(a, 2.15, 0.082), point(a, 2.38, 0.082), point(a, 2.38, 0)]
  }
  let left = section(-span)
  for (let i = 1; i <= 8; i++) {
    const right = section(span * (i / 4 - 1))
    for (const [j, color] of [ivory, timber, mortar, ash].entries()) {
      f.face([left[j], right[j], right[j + 1], left[j + 1]], color)
    }
    left = right
  }
  // Alternating single and paired brick faces, clearest over the entry.
  for (let i = -9; i <= 9; i++) {
    const a = (i - 0.34) * rate, b = (i + 0.34) * rate
    const brick = (lo, hi) => f.face([
      point(a, lo, 0.09), point(b, lo, 0.09), point(b, hi, 0.09), point(a, hi, 0.09),
    ], i % 3 ? 0x623d34 : 0x78473b)
    if (i % 2) brick(2.16, 2.37)
    else {
      brick(2.16, 2.25)
      brick(2.28, 2.37)
    }
  }
}

// The middle bay has two rows of lights above the upper meeting rail,
// three above the lower one. Step the two frames past each other.
function sash(f, x, b, t, upper) {
  const meet = upper ? 4.27 : 1.19
  const z = upper ? -0.162 : -0.202
  const l = x - 0.55, r = x + 0.55
  for (const [bottom, top, glass, rows] of [
    [b, meet, z, 2],
    [meet, t, z + 0.04, upper ? 2 : 3],
  ]) {
    panel(f, l, bottom, r, top, glass, 0x49535a, 9.375)
    sashFrame(f, l, bottom, r, top, { stiles: [0.04, glass - 0.005, glass + 0.052, ivory] })
    const y = bottom === meet ? meet + 0.03 : b + 0.09
    const h = top === meet ? meet - 0.03 : t - 0.1
    bars(f, { x: l + 0.04, span: 1.02, count: 3, divisions: 4, first: 1 }, [
      [0.018, y, h, glass - 0.002, glass + 0.026, ivory],
    ])
    for (let j = 1; j < rows; j++) {
      const m = y + (h - y) * j / rows
      f.box(l + 0.035, m - 0.018, glass - 0.004, r - 0.035, m + 0.018, glass + 0.032, ivory)
    }
  }
  f.box(l, b, z - 0.003, r, b + 0.09, z + 0.06, ivory)
  f.box(l, t - 0.1, z + 0.034, r, t, z + 0.10, ivory)
  f.box(l, meet - 0.03, z - 0.006, r, meet + 0.03, z + 0.11, ivory)
}

function shutters(f, x, b, t, upper) {
  const frame = upper ? ash : ivory
  const rail = b + (upper ? 0.34 : 0.49)
  for (const side of [-1, 1]) {
    const a = x + side * 0.91
    f.box(a - 0.28, b, 0.023, a + 0.28, t, 0.112, upper ? 0x948b7e : 0xcbbba5)
    sashFrame(f, a - 0.28, b, a + 0.28, t, {
      stiles: [0.13, 0.104, 0.151, frame],
      rails: [0.105, 0.103, 0.15, frame], at: [b, rail - 0.052, t - 0.105], inset: 0.13,
    })
    const plate = a + side * 0.207
    f.box(plate - 0.053, rail - 0.046, 0.143, plate + 0.053, rail + 0.046, 0.172, 0x3c3634)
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
    // Pale return at the left of the shadow slot and narrow leading edge on the red leaf.
    f.box(l + 0.035, b, -0.205, l + 0.22, t, -0.143, ivory)
    f.box(x + 0.04, b, -0.16, r - 0.035, t, -0.09, 0x71392e)
    f.box(x + 0.04, b, -0.096, x + 0.095, t, -0.05, 0xd4b584)
    for (const [bottom, top] of [[0.14, 1.51], [1.57, 1.7], [1.76, 1.89], [1.95, 2.19]]) {
      f.box(x + 0.145, bottom, -0.1, r - 0.095, top, -0.07, red)
    }
    f.box(l - 0.13, -1.14, -0.24, r + 0.13, 0.045, 0.34, ash)
    return
  }
  sash(f, x, b, t, upper)
  shutters(f, x, b, t, upper)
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
  // Red leader under the left eave; its foot disappears behind vegetation.
  turned(f, 0.09, 0.137, { profile: [[-1.14, 0.061], [5.42, 0.061]], color: edge, segments: 8 })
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
