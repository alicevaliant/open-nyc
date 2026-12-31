import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { depthPlan } from '../../kit/plan.js'

const brick = 0xae927b, stone = 0xdac8b2, warm = 0xc5ab92, shade = 0x624936
const iron = 0x342d2c, glass = 0x4c5860, slate = 0x786e68
const grade = -0.68

// Front deck, shallow ridge, then a fall to the low irregular service roofs.
function shell(f, ring) {
  const { face, length: w } = f
  const outline = depthPlan(ring)
  const left = d => outline[11][0] * d / outline[11][1]
  const right = d => w + (outline[2][0] - w) * d / outline[2][1]
  function section(d, height) {
    return [left(d), 14.7, 24.8, 26, right(d)].map(x => [x, height(x), -d])
  }
  const deck = x => x <= 24.8 ? 15.51 : 16.33
  const ridge = x => 17.11 - 0.067 * Math.abs(x - 14.7)
  const strips = [section(0, deck), section(4, deck), section(7.4, ridge), section(22, ridge),
    section(25.5, () => 15.72), section(27.15, () => 15.55)]
  function wall(p, q, low = -0.45) {
    face([[p[0], low, p[2]], [q[0], low, q[2]], q, p], brick, 0, 0.78)
  }
  for (let i = 1; i < strips.length; i++) {
    const p = strips[i - 1], q = strips[i]
    for (let j = 0; j < 4; j++) face([p[j], p[j + 1], q[j + 1], q[j]], slate, 5)
    for (const j of [0, 4]) wall(p[j], q[j])
  }
  const rear = strips.at(-1)
  wall(rear[0], rear[4], 7.6)
  const low = [[left(27.15), 27.15], [right(27.15), 27.15], ...outline.slice(2)]
  const lid = low.map(([x, d]) => [x, 7.6, -d])
  for (let j = 1; j < lid.length; j++) wall(lid[j], lid[(j + 1) % lid.length])
  const tris = earcut(low.flat())
  for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(j => lid[j]), slate, 5)
}

// Semicircular openings piercing a blank brick shader. Rows occupy separate fields.
function sash(f, x, y, h, w, top) {
  const { box, face, bond } = f
  const d = w / 2, l = x - d, r = x + d, spring = h - d
  const z = -0.19
  const pane = h > 15 ? 0x77838c : glass
  panel(f, l, y, r, spring, z, pane, 9.375)
  for (const side of [l, r]) {
    face([[side, y, 0], [side, spring, 0], [side, spring, z], [side, y, z]], shade)
    panel(f, side - 0.035, y, side + 0.035, spring, z + 0.018, iron)
  }
  const p = (i, depth) => [x - d * Math.cos(i * Math.PI / 8), spring + d * Math.sin(i * Math.PI / 8), depth]
  for (let i = 0; i < 8; i++) {
    const a = p(i, 0), b = p(i + 1, 0)
    bond([a, b, [b[0], top, 0], [a[0], top, 0]])
    face([a, b, p(i + 1, z), p(i, z)], shade)
    face([[x, spring, z], p(i, z), p(i + 1, z)], pane, 9.375)
    const edge = k => [x - (d + 0.075) * Math.cos(k * Math.PI / 8),
      spring + (d + 0.075) * Math.sin(k * Math.PI / 8), 0.018]
    face([a, b, edge(i + 1), edge(i)], 0x84614c)
  }
  panel(f, l, h - 0.56 * (h - y), r, h - 0.56 * (h - y) + 0.07, z + 0.025, iron)
  panel(f, x - 0.021, y, x + 0.021, h - 0.56 * (h - y), z + 0.022, iron)
  box(l - 0.06, y - 0.09, -0.22, r + 0.06, y, 0.085, warm)
}

function upper(f, lights, cap) {
  const { bond, length: w, box } = f
  function wall(l, y, r, h) {
    bond([[l, y, 0], [r, y, 0], [r, h, 0], [l, h, 0]])
  }
  function field(l, r, rows) {
    let low = 9.2
    for (const i of rows) {
      const [y, h, width, ...axes] = lights[i]
      if (low < y) wall(l, low, r, y)
      let start = l
      for (const x of axes) {
        wall(start, Math.max(y, low), x - width / 2, h + 0.12)
        sash(f, x, y, h, width, h + 0.12)
        start = x + width / 2
      }
      wall(start, Math.max(y, low), r, h + 0.12)
      low = h + 0.12
    }
    wall(l, low, r, cap)
  }
  // Close subpixel seams behind the junctions of the brick panels.
  panel(f, 0, 9.15, w, 15.58, -0.27, brick)
  field(0, 12, [0, 1])
  field(12, 27.5, [2, 3])
  field(27.5, w, [4, 5, 6])
  box(0, 15.45, -0.32, w, cap - 0.09, -0.025, brick)
  const step = w / 60
  for (let i = 0; i < 60; i++) {
    const cx = (i + 0.5) * step
    for (let j = 0; j < 6; j++) {
      const point = (k, r, z) => [cx - r * Math.cos(k * Math.PI / 6), 16.03 + r * Math.sin(k * Math.PI / 6), z]
      f.face([point(j, 0.254, 0.094), point(j + 1, 0.254, 0.094), point(j + 1, 0.339, 0.094), point(j, 0.339, 0.094)], 0xac8870)
      f.face([point(j, 0.254, 0.094), point(j + 1, 0.254, 0.094), point(j + 1, 0.254, 0), point(j, 0.254, 0)], shade)
    }
    panel(f, cx - 0.26, 15.84, cx + 0.26, 16.03, 0.015, 0x795943)
  }
  for (const [lo, hi, z, color] of [[16.4, 16.52, 0.14, warm], [16.91, 17.03, 0.12, shade],
    [17.03, 17.23, 0.22, warm], [17.23, cap, 0.35, slate]]) box(0, lo, -0.34, w, hi, z, color)
}

function column(f, x) {
  const { box, face } = f
  box(x - 0.36, -0.32, -0.74, x + 0.36, 0.46, 0.045, warm)
  const sections = [[0.46, 0.36], [0.54, 0.38], [0.68, 0.29], [5.0, 0.24],
    [5.1, 0.285], [5.17, 0.27], [5.54, 0.41], [5.64, 0.45]]
  const point = (i, [h, r]) => [x + r * Math.cos(i * Math.PI / 5), h, -0.335 + r * Math.sin(i * Math.PI / 5)]
  for (let j = 1; j < sections.length; j++) {
    const a = sections[j - 1], b = sections[j]
    for (let i = 0; i < 10; i++) {
      const color = j === 6 && i % 2 ? 0x907159 : j === 3 ? stone : warm
      face([point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)], color, 0,
        0.86 + 0.16 * Math.cos((i - 1) * Math.PI / 5))
    }
  }
  box(x - 0.44, 5.64, -0.83, x + 0.44, 5.79, 0.14, stone)
  box(x - 0.29, 5.79, -0.72, x + 0.29, 6.25, 0.09, warm)
}

// The low triples straddle both the arcade seam and individual arch bays.
// Split the actual arch chords at the jambs; keep the taller crown between them.
function spandrel(bond, a, b, [sill, , width, ...xs]) {
  let start = a
  function fill(x, top) {
    if (x <= start[0]) return
    const t = (x - a[0]) / (b[0] - a[0])
    const end = [x, a[1] + (b[1] - a[1]) * t, 0]
    // The fourth sill laps behind the taller stone arch. End the brick
    // at the chord intersection rather than drawing a folded quad there.
    if (start[1] < top) bond([start, end, [x, top, 0], [start[0], top, 0]])
    else if (end[1] < top) {
      const cut = x - (x - start[0]) * (top - end[1]) / (start[1] - end[1])
      bond([[cut, top, 0], end, [x, top, 0]])
    }
    start = end
  }
  for (const x of xs) {
    if (x + width / 2 <= a[0] || x - width / 2 >= b[0]) continue
    fill(x - width / 2, 9.2)
    fill(Math.min(x + width / 2, b[0]), sill)
  }
  fill(b[0], 9.2)
}

function arch(f, l, r, raised, lowLights) {
  const { face, bond } = f
  const center = (l + r) / 2, radius = (r - l) / 2
  const rise = raised ? 2.78 : 1.925
  const p = (i, t, z) => [center - (radius - t * 0.29) * Math.cos(i * Math.PI / 16),
    6.25 + (rise - t * 0.55) * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    const a = p(i, 0, 0), b = p(i + 1, 0, 0)
    spandrel(bond, a, b, lowLights)
    face([a, b, p(i + 1, 0, 0.09), p(i, 0, 0.09)], warm)
    face([p(i, 0, 0.09), p(i + 1, 0, 0.09), p(i + 1, 1, 0.09), p(i, 1, 0.09)],
      i % 5 === 1 ? 0xd0bca8 : stone)
    face([p(i, 1, 0.09), p(i + 1, 1, 0.09), p(i + 1, 1, -0.72), p(i, 1, -0.72)], 0x937560)
  }
}

function lobby(f, axes, lowLights) {
  const { box, face, length: w } = f
  panel(f, 0, -0.45, w, 9.3, -1.9, shade)
  box(0, 8.9, -1.94, w, 9.34, -0.32, shade)
  box(axes[0], 0, -1.97, axes.at(-1), 0.12, -0.32, warm)
  box(axes[3], 3.65, -1.94, axes[6], 4.04, -0.75, warm)
  box(axes[7], 3.65, -1.94, axes[8], 4.04, -0.75, warm)
  box(axes[3], 5.9, -0.95, axes[8], 5.98, -0.82, iron)
  for (let i = 1; i < axes.length; i++) {
    const l = axes[i - 1], r = axes[i], x = (l + r) / 2
    arch(f, l, r, i === 2 || i === 10, lowLights)
    if (i < axes.length - 1) column(f, r)
    const z = i <= 3 ? -0.83 : -1.72
    if (i <= 3) box(l + 0.12, 0.1, -1.92, r - 0.12, 3.38, z - 0.04, shade)
    for (const s of [-1, 1]) {
      const mid = x + 0.52 * s
      const back = i <= 3 ? z - 0.04 : -1.9
      rectReveal(f, mid - 0.5, 0.12, mid + 0.5, 2.85, { from: z, to: back, color: iron })
      sashFrame(f, mid - 0.5, 0.12, mid + 0.5, 2.85, { stiles: [0.1, z, iron] })
      panel(f, mid - 0.4, 0.12, mid + 0.4, 0.42, z, iron)
      panel(f, mid - 0.4, 2.63, mid + 0.4, 2.85, z, iron)
      rectReveal(f, mid - 0.4, 0.42, mid + 0.4, 2.63, { from: z, to: z - 0.03, color: iron })
      panel(f, mid - 0.4, 0.42, mid + 0.4, 2.63, z - 0.03, i <= 3 ? 0x705342 : 0x384043, 9.25)
      box(mid - s * 0.33 - 0.025, 0.88, z - 0.03, mid - s * 0.33 + 0.025, 1.37, z + 0.08, 0xc5a163)
    }
    box(x - 1.12, 2.85, z - 0.12, x + 1.12, 3.09, z + 0.12, 0x887162)
    if (i === 2 || i === 3 || i === 10 || i === 11) {
      for (const cx of i === 2 || i === 10 ? [x - 0.67, x + 0.67] : [x]) {
        panel(f, cx - 0.5, 4.04, cx + 0.5, 5.74, -1.83, iron)
        const a = (k, z) => [cx - 0.5 * Math.cos(k * Math.PI / 8), 5.74 + 0.5 * Math.sin(k * Math.PI / 8), z]
        for (const side of [cx - 0.5, cx + 0.5]) {
          face([[side, 4.04, -1.83], [side, 5.74, -1.83], [side, 5.74, -1.9], [side, 4.04, -1.9]], iron)
        }
        for (let j = 0; j < 8; j++) {
          face([[cx, 5.74, -1.83], a(j, -1.83), a(j + 1, -1.83)], iron)
          face([a(j, -1.83), a(j + 1, -1.83), a(j + 1, -1.9), a(j, -1.9)], iron)
        }
        face([[cx - 0.5, 4.04, -1.83], [cx + 0.5, 4.04, -1.83],
          [cx + 0.5, 4.04, -1.9], [cx - 0.5, 4.04, -1.9]], iron)
        panel(f, cx - 0.49, 5.37, cx + 0.49, 5.45, -1.8, warm)
      }
    }
    if (i === 6) {
      // Shallow segmented soffit under the gallery.
      const q = (k, z = -0.78) => [l + (r - l) * k / 12, 2.95 + 0.54 * Math.sin(k * Math.PI / 12), z]
      const top = (k, z = -0.78) => [q(k)[0], 3.65, z]
      for (const k of [0, 12]) face([q(k), top(k), top(k, -1.9), q(k, -1.9)], warm)
      for (let j = 0; j < 12; j++) {
        face([q(j), q(j + 1), top(j + 1), top(j)], warm)
        face([q(j), q(j + 1), q(j + 1, -1.9), q(j, -1.9)], warm, 0, 0.56)
      }
    }
    if (i === 7) {
      // Only the pale diagonal and tread ends are legible in the arcade.
      const stair = (j, dy, z) => [l + (r - l) * j / 12, 3.84 - 0.18 * j + dy, z]
      box(l, 0.1, -1.9, r, 1.45, -0.93, shade)
      for (let j = 0; j < 12; j++) {
        face([stair(j, -0.31, -0.81), stair(j + 1, -0.31, -0.81), stair(j + 1, 0.18, -0.81), stair(j, 0, -0.81)], stone)
        face([stair(j, 0, -0.81), stair(j + 1, 0.18, -0.81), stair(j + 1, 0.18, -1.91), stair(j, 0, -1.91)], warm)
      }
    }
    if (i >= 4 && i <= 8) {
      panel(f, l, 4.04, r, 6.86, -1.83, 0x402d26)
      for (let j = 1; j <= 16; j++) {
        const at = l + (r - l) * j / 17
        const foot = i === 7 ? 3.8 - j / 17 * 2.16 : 4.04
        box(at - 0.019, foot, -0.96, at + 0.019, 5.94, -0.86, iron)
      }
    }
  }
  for (const x of [0, w - 0.56]) {
    box(x, -0.4, -1.89, x + 0.56, 6.25, 0.09, warm)
    const edge = x === 0 ? 0 : w - 0.285
    box(edge, 6.25, -0.7, edge + 0.285, 9.2, 0.002, brick)
  }
}

function canopy({ box, face }) {
  box(0.05, 3.36, -0.35, 12.02, 3.93, 3.9, 0x403836)
  for (const y of [3.33, 3.83]) box(0, y, -0.37, 12.07, y + 0.085, 3.95, 0xa38966)
  for (let i = 0; i < 5; i++) box(0.2, 3.295, i * 0.7 + 0.47, 11.9, 3.34, i * 0.7 + 0.66, 0xf7dc9b)
  for (const x of [0.32, 3.17, 8.24, 11.88]) {
    face([[x - 0.035, 6.1, 0], [x + 0.035, 6.1, 0], [x + 0.035, 3.92, 3.72], [x - 0.035, 3.92, 3.72]], iron)
    face([[x, 6.06, 0], [x, 6.14, 0], [x, 3.96, 3.72], [x, 3.88, 3.72]], iron)
  }
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring
  const frame = rowFrame(batch, a, b, grade)
  const code = wallPlan(frame.length, fit.cap, 1, frame.length, 5, 1924, 'blank').code
  frame.bond = points => {
    const ids = points.map(([x, y]) => {
      const at = i => (a[i] + (b[i] - a[i]) * x / frame.length) * TILE / 4096
      return batch.vertex(at(0), grade + y, at(1), brick, 3, code, x / 2.55)
    })
    if (ids.length === 3) batch.indices.push(...ids)
    else batch.quad(...ids)
  }
  shell(frame, ring)
  upper(frame, fit.lights, fit.cap)
  lobby(frame, fit.axes, fit.lights[4])
  batch.overhang(() => canopy(frame))
}
