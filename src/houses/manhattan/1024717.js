import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { depthPlan } from '../../kit/plan.js'

const brick = 0xbc926b, sand = 0xcba373, brown = 0x805d45, roof = 0x746c64
const stone = 0xdacbb7, ash = 0xa39482, light = 0xf4e3c8, shade = 0x6f5948
const bronze = 0x745332, gold = 0xc59a5d, iron = 0x292528, glass = 0x473c35

function footprint(ring, length) {
  return depthPlan(ring)
}

function mass(f, ring) {
  const { face, box, length } = f
  const plan = footprint(ring, length)
  const at = ([x, d], h = 14.793 + 0.024 * d) => [x, h, -d]
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i], q = plan[(i + 1) % plan.length]
    face([at(p, -0.58), at(q, -0.58), at(q), at(p)], brick, 0, i ? 0.78 : 1)
  }
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) {
    face(tris.slice(i, i + 3).map(j => at(plan[j])), roof, 5)
  }
  // Separate the shallow audience roof from the abrupt rise near D=21.
  box(1.1, 14.72, -6.2, 6.76, 17.09, -2.86, roof)
  box(9.56, 14.91, -12.77, 13.42, 18.27, -9.27, roof)
  box(3.64, 15.12, -29.62, 18.52, 21.24, -20.84, brown)
  box(8.1, 21.2, -26.94, 14.36, 23.88, -23.29, roof)
  box(4.08, 21.21, -29.72, 6.77, 27.25, -22.18, brown)
  box(4.23, 27.23, -24.94, 6.42, 30.67, -22.35, roof)
  box(4.47, 27.22, -28.9, 6.36, 31.07, -26.44, roof)
  for (const d of [20.84, 29.28]) box(7.42, 21.23, -d - 0.34, 18.38, 22.45, -d, ash)
  box(3.88, 15.4, -33.44, 17.47, 16.31, -29.57, roof)
}

function arc({ face }, x, y, r, s, z, color, count = 20, full = false, back = null, rise = 1, outerBack = null) {
  const point = (i, radius, d) => {
    const angle = Math.PI * i / count
    return [x + radius * Math.cos(angle), y + rise * radius * Math.sin(angle), d]
  }
  for (let i = 0; i < count * (full ? 2 : 1); i++) {
    const part = [point(i, s, z), point(i + 1, s, z), point(i + 1, r, z)]
    if (r) part.push(point(i, r, z))
    face(part, color, 0, 0.94 + 0.05 * Math.cos(Math.PI * i / count))
    if (back !== null) face([point(i, r, z), point(i + 1, r, z), point(i + 1, r, back), point(i, r, back)], shade)
    if (outerBack !== null) face([point(i, s, z), point(i + 1, s, z), point(i + 1, s, outerBack), point(i, s, outerBack)], brown)
  }
}

function arcade(f) {
  const { box, face } = f
  const y = 9.64
  for (const x of [7.32, 9.79, 12.26]) {
    // A blind brick tympanum with a narrow rope mould above the glazed opening.
    panel(f, x - 0.96, 4.84, x + 0.96, y, 0.025, brown)
    panel(f, x - 0.9, 4.91, x + 0.9, y, 0.037, brick)
    arc(f, x, y, 0, 0.95, 0.037, brick, 24, false, null, 1.25)
    // Return each step to the previous bead and the outer rim to the wall.
    arc(f, x, y, 0.95, 1.02, 0.2, light, 24, false, 0.037, 1.25)
    arc(f, x, y, 1.02, 1.12, 0.24, ash, 24, false, 0.2, 1.25)
    arc(f, x, y, 1.12, 1.22, 0.28, stone, 24, false, 0.24, 1.25)
    arc(f, x, y, 1.22, 1.234, 0.295, shade, 24, false, 0.28, 1.25, 0)
    for (let i = 0; i < 21; i++) {
      const v = (t, a, z) => [x + a * Math.cos(t), y + (a > 1 ? 1.25 : 1.09) * a * Math.sin(t), z]
      const t = (i + 0.5) * Math.PI / 21
      face([v(t, 1.137, 0.3), v(t + 0.044, 1.165, 0.3), v(t, 1.2, 0.3), v(t - 0.044, 1.165, 0.3)], ash)
      face([v(t, 0.57, 0.049), v(t, 0.897, 0.049), v(t + 0.019, 0.897, 0.049), v(t + 0.019, 0.57, 0.049)], sand)
    }
    arc(f, x, y, 0.473, 0.54, 0.095, stone)
    for (const s of [-1, 1]) {
      const p = x + 0.51 * s
      box(p - 0.035, 6.65, 0.038, p + 0.035, y, 0.095, stone)
      box(p - 0.057, 5.01, 0.02, p + 0.057, 6.63, 0.336, ash)
      const lining = x + 0.437 * s
      box(lining - 0.019, 5.06, 0.048, lining + 0.019, 6.48, 0.312, shade)
    }
    box(x - 0.6, 6.56, 0.04, x + 0.6, 6.85, 0.346, stone)
    box(x - 0.63, 6.89, 0.041, x + 0.63, 6.99, 0.391, ash)
    // The small lights are deep within the stone frames, not on the blind panels.
    panel(f, x - 0.453, 5.04, x + 0.453, 6.56, 0.055, 0xa99a87, 9.25)
    box(x - 0.455, 6.47, 0.05, x + 0.455, 6.561, 0.315, shade)
    for (const dx of [-0.22, 0, 0.22]) box(x + dx - 0.015, 5.04, 0.052, x + dx + 0.015, 6.56, 0.099, bronze)
    for (let i = 1; i < 6; i++) {
      const y = 5 + 0.253 * i
      box(x - 0.453, y, 0.058, x + 0.453, y + 0.027, 0.108, bronze)
    }
  }
  // Only the two shared piers are pale. The outside springers sit over dark jambs.
  for (const x of [6.29, 13.29]) box(x - 0.08, 5.02, 0.014, x + 0.08, y - 0.16, 0.2, brown)
  for (const x of [6.085, 8.555, 11.025, 13.495]) {
    if (x > 7 && x < 12) {
      box(x - 0.24, 5.02, 0.03, x + 0.24, y - 0.32, 0.32, stone)
      for (let j = 0; j < 8; j++) panel(f, x - 0.24, 5.12 + j * 0.53, x + 0.24, 5.133 + j * 0.53, 0.322, ash)
    }
    box(x - 0.23, y - 0.59, 0, x + 0.23, y - 0.16, 0.295, stone)
    box(x - 0.325, y - 0.18, 0, x + 0.325, y - 0.117, 0.358, light)
    box(x - 0.297, y - 0.117, 0, x + 0.297, y, 0.305, ash)
    for (const s of [-0.16, 0.16]) arc(f, x + s, y - 0.24, 0.034, 0.084, 0.366, ash, 9, true)
  }
  // Two low-relief medallions; the small round-headed light is visible only at right.
  for (const x of [2.93, 16.52]) {
    arc(f, x, 12.31, 0, 0.626, 0.101, ash, 24, true)
    arc(f, x, 12.31, 0.491, 0.59, 0.132, light, 24, true)
    arc(f, x, 12.31, 0, 0.463, 0.114, stone, 20, true)
    panel(f, x - 0.026, 11.86, x + 0.026, 12.75, 0.163, shade)
    for (const s of [-1, 1]) for (const y of [12.11, 12.41]) {
      arc(f, x + s * 0.184, y, 0.091, 0.128, 0.147, ash, 9, true)
      face([[x, y, 0.154], [x + s * 0.22, y + 0.136, 0.154], [x, y + 0.125, 0.154]], light)
    }
  }
  panel(f, 11.28, 12.88, 11.78, 13.83, 0.022, 0x253143, 9.375)
  arc(f, 11.53, 13.83, 0, 0.25, 0.021, 0x253143)
  panel(f, 11.51, 12.88, 11.55, 14.07, 0.041, iron)
  for (const y of [13.14, 13.41, 13.68, 13.91]) panel(f, 11.29, y, 11.77, y + 0.032, 0.042, iron)
}

function gallery(f) {
  const { box, length, face } = f
  box(0, 14.76, -0.32, length, 15.41, 0, brick)
  box(0, 15.41, -0.41, length, 15.58, 0.18, stone)
  for (const l of [1.21, 14.95]) {
    box(l, 15.58, -0.13, l + 3.24, 15.99, 0.109, shade)
    for (let i = 0; i < 9; i++) {
      const x = l + 0.18 + 0.36 * i
      arc(f, x, 15.795, 0.082, 0.127, 0.167, stone, 8, true)
      box(x - 0.026, 15.58, 0.11, x + 0.026, 15.69, 0.179, light)
    }
    box(l - 0.091, 15.99, -0.16, l + 3.335, 16.08, 0.17, stone)
    for (const x of [l, l + 3.24]) {
      box(x - 0.083, 15.57, -0.145, x + 0.083, 16.19, 0.198, ash)
      arc(f, x, 15.31, 0.031, 0.11, 0.117, ash, 10, true)
    }
  }
  box(4.43, 14.76, -2.57, 15.13, 17.79, -0.58, brick)
  box(4.43, 15.38, -0.61, 5.96, 17.79, 0.015, brick)
  box(13.67, 15.38, -0.61, 15.13, 17.79, 0.015, brick)
  panel(f, 5.96, 15.52, 13.67, 17.78, -0.571, iron)
  box(5.43, 15.29, -0.521, 13.98, 15.52, 0.37, stone)
  box(5.52, 16.18, -0.012, 13.93, 16.29, 0.35, light)
  for (let i = 0; i <= 5; i++) {
    const x = 5.949 + 1.54 * i
    box(x - 0.155, 15.52, -0.09, x + 0.155, 16.24, 0.324, ash)
    panel(f, x - 0.085, 15.638, x + 0.085, 16.152, 0.338, stone)
    for (const [y, h, r] of [[14.99, 15.29, 0.117], [16.258, 16.37, 0.144], [17.362, 17.482, 0.181], [17.482, 17.551, 0.25]]) {
      box(x - r, y, -0.145, x + r, h, 0.255, stone)
    }
    // Shallow round posts set back from the ledge.
    for (let j = 0; j < 10; j++) {
      const p = (a, h) => [x + 0.105 * Math.cos(a * Math.PI / 5), h, 0.06 + 0.105 * Math.sin(a * Math.PI / 5)]
      face([p(j, 16.37), p(j + 1, 16.37), p(j + 1, 17.37), p(j, 17.37)], stone, 0, 0.85 + 0.14 * Math.sin(j * Math.PI / 5))
    }
    if (i < 5) for (const dx of [0.498, 1.038]) {
      box(x + dx - 0.106, 15.52, -0.01, x + dx + 0.106, 16.18, 0.194, brick)
    }
  }
  box(4.21, 17.54, -0.63, 15.24, 17.76, 0.24, ash)
  box(4.14, 17.76, -2.35, 15.3, 18.2, 0.331, brown)
  box(4.03, 18.12, -2.46, 15.43, 18.29, 0.547, stone)
  for (let i = 0; i < 19; i++) {
    const x = 4.35 + i * 0.593
    box(x - 0.076, 17.75, 0.288, x + 0.076, 18.12, 0.485, ash)
    box(x - 0.091, 18.046, 0.37, x + 0.091, 18.12, 0.551, light)
  }
  for (let i = 0; i < 53; i++) {
    const x = 4.15 + i * 0.214
    arc(f, x, 18.29, 0, 0.103, 0.547, iron, 5)
  }
  box(4.14, 18.28, -2.42, 15.34, 18.37, 0.49, roof)
  box(4.26, 18.37, -1.88, 15.14, 18.57, -0.61, roof)
}

// Sloping beds and short end returns leave the recessed joints visible from below.
function ashlar(f, l, r, y) {
  const h = y + 0.337
  const bed = [[l, y, 0.116], [r, y, 0.116], [r, h, 0.116], [l, h, 0.116]]
  const raised = [[l + 0.018, y + 0.024, 0.172], [r - 0.018, y + 0.024, 0.172],
    [r - 0.018, h - 0.024, 0.172], [l + 0.018, h - 0.024, 0.172]]
  f.face(raised, stone)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([bed[i], bed[j], raised[j], raised[i]], stone, 0, [0.64, 0.83, 1.08, 0.74][i])
  }
}

function entrance(f) {
  const { box, length } = f
  // Pale rusticated base. Preserve the three-dimensional frame but omit all bills and signs.
  for (const [l, r] of [[0, 7.5], [14.1, length]]) {
    box(l, -0.43, -0.04, r, 0.51, 0.157, shade)
    box(l, 0.51, -0.03, r, 3.83, 0.116, ash)
    for (let i = 0; i < 9; i++) {
      const y = 0.51 + i * 0.369
      for (let a = l - (i % 2) * 0.331; a < r - 0.021; a += 0.717) {
        ashlar(f, Math.max(l, a), Math.min(a + 0.689, r), y)
      }
    }
  }
  box(0, 3.83, 0, length, 5.04, 0.148, stone)
  for (const y of [3.79, 3.93, 5]) box(0, y, 0.13, length, y + 0.083, 0.22, light)
  for (const [x, y, w] of [[2.86, 1.53, 0.9], [4.38, 0.91, 1.08], [6.43, 0.48, 1.28], [14.89, 0.93, 1.03], [16.38, 1.47, 1]]) {
    const h = x === 6.43 ? 2.75 : y + 1.31
    box(x - w / 2, y, 0.114, x + w / 2, h, 0.212, light)
    panel(f, x - w / 2 + 0.062, y + 0.09, x + w / 2 - 0.062, h - 0.065, 0.221, bronze)
    panel(f, x - w / 2 + 0.09, y + 0.12, x + w / 2 - 0.09, h - 0.09, 0.233, ash)
    if (x > 3 && x !== 6.43) {
      box(x - 0.62, h, 0.128, x + 0.62, h + 0.089, 0.269, light)
      arc(f, x, h + 0.19, 0.075, 0.146, 0.221, light, 12, true)
    }
  }
  box(7.49, 2.98, 0, 14.1, 3.83, 0.149, stone)
  box(7.49, 0, 0, 14.1, 2.98, 0.032, bronze)
  box(7.5, 2.115, 0.023, 14.1, 2.23, 0.135, gold)
  for (let i = 0; i < 4; i++) {
    const x = 7.5 + (i + 0.5) * 1.65
    panel(f, x - 0.759, 2.23, x + 0.759, 2.91, 0.045, 0xd2b076, 9.25)
    rectReveal(f, x - 0.759, 2.232, x + 0.759, 2.908, { from: 0.045, to: 0.132, color: gold })
    box(x - 0.761, 2.91, 0.03, x + 0.761, 2.978, 0.147, gold)
    for (const side of [-1, 1]) {
      const a = x + side * 0.404
      panel(f, a - 0.341, 0.145, a + 0.341, 2.108, 0.058, glass, 9.375)
      sashFrame(f, a - 0.38, 0.14, a + 0.38, 2.117, {
        stiles: [0.041, 0.031, 0.105, gold], rails: [0.063, 0.033, 0.113, gold], at: [0.14, 2.054],
      })
      box(a - 0.4, 0.024, 0.032, a + 0.4, 0.142, 0.129, gold)
      const u = x + side * 0.128
      box(u - 0.018, 0.921, 0.053, u + 0.018, 1.264, 0.161, gold)
    }
    box(x - 0.037, 0.027, 0.036, x + 0.037, 2.18, 0.126, gold)
  }
  for (let i = 0; i < 5; i++) {
    const x = 7.5 + i * 1.65
    box(x - 0.064, 0, 0.032, x + 0.064, 2.98, 0.152, gold)
  }
  box(4.45, 3.44, 0.129, 15.07, 4.06, 3.55, bronze)
  for (const y of [3.42, 3.985]) box(4.42, y, 0.124, 15.1, y + 0.067, 3.59, gold)
  // The two rows of lights sit in the dark underside, behind the projecting rim.
  box(4.54, 3.404, 0.27, 14.99, 3.435, 3.478, shade)
  for (const z of [1.02, 2.91]) {
    box(4.61, 3.395, z - 0.18, 14.91, 3.41, z + 0.18, bronze)
    for (const edge of [z - 0.182, z + 0.182]) box(4.6, 3.383, edge - 0.019, 14.92, 3.41, edge + 0.019, gold)
    for (let i = 0; i < 11; i++) {
      const x = 4.92 + i * 0.961
      box(x - 0.138, 3.382, z - 0.138, x + 0.138, 3.4, z + 0.138, gold)
      box(x - 0.095, 3.37, z - 0.095, x + 0.095, 3.388, z + 0.095, 0xffdfa2, 9)
    }
  }
}

// Scattered contrasting headers on the buff field, clear of the projecting trim.
function mottling(f) {
  const colors = [0x9f7656, 0xc49a70, 0xd6b690, 0xa97d55]
  for (let i = 0; i < 113; i++) {
    const y = 5.15 + i * 0.09
    const headers = new Set()
    for (let j = 0; j < 6; j++) {
      const column = (i * 29 + j * 37 + i * j * 3) % 85
      if (headers.has(column)) continue
      headers.add(column)
      const x = 0.05 + column * 0.22 + (i % 2) * 0.11
      if (x > 5.83 && x < 13.8 && y < 11.22) continue
      panel(f, x, y, x + 0.205, y + 0.074, 0.009, colors[(i * i + j + i) % 4])
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  mass(f, spec.ring)
  mottling(f)
  arcade(f)
  gallery(f)
  entrance(f)
}
