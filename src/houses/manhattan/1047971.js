import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0x885f4d, umber = 0x745144, side = 0x795447, stone = 0xd9c4a1,
  ochre = 0xb19a79, cream = 0xead9b8, metal = 0x383634, bronze = 0x685038

// Park Avenue is the long edge opposite the rear yard; keep the side light court open.
export function draw(batch, { ring, fit }) {
  const [a, b] = ring
  const { box, face, length: w } = rowFrame(batch, a, b, -0.68)
  const dx = b[0] - a[0], dz = b[1] - a[1], k = TILE / (4096 * Math.hypot(dx, dz))
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * k,
    ((z - a[1]) * dx - (x - a[0]) * dz) * k,
  ])
  const { roof, parapet, upper, bays, sills } = fit
  const at = ([x, z], y) => [x, y, z]
  for (let i = 1; i < plan.length; i++) {
    const p = plan[i], q = plan[(i + 1) % plan.length]
    face([at(p, -1.32), at(q, -1.32), at(q, roof), at(p, roof)], side, 0, i === 1 ? 0.83 : 0.74)
  }
  const cap = earcut(plan.flat())
  for (let i = 0; i < cap.length; i += 3)
    face(cap.slice(i, i + 3).map(j => at(plan[j], roof)), 0x857d71, 5)
  box(0, roof - 0.04, -0.32, w, parapet, 0, brick)
  box(0.4, roof - 0.04, -6.16, 24.2, upper, -2.79, side)
  box(6.4, roof - 0.04, -21.1, 18.68, upper, -6.16, side)
  box(8.45, upper - 0.05, -13.7, 15.52, 47.03, -10.76, 0x927964, 5)
  box(10.52, upper - 0.05, -16.2, 14.43, 49.7, -13.37, 0x968b79, 5)
  box(13.9, roof - 0.1, -2.03, 14.54, 43.05, -1.31, ochre)
  box(13.8, 42.98, -2.12, 14.65, 43.17, -1.21, metal)

  const panel = (l, lo, r, hi, z, color, kind = 0) =>
    face([[l, lo, z], [r, lo, z], [r, hi, z], [l, hi, z]], color, kind)
  const portals = [], center = bays[2]
  function cut(x, bottom, top, width, entry = false) {
    const l = x - width / 2, r = x + width / 2
    const z = entry ? -0.54 : -0.235
    const loop = [[l, bottom], [r, bottom], [r, top], [l, top]]
    portals.push(loop)
    for (let i = 0; i < 4; i++) {
      const p = loop[i], q = loop[(i + 1) % 4]
      face([[...p, 0], [...q, 0], [...q, z], [...p, z]], i === 0 ? ochre : 0x513e36)
    }
    panel(l, bottom, r, top, z, entry ? bronze : metal)
    const bar = entry ? 0.083 : 0.045, transom = top - (entry ? 0.58 : 0.79)
    for (const [u, v] of [[l + 0.09, x - bar], [x + bar, r - 0.09]]) {
      panel(u, bottom + (entry ? 0.36 : 0.09), v, transom - bar, z + 0.025,
        entry ? 0x393b36 : bottom > 25 ? 0x778993 : 0x514f48, 9.375)
      panel(u, transom + bar, v, top - 0.09, z + 0.025, bottom > 24 ? 0x92a2ac : 0x686765, 9.375)
    }
    if (entry) {
      for (const offset of [-0.16, 0.16])
        box(x + offset - 0.023, 0.92, z, x + offset + 0.023, 1.4, z + 0.14, 0xe2b367)
      return
    }
    box(l - 0.1, bottom - 0.105, z, r + 0.1, bottom, 0.14, stone)
    if (bottom > 10 && bottom < 36) {
      panel(x - 0.39, bottom - 0.48, x + 0.39, bottom - 0.11, 0.012, metal)
      for (let i = 1; i <= 3; i++) {
        const y = bottom - 0.14 - 0.085 * i
        panel(x - 0.38, y, x + 0.38, y + 0.022, 0.033, 0x82756a)
      }
    }
  }
  for (const [i, x] of bays.entries()) {
    const outer = i === 0 || i === 4, mid = i === 2
    cut(x, outer || mid ? -0.02 : 0.4, mid ? 3.34 : outer ? 2.84 : 2.47,
      mid ? 2.5 : outer ? 1.87 : 1.44, outer || mid)
    cut(x, 3.92, 5.89, outer ? 2.04 : mid ? 1.94 : 1.67)
    cut(x, mid ? 7.02 : 6.95, mid ? 8.84 : 8.79, mid ? 1.55 : 1.47)
    for (const y of sills) cut(x, y, y + 1.88, 1.67)
  }
  // Split the field at the two stone belts; all reveals are real holes, not dark decals.
  for (const [lo, hi, color] of [[-1.32, 6.58, brick], [6.58, 10.03, 0x936751], [10.03, roof, umber]]) {
    const holes = portals.filter(loop => loop[0][1] > lo && loop[2][1] < hi)
    const wall = [[0, lo], [w, lo], [w, hi], [0, hi], ...holes.flat()]
    const ix = earcut(wall.flat(), holes.map((_, i) => 4 + 4 * i))
    for (let i = 0; i < ix.length; i += 3)
      face(ix.slice(i, i + 3).map(j => [...wall[j], 0]), color)
  }
  for (const [y, h, d] of [[6.45, 0.19, 0.2], [9.91, 0.15, 0.16], [30.96, 0.19, 0.12],
    [37.15, 0.26, 0.28], [40.89, 0.14, 0.19], [41.36, 0.12, 0.23]]) {
    box(0, y - 0.08, -0.02, w, y, d - 0.05, ochre)
    box(0, y, -0.02, w, y + h, d, stone)
  }
  for (const x of [0.34, 5.69, 9.82, 14.88, 19.02, w - 0.34]) {
    for (let i = 0; i < 9; i++) {
      const y = 0.15 + i * 0.72
      box(x - 0.32, y, -0.01, x + 0.32, y + 0.39, 0.09, stone)
    }
  }
  for (const x of [bays[0], bays[4]]) {
    for (const offset of [-1.1, 1.1]) box(x + offset - 0.14, 0, -0.01, x + offset + 0.14, 3.19, 0.18, stone)
    box(x - 1.24, 2.86, -0.02, x + 1.24, 3.4, 0.21, stone)
    box(x - 1.35, 3.36, -0.02, x + 1.35, 3.51, 0.32, cream)
    for (const u of [-1.19, 1.19]) box(x + u - 0.11, 3.87, -0.02, x + u + 0.11, 6.14, 0.12, ochre)
    box(x - 1.3, 5.91, -0.02, x + 1.3, 6.19, 0.13, stone)
  }
  // Two registers of framed reliefs, with elongated pendants only in the lower one.
  for (const x of [1.25, 5.54, 10.06, 14.57, 19.1, 23.46]) {
    for (const [lo, hi] of [[31.52, 36.86], [37.96, 40.05]]) {
      panel(x - 0.66, lo, x + 0.66, hi, 0.026, 0x9a8063)
      for (const u of [x - 0.7, x + 0.61]) box(u, lo, 0, u + 0.09, hi, 0.12, cream)
      for (const y of [lo, hi - 0.09]) box(x - 0.67, y, 0, x + 0.67, y + 0.09, 0.125, stone)
      const y = hi - 0.95
      face([[x - 0.48, y + 0.35, 0.15], [x, y - 0.58, 0.24], [x + 0.48, y + 0.35, 0.15], [x, y + 0.61, 0.22]], cream)
      for (const sign of [-1, 1]) {
        const u = x + sign * 0.39
        box(u - 0.12, y + 0.36, 0.05, u + 0.12, y + 0.62, 0.23, stone)
        if (lo < 35) for (let j = 0; j < 7; j++) {
          const v = y - 0.88 - j * 0.48
          face([[x, v - 0.41, 0.12], [x + sign * 0.43, v + 0.16, 0.16], [x, v - 0.04, 0.2]], stone)
        }
      }
    }
  }
  entrance({ face, box }, center)
}

function entrance({ face, box }, x) {
  for (const side of [-1, 1]) {
    const u = x + side * 1.82
    box(u - 0.41, 0, -0.01, u + 0.41, 5.82, 0.31, stone)
    for (let i = -2; i <= 2; i++) box(u + i * 0.14 - 0.023, 0.55, 0.3, u + i * 0.14 + 0.023, 5.5, 0.34, ochre)
    for (const y of [0.22, 5.49, 5.86]) box(u - 0.52, y, -0.02, u + 0.52, y + 0.18, 0.48, cream)
    box(x + side * 0.94 - 0.13, 6.78, -0.04, x + side * 0.94 + 0.13, 9.08, 0.25, stone)
    const arc = (i, h, z) => [x + side * (1.07 + i * 0.148), 8.31 - i * 0.073 - i * i * 0.008 + h, z]
    for (let i = 0; i < 10; i++) {
      face([arc(i, -0.6, 0.13), arc(i + 1, -0.6, 0.13), arc(i + 1, 0, 0.13), arc(i, 0, 0.13)], ochre)
      face([arc(i, 0, 0.43), arc(i + 1, 0, 0.43), arc(i + 1, 0.15, 0.43), arc(i, 0.15, 0.43)], cream)
      face([arc(i, 0.15, 0.43), arc(i + 1, 0.15, 0.43), arc(i + 1, 0.15, 0), arc(i, 0.15, 0)], stone)
    }
    const end = x + side * 1.4
    face([[x, 9.59, 0.26], [end, 9.02, 0.26], [end, 9.19, 0.26], [x, 9.79, 0.26]], cream)
  }
  for (const [y, width, h] of [[3.36, 2.84, 0.41], [5.93, 4.68, 0.41], [6.53, 5.51, 0.23], [8.86, 2.31, 0.22]])
    box(x - width / 2, y, -0.06, x + width / 2, y + h, 0.38, stone)
  box(x - 1.18, 3.83, -0.02, x + 1.18, 3.94, 0.61, cream)
  for (let i = -6; i <= 6; i++) box(x + i * 0.17 - 0.02, 3.94, 0.49, x + i * 0.17 + 0.02, 4.72, 0.53, metal)
  box(x - 1.12, 4.69, 0.48, x + 1.12, 4.77, 0.56, metal)
  const awning = (i, z) => [x - Math.cos(i * Math.PI / 16) * 1.41, 2.48 + Math.sin(i * Math.PI / 16) * 0.89, z]
  for (let i = 0; i < 16; i++) {
    face([awning(i, 0), awning(i, 3.25), awning(i + 1, 3.25), awning(i + 1, 0)], 0x185346)
    face([[x, 2.48, 3.25], awning(i, 3.25), awning(i + 1, 3.25)], 0x144337)
  }
  for (const u of [x - 1.41, x + 1.36]) {
    box(u, 2.31, 0, u + 0.05, 2.5, 3.25, 0x123d33)
    box(u, 0, 3.11, u + 0.05, 2.32, 3.17, bronze)
  }
  box(x - 1.41, 2.32, 3.19, x + 1.41, 2.49, 3.26, 0x18483d)
}
