import { lettering } from '../../lettering.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

// NYPL Library Services Center, Thomson Avenue. The two truck bays share
// a valance but not a shutter position. Positive z faces the avenue.
const brick = 0x80513e, inset = 0x704536, coping = 0xe5e2cb, concrete = 0xd3d2bf
const iron = 0x383f42, steel = 0x697377, dark = 0x252c2f, glass = 0x4f6a7a

function ribbon(f, l, right, y, h, upper = false) {
  const { box, face } = f
  box(l, y - 0.094, -0.41, right, y, -0.037, concrete)
  box(l, h, -0.39, right, h + 0.076, -0.136, iron)
  // The pale ends below the lamps read much wider than the thin jambs
  // above. Approximate those visible returns by a splay into the glazing.
  const r = upper ? right : right - 1.16
  if (!upper) {
    face([[r, y, -0.351], [right, y, -0.162], [right, h, -0.162], [r, h, -0.351]], concrete, 0, 0.84)
  }
  sashFrame(f, l, y, r, h, {
    stiles: [0.095, -0.36, -0.211, dark],
    rails: [0.075, -0.36, -0.211, iron], at: [y, h - 0.075], inset: 0.095,
  })
  // Seven pitches above, six beneath the lamps and four behind the short wall.
  const n = Math.round((r - l) / 1.23), w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + w * i
    panel(f, x, y, x + w, h, -0.351, upper ? glass : 0x41595e, i % 3 === 0 ? 9.375 : 9.25)
    if (i) box(x - 0.043, y, -0.363, x + 0.043, h, -0.23, iron)
  }
  if (upper) box(l, h - 0.454, -0.366, r, h - 0.399, -0.229, iron)
  return r
}

function dock(f, l, r, open) {
  const { face, box } = f, top = 5.52
  for (const x of [l, r - 0.105]) box(x, 0, -0.53, x + 0.105, top, 0.068, steel)
  l += 0.105
  r -= 0.105
  const y = open ? 4.79 : 0.06
  if (open) {
    // Shaded recess, not a through opening or a surveyed interior.
    panel(f, l, -0.08, r, y, -4.9, 0x171a20)
    for (const x of [l, r]) face([[x, 0, -4.9], [x, 0, -0.33], [x, y, -0.33], [x, y, -4.9]], iron)
    for (const t of [0.014, y]) {
      face([[l, t, -4.91], [r, t, -4.91], [r, t, -0.25], [l, t, -0.25]], dark)
    }
    // Bright strips below transverse steelwork, set back under the raised door.
    for (const z of [-1.35, -3.07]) {
      box(l, y - 0.24, z - 0.1, r, y, z + 0.22, iron)
      for (const x of [l + 1.1, r - 2.78]) box(x, y - 0.33, z, x + 1.74, y - 0.24, z + 0.14, 0xffffd7)
    }
  }
  panel(f, l, y, r, top, -0.251, steel)
  for (let t = y + 0.13; t < top - 0.02; t += 0.139) panel(f, l, t, r, t + 0.019, -0.233, 0x596366)
  if (!open) box(l, 1.9, -0.26, r, 2.36, -0.218, 0x939e9e)
  for (const x of [l, r - 0.09]) box(x, 0, -0.33, x + 0.09, top, -0.128, dark)
  box(l, y - 0.056, -0.306, r, y + 0.13, -0.152, 0xd2b14a)
}

// The steelwork at the low windows sits outboard of the glazing; the
// masonry drops a course group before the freestanding screen at right.
function rail({ box, face }, l, r, y, h, z) {
  for (let x = l; x < r; x += 0.183) {
    face([[x, y, z], [x + 0.033, y, z], [x + 0.033, h, z], [x, h, z]], iron)
  }
  for (const t of [y + 0.09, h - 0.085]) box(l, t, z - 0.034, r, t + 0.046, z + 0.031, iron)
  const n = Math.ceil((r - l) / 2.74)
  for (let i = 0; i <= n; i++) {
    const x = l + (r - l) * i / n
    box(x - 0.039, y, z - 0.044, x + 0.039, h + 0.054, z + 0.044, dark)
  }
}

function fences(f) {
  for (const [l, r, h] of [[19.34, 23.19, 1.15], [23.19, 26.54, 0.672], [28.11, 45.11, 0.368]]) {
    f.box(l, -1.08, 0.757, r, h, 1.04, brick)
    f.box(l - 0.035, h, 0.719, r + 0.035, h + 0.074, 1.086, concrete)
    rail(f, l, r, h + 0.074, 2.65, 0.908)
  }
  rail(f, 46.23, 54.64, -0.024, 2.99, 0.967)
  for (const x of [19.13, 27.82, 45.88]) f.box(x - 0.081, -0.61, 0.752, x + 0.081, 2.83, 1.053, iron)
}

function spandrel(f, l, r, y, h) {
  rectReveal(f, l, y, r, h, { from: -0.162, to: -0.586, color: brick, light: [0.56, 0.83, 1.06, 0.74] })
  panel(f, l, y, r, h, -0.586, inset)
  panel(f, l, y, r, h, -0.162, brick, brickFace)
  panel(f, l, y, l + 0.23, h, -0.142, inset, brickFace)
  panel(f, l, h - 0.139, r, h, -0.138, inset, brickFace)
}

function avenue(f, top) {
  const { box, length } = f, bay = length / 6
  for (let i = 0; i <= 6; i++) {
    const x = i * bay
    box(Math.max(x - 0.267, 0), -1.4, -0.64, Math.min(x + 0.267, length), top, 0.022, concrete)
    if (i === 6) continue
    const l = x + 0.267, r = x + bay - 0.267, mid = (l + r) / 2
    spandrel(f, l, r, 10.654, top - 0.37)
    ribbon(f, l, r, 9.448, 10.654, true)
    spandrel(f, l, r, 6.115, 9.366)
    // A short, outward facing lamp casts a long shadow on each brick panel.
    box(mid - 0.12, 6.848, -0.169, mid + 0.12, 7.061, 0.056, dark)
    box(mid - 0.203, 6.863, 0.038, mid + 0.203, 7.097, 0.306, iron)
    if (i < 2) {
      dock(f, l, r, i === 0)
      continue
    }
    ribbon(f, l, r, 4.908, 6.115)
    spandrel(f, l, r, 2.633, 4.821)
    box(l, -1.4, -0.586, r, 1.132, -0.162, inset)
    if (i === 5) {
      // The screen occludes the rightmost lower panel.
      panel(f, l, 1.132, r, 2.633, -0.224, inset)
      continue
    }
    const start = i === 2 ? l + 3.05 : l + 0.366
    box(l, 1.132, -0.586, start, 2.633, -0.162, brick)
    const end = ribbon(f, start, r, 1.22, 2.633)
    for (let a = start + 0.14; a + 0.029 < end; a += 0.197) panel(f, a, 1.22, a + 0.029, 2.633, -0.079, iron)
  }
  box(0, top - 0.39, -0.644, length, top, 0.039, coping)
  box(0, 5.472, -0.31, bay * 2 + 0.18, 6.123, 0.342, steel)
  box(0, 6.06, -0.314, bay * 2 + 0.19, 6.142, 0.369, iron)
  // The pier guards continue up in grey above their yellow feet.
  for (const x of [bay, 2 * bay]) box(x - 0.19, -0.3, 0.018, x + 0.19, 5.04, 0.156, steel)
  for (const x of [0.286, bay, 2 * bay]) box(x - 0.095, -1.3, 0.147, x + 0.095, 1.322, 0.336, 0xeebf48)
  lettering(f, 'NO PARKING', 1.5 * bay, 2.397, -0.211, 2.85, 0.346, 0xe1d7a3, 0.86, 0)
  lettering(f, 'ACTIVE DRIVEWAY', 1.5 * bay, 1.452, -0.211, 4.533, 0.346, 0xe1d7a3, 0.86, 0)
}

// Local (x, depth) converted to rowFrame's (x, y, -depth). The long
// depressed strip by the loading bays turns sharply down near d=10.
function roof(f) {
  const { box, face } = f, deck = 13.86, membrane = 0x86847e
  const flat = (...points) => face(points.map(([x, d]) => [x, deck, -d]), membrane, 5)
  flat([9.54, 0.44], [54.92, 0.44], [54.986, 54.471], [9.54, 54.471])
  flat([9.54, 32], [9.54, 54.471], [-0.145, 54.471], [-0.085, 32])
  flat([-0.145, 54.471], [27.527, 54.471], [27.661, 71.883], [-0.157, 59.014])
  const ramps = [[0.43, 13.72], [10, 13.046], [32, 9.746]]
  for (let i = 1; i < ramps.length; i++) {
    const [a, y] = ramps[i - 1], [b, h] = ramps[i]
    face([[0, y, -a], [9.54, y, -a], [9.54, h, -b], [-0.08, h, -b]], 0x6b6963, 5)
    face([[9.54, y, -a], [9.54, 14.28, -a], [9.54, 14.28, -b], [9.54, h, -b]], inset)
  }
  box(0, 9.64, -32.18, 9.68, 14.19, -32, concrete)
  box(9.54, 13.74, -32, 9.73, 14.28, -0.39, concrete)
  box(0, 13.57, -0.49, f.length, 14.78, -0.242, inset)
  // Raised groups are scan envelopes. Individual machines aren't resolved.
  for (const [l, r, a, b, h] of [
    [50.03, 54.27, 1.11, 27.84, 17.08], [49.26, 54.46, 16.16, 20.25, 22.87],
    [52.32, 54.25, 9.48, 11.97, 18.26], [22.48, 25.75, 22.73, 31.92, 17.23],
    [40.65, 43.94, 27.22, 36.67, 17.215], [40.83, 48.18, 38.3, 44.61, 17.26],
    [45.12, 52.94, 46.15, 52.65, 17.24], [2.1, 7.56, 45.94, 55.52, 17.075],
    [3.42, 10.23, 55.53, 58.69, 17.2], [24.19, 27.12, 64.21, 69.96, 16.81],
  ]) {
    box(l, 13.77, -b, r, h - 0.144, -a, steel)
    box(l - 0.051, h - 0.144, -b - 0.056, r + 0.051, h, -a + 0.057, 0xb8bcb5)
  }
  for (const x of [9.54, 30.55, 52.43]) {
    box(x - 0.056, 13.811, -0.91, x + 0.056, 19.615, -0.795, concrete)
    box(x - 0.19, 19.561, -1.01, x + 0.19, 19.795, -0.68, dark)
  }
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  avenue(front, 15.02)
  for (let i = 1; i < ring.length; i++) {
    // No photographs of the service court: plain brick inside a pale rim.
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    f.box(0, -1.4, -0.264, f.length, 14.633, 0, inset)
    f.box(0, 14.633, -0.342, f.length, 15.02, 0.014, coping)
  }
  fences(front)
  roof(front)
}
