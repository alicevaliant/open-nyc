import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'

const brick = 0xa57b60, stone = 0xd0b993, key = 0xead8b7, base = 0xbd9f7e
const shadow = 0x44312a, sash = 0x302827, iron = 0x393131, bronze = 0x6c4b39
const green = 0x305043, leaf = 0x50715c, recess = 0x192e2a

function light(f, x, w, y, h, barred) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l - .058, y - .05, r + .058, h + .07, .022, shadow)
  dividedLight(f, l, y, r, h, .047, barred ? 0x364046 : 0x53616a, {
    trim: sash,
    bars: [
      { columns: barred ? 2 : 1, z: .063, half: .041 },
      { rows: 2, z: .069, half: .037 },
    ],
  })
  f.box(l - .09, y - .11, .008, r + .09, y - .02, .17, barred ? stone : bronze)
  if (barred) {
    for (let k = 0; k <= 12; k++) {
      const u = l + k * w / 12
      panel(f, u - .017, y, u + .017, h, .124, iron)
    }
    for (const b of [y + .32, h - .42]) panel(f, l, b, r, b + .04, .13, iron)
    return
  }
  // Fan the narrow masonry joints out towards the top of the lintel.
  for (let i = -2; i <= 2; i++) {
    const top = h + (i ? .35 : .46), z = i ? .115 : .165
    const point = (k, up) => [x + (.2 * i + k) * (w + (up ? .42 : .15)), up ? top : h + .04, z]
    f.face([point(-.093, false), point(.093, false), point(.093, true), point(-.093, true)], i ? stone : key)
  }
}

function escape(f, rows) {
  const { box, face } = f, l = 4.55, r = 8.14
  rows.forEach(([bottom], i) => {
    const y = bottom - .09
    box(l, y - .09, 0, r, y, .98, iron)
    for (const t of [.04, .86]) box(l, y + t, .946, r, y + t + .047, 1, bronze)
    for (let k = 0; k <= 22; k++) {
      const u = l + (r - l) * k / 22
      box(u - .012, y, .951, u + .012, y + .89, .977, iron)
    }
    for (const u of [l, r]) {
      box(u - .019, y + .86, 0, u + .019, y + .91, .99, iron)
      face([[u, y - .61, 0], [u, y - .09, .91], [u, y - .09, .79], [u, y - .54, 0]], iron)
    }
    if (!i) return
    const low = rows[i - 1][0] - .09
    for (const z of [.22, .81]) {
      face([[5.27, y, z], [7.69, low, z], [7.69, low - .13, z], [5.27, y - .13, z]], bronze)
    }
    for (let k = 1; k < 14; k++) {
      const u = 5.27 + 2.42 * k / 14, t = y - (y - low) * k / 14
      box(u - .09, t - .042, .22, u + .09, t, .81, iron)
    }
  })
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring
  const f = rowFrame(m, a, b, -.68)
  const { box, face, length: w } = f
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = w / (dx * dx + dz * dz)
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * scale,
    ((z - a[1]) * dx - (x - a[0]) * dz) * scale,
  ])
  const top = roofCap(f, plan, fit.roof, 0x7d7671)
  const foot = i => [plan[i][0], -.45, plan[i][1]]
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length
    face([foot(i), foot(j), top[j], top[i]], i ? 0x87634f : brick)
  }
  box(4.79, fit.roof, -11.06, 8.97, fit.bulkhead, -8.45, 0x8e7566)
  panel(f, 0, -.4, w, 4.4, .012, base)
  box(0, 4.29, 0, w, 4.39, .08, stone)
  light(f, 1.81, 1.86, .91, 3.25, true)
  light(f, 4.99, 1.89, .91, 3.25, true)
  // At the crop only the near jamb and lintel survive; no door ornament inferred.
  panel(f, 6.27, 0, 7.57, 3.52, .038, sash)
  box(6.08, 3.46, 0, 7.76, 3.71, .13, stone)
  for (const [y, h] of fit.rows) {
    for (const x of fit.bays) light(f, x, .92, y, h, false)
  }
  for (const x of fit.bays.slice(0, 2)) {
    for (const y of [10.8, 13.75]) {
      for (let k = 0; k < 6; k++) {
        const u = x - .43 + k * .15
        panel(f, u, y - .37, u + .097, y - .22, .026, shadow)
      }
    }
  }
  escape(f, fit.rows)
  corniceBands(f, 0, w, 19.02, [
    [19.12, 0, .19, leaf], [19.4, 0, .13, green], [19.49, -.19, .23, leaf],
    [19.91, -.19, .14, recess], [20.02, -.19, .52, green], [fit.cornice, -.2, .61, leaf],
  ])
  for (let k = 0; k < 23; k++) {
    const u = (k + .5) * w / 23
    box(u - .078, 19.52, .13, u + .078, 19.91, .34, green)
    box(u - .097, 19.76, .32, u + .097, 19.91, .44, leaf)
  }
}
