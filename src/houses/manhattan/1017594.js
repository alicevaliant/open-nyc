import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xc4bbaa, trim = 0xded5c6, seam = 0x958976, shade = 0x786f68
const bronze = 0x3b3533, iron = 0x272c31, pane = 0x69909e

export function draw(batch, spec) {
  const [a, b, c, d] = spec.ring
  const { box, face, length: w } = rowFrame(batch, a, b, -0.68)
  const dx = b[0] - a[0], dz = b[1] - a[1], unit = TILE / 4096 / Math.hypot(dx, dz)
  const rear = ([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) * unit,
    ((z - a[1]) * dx - (x - a[0]) * dz) * unit]
  const plan = [[0, 0], [w, 0], rear(c), rear(d)]
  const roof = 17.48
  face(plan.map(([x, z]) => [x, roof, z]), 0x827f78, 5)
  for (let i = 1; i < 4; i++) {
    const edge = (y) => [plan[i], plan[(i + 1) % 4]].map(([x, z]) => [x, y, z])
    face([...edge(-0.5), ...edge(roof).reverse()], 0xa89380, 0, 0.84)
  }
  // Two higher groups in the scan; the equipment itself is unresolved.
  box(0.33, roof, -8, 2.81, 21.75, -5.3, 0x8c8376)
  box(6.8, roof, -13.02, 9.85, 21.61, -10.72, 0x948d81)
  box(0, roof, -0.38, w, 19.11, 0, stone)
  box(-0.03, 19.11, -0.41, w + 0.03, 19.18, 0.045, shade)

  function panel(l, low, r, high, z, color, kind = 0) {
    face([[l, low, z], [r, low, z], [r, high, z], [l, high, z]], color, kind)
  }
  function arc(x, y, z, radius, startWidth, color, full = false) {
    const p = (i, r) => [x + Math.cos(i * Math.PI / 16) * r, y + Math.sin(i * Math.PI / 16) * r, z]
    for (let i = 0; i < (full ? 32 : 16); i++) {
      const points = [p(i, radius), p(i + 1, radius), p(i + 1, startWidth)]
      if (startWidth) points.push(p(i, startWidth))
      face(points, color)
    }
  }
  function disc(x, y, z, r) {
    arc(x, y, z, r, r - 0.052, seam, true)
    arc(x, y, z + 0.014, r - 0.031, 0, trim, true)
    arc(x, y, z + 0.022, r - 0.067, 0, stone, true)
  }
  function rail(l, r, low, high, z, bars) {
    for (const y of [low, high]) box(l, y, z - 0.026, r, y + 0.044, z + 0.026, iron)
    for (let i = 0; i <= bars; i++) {
      const x = l + (r - l) * i / bars
      box(x - 0.014, low, z - 0.015, x + 0.014, high + 0.097, z + 0.015, iron)
    }
  }
  function sash(l, r, low, high, door, guard) {
    const mid = door ? 2.33 : low + (high - low) * 0.44
    panel(l, low, r, high, -0.265, bronze)
    for (const [y, h] of [[low + 0.085, mid - 0.036], [mid + 0.035, high - 0.085]]) {
      panel(l + 0.075, y, r - 0.075, h, -0.243, door ? 0x34444b : pane, 9.375)
    }
    for (const x of [l, r - 0.06]) box(x, low, -0.25, x + 0.06, high, -0.18, bronze)
    box(l, mid - 0.04, -0.25, r, mid + 0.04, -0.17, bronze)
    if (door) {
      const x = (l + r) / 2
      box(x - 0.034, low, -0.25, x + 0.034, mid, -0.17, bronze)
      for (const u of [x - 0.1, x + 0.1]) box(u, 0.82, -0.21, u + 0.034, 1.29, -0.125, 0xbea477)
    }
    if (guard) {
      box(l - 0.051, low - 0.086, -0.29, r + 0.051, low, 0.16, iron)
      rail(l - 0.02, r + 0.02, low + 0.16, low + 0.76, 0.115, 12)
      arc((l + r) / 2, low + 0.43, 0.134, 0.23, 0.202, iron, true)
      arc((l + r) / 2, low + 0.43, 0.139, 0.066, 0, iron, true)
    }
  }
  // The middle four lights share the sill courses; only the lowest tier has blind arches.
  const middle = [4.39, 6.59, 8.81, 11.01]
  const centers = [1.7, ...middle, 13.71]
  let last = -0.5
  for (const [y, h] of [[-0.12, 2.94], [4.25, 6.97], [8.31, 10.14], [11.46, 13.31], [14.69, 16.55]]) {
    const base = y < 0, arched = y === 4.25
    box(0, last, -0.31, w, y, 0, stone)
    let left = 0
    for (const x of base ? middle : centers) {
      const inner = middle.includes(x), guard = arched && inner
      const half = base ? 0.737 : 0.685, l = x - half, r = x + half
      const low = arched && !inner ? 4.94 : y
      box(left, y, -0.31, l, h, 0, stone)
      if (low !== y) box(l, y, -0.31, r, low, 0, stone)
      sash(l, r, low, h, base && (x === 6.59 || x === 8.81), guard)
      if (guard) {
        arc(x, h, 0.024, 0.703, 0, 0xaca18f)
        arc(x, h, 0.042, 0.751, 0.682, shade)
        arc(x, h, 0.072, 0.83, 0.743, trim)
        disc(x, h + 0.31, 0.086, 0.282)
      }
      left = r
    }
    box(left, y, -0.31, w, h, 0, stone)
    last = h
  }
  box(0, last, -0.31, w, roof, 0, stone)
  for (const x of middle) disc(x, 18.09, 0.02, 0.328)
  for (const x of [3.27, 12.08]) box(x, 4.18, -0.01, x + 0.057, 17.33, 0.028, seam)
  for (const y of [8.31, 11.46, 14.69, 17.33]) {
    box(3.28, y - 0.19, -0.04, 12.12, y - 0.11, 0.089, shade)
    box(3.28, y - 0.11, -0.04, 12.12, y, 0.141, trim)
  }
  for (const y of [0.51, 1.14, 1.77, 2.4, 3, 3.43, 3.81]) {
    for (const [l, r] of y < 3 ? [[3, 3.6], [5.14, 5.84], [7.34, 8.07], [9.56, 10.27], [11.76, 12.4]] : [[3, 12.4]]) {
      panel(l, y, r, y + 0.029, 0.012, shade)
    }
  }
  box(3, 3.82, -0.02, 12.4, 4.18, 0.137, shade)
  for (let x = 3.18; x < 12.2; x += 0.125) box(x, 3.94, 0.12, x + 0.074, 4.11, 0.21, trim)
  box(3, 4.06, -0.02, 12.4, 4.22, 0.28, trim)

  // Feature 160126350 already supplies both forward side blocks.
  for (const [l, r] of [[3.29, 5.85], [7.42, 12.01]]) {
    box(l, -0.5, 2.12, r, 1.02, 2.37, stone)
    box(l, 1.02, 2.09, r, 1.12, 2.42, trim)
    rail(l, r, 1.21, 1.81, 2.26, Math.round((r - l) / 0.133))
  }
  for (const x of [5.85, 7.42]) box(x - 0.063, 0, 2.19, x + 0.063, 2.22, 2.36, iron)
}
