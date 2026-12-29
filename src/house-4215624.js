import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'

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

const buff = 0xb19771, ink = 0x2a282b, black = 0x1d1c21, edge = 0x4b494b
const silver = 0xc7c5ba, ash = 0x96938b, frame = 0x9e9e95, glass = 0x4d6269
const lights = [[18.7, 20.91], [14.88, 17.01], [10.8, 13.05], [7.11, 9.3]]
const inset = [[19.09, 20.6], [15.41, 16.8], [11.47, 12.94], [7.21, 9.26]]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function opening(f, l, y, r, h, columns, transom) {
  const { face, box } = f
  const depth = -0.145
  for (const x of [l, r]) {
    face([[x, y, 0], [x, h, 0], [x, h, depth], [x, y, depth]], 0x746858)
  }
  face([[l, h, 0], [r, h, 0], [r, h, depth], [l, h, depth]], ink)
  box(l, y - 0.042, depth, r, y + 0.04, 0.056, ash)
  panel(f, l, y, r, h, depth, glass, 9.375)
  for (const x of [l, r - 0.05]) panel(f, x, y, x + 0.05, h, -0.105, frame)
  panel(f, l, h - 0.065, r, h, -0.104, ink)
  if (transom) {
    panel(f, l, y + 0.03, r, y + 0.52, -0.123, 0x676e6d)
    box(l, y + 0.49, depth, r, y + 0.545, -0.083, ash)
  }
  for (let j = 1; j < columns; j++) {
    const x = l + j * (r - l) / columns, minor = transom && j % 2
    const w = minor ? 0.019 : 0.036
    box(x - w, minor ? y + 0.54 : y, depth, x + w, h, minor ? -0.089 : -0.043, frame)
  }
}

// Cut each strip around the four openings. The paired center lights are
// shorter than the six-pane outer ones and sit in a field of pale tiles.
function strip(f, l, r, center = false) {
  const rows = center ? inset : lights
  const mid = (l + r) / 2
  let top = center ? 21.22 : 22.9
  rows.forEach(([y, h], i) => {
    const pair = center && i !== 3
    const a = pair ? mid - 0.52 : l, b = pair ? mid + 0.52 : r
    panel(f, l, h, r, top, 0, center ? silver : buff)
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
      panel(f, a, y - 0.33, b, y, 0.017, ash)
    }
    opening(f, a, y, b, h, pair ? 2 : i === 3 ? 4 : 6, !center && i !== 3)
    top = y
  })
  panel(f, l, 5.6, r, top, 0, ink)
}

function tower(f, x, dark) {
  const { box } = f
  strip(f, x - 1.48, x + 1.48, true)
  panel(f, x - 1.48, 21.22, x + 1.48, 22.9, 0, buff)
  for (const side of [-1, 1]) {
    for (const [y, h, width] of [[7.46, 10.22, 2.51], [10.22, 18.32, 2.39],
      [18.32, 19.63, 2.08], [19.63, 20.51, 1.78]]) {
      const inner = x + side * 1.48, outer = x + side * width
      box(Math.min(inner, outer), y, -0.02, Math.max(inner, outer), h, 0.077, dark ? ink : ash)
    }
  }
  for (const [y, h] of [[9.4, 10.84], [13, 14.88], [17.04, 18.72], [20.94, 22.51]]) {
    box(x - 1.02, y, -0.022, x + 1.02, h, 0.19, silver)
    box(x - 1.03, y + 0.34, 0.16, x + 1.03, h, 0.232, black)
    for (let i = 1; i < 11; i++) {
      const p = x - 1.02 + i * 0.186
      panel(f, p - 0.019, y + 0.36, p + 0.019, h, 0.24, edge)
    }
    for (const side of [-1, 1]) {
      const p = x + side * 0.95
      for (let i = 0; i < 3; i++) {
        const z = y + 0.39 + i * (h - y - 0.73) / 2
        box(p - 0.27, z, -0.02, p + 0.27, z + 0.119, 0.32, ink)
      }
    }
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
