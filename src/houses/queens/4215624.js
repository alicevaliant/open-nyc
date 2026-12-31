import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { panel } from '../../kit/panel.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'

const roof = 21.69

// Preserve the two map shop fronts: same direction of bay coordinates,
// ground pitch, masonry shader, and Art Deco finish as the original tile.
function ground(batch, p, q, height) {
  const k = TILE / 4096
  const dx = q[0] - p[0], dz = q[1] - p[1], span = Math.hypot(dx, dz)
  const { left, bays, code } = wallPlan(span * k, 22, 1, 12, null, 1931, 'shop')
  const sun = (-dz * 0.86 - dx * 0.51) / span
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const vertex = ([x, z], y, u) => batch.vertex(x * k, y, z * k, 0xe3a68b,
    16 + light * (0.75 + 0.25 * (y + 2) / 24), code, u)
  const y = height - 0.68
  batch.quad(vertex(p, -2, left), vertex(q, -2, left + bays),
    vertex(q, y, left + bays), vertex(p, y, left))
}

function shell(batch, ring, { box }) {
  const plan = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  batch.flat(plan, roof - 0.68, 0x85827c, 5)
  for (const i of [1, 2]) {
    const { face, length } = rowFrame(batch, ring[i], ring[i + 1], -0.68)
    face([[0, -1.32, 0], [length, -1.32, 0], [length, roof, 0], [0, roof, 0]], 0x877365)
  }
  // Elevated clusters behind the parapet. Roof use and machinery unresolved.
  for (const [x, d, right, back, h] of [
    [5.1, 10.8, 13.2, 13.1, 23.12], [12.9, 19.5, 15, 21.7, 24.43],
    [0.5, 29, 4.7, 30.7, 25.14], [10.5, 27.5, 14.8, 30.5, 24.26],
    [11.5, 34.5, 15, 37.7, 25.72],
  ]) box(x, roof - 0.02, -back, right, h, -d, 0x97958e)
}

const buff = 0xb19771, ink = 0x2a282b, black = 0x1d1c21
const silver = 0xc7c5ba, ash = 0x96938b, frame = 0x9e9e95, glass = 0x4d6269
const lights = [[18.7, 20.91], [14.88, 17.01], [10.8, 13.05], [7.11, 9.3]]
const inset = [[19.09, 20.6], [15.41, 16.8], [11.47, 12.94], [7.21, 9.26]]

// From the crown down: base, top, first wing axis and vertical pitch.
const spandrels = [
  [20.94, 22.51, 21.4, 0.28], [17.04, 18.72, 17.54, 0.35],
  [13, 14.88, 13.57, 0.39], [9.4, 10.84, 9.82, 0.27],
]

// The lower ribbon has four lights, but the outer two are narrower.
const lowerWing = [0.19, 0.5, 0.81], lowerCenter = [0.22, 0.5, 0.78]
const ribbon = [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6], paired = [0.5]

function opening(f, l, y, r, h, divisions, transom) {
  const { face, box } = f
  const depth = -0.145
  for (const x of [l, r]) {
    face([[x, y, 0], [x, h, 0], [x, h, depth], [x, y, depth]], 0x746858)
  }
  face([[l, h, 0], [r, h, 0], [r, h, depth], [l, h, depth]], ink)
  box(l, y - 0.042, depth, r, y + 0.04, 0.056, ash)
  panel(f, l, y, r, h, depth, glass, 9.375)
  sashFrame(f, l, y, r, h, {
    stiles: transom ? [0.05, -0.105, frame] : [0.065, depth, -0.065, silver],
    rails: transom ? [0.065, -0.104, ink] : [0.065, depth, -0.072, ink],
    at: [h - 0.065],
  })
  if (transom) {
    panel(f, l, y + 0.03, r, y + 0.52, -0.123, 0x676e6d)
    box(l, y + 0.49, depth, r, y + 0.545, -0.083, ash)
  }
  for (const [j, fraction] of divisions.entries()) {
    const x = l + fraction * (r - l), minor = transom && j % 2 === 0
    const w = minor ? 0.019 : transom ? 0.036 : 0.045
    box(x - w, minor ? y + 0.54 : y, depth, x + w, h, minor ? -0.089 : -0.043, transom ? frame : silver)
  }
}

// Cut each strip around the four openings. The paired center lights are
// shorter than the six-pane outer ones and sit in a field of pale tiles.
function strip(f, l, r, centerBase) {
  const center = centerBase !== undefined
  const rows = center ? inset : lights
  const mid = (l + r) / 2
  let top = center ? 21.22 : 22.9
  rows.forEach(([y, h], i) => {
    const pair = center && i !== 3
    const a = pair ? mid - 0.52 : l, b = pair ? mid + 0.52 : r
    if (center && i === 3) {
      panel(f, l, h, r, 10.74, 0, centerBase)
      panel(f, l, 10.74, r, top, 0, silver)
    } else panel(f, l, h, r, top, 0, center ? silver : buff)
    if (pair) {
      for (const [x, end] of [[l, a], [b, r]]) {
        panel(f, x, y, end, h, 0, silver)
        for (let j = 0; j < 4; j++) {
          const lo = y + j * (h - y) / 4, hi = lo + (h - y) / 4
          panel(f, x, lo, end, lo + 0.019, 0.009, ash)
          const seam = x + (j % 2 ? 0.37 : 0.66)
          panel(f, seam, lo, seam + 0.014, hi, 0.01, ash)
        }
      }
      // Gray panels run all the way from each sill to the dark head beneath it.
      panel(f, a, spandrels[i + 1][1], b, y, 0.017, ash)
      panel(f, a, h, b, spandrels[i][0], 0.017, ash)
    }
    const divisions = center ? (pair ? paired : lowerCenter) : (i === 3 ? lowerWing : ribbon)
    opening(f, a, y, b, h, divisions, !center && i !== 3)
    top = y
  })
  panel(f, l, 5.6, r, top, 0, ink)
}

function tower(f, x, dark) {
  const { box } = f
  strip(f, x - 1.48, x + 1.48, dark ? ink : silver)
  panel(f, x - 1.48, 21.22, x + 1.48, 22.9, 0, buff)
  for (const side of [-1, 1]) {
    for (const [y, h, width] of [[7.46, 10.22, 2.51], [10.22, 18.32, 2.39],
      [18.32, 19.63, 2.08], [19.63, 20.51, 1.78]]) {
      const inner = x + side * 1.48, outer = x + side * width
      box(Math.min(inner, outer), y, -0.02, Math.max(inner, outer), h, 0.077, dark ? ink : ash)
    }
  }
  for (const [y, h, first, pitch] of spandrels) {
    // A wide head over a narrower dark tongue. The pale backing shows
    // through twice on each side, between the three projecting wings.
    const shoulder = first + 2 * pitch + 0.08
    trimBands(f, x, x, [
      [y, shoulder, 1.02, -0.022, 0.19, silver],
      [y + 0.34, shoulder, 0.68, 0.16, 0.232, black],
      [shoulder, h, 1.02, -0.022, 0.232, black],
    ])
    bars(f, { x: x - 0.95, count: 2, pitch: 1.9 }, [0, 1, 2].map(i => {
      const level = first + i * pitch
      return [0.27, level - 0.08, level + 0.08, -0.02, 0.32, ink]
    }))
  }
}

// Paired ochre curls, interpreted in low relief on a darker corner plaque.
function fan(f, x, side) {
  const { face, box } = f
  box(x - 0.94, 21.88, -0.025, x + 0.94, 22.82, 0.057, 0x786348)
  function curl(t, r) {
    const angle = 1.12 * Math.PI - t * 1.88 * Math.PI
    return [x + side * (1.03 - t * 0.8) * r * Math.cos(angle),
      22.29 + (0.52 - t * 0.37) * r * Math.sin(angle), 0.104]
  }
  for (let j = 0; j < 15; j++) {
    const a = j / 15, b = (j + 0.91) / 15
    face([curl(a, 0.42), curl(a, 1), curl(b, 1), curl(b, 0.42)], j % 2 ? 0xdba04a : 0xe6b45e)
  }
}

function parapet({ box, length }, start, end) {
  box(0, roof - 0.01, -0.32, length, 22.9, -0.01, buff)
  for (const [l, r, y, h] of [[start - 0.34, end + 0.34, 22.9, 23.19], [start, end, 23.19, 23.6]]) {
    box(l, y, -0.32, r, h, 0, buff)
    box(l - 0.04, h - 0.053, -0.34, r + 0.04, h, 0.046, silver)
  }
}

function avenue(f) {
  const { length } = f
  for (const [l, r] of [[0, 0.09], [3.74, 6.17], [9.13, 11.68], [15.22, length]]) {
    panel(f, l, 5.6, r, 7.49, 0, ink)
    panel(f, l, 7.49, r, 22.9, 0, buff)
  }
  strip(f, 0.09, 3.74)
  strip(f, 11.68, 15.22)
  tower(f, 7.65, true)
  parapet(f, 1.12, 14.1)
  fan(f, 1.03, 1)
  fan(f, length - 1.05, -1)
}

// At the grazing angle only the nearest two stacks and their ribbon
// windows read. Use the front dimensions for the return; stop at plain mass.
function boulevard(f) {
  const { length } = f
  let last = 0
  for (const [l, r, spine] of [[14.4, 17.6], [18.73, 21.69, true], [22.84, 26.04],
    [26.69, 29.94], [31.02, 33.98, true], [35.06, length - 0.1]]) {
    panel(f, last, 5.6, l, 7.49, 0, ash)
    panel(f, last, 7.49, l, 22.9, 0, buff)
    if (spine) tower(f, (l + r) / 2, false)
    else strip(f, l, r)
    last = r
  }
  panel(f, last, 5.6, length, 22.9, 0, buff)
  parapet(f, 0.82, length - 0.92)
}

export function draw(batch, spec) {
  const [a, b, , d] = spec.ring
  const front = rowFrame(batch, a, b, -0.68)
  shell(batch, spec.ring, front)
  ground(batch, b, a, 5.6)
  ground(batch, a, d, 5.6)
  avenue(front)
  boulevard(rowFrame(batch, d, a, -0.68))
}
