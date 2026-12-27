import earcut from 'earcut'
import { rad } from './geo.js'
import { Batch } from './tiles.js'

// WTC Transportation Hub. Local u runs from Greenwich Street to Church;
// v faces 3 WTC. Fit to 2780336062, © OpenStreetMap contributors (ODbL).
// Illustrative section and elevations from Calatrava's project photos and
// Buckland & Taylor's 2017 CCE account. 114 rafters on the 5'5" module
// reported in Metals in Construction, Spring 2017 (pp. 28–29).
const x0 = -634.1,
  z0 = 268.6,
  c = Math.cos(39 * rad),
  s = Math.sin(39 * rad),
  pitch = 1.65,
  end = 28 * pitch,
  sides = [-1, 1]
const porcelain = 0xfffefd,
  pearl = 0xe4e8ee,
  nickel = 0x9aaab2,
  joint = 0x263642,
  lamp = 0xffe3ac

// Sections are mirrored across the axis except for the slight offset of
// the plinth and the plan cut of the two wings. Their tips follow different
// lines: one clears 3 WTC closely, the other opens over the north plaza.
function radius(u, side) {
  const k = 1 - (u / end) ** 2
  return 8.6 + 7.65 * k - side * (0.2 + 0.8 * k)
}
function reach(u, side) {
  return side > 0 ? 31.2 - 0.215 * u : 38.6 + 0.28 * u
}

// Walk queries see the highest triangle (often a cantilever). Only bypass
// that query in the clear strip under each wing and at the recessed doors.
export function underOculus(x, z) {
  const dx = x - x0,
    dz = z - z0,
    u = dx * c + dz * s,
    v = dz * c - dx * s,
    side = Math.sign(v)
  if (Math.abs(u) > end + 0.25) return Math.abs(u) > 52.25 && Math.abs(u) < 55.4 && Math.abs(v) < 4.95
  return Math.abs(v) > radius(u, side) + 1.28 && Math.abs(v) < reach(u, side) + 0.55
}

function section(u, side) {
  const k = 1 - (u / end) ** 2,
    foot = radius(u, side),
    width = 5.6 + 5.1 * k,
    head = 6.8 + 12.8 * k,
    ridge = 10.8 + 18.5 * k ** 0.85,
    slot = 0.9 + 1.2 * k,
    tip = reach(u, side),
    peak = ridge + (side > 0 ? 0.69 : 0.58) * (tip - slot)
  const p = (v, y) => [u, side * v, y]
  return { u, side, foot, width, head, ridge, slot, tip, peak, p }
}

// One tapered cut plate, from a broad foot through a quadratic throat to a
// thin blade. The glass is set back from the curved outer edge of the rib.
function rafter({ vertex, face, m }, { u, side, foot, width, head, ridge, slot, tip, peak }) {
  const root = ridge - 2.1 + 0.48 * (width - slot),
    depth = 0.29 * (tip - width),
    rise = ((peak - 0.22 - root) * depth) / (tip - width)
  // Radius, elevation, half thickness, edge lighting.
  const outline = [
    [foot + 0.98, -0.9, 0.2, 1.02],
    [width + 0.82, head - 0.2, 0.17, 1],
  ]
  for (let i = 1; i <= 9; i++) {
    const t = i / 9,
      r = 1 - t
    outline.push([
      width + 0.82 * r * r + depth * t * t,
      root + (head - 0.2 - root) * r * r + rise * t * t,
      0.17 + 0.05 * t,
      0.98 - 0.33 * t,
    ])
  }
  outline.push(
    [tip, peak - 0.22, 0.105, 0.61],
    [tip, peak, 0.105, 1.08],
    [slot, ridge, 0.22, 0.9],
    [slot + 0.1, ridge - 2, 0.19, 0.65],
    [width - 0.6, head - 0.8, 0.16, 0.69],
    [foot - 0.53, -0.9, 0.18, 0.6],
  )
  const indices = earcut(outline.flat(), [], 4)
  const cheeks = sides.map((sign) => {
    const path = outline.map(([v, y, w]) => [u + sign * w, side * v, y])
    const ids = path.map((p) => {
      const shade = 0.13 * Math.min(1, Math.abs(p[1]) / tip)
      return vertex(p, porcelain, (sign > 0 ? 0.63 : 0.78) + shade)
    })
    for (const i of indices) m.indices.push(ids[i])
    return path
  })
  const [a, b] = cheeks
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    face([a[i], a[j], b[j], b[i]], porcelain, outline[i][3])
  }
}

function bay({ face }, a, b, i) {
  function strip(from, to, color, light = 1, kind = 0) {
    face([from(a), from(b), to(b), to(a)], color, light, kind)
  }
  const pane =
    (t) =>
    ({ p, foot, width, head }) =>
      p(foot + t * (width - foot), t * head)
  const sill =
    (y) =>
    ({ p, foot }) =>
      p(foot + 0.36, y)
  strip(sill(-1.4), sill(0.45), pearl, 0.85)
  strip(sill(0.45), (q) => pane(0.45 / q.head)(q), porcelain)
  // The low perimeter guardrail follows the curve of the plinth.
  const rail =
    (h) =>
    ({ p, foot }) =>
      p(foot + 1.12, h)
  strip(rail(0.84), rail(0.9), joint)
  strip(rail(0.9), ({ p, foot }) => p(foot + 1.06, 0.9), joint)
  if (i % 2 === 0) {
    const post = (d, h) => [a.u + d, a.side * (a.foot + 1.12), h]
    face([post(-0.03, -1.36), post(0.03, -1.36), post(0.03, 0.85), post(-0.03, 0.85)], joint)
  }
  // Narrow gaskets divide the leaning panes horizontally. The bright
  // lower lites and the skylight remain lit after sunset.
  const panes = [0x98aeba, 0x809aac, 0x688398, 0x49657d, 0x385367]
  for (let j = 0; j < panes.length; j++) {
    const t = j / panes.length
    if (j) strip(pane(t - 0.002), pane(t), joint)
    const bottom = j ? pane(t) : (q) => pane(0.45 / q.head)(q)
    strip(bottom, pane(t + 0.198), panes[j], 0.95 + 0.03 * (i % 4), j < 3 ? 9 : 0)
  }
  const lip = ({ p, ridge, slot }) => p(slot, ridge - 0.36)
  strip(pane(0.998), lip, pearl, 0.91)
  strip(lip, ({ p, ridge, slot }) => p(slot, ridge), porcelain)
  // Paired sliding glass panels and their white rails.
  const roof =
    (t) =>
    ({ p, ridge, slot }) =>
      p(t * slot, ridge - 0.14 - t * 0.11)
  strip(roof(0), roof(0.045), porcelain)
  strip(roof(0.045), roof(0.9), i % 2 ? 0x688699 : 0x7392a6, 1, 9)
  strip(roof(0.9), roof(1), nickel)
  const rib = (d, r, h) => [
    a.u + d,
    a.side * r * a.slot,
    a.ridge + ((b.ridge - a.ridge) * d) / pitch - r * 0.11 + h,
  ]
  const bar = (d, r) => rib(d, r, -0.085)
  face([bar(0, 0), bar(0, 1), bar(0.075, 1), bar(0.075, 0)], porcelain)
  const hinge = (d, r) => rib(d, r, -0.06)
  face([hinge(0, 0.85), hinge(0.26, 0.85), hinge(0.26, 0.65), hinge(0, 0.65)], nickel)
  // A slim lateral tie and an inset line of warm soffit lighting.
  const tie =
    (d, h) =>
    ({ p, tip, peak, slot, ridge }) =>
      p(tip * 0.72 + slot * 0.28 + d, peak * 0.72 + ridge * 0.28 + h)
  strip(tie(-0.15, -0.86), tie(0.15, -0.86), pearl)
  strip(tie(0.15, -0.86), tie(0, -1.08), pearl, 0.74)
  strip(tie(0, -1.08), tie(-0.15, -0.86), i % 2 ? pearl : lamp, 0.78, i % 2 ? 0 : 9)
}

// Half of the white abutment at each end. Roll the fascia around to the
// outside reveal and bring the arched skylight down into a projecting bill.
function hood({ face }, dir, side) {
  const { foot, head, width, ridge, slot } = section(end, side)
  const p = (u, v, y) => [u * dir, v * side, y]
  const root = [
    p(end, foot + 0.36, -1.4),
    p(end, foot + 0.36, 0.45),
    p(end, width, head),
    p(end, slot, ridge - 0.36),
    p(end, slot, ridge),
    p(end, 0, ridge - 0.14),
  ]
  const front = [
    p(53.55, 5.5, -1.4),
    p(53.55, 5.5, 0.45),
    p(53.73, 5.38, 3.14),
    p(53.9, 5.1, 3.49),
    p(54.65, 2.28, 5.8),
    p(55.25, 0, 5.36),
  ]
  let previous = root
  for (let i = 1; i <= 8; i++) {
    const t = i / 8
    const next = root.map(([x, z, h], j) => {
      const [u, v, y] = front[j]
      return [x + (u - x) * t, z + (v - z) * t ** 2, h + (y - h) * t ** 1.35]
    })
    for (let j = 1; j < next.length; j++) {
      const light = j === 5 ? 1.01 : 0.8 - side * 0.06 - t * dir * 0.075
      face([previous[j - 1], previous[j], next[j], next[j - 1]], porcelain, light)
    }
    previous = next
  }
  const inner = [
    p(53.62, 5.05, -1.4),
    p(53.62, 5.05, 0.45),
    p(53.77, 5.05, 2.87),
    p(53.92, 4.98, 3.18),
    p(54.25, 4.69, 3.42),
    p(54.64, 0, 4.21),
  ]
  for (let j = 1; j < inner.length; j++) {
    face([front[j - 1], front[j], inner[j], inner[j - 1]], porcelain, 0.84)
    const back = ([, v, y]) => [dir * 52, v, y]
    face([inner[j - 1], inner[j], back(inner[j]), back(inner[j - 1])], pearl, 0.75)
  }
  // Flush downlights on the pitched soffit.
  for (let j = 0; j < 5; j++) {
    const v = 0.5 + j * 0.92,
      led = (u, r) => p(u, r, 4.18 - r * (0.79 / 4.69))
    face([led(52.69, v), led(53.26, v), led(53.26, v + 0.13), led(52.69, v + 0.13)], lamp, 1, 9)
  }
}

// Stroked capitals on the stone header over each four-leaf door.
const letters = {
  W: '0600224046',
  O: '011030414536160501',
  R: '00063645443303 2340',
  L: '060040',
  D: '06003041453606',
  T: '0646 2620',
  A: '00163640 1333',
  E: '46060040 0333',
  C: '46060040',
  N: '00064046',
}
function inscription(face, p, center) {
  const label = 'WORLD TRADE CENTER'
  for (let i = 0; i < label.length; i++) {
    if (label[i] === ' ') continue
    const v = center + (i - label.length / 2) * 0.137
    for (const line of letters[label[i]].split(' ')) {
      for (let j = 2; j < line.length; j += 2) {
        const a = +line[j - 2],
          b = +line[j - 1],
          x = +line[j],
          y = +line[j + 1]
        const d = 0.012 / Math.hypot(x - a, y - b)
        const q = (r, h, sign) =>
          p(52.074, v + 0.021 * r + sign * d * (y - b), 2.82 + 0.037 * h - sign * d * (x - a))
        face([q(a, b, 1), q(x, y, 1), q(x, y, -1), q(a, b, -1)], joint)
      }
    }
  }
}

function entry({ face }, dir) {
  // Looking inward, increasing local v is to the viewer's right at Greenwich.
  const p = (u, v, h) => [dir * u, -dir * v, h]
  function panel(u, v, w, lo, hi, color, kind = 0) {
    const l = v - w / 2,
      r = v + w / 2
    face([p(u, l, lo), p(u, r, lo), p(u, r, hi), p(u, l, hi)], color, 1, kind)
  }
  const threshold = (u, y) => [p(u, -5.06, y), p(u, 5.06, y)]
  face([...threshold(51.98, 0.01), ...threshold(54.67, 0.01).reverse()], nickel)
  face([...threshold(54.67, 0.01), ...threshold(54.67, -1.4).reverse()], nickel, 0.66)
  panel(52, 0, 10.1, -1.4, 3.42, pearl)
  face([p(52, -4.69, 3.42), p(52, 0, 4.21), p(52, 4.69, 3.42)], pearl)
  panel(52.03, 0, 10, 3.21, 3.25, lamp, 9)
  panel(52.03, 0, 1.52, -0.1, 3.18, porcelain)
  for (const side of sides) {
    const v = side * 2.87
    inscription(face, p, v)
    panel(52.055, v, 4.08, -0.15, 2.68, joint)
    panel(52.075, v, 3.98, 2.62, 2.66, nickel)
    for (let j = 0; j < 4; j++) {
      const x = v + (j - 1.5) * 0.99
      panel(52.07, x, 0.92, 0.02, 2.58, nickel)
      panel(52.084, x, 0.86, 0.18, 2.51, j % 2 ? 0x526679 : 0x445567, 9)
      panel(52.094, x, 0.85, 2.32, 2.45, lamp, 9)
      panel(52.094, x, 0.85, 0.91, 1.02, nickel)
      const handle = x + (j % 2 ? -0.34 : 0.34)
      panel(52.19, handle, 0.045, 0.72, 1.45, porcelain)
      for (const h of [0.76, 1.41]) {
        const pull = (d, y) => p(d, handle, y)
        face([pull(52.09, h), pull(52.19, h), pull(52.19, h + 0.04), pull(52.09, h + 0.04)], nickel)
      }
    }
  }
}

export function oculus() {
  const m = new Batch()
  function vertex([u, v, y], color, light, kind) {
    return m.vertex(x0 + u * c - v * s, y - 0.68, z0 + u * s + v * c, color, light, kind)
  }
  function face(path, color, light = 1, kind = 0) {
    const ids = path.map((p) => vertex(p, color, light, kind))
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  const builder = { vertex, m, face }
  for (const side of sides) {
    let last
    for (let i = -28; i <= 28; i++) {
      const current = section(i * pitch, side)
      rafter(builder, current)
      if (last) bay(builder, last, current, i)
      last = current
    }
    for (const dir of sides) hood(builder, dir, side)
    entry(builder, side)
  }
  return m.pack()
}
