import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { roundel } from '../../kit/roundels.js'
import { traceryBar } from '../../kit/rake.js'
import { lettering } from '../../lettering.js'

const stone = 0xc7b59b, cream = 0xf2dbaf, sand = 0xcbac85, bronze = 0x554837
const iron = 0x283238, brick = 0x764d41, slate = 0x656569
const front = 0.48, center = 3.515, spring = 4.53

function roof({ face, length: w }) {
  // The long walls drift 52 cm right by the rear seam.
  const main = (x, d) => 11.556 - 0.01391 * x - 0.03072 * d
  const rear = (x, d) => 11.127 - 0.218 * x + 0.05071 * d
  const left = d => 0.524775 * d / 36.675975
  const point = (d, t, height) => [left(d) + t, height(left(d) + t, d), -d]
  const wall = (p, q, color = brick) => face([p, q, [q[0], -0.46, q[2]], [p[0], -0.46, p[2]]], color, 0, 0.81)
  for (const [a, b, slope] of [[0, 33, main], [33, 36.675975, rear]]) {
    const A = point(a, 0, slope), B = point(a, w, slope), C = point(b, w, slope), D = point(b, 0, slope)
    face([A, B, C, D], slate, 5)
    wall(A, D)
    wall(B, C)
    if (b > 33) {
      wall(C, D)
      face([A, B, point(a, w, main), point(a, 0, main)], brick)
    }
  }
  // Right-hand cover: rising wedge to a short level platform.
  const edge = (d, y) => [[4.52, y, -d], [left(d) + w - 0.09, y, -d]]
  const rows = [edge(0.4, 11.41), edge(4.6, 13.6), edge(7.19, 13.6)]
  const foot = ([x,,z]) => [x, 11.03, z]
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = rows[i - 1], [d, c] = rows[i]
    face([a, b, c, d], slate, 5, i === 1 ? 0.88 : 1)
    for (const [p, q] of [[a, d], [b, c], ...(i === 2 ? [[d, c]] : [])]) {
      face([p, q, foot(q), foot(p)], 0x765c50)
    }
  }
}

function headLight(f, x, y, z) {
  roundel(f, { x, y, segments: 12 }, ({ disc, band }) => {
    disc(0.14, z + 0.01, 0xc1d2d4, 9.375)
    band(0.14, z + 0.01, 0.16, z + 0.04, iron)
    band(0.16, z + 0.04, 0.16, z, iron)
  })
  const tip = i => [x + 0.128 * Math.sin(i * Math.PI / 3), y + 0.128 * Math.cos(i * Math.PI / 3)]
  for (let i = 0; i < 6; i++) {
    traceryBar(f, tip(i), tip(i + 2), 0.021, z + 0.02 + (i % 2) * 0.004, iron, { back: z + 0.01, shade: iron })
  }
}

function punched(f, x, y, width, top, door) {
  const { box } = f, l = x - width / 2, r = x + width / 2, z = door ? 0.13 : 0.28
  rectReveal(f, l, y, r, top, { from: front, to: z, color: bronze, light: 0.82 })
  panel(f, l, y, r, top, z, door ? 0x433936 : 0x7a9fad, door ? 0 : 9.375)
  if (door) {
    panel(f, l + 0.09, 0.44, r - 0.09, 1.9, z + 0.02, iron)
    for (let t = l + 0.14; t < r; t += 0.14) box(t, 0.31, z, t + 0.024, 2, z + 0.06, bronze)
    return
  }
  // The upper slits have a single tall head light over a two-by-four grid.
  const rail = y > 7 ? 8.88 : top
  if (rail < top) {
    box(l, rail, z, r, rail + 0.065, z + 0.075, iron)
    headLight(f, x, 9.32, z)
  }
  box(x - 0.017, y, z, x + 0.017, rail, z + 0.05, iron)
  const at = rail < top ? [7.99, 8.29, 8.58] : [1, 2, 3].map(i => y + (top - y) * i / 4 - 0.02)
  sashFrame(f, l, y, r, rail, { rails: [0.04, z, z + 0.043, iron], at })
  box(l - 0.04, y - 0.06, z, r + 0.04, y, front + 0.026, sand)
}

// Cut the wall into separate runs either side of the portal and above its crown.
function ashlar(f) {
  const { box, length: w } = f
  function wall(l, y, r, h) {
    panel(f, l, y, r, h, front, stone)
    const colors = [0xb3a68f, 0xd2c1aa, 0xbda88f, 0xcab9a5, 0xc3ad90]
    for (let i = 0; i < Math.floor((h - y) / 0.24); i++) {
      const a = y + i * 0.24
      for (let j = 0; ; j++) {
        const t = l + j * 0.52 + (i % 2 ? 0.19 : 0.03)
        if (t + 0.49 > r) break
        panel(f, t, a + 0.013, t + 0.49, a + 0.23, front + 0.008, colors[(i * 7 + j + i * j) % 5])
      }
    }
  }
  for (const [l, r, door, sash, width] of [[0, 1.68, 1, 0.84, 0.92], [5.35, w, 6.21, 6.19, 1.1]]) {
    wall(l, -0.46, r, 0.14)
    wall(l, 0.14, door - width / 2, 2.38)
    wall(door + width / 2, 0.14, r, 2.38)
    punched(f, door, 0.14, width, 2.38, true)
    wall(l, 2.38, r, 3.61)
    wall(l, 3.61, sash - 0.28, 5)
    wall(sash + 0.28, 3.61, r, 5)
    punched(f, sash, 3.61, 0.56, 5)
    wall(l, 5, r, 6.71)
  }
  wall(0, 6.71, w, 7.765)
  let end = 0
  for (const x of [2.7, 3.53, 4.36]) {
    wall(end, 7.765, x - 0.24, 9.67)
    punched(f, x, 7.765, 0.48, 9.67)
    end = x + 0.24
  }
  wall(end, 7.765, w, 9.67)
  wall(0, 9.67, w, 12.32)
  box(2.09, 9.8, front, 4.95, 10.12, 0.53, 0xeed17e)
  box(0, 12.32, -0.09, w, 12.48, 0.54, 0x789490)
  panel(f, 0, 11.42, w, 12.32, 0, brick)
  for (const x of [0, w]) f.face([[x, -0.46, 0], [x, -0.46, front], [x, 12.32, front], [x, 12.32, 0]], brick)
}

function rose({ face }, y, z) {
  const colors = [0xa2c8d7, 0xb38c40, 0xbad4e1, 0xacc9d9, 0x92373a, 0x406b6c]
  const p = (i, r, d = z) => [center + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12), d]
  roundel({ face }, { x: center, y, segments: 24 }, ({ fan, band }, i) => {
    fan(0.9, z, iron)
    band(0.9, z, 0.93, z - 0.08, bronze)
    const a = i + (i % 2 ? 0 : 0.07), b = i + (i % 2 ? 0.93 : 1)
    face([p(a, 0.46, z + 0.01), p(b, 0.46, z + 0.01), p(b, 0.83, z + 0.01), p(a, 0.83, z + 0.01)],
      colors[Math.floor(i / 2)] ?? 0xb6ced9, 9.375)
    fan(0.43, z + 0.01, 0xe8e1c9, 9.375)
  })
  for (let i = 2; i < 24; i += 4) {
    face([p(i, 0.49, z + 0.03), p(i + 8, 0.49, z + 0.03), p(i + 8, 0.38, z + 0.03), p(i, 0.38, z + 0.03)], iron)
  }
}

// Fold one diagonal ridge into the strip, keeping its four boundary edges.
function twist(face, a, b, c, d, lift) {
  const crest = (p, along, across) => p.map((v, i) =>
    v * 0.55 + along[i] * 0.33 + across[i] * 0.12 + (i === 2 ? lift : 0))
  const p = crest(a, b, d), q = crest(c, d, b)
  face([b, q, p, a], cream, 0, 0.86)
  face([b, c, q], cream, 0, 0.76)
  face([d, p, q, c], cream)
  face([d, a, p], cream, 0, 1.04)
}

function portal(f) {
  const { face, box } = f, back = -0.82
  const polar = (i, r, z) => [center + r * Math.cos(i * Math.PI / 32), spring + (r + 0.335) * Math.sin(i * Math.PI / 32), z]
  const section = [[1.835, front], [1.835, 0.57], [1.79, 0.62]]
  for (let j = 0; j < 4; j++) {
    const r = 1.79 - j * 0.18, z = 0.47 - j * 0.3
    // Three carved shafts with capitals; the innermost surround is smooth.
    const lift = [0.014, 0.032, 0.032, 0][j]
    section.push([r, z], [r - 0.04, z + 0.04], [r - 0.13, z + 0.03, lift], [r - 0.18, z - 0.05])
  }
  section.push([1.07, back])
  for (let i = 0; i < 32; i++) {
    const a = polar(i, 1.835, front), b = polar(i + 1, 1.835, front)
    face([a, b, [b[0], 6.71, front], [a[0], 6.71, front]], stone)
    face([polar(i, 1.07, back), polar(i + 1, 1.07, back), [center, spring, back]], cream)
  }
  for (let j = 1; j < section.length; j++) {
    const [r, z] = section[j - 1], [s, d, lift] = section[j]
    const shade = j % 4 === 3 ? 0.64 : j % 4 === 2 ? 0.86 : 1
    for (let i = 0; i < 32; i++) {
      const points = [polar(i, r, z), polar(i + 1, r, z), polar(i + 1, s, d), polar(i, s, d)]
      if (lift) twist(face, ...points, lift)
      else face(points, j <= 2 ? 0x536565 : cream, 0, shade)
    }
    for (const sign of [-1, 1]) {
      const x = center + sign * r, t = center + sign * s
      if (!lift) {
        face([[x, 0.18, z], [x, spring, z], [t, spring, d], [t, 0.18, d]], cream, 0, shade)
        continue
      }
      box(x - 0.14, 4.29, z - 0.14, x + 0.14, 4.54, z + 0.05, sand)
      const height = i => 0.18 + (4.29 - 0.18) * i / 25
      for (let i = 0; i < 25; i++) {
        const a = height(i), b = height(i + 1)
        twist(face, [x, a, z], [x, b, z], [t, b, d], [t, a, d], lift)
      }
    }
  }
  box(1.68, -0.46, back, 5.35, 0.18, 0.74, stone)
  panel(f, center - 1.07, 0.18, center + 1.07, spring, back, cream)
  for (const x of [center - 0.41, center + 0.41]) {
    box(x - 0.4, 0.18, back, x + 0.4, 2.51, back + 0.05, 0x49423c)
    for (const y of [0.28, 1.33]) box(x - 0.32, y, back + 0.05, x + 0.32, y + 0.98, back + 0.08, iron)
  }
  lettering(f, 'CONGREGATION', center, 3.01, back + 0.03, 1.78, 0.23, iron, 1, 0)
  lettering(f, 'KOL ISRAEL', center, 2.69, back + 0.03, 1.62, 0.21, iron, 1, 0)
  rose(f, 4.45, back + 0.09)
  // Lantern and case between the left windows and jamb.
  box(1.32, 4.04, front, 1.49, 4.52, 0.79, bronze)
  panel(f, 1.34, 4.11, 1.47, 4.42, 0.8, 0xe7bd66)
  box(0.45, 2.62, front, 1.05, 3.36, 0.59, bronze)
  panel(f, 0.5, 2.69, 1, 3.31, 0.61, 0xe6e4db)
}

function railing({ box, face, length: w }) {
  // The gate stands forward of the stone, short of the mapped footpath.
  for (const x of [0.05, 1.67, center, 5.36, w - 0.05]) {
    box(x - 0.034, -0.18, 1.51, x + 0.034, 2.05, 1.59, iron)
  }
  for (const y of [0.19, 1.89]) box(0.02, y, 1.53, w - 0.02, y + 0.052, 1.6, iron)
  for (let i = 1; i < 42; i++) {
    const x = i * w / 42
    box(x - 0.014, 0.12, 1.525, x + 0.014, 2.01, 1.56, iron)
    face([[x - 0.038, 1.99, 1.57], [x + 0.038, 1.99, 1.57], [x, 2.08, 1.57]], iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f)
  ashlar(f)
  portal(f)
  railing(f)
}
