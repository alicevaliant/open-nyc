import { lettering } from '../../lettering.js'
import earcut from 'earcut'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xc7bdac, light = 0xddd7c9, base = 0xa49e92, metal = 0x41403b
const glass = 0x3c4b50, aluminum = 0xa7b4b1, rim = 0x888570, roof = 0x938f84
const grade = -0.9

function wings(batch, ring, { length, face, box }) {
  const [[a, b], [c, d]] = ring
  const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
  const plan = ring.map(([x, y]) => [
    ((x - a) * u + (y - b) * v) * length / span,
    ((y - b) * u - (x - a) * v) * length / span,
  ])
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) {
    face(tris.slice(i, i + 3).map((k) => [plan[k][0], 10.29, plan[k][1]]), roof, 5)
  }
  // Keep all four scallops. The park wall between the wings has a separate frame.
  for (let i = 1; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
    const w = f.length
    f.box(0, -1.5, -0.24, w, 10.54, 0, stone)
    f.box(0, -1.5, -0.02, w, 2.28, 0.038, base)
    f.box(0, 8.12, -0.05, w, 8.21, 0.08, base)
    f.box(0, 10.14, -0.18, w, 10.47, 0.19, metal)
    f.box(0, 10.47, -0.28, w, 10.72, 0.25, rim)
    if (i === 2 || i === 7) {
      f.box(w * 0.5 - 0.24, 4.13, 0, w * 0.5 + 0.24, 7.14, 0.043, metal)
      f.box(w * 0.5 - 0.16, 4.2, 0.042, w * 0.5 + 0.16, 7.08, 0.064, glass, 9.25)
      f.box(0, 8.19, 0, w, 8.44, 0.14, light)
    }
    if (i === 1) screen(f, w / 2)
  }
  box(32.5, 10.27, -53, 38, 14.38, -45.9, base)
}

function vault({ face, box }) {
  // A shallow vault with sloping ends over the stepped lower deck.
  const stations = [-25, -20, -16, -12, 82, 86, 90, 94, 96]
  function curve(x, d) {
    const fall = 0.15 * Math.max(-12 - x, x - 82, 0)
    return [x, Math.max(13.55, 15.65 - 0.0067 * (d - 28.68) ** 2 - fall), -d]
  }
  const foot = ([x, , z]) => [x, 10.27, z]
  function panel(a, b) {
    face([foot(a), foot(b), b, a], stone)
  }
  for (let j = 1; j < stations.length; j++) {
    const l = stations[j - 1], r = stations[j]
    for (let d = 10; d < 46; d += 2) {
      const a = curve(l, d), b = curve(r, d), c = curve(r, d + 2), e = curve(l, d + 2)
      face([a, b, c, e], roof, 5)
      if (d === 10) panel(a, b)
      if (d === 44) panel(e, c)
      if (j === 1) panel(a, e)
      if (j === stations.length - 1) panel(b, c)
    }
  }
  for (const [l, r] of [[-1.5, 22], [32, 38]]) {
    for (const sign of [-1, 1]) {
      const edge = -28.5 + sign * 7.8
      const a = [l, 15.82, edge], b = [r, 15.82, edge]
      const c = [r, 16.72, -28.5], e = [l, 16.72, -28.5]
      face([a, b, c, e], 0xaba699, 5)
      panel(a, b)
      panel(a, e)
      panel(b, c)
    }
  }
  box(-6, 10.27, -10.08, 76, 13.5, -3.43, light)
  box(-6.08, 13.23, -4.02, 76.08, 13.46, -3.28, rim)
  box(-6.08, 13.46, -4.02, 76.08, 14.13, -3.28, metal)
  box(-6.08, 14.13, -4.02, 76.08, 14.29, -3.24, rim)
  box(-6, 11.9, -3.44, 76, 11.925, -3.402, base)
  for (let x = -5; x < 76; x += 1.1) box(x, 10.3, -3.44, x + 0.024, 13.28, -3.407, base)
  for (const [x, w] of [[15, 0.48], [34, 2.52], [47, 1.78], [55, 1.43], [59, 1.43]]) {
    for (let j = 0; j < 9; j++) {
      const y = 10.74 + j * 0.106
      box(x, y, -3.45, x + w, y + 0.054, -3.33, 0x797773)
    }
  }
}

function screen({ box, face }, x) {
  box(x - 0.64, 2.9, -0.02, x + 0.64, 8.08, 0.054, 0x706c65)
  for (let j = 0; j < 13; j++) {
    const y = 3.12 + j * 0.39
    for (const c of [x - 0.41, x, x + 0.41]) {
      face([[c, y - 0.185, 0.072], [c + 0.2, y, 0.072],
        [c, y + 0.185, 0.072], [c - 0.2, y, 0.072]], stone)
    }
  }
}

// Pale backing below the sloping red field. It drops through the lower rail
// before the third bay; next to the entrance the backing changes to dark glass.
function southLights(f, l, r, i) {
  const pale = 0xb5cccc
  if (i === -5) {
    panel(f, l, 2.39, r, 3.21, -0.35, pale)
    return
  }
  const rise = x => 3.68 + 0.15 * (x - 12)
  const sill = x => i === -1 ? 3.24 : 3.02 - 0.12 * (x - 12)
  const a = [l, sill(l), -0.35], b = [r, sill(r), -0.35]
  f.face([a, b, [r, rise(r), -0.35], [l, rise(l), -0.35]], 0x873630)
  if (i === -1) return
  f.face([[l, -1.35, -0.35], [r, -1.35, -0.35], b, a], pale)
  if (i === -4 || i === -3) panel(f, l, 1.74, r, 1.94, -0.32, 0x859a9a)
}

function northLights(f, l, r, i) {
  const pale = 0x97a7a3
  if (i === 1 || i === 3) panel(f, l, 7, r, 8.05, -0.34, pale)
  if (i <= 2) {
    panel(f, l, 3.2, r, 3.86, -0.34, pale)
  } else if (i === 4) {
    // One dark middle light between two pale ones, below the high rail.
    const third = (r - l) / 3
    panel(f, l, 2.39, l + third, 5.16, -0.34, pale)
    panel(f, l + third, 2.39, r - third, 5.16, -0.34, glass, 9.25)
    panel(f, r - third, 2.39, r, 5.16, -0.34, pale)
  } else {
    panel(f, l, i === 3 ? -1.35 : 2.39, r, 5.16, -0.34, pale)
  }
}

function glazed(f, x, i) {
  const { box } = f
  const l = x - 2.09, r = x + 2.09
  box(l, -1.35, -0.49, r, 8.18, -0.38, i >= 4 ? 0x899493 : glass, 9.25)
  if (i < 0) southLights(f, l, r, i)
  else northLights(f, l, r, i)

  // Continue into the glazing skirt where the rendered lawn drops below study grade.
  for (const u of [l, r]) box(u - 0.069, -1.35, -0.39, u + 0.069, 8.18, -0.14, aluminum)
  // Paired bright edges with a darker channel at the two internal divisions.
  for (const u of [l + (r - l) / 3, r - (r - l) / 3]) {
    box(u - 0.11, -1.35, -0.39, u + 0.11, 8.18, -0.17, 0x657575)
    for (const a of [u - 0.11, u + 0.03]) box(a, -1.35, -0.17, a + 0.08, 8.18, -0.1, aluminum)
  }
  for (const y of [0.08, 2.39, 5.12, 8.03]) box(l, y, -0.39, r, y + 0.074, -0.206, aluminum)
}

function entry(f) {
  const { box, face } = f
  box(33.91, -1.35, -1.72, 38.09, 8.18, -1.61, 0x292b2a)
  // The small light in the orange panel reads left of center in the oblique
  // photograph: most of the near side is masked by the entrance pier.
  const l = 36.43, r = 36.87
  const orange = 0xe47426
  panel(f, 33.91, 3.45, l, 6.81, -1.49, orange)
  panel(f, r, 3.45, 38.09, 6.81, -1.49, orange)
  panel(f, l, 3.45, r, 5.25, -1.49, orange)
  panel(f, l, 5.91, r, 6.81, -1.49, orange)
  rectReveal(f, l, 5.25, r, 5.91, { from: -1.49, to: -1.59, color: 0x9d5121 })
  panel(f, l, 5.25, r, 5.91, -1.59, aluminum, 9.25)
  box(33.91, 6.8, -1.62, 38.09, 6.97, -1.4, aluminum)
  for (const x of [33.91, 36]) {
    box(x, -0.2, -1.62, x + 2.09, 2.9, -1.49, glass, 9.375)
    for (const u of [x, x + 2.02]) box(u, 0, -1.5, u + 0.07, 2.91, -1.39, aluminum)
    box(x, 2.84, -1.5, x + 2.09, 2.93, -1.38, aluminum)
  }
  box(33.91, 2.91, -1.62, 38.09, 3.49, -1.44, aluminum)
  face([[33.91, 2.63, 0.62], [38.09, 2.63, 0.62],
    [38.09, 3.55, -1.47], [33.91, 3.55, -1.47]], 0x818785)
  const rib = x => [[x, 2.58, 0.62], [x, 2.69, 0.62], [x, 3.61, -1.47], [x, 3.5, -1.47]]
  for (const u of [33.91, 35.98, 38]) {
    const a = rib(u), b = rib(u + 0.08)
    face(a, aluminum)
    face(b, aluminum)
    face([a[1], b[1], b[2], a[2]], light)
    face([a[0], b[0], b[3], a[3]], aluminum)
  }
  box(33.91, 2.57, 0.54, 38.09, 2.7, 0.68, light)
}

function parkWall(f) {
  const { box, length: w } = f
  let l = 0
  for (let i = -5; i <= 5; i++) {
    const x = 36 + 5.54 * i
    const r = x - 2.09
    box(l, -1.35, -1.74, r, 8.18, 0, stone)
    box(l, -1.35, -0.04, r, 2.44, 0.027, base)
    for (let j = 1; j <= 8; j++) {
      const y = j * 0.91
      box(l, y, -0.04, r, y + 0.019, 0.011, 0xaaa192)
    }
    if (i === 0) entry(f)
    else glazed(f, x, i)
    l = x + 2.09
  }
  box(l, -1.35, -1.74, w, 8.18, 0, stone)
  box(l, -1.35, -0.04, w, 2.44, 0.027, base)
  screen(f, 69.05)
  box(0, 8.18, -1.74, w, 10.29, 0.11, light)
  box(0, 10.05, -0.21, w, 10.41, 0.23, metal)
  box(0, 10.41, -0.31, w, 10.65, 0.33, rim)
  for (let j = 1; j < 48; j++) box(j * 1.5, 8.18, 0.094, j * 1.5 + 0.019, 10.06, 0.117, stone)
  lettering(f, 'QUEENS MUSEUM OF ART', 36, 8.72, 0.138, 15.9, 0.78, metal, 0.88, 0)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  wings(batch, ring, f)
  vault(f)
  parkWall(f)
}
