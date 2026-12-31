import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { turned } from '../../kit/profiles.js'

const stone = 0xe0d6c4, pale = 0xf0e8d8, ash = 0xc1b29e, joint = 0x807365
const bronze = 0x433d3a, iron = 0x282732, blue = 0x24558c, pane = 0xb3c1ca

// Local x runs west; z points out to Eastern Parkway. Split the long block
// at its two roof steps. Keep the small jog on the east wing's rear wall.
function shell({ face, box }, ring) {
  const [[a, b], [c, d]] = ring
  const scale = TILE / (4096 * Math.hypot(c - a, d - b))
  const plan = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * scale,
    ((z - b) * (c - a) - (x - a) * (d - b)) * scale,
  ])
  const at = ([x, z], y) => [x, y, z]
  const roof = (...points) => face(points, 0x968b80, 5)
  const wall = (p, q, y, base = -0.55) => face([at(p, base), at(q, base), at(q, y), at(p, y)], ash)
  function cut(x, [u, v], [s, t]) {
    return [x, v + (t - v) * (x - u) / (s - u)]
  }
  const [e, w, nw, l, backL, backR, r, jog, step, ne] = plan
  const east = [19.9, 0], west = [82.6, 0], p = cut(19.9, jog, r), q = cut(82.6, nw, l)
  const low = 16.42, high = 20.9
  for (const end of [[p, jog, step, ne, e, east], [west, w, nw, q]]) {
    for (let i = 1; i < end.length; i++) wall(end[i - 1], end[i], low)
  }
  roof(...[e, east, p, jog].map(t => at(t, low)))
  roof(...[e, jog, step].map(t => at(t, low)))
  roof(...[e, step, ne].map(t => at(t, low)))
  roof(...[west, w, nw, q].map(t => at(t, low)))
  for (const [x, end] of [[0, east[0]], [west[0], w[0]]]) {
    box(x, low, -0.32, end, 17.23, 0.21, stone)
    box(x, 16.24, -0.25, end, 16.53, 0.55, pale)
    box(x, 6.62, -0.12, end, 6.87, 0.15, stone)
  }
  wall(east, p, high, low)
  wall(west, q, high, low)
  wall(p, r, high)
  wall(q, l, high)
  roof(...[east, west, q, l].map(t => at(t, high)))
  roof(...[east, l, r, p].map(t => at(t, high)))
  // Rear gable dies into a hip approximately eight metres before the end.
  wall(l, backL, high)
  wall(backL, backR, high)
  wall(backR, r, high)
  const start = [51.4, 25, -19.62], end = [51.4, 25, -38.95]
  roof(at(l, high), at(backL, high), end, start)
  roof(at(r, high), at(backR, high), end, start)
  roof(at(backL, high), at(backR, high), end)
  face([at(l, high), at(r, high), start], ash)
  for (const [x, right, far, near, y] of [
    [30.9, 39.3, 18.2, 7.3, 24.5], [63.5, 72, 18.2, 7.3, 24.5], [48, 54.8, 19.5, 16.1, 29.88],
  ]) {
    box(x, high - 0.02, -far, right, y - 0.18, -near, joint)
    box(x - 0.08, y - 0.18, -far - 0.08, right + 0.08, y, -near + 0.08, 0x988f85, 5)
  }
}

// Openings are real recesses between solid piers. Upper windows share one
// deep reveal, with dark spandrels between the three tiers of sashes.
function bay(f, x, span, door) {
  const { box } = f
  const recess = (rad, y, h, base, top, depth, color) => {
    const l = x - rad, r = x + rad
    // Adjacent bays share their sides; only line the four exposed returns.
    panel(f, x - span, base, l, top, 0, color)
    panel(f, r, base, x + span, top, 0, color)
    panel(f, l, base, r, y, 0, color)
    panel(f, l, h, r, top, 0, color)
    rectReveal(f, l, y, r, h, { to: -depth, color, light: [1.06, 0.74, 0.56, 0.83] })
    panel(f, x - span, base, x + span, top, -depth - 0.1, color, 0, 0.82)
    panel(f, l, y, r, h, -depth, iron)
  }
  recess(door ? 1.08 : 1.35, door ? 1.14 : 1.75, door ? 5.65 : 5.6, -0.55, 7.3, 0.27, stone)
  if (door) entrance(f, x)
  else {
    for (const u of [x - 1.3, x + 0.04]) {
      panel(f, u, 1.8, u + 1.26, 5.55, -0.24, 0x423f43)
      panel(f, u, 3.69, u + 1.26, 3.77, -0.2, iron)
    }
    box(x - 1.44, 1.6, -0.1, x + 1.44, 1.75, 0.18, ash)
  }
  // Horizontal joints terminate at the jambs, not over the glazing.
  for (let i = 0; i < 12; i++) {
    const y = 0.36 + i * 0.56
    const stop = y > 5.65 || y < (door ? 1.14 : 1.75) ? 0 : door ? 1.08 : 1.35
    panel(f, x - span, y, x - stop, y + 0.029, 0.012, joint)
    panel(f, x + stop, y, x + span, y + 0.029, 0.012, joint)
  }
  recess(1.32, 7.57, 18.55, 7.3, 20.9, 0.55, ash)
  // The meeting rail stops at the two heavy stiles; side lights run full height.
  box(x - 1.32, 10.08, -0.54, x + 1.32, 11.48, -0.18, iron)
  for (const [y, h] of [[7.57, 10.08], [11.6, 14.08], [16, 18.55]]) {
    const rail = y + 0.55 * (h - y)
    for (const l of [x - 1.27, x + 0.86]) panel(f, l, y + 0.06, l + 0.41, h - 0.06, -0.49, pane)
    panel(f, x - 0.75, y + 0.06, x + 0.75, rail, -0.49, 0x95a6b6)
    panel(f, x - 0.75, rail + 0.09, x + 0.75, h - 0.06, -0.49, pane)
    sashFrame(f, x - 0.86, y, x + 0.86, h, {
      stiles: [0.11, -0.54, -0.32, bronze], rails: [0.09, -0.41, bronze], at: [rail], inset: 0.11,
    })
    box(x - 1.35, y - 0.12, -0.53, x + 1.35, y, -0.28, ash)
  }
  for (const y of [14.18, 15.77, 15.93]) box(x - 1.38, y, -0.54, x + 1.38, y + 0.09, -0.21, pale)
  panel(f, x - 1.29, 14.27, x + 1.29, 15.77, -0.39, stone)
}

function order(f, x) {
  const { box, face } = f
  const ledge = (y, h, r, color) => box(x - r, y, -0.06, x + r, h, 0.38 + r, color)
  ledge(7.1, 7.43, 0.96, joint)
  ledge(7.43, 7.59, 0.91, pale)
  ledge(7.59, 7.74, 0.85, ash)
  const p = (i, r, y) => [x + r * Math.cos(i * Math.PI / 32), y, 0.1 + r * Math.sin(i * Math.PI / 32)]
  for (let i = 0; i < 32; i++) {
    const flute = j => j % 2 ? 0.72 : 0.81
    face([p(i, flute(i), 7.74), p(i + 1, flute(i + 1), 7.74),
      p(i + 1, flute(i + 1) - 0.09, 17.86), p(i, flute(i) - 0.09, 17.86)], i % 2 ? ash : pale)
  }
  box(x - 0.69, 7.74, -0.015, x + 0.69, 17.86, 0.11, ash)
  // Flared bell above the narrow collar. Each folded leaf has two distinct
  // wings sharing a raised rib, not a second face over the same centre.
  turned(f, x, 0.1, {
    profile: [[17.8, 0.74], [17.93, 0.84], [18.04, 0.73], [19.27, 0.96]], color: joint, segments: 16,
  })
  for (let i = 2; i < 32; i += 4) {
    const high = i % 8 === 2, shoulder = high ? 18.95 : 18.58
    const root = p(i, 0.73, 18.03), rib = p(i, high ? 1.29 : 1.14, shoulder)
    for (const side of [-1, 1]) {
      const edge = i + side * 1.9
      face([root, p(edge, 0.98, shoulder - 0.23), p(edge, high ? 1.17 : 1.04, shoulder + 0.2), rib],
        side === 1 ? pale : ash)
    }
  }
  ledge(19.27, 19.54, 1.02, stone)
}

function entrance(f, x) {
  const { box, face } = f
  for (const side of [-1, 1]) {
    const post = x + 1.31 * side, leaf = x + 0.51 * side
    box(post - 0.22, 1.12, -0.05, post + 0.22, 5.85, 0.21, ash)
    box(post - 0.13, 1.13, 0.2, post + 0.13, 5.85, 0.27, pale)
    box(post - 0.17, 5.5, 0.19, post + 0.17, 6.36, 0.39, stone)
    box(leaf - 0.48, 1.14, -0.26, leaf + 0.48, 3.65, -0.16, blue)
    panel(f, leaf - 0.29, 2.71, leaf + 0.29, 3.47, -0.14, 0x252d40)
    box(x + 0.11 * side - 0.022, 2.01, -0.16, x + 0.11 * side + 0.022, 2.4, -0.075, pale)
  }
  box(x - 1.6, 5.65, -0.03, x + 1.6, 6.39, 0.18, stone)
  for (const y of [5.7, 5.83, 6.24]) box(x - 1.34, y, 0.16, x + 1.34, y + 0.08, 0.3, pale)
  for (let i = -9; i <= 9; i++) {
    const u = x + i * 0.164
    box(u - 0.049, 6.32, 0.17, u + 0.049, 6.39, 0.32, ash)
  }
  box(x - 1.8, 6.39, -0.05, x + 1.8, 6.54, 0.4, ash)
  box(x - 1.92, 6.54, -0.05, x + 1.92, 6.72, 0.55, pale)
  for (const y of [3.65, 4.62]) box(x - 1.04, y, -0.25, x + 1.04, y + 0.07, -0.12, blue)
  for (let i = -2; i <= 2; i++) {
    const mid = x + i * 0.4
    panel(f, mid - 0.025, 3.72, mid + 0.025, 4.62, -0.2, blue)
    for (const y of [4.69, 5.14]) {
      for (const dir of [1, -1]) {
        const l = mid - 0.19 * dir, r = mid + 0.19 * dir
        face([[l, y, -0.21], [l, y + 0.06, -0.21], [r, y + 0.45, -0.21], [r, y + 0.39, -0.21]], blue)
      }
    }
  }
}

function center({ face, box }, x) {
  const rim = (i, r, z) => [x + 0.58 * r * Math.sin(i * Math.PI / 10), 7.42 + 0.78 * r * Math.cos(i * Math.PI / 10), z]
  for (let i = 0; i < 20; i++) {
    face([rim(i, 1, 1.38), rim(i + 1, 1, 1.38), rim(i + 1, 0.83, 1.48), rim(i, 0.83, 1.48)], ash)
    face([rim(i, 1, 1.38), rim(i + 1, 1, 1.38), rim(i + 1, 1, 1.1), rim(i, 1, 1.1)], joint)
    face([[x, 7.42, 1.41], rim(i, 0.83, 1.48), rim(i + 1, 0.83, 1.48)], pale)
  }
  for (const side of [-1, 1]) {
    const scroll = (i, offset) => {
      const angle = i * Math.PI / 8, radius = 0.52 - i * 0.024 + offset
      return [x + side * (1 + Math.cos(angle) * radius), 7.24 + radius * Math.sin(angle), 1.41]
    }
    face([[x, 6.78, 1.32], [x + side * 1.86, 6.78, 1.32], [x + side * 0.46, 7.73, 1.32]], joint)
    for (let i = 3; i < 20; i++) {
      face([scroll(i, 0), scroll(i + 1, 0), scroll(i + 1, 0.075), scroll(i, 0.075)], pale)
    }
  }
  box(x - 1.89, 6.68, 0.49, x + 1.89, 6.83, 1.43, ash)
  box(x - 0.036, 6.94, 1.39, x + 0.036, 7.91, 1.52, bronze)
  box(x - 0.31, 7.56, 1.39, x + 0.31, 7.63, 1.53, bronze)
  const hood = (i, z) => [x + 1.23 * Math.cos(i * Math.PI / 12), 4.03 + 0.64 * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < 12; i++) {
    face([hood(i, 0), hood(i, 1.02), hood(i + 1, 1.02), hood(i + 1, 0)], blue)
    face([[x, 3.74, 1.02], hood(i, 1.02), hood(i + 1, 1.02)], blue)
  }
  box(x - 1.23, 3.74, -0.05, x + 1.23, 4.03, 1.01, 0x123963)
}

function stair({ box, face }, x, pitch) {
  box(x - 7.1, -0.42, -0.06, x + 7.1, 1.14, 4.41, ash)
  for (let i = 1; i <= 8; i++) {
    const z = 4.41 + 0.36 * i, y = 1.14 - i * 0.127
    box(x - 7.1, -0.36, z - 0.36, x + 7.1, y, z, i % 2 ? ash : stone)
  }
  for (const side of [-1, 1]) {
    const p = x + side * 7.57
    box(p - 0.57, -0.41, -0.05, p + 0.57, 2.45, 6.31, ash)
    box(p - 0.64, 2.45, -0.05, p + 0.64, 2.6, 6.41, pale)
    box(p - 0.06, 2.6, 4.97, p + 0.06, 4.4, 5.09, iron)
    box(p - 0.19, 4.4, 4.84, p + 0.19, 4.93, 5.22, 0xe2cea4)
    box(p - 0.25, 4.93, 4.78, p + 0.25, 5.05, 5.28, iron)
    for (const r of [x + side * pitch / 2, x + side * 6.89]) {
      box(r - 0.03, 2.12, 1.81, r + 0.03, 2.19, 4.41, iron)
      for (const t of [r - 0.03, r + 0.03])
        face([[t, 2.19, 4.41], [t, 2.12, 4.41], [t, 1.1, 7.29], [t, 1.17, 7.29]], iron)
      for (let i = 0; i < 7; i++) {
        const z = 1.85 + i * 0.9, drop = Math.max(0, (z - 4.41) * 0.354)
        box(r - 0.032, 0.86 - drop, z - 0.03, r + 0.032, 2.16 - drop, z + 0.03, iron)
      }
    }
  }
}

export function draw(batch, { ring, fit: { axis, pitch } }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box } = frame
  shell(frame, ring)
  for (let i = -5; i <= 5; i++) bay(frame, axis + pitch * i, pitch / 2, Math.abs(i) <= 1)
  for (let i = -5.5; i <= 5.5; i++) order(frame, axis + pitch * i)
  for (const [x, r] of [[19.9, axis - 5.5 * pitch], [axis + 5.5 * pitch, 82.6]])
    box(x, -0.55, -0.3, r, 20.9, 0, stone)
  for (const [y, top, z, color] of [
    [6.67, 6.86, 0.49, ash], [6.86, 7.12, 1.21, stone], [7.12, 7.26, 1.28, pale],
    [19.54, 19.83, 1.39, pale], [19.83, 21.26, 1.08, stone], [21.26, 21.62, 1.36, joint],
    [21.62, 21.98, 1.79, pale], [21.98, 22.3, 1.88, ash],
  ]) box(19.9, y, -0.35, 82.6, top, z, color)
  center(frame, axis)
  stair(frame, axis, pitch)
}
