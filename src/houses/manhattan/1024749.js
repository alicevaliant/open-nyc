import { rowFrame } from '../../row-frame.js'
import { frontPlan } from '../../kit/plan.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { turned } from '../../kit/profiles.js'
import { roundel } from '../../kit/roundels.js'

const seam = 0x191823, iron = 0x302d36, steel = 0x595660, rim = 0xaca298
const bronze = 0x695344, satin = 0xbdaa9d, light = 0xffe9b8
const left = 0.83, right = 6.1, split = 3.46

// Close only three walls of the base. The front is open behind both sets
// of glazing, with the vertical edges shared by the outer jambs.
function shell(f, plan) {
  const roof = roofCap(f, plan, 15.07, 0x8c8984)
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    const foot = ([x, z]) => [x, -0.6, z]
    f.face([foot(plan[i]), foot(plan[j]), roof[j], roof[i]], 0x897a71, 0, i === 1 ? 0.91 : 0.78)
  }
  panel(f, 0, -0.6, f.length, 0.025, 0, iron)
  panel(f, 0, 6.30, f.length, 15.07, 0, iron)

  // Only a narrow strip along the left side has returns on the rising plane.
  const side = (x, d) => [x - d * plan[3][0] / plan[3][1], -d]
  const bank = [side(0.46, 13), side(2.21, 13), side(2.21, 17.55), side(0.46, 17.55)]
  const top = roofCap(f, bank, (_, z) => 13.817 - 0.206 * z, 0xa49d93)
  const base = bank.map(([x, z]) => [x, 15.07, z])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([base[i], base[j], top[j], top[i]], 0x736962)
  }
}

function doorway(f) {
  const y = 0.025, h = 3.08
  rectReveal(f, left, y, split, h, { to: -0.28, color: satin, light: [0.72, 0.68, 0.53, 0.92] })
  // Two narrow fixed lights beside the pair of doors.
  for (const [a, b] of [[left, 1.31], [3.05, split]]) {
    panel(f, a, y, b, h, -0.28, 0x87715a, 9.25)
    sashFrame(f, a, y, b, h, {
      stiles: [0.046, -0.282, -0.187, iron], rails: [0.052, -0.27, -0.19, steel],
      at: [y, h - 0.052], inset: 0.046,
    })
  }
  f.box(1.31, 2.97, -0.28, 3.05, h, -0.143, iron)
  f.box(1.31, y, -0.28, 3.05, 0.044, -0.02, rim)
  for (const [a, b] of [[1.31, 2.18], [2.18, 3.05]]) {
    panel(f, a, 0.044, b, 2.97, -0.244, 0x5e5047, 9.25)
    sashFrame(f, a, 0.044, b, 2.97, {
      stiles: [0.028, -0.259, -0.157, iron], rails: [0.064, -0.259, -0.16, iron],
      at: [0.044, 2.906], inset: 0.028,
    })
    const x = a === 1.31 ? b - 0.13 : a + 0.13
    for (const mount of [1.12, 1.41])
      f.box(x - 0.024, mount - 0.023, -0.25, x + 0.024, mount + 0.023, -0.101, bronze)
    turned(f, x, -0.106, {
      profile: [[1.08, 0.005], [1.09, 0.024], [1.44, 0.024], [1.45, 0.005]],
      segments: 10, color: rim,
    })
  }
}

function display(f) {
  rectReveal(f, split, 0.025, right, 3.08, { to: -0.145, color: iron })
  f.box(split, 0.025, -0.15, right, 0.905, -0.066, 0x91817a)
  f.box(split, 0.025, -0.07, right, 0.10, -0.022, iron)
  f.box(split, 0.887, -0.152, right, 0.95, -0.008, iron)
  panel(f, split, 0.926, right, 0.94, -0.005, rim)
  // A single pane. Carry the warm wall, dark shelf and counter through
  // the reflected surface rather than inventing an open shop interior.
  panel(f, split, 0.95, right, 3.08, -0.145, 0xc2a876, 9.25)
  panel(f, 5.27, 0.96, right, 3.04, -0.138, 0x967b51, 9.25)
  panel(f, split, 0.95, right, 1.06, -0.127, 0x57473a, 9.25)
  panel(f, 3.8, 1.54, 5.6, 1.607, -0.12, 0x614c37, 9.25)
  f.box(split - 0.04, 0.025, -0.285, split + 0.04, 3.08, -0.006, iron)
  f.box(split + 0.04, 2.96, -0.147, right, 3.08, -0.075, bronze)
  panel(f, split + 0.05, 2.97, right, 3.018, -0.068, light, 9)
}

// Roll the pale sheet forward into a projecting dark lip. Close the
// exposed curved ends too; the return is visible down Broadway.
function fascia(f) {
  f.box(left - 0.025, 3.08, -0.02, right + 0.025, 3.14, 0.11, iron)
  const profile = [[3.14, 0.052]]
  for (let i = 0; i <= 10; i++) {
    const a = i * Math.PI / 20
    profile.push([4.19 + 0.27 * Math.sin(a), 0.322 - 0.27 * Math.cos(a)])
  }
  for (let i = 1; i < profile.length; i++) {
    const [y, z] = profile[i - 1], [h, d] = profile[i]
    f.face([[left, y, z], [right, y, z], [right, h, d], [left, h, d]], satin, 0, 1 - (i - 1) * 0.044)
    for (const x of [left, right])
      f.face([[x, y, 0], [x, y, z], [x, h, d], [x, h, 0]], bronze)
  }
  f.box(left - 0.018, 4.46, -0.015, right + 0.018, 4.505, 0.36, iron)
  panel(f, left, 4.487, right, 4.503, 0.364, rim)
}

function front(f) {
  for (const [a, b] of [[0, left], [right, f.length]]) {
    panel(f, a, 0.025, b, 6.30, 0, iron)
    panel(f, a + 0.025, 0.116, b - 0.025, 6.28, 0.008, 0x38343f)
    f.box(a, 0.025, 0, b, 0.105, 0.025, seam)
  }
  doorway(f)
  display(f)
  rectReveal(f, left, 4.505, right, 6.30, { to: -0.12, color: steel, light: [1, 0.84, 0.55, 0.72] })
  panel(f, left, 4.505, right, 6.30, -0.12, 0xc4b28d, 9.25)
  sashFrame(f, left, 4.505, right, 6.30, {
    stiles: [0.058, -0.13, -0.017, iron], rails: [0.04, -0.128, -0.02, iron],
    at: [4.505, 6.26], inset: 0.058,
  })
  for (const x of [2.60, 4.40]) f.box(x - 0.01, 4.545, -0.126, x + 0.01, 6.26, -0.09, bronze)
}

// The upper enclosure sits across the deck edge. Rake its backing with
// the lot lines; only the portion outside the wall hangs over the walk.
function backing(f, plan) {
  const inset = (i, x) => [x - 2.42 * (plan[i][0] - x) / plan[i][1], -2.42]
  const rim = [plan[0], plan[1], inset(2, f.length), inset(3, 0)]
  const top = roofCap(f, rim, 19.94, steel)
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    const foot = ([x, z]) => [x, 15.07, z]
    f.face([foot(rim[i]), foot(rim[j]), top[j], top[i]], iron)
  }
}

function hood(f) {
  const w = f.length
  const lip = [[0, 6.48, 0], [w, 6.48, 0], [w, 6.48, 2.24], [0, 6.48, 2.24]]
  const top = lip.map(([x, , z]) => [x, 19.94, z])
  f.face(top, steel, 5)
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([lip[i], lip[j], top[j], top[i]], seam, 0, i === 2 ? 1 : 0.78)
  }
  // Black outer case, with an inset face framed by the narrow edge metal.
  panel(f, 0.055, 6.54, w - 0.055, 19.88, 2.25, 0x292737)
  for (const x of [0.015, w - 0.05]) f.box(x, 6.50, 2.237, x + 0.035, 19.92, 2.256, steel)

  // From the dark apron up to a recessed tray. The second bevel carries
  // the narrow champagne-coloured line around both ends.
  let prev = lip
  for (const [a, y, color] of [
    [0.12, 6.48, iron], [0.14, 6.54, seam], [0.225, 6.565, 0xd4b582], [0.27, 6.66, steel],
  ]) {
    const next = [[a, y, a], [w - a, y, a], [w - a, y, 2.24 - a], [a, y, 2.24 - a]]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      f.face([prev[i], prev[j], next[j], next[i]], color, 0, i === 2 ? 1 : 0.81)
    }
    prev = next
  }
  f.face(prev, 0x26242a)
  const underside = { face: (points, ...style) => f.face(points.map(([x, z, y]) => [x, y, z]), ...style) }
  for (let i = -3; i <= 3; i++) {
    roundel(underside, { x: w / 2 + i * 0.79, y: 1.48, segments: 16 }, lamp => {
      lamp.band(0.108, 6.66, 0.095, 6.617, seam)
      lamp.band(0.095, 6.617, 0.068, 6.622, rim)
      lamp.band(0.068, 6.622, 0.059, 6.646, bronze)
      lamp.disc(0.059, 6.646, light, 9)
    })
  }
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const plan = frontPlan(ring)
  shell(f, plan)
  backing(f, plan)
  front(f)
  m.overhang(() => {
    fascia(f)
    hood(f)
  })
}
