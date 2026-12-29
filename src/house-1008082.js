import { rowFrame } from './row-frame.js'
import { corniceBands } from './kit/cornice.js'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'

const grade = -0.68, brick = 0xd38662, brown = 0x865141, stone = 0xc0a895
const trim = 0xe2d5bf, ivory = 0xfff6de, iron = 0x25202b, slate = 0x435161
const walnut = 0x433737, gold = 0xd5ae62

function panel({ face }, a, y, b, h, z, color, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
}

// Cut the apertures in a continuous bond. The basement changes to stone at the landing.
function wall(m, [a, b], w, holes, cap) {
  const code = wallPlan(w, cap, 1, w, 3, 1834, 'blank').code
  function vertex(x, y, base) {
    const point = (i) => (a[i] + (b[i] - a[i]) * x / w) * TILE / 4096
    return m.vertex(point(0), y + grade, point(1), base ? stone : brick,
      base ? 1 : 3, base ? 0 : code, x / 2.39)
  }
  let y = -0.6
  const bands = [...new Set([cap, ...holes.flatMap(([, s, , h]) => [s, h])])].sort((p, q) => p - q)
  for (const t of bands) {
    const edges = [0, w], base = t <= holes[2][1]
    for (const [l, s, r, h] of holes) if (s <= y && t <= h) edges.push(l, r)
    edges.sort((p, q) => p - q)
    for (let i = 0; i < edges.length; i += 2) {
      const l = edges[i], r = edges[i + 1]
      m.quad(vertex(l, y, base), vertex(r, y, base), vertex(r, t, base), vertex(l, t, base))
    }
    y = t
  }
}

function reveal({ face }, [l, y, r, h], depth, color) {
  const corners = [[l, y], [r, y], [r, h], [l, h]]
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4]
    face([[...a, 0], [...b, 0], [...b, depth], [...a, depth]], color, 0, [1, 0.8, 0.52, 0.69][i])
  })
}

function shutter(f, x, y, h, tiers) {
  const { box, face } = f, w = 0.506
  box(x, y, 0.012, x + w, h, 0.091, slate)
  const step = (h - y - 0.055) / tiers
  for (let i = 0; i < tiers; i++) {
    const a = y + 0.055 + i * step, t = a + step - 0.055
    panel(f, x + 0.045, a, x + w - 0.045, t, 0.098, iron)
    for (let j = 0; j < 9; j++) {
      const b = a + j * (t - a) / 9
      face([[x + 0.045, b, 0.13], [x + w - 0.045, b, 0.13],
        [x + w - 0.045, b + 0.037, 0.103], [x + 0.045, b + 0.037, 0.103]], 0x384958)
    }
  }
  box(x + w / 2 - 0.013, y, 0.09, x + w / 2 + 0.013, h, 0.143, iron)
  box(x + 0.19, y - 0.09, 0, x + 0.22, y + 0.04, 0.176, iron)
}

function sash(f, hole, index) {
  const [l, y, r, h] = hole, { box } = f, base = index >= 9, upper = index >= 6
  reveal(f, hole, -0.245, base ? stone : brown)
  const middle = (y + h) / 2
  panel(f, l, middle, r, h, -0.245, upper ? 0x52627a : 0x343445, 9.375)
  panel(f, l, y, r, middle, -0.245, index <= 1 ? 0xd9cfbf : 0x38465a, index <= 1 ? 0 : 9.375)
  for (const x of [l, r - 0.061]) box(x, y, -0.245, x + 0.061, h, -0.09, ivory)
  for (const a of [y, middle - 0.031, h - 0.062]) box(l, a, -0.235, r, a + 0.062, -0.105, ivory)
  for (const a of [1 / 3, 2 / 3]) {
    const x = l + (r - l) * a
    box(x - 0.013, y, -0.24, x + 0.013, h, -0.149, ivory)
  }
  if (base) {
    for (let j = 0; j < 10; j++) {
      const x = l + (r - l) * (j + 0.5) / 10
      box(x - 0.02, y, -0.06, x + 0.02, h, 0.025, iron)
    }
    box(l, y + 0.12, 0, r, y + 0.182, 0.061, iron)
    return
  }
  for (const a of [(y + middle) / 2, (middle + h) / 2])
    box(l, a - 0.013, -0.23, r, a + 0.013, -0.16, ivory)
  for (const x of [l - 0.526, r + 0.02]) shutter(f, x, y, h, upper ? 2 : 3)
  box(l - 0.074, y - 0.105, -0.06, r + 0.074, y, 0.152, trim)
  box(l - 0.073, h, -0.03, r + 0.073, h + 0.193, 0.102, stone)
  box(l - 0.119, h + 0.193, 0, r + 0.119, h + 0.254, 0.167, trim)
}

function entrance(f, [l, y, r, h]) {
  const { face, box } = f, x = (l + r) / 2, radius = (r - l) / 2, spring = h - radius
  reveal(f, [l, y, r, spring], -0.48, stone)
  panel(f, l, y, r, spring, -0.48, 0x201e27)
  const polar = (i, rad, z) => [x + rad * Math.cos(i * Math.PI / 24),
    spring + rad * Math.sin(i * Math.PI / 24), z]
  for (let i = 0; i < 24; i++) {
    const a = (d, z) => polar(i, d, z), b = (d, z) => polar(i + 1, d, z)
    const arc = (d, e, z, color) => face([a(d, z), b(d, z), b(e, z), a(e, z)], color)
    const soffit = (d, z, t, color) => face([a(d, z), b(d, z), b(d, t), a(d, t)], color)
    face([[x, spring, -0.48], a(radius, -0.48), b(radius, -0.48)], 0x262531, 9.375)
    soffit(radius, -0.48, 0.09, stone)
    // Close the two triangular spandrels without degenerating at the arch crown.
    const p = a(radius, 0), q = b(radius, 0), u = [p[0], h, 0], v = [q[0], h, 0]
    if (i !== 11) face([p, q, v], brick)
    if (i !== 12) face([p, v, u], brick)
    arc(radius, radius + 0.244, 0.092, stone)
    soffit(radius + 0.244, 0, 0.092, brown)
    for (const d of [radius + 0.02, radius + 0.18]) {
      arc(d, d + 0.055, 0.15, ivory)
      for (const e of [d, d + 0.055]) soffit(e, 0.09, 0.15, stone)
    }
    arc(0.27, 0.298, -0.39, trim)
  }
  for (let i = 3; i < 24; i += 3) face([polar(i - 0.32, 0.29, -0.39),
    polar(i + 0.32, 0.29, -0.39), polar(i + 0.13, radius, -0.39), polar(i - 0.13, radius, -0.39)], trim)
  for (const [w, z, color] of [[0.185, 0.182, walnut], [0.138, 0.203, trim], [0.094, 0.218, stone]])
    face([[x - w * 0.55, h - 0.09, z], [x + w * 0.55, h - 0.09, z],
      [x + w, h + 0.42, z], [x - w, h + 0.42, z]], color)
  for (const [a, cx] of [[l - 0.223, l + 0.184], [r, r - 0.184]]) {
    box(a, y, 0, a + 0.223, spring, 0.079, stone)
    box(a - 0.039, spring - 0.134, 0, a + 0.262, spring + 0.135, 0.19, trim)
    box(a, spring - 0.094, 0.19, a + 0.223, spring + 0.093, 0.212, walnut)
    box(a + 0.033, spring - 0.061, 0.212, a + 0.19, spring + 0.06, 0.224, trim)
    // Engaged round supports below the fanlight.
    for (let i = 0; i < 12; i++) {
      const point = (j, t) => [cx + 0.096 * Math.cos(j * Math.PI / 6), t,
        -0.152 + 0.096 * Math.sin(j * Math.PI / 6)]
      face([point(i, y), point(i + 1, y), point(i + 1, spring - 0.24), point(i, spring - 0.24)], ivory)
    }
    for (const t of [y, spring - 0.31]) box(cx - 0.127, t, -0.29, cx + 0.127, t + 0.11, 0, trim)
  }
  box(l, spring - 0.2, -0.48, r, spring, -0.054, trim)
  box(l, spring - 0.071, -0.12, r, spring, 0.017, ivory)
  for (const a of [x - 0.464, x + 0.039]) {
    for (const [b, t] of [[0.14, 0.71], [0.79, 1.12], [1.21, 2.07]]) {
      box(a, y + b, -0.48, a + 0.425, y + t, -0.425, slate)
      panel(f, a + 0.042, y + b + 0.043, a + 0.383, y + t - 0.043, -0.412, iron)
    }
  }
  box(x - 0.54, y, -0.46, x + 0.54, y + 0.132, -0.389, gold)
  box(x + 0.1, y + 0.93, -0.42, x + 0.165, y + 1.06, -0.31, gold)
}

function stoop({ box, face }, landing) {
  const step = landing / 9, left = 5.13
  box(left, -0.5, 0, 7.42, landing, 0.95, stone)
  for (let j = 1; j <= 8; j++) {
    const y = landing - j * step, z = 0.95 + j * 0.25
    box(left, -0.5, z - 0.25, 7.42, y, z, 0x937364)
    box(left - 0.02, y - 0.047, z - 0.25, 7.44, y, z + 0.045, trim)
  }
  for (const x of [left + 0.067, 7.35]) {
    box(x - 0.032, landing + 0.83, 0, x + 0.032, landing + 0.9, 0.95, iron)
    for (let i = -3; i <= 16; i++) {
      const z = 0.95 + 0.125 * i, h = landing - Math.max(i, 0) * step / 2
      box(x - 0.022, h - 0.17, z - 0.02, x + 0.022, h + 0.87, z + 0.02, iron)
      if (i % 4 === 0) box(x - 0.043, h + 0.41, z - 0.04, x + 0.043, h + 0.54, z + 0.04, iron)
    }
    for (const dx of [-0.032, 0.032]) {
      const a = x + dx
      face([[a, landing + 0.83, 0.95], [a, landing + 0.9, 0.95],
        [a, step + 0.9, 2.95], [a, step + 0.83, 2.95]], iron)
    }
    face([[x - 0.032, landing + 0.9, 0.95], [x + 0.032, landing + 0.9, 0.95],
      [x + 0.032, step + 0.9, 2.95], [x - 0.032, step + 0.9, 2.95]], iron)
  }
  box(0.06, -0.5, 1.67, left, 0.23, 1.96, stone)
  for (let i = 0; i <= 40; i++) {
    const x = 0.113 + i * 0.124, tall = i % 8 === 0, t = tall ? 1.62 : 1.49
    box(x - 0.016, 0.23, 1.8, x + 0.016, t, 1.839, iron)
    if (tall) {
      box(x - 0.046, t - 0.15, 1.78, x + 0.046, t - 0.07, 1.865, iron)
      face([[x - 0.065, t - 0.07, 1.83], [x, t + 0.07, 1.83], [x + 0.065, t - 0.07, 1.83]], iron)
    }
  }
  for (const t of [0.26, 1.32, 1.45]) box(0.09, t, 1.79, left, t + 0.035, 1.85, iron)
}

function cornice(f, h) {
  const { box, length: w } = f
  corniceBands(f, 0, w, h - 1.22, [
    [h - 1.12, 0, 0.199, slate],
    [h - 0.35, 0, 0.133, walnut],
    [h - 0.17, 0, 0.48, iron],
    [h - 0.055, -0.21, 0.55, walnut],
    [h, -0.21, 0.63, trim],
  ])
  const spacing = (w - 0.32) / 3
  for (let i = 0; i <= 3; i++) {
    const x = 0.16 + i * spacing
    box(x - 0.117, h - 1.13, 0.13, x + 0.117, h - 0.35, 0.315, iron)
    box(x - 0.137, h - 0.77, 0.3, x + 0.137, h - 0.35, 0.474, walnut)
    if (i === 3) continue
    box(x + 0.19, h - 1.05, 0.13, x + spacing - 0.19, h - 0.76, 0.154, iron)
    box(x + 0.24, h - 1, 0.154, x + spacing - 0.24, h - 0.81, 0.181, 0x675248)
    for (let j = 1; j < 4; j++) {
      const a = x + spacing * j / 4
      box(a - 0.076, h - 0.58, 0.13, a + 0.076, h - 0.35, 0.402, 0x715c4f)
    }
  }
}

function roof(f, ring, fit) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const [L, R, rearR, rearL, notch, end] = ring.map(([x, z]) => [
    (u * (x - a[0]) + v * (z - a[1])) * unit, (v * (x - a[0]) - u * (z - a[1])) * unit,
  ])
  // Split the long east wall opposite the notch, keeping both roof plates on the map ring.
  const split = [R[0] + (rearR[0] - R[0]) * notch[1] / rearR[1], notch[1]]
  const main = ([x, d]) => [x, fit.intercept + fit.slope * d, -d]
  const low = ([x, d]) => [x, fit.rear, -d]
  const side = (p, q) => f.face([p, q, [q[0], -0.6, q[2]], [p[0], -0.6, p[2]]], brown)
  f.face([main(L), main(R), main(split), main(notch)], 0x786e66, 5)
  f.face([main(L), main(notch), main(end)], 0x786e66, 5)
  for (const [p, q] of [[R, split], [notch, end], [end, L]]) side(main(p), main(q))
  f.face([main(split), main(notch), low(notch), low(split)], brown)
  f.face([low(notch), low(split), low(rearR), low(rearL)], 0x756f71, 5)
  for (const [p, q] of [[split, rearR], [rearR, rearL], [rearL, notch]]) side(low(p), low(q))
  f.box(5.2, 12.65, -11.5, 6.6, fit.raised, -6.6, 0x92867a, 5)
}

export function draw(batch, { ring, front, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], grade), holes = front.openings
  wall(batch, ring, f.length, holes, fit.intercept)
  holes.forEach((hole, i) => i === 2 ? entrance(f, hole) : sash(f, hole, i))
  f.box(0, 1.488, 0, f.length, 1.552, 0.077, trim)
  f.box(2.44, 1.746, 0, 3.014, 2.112, 0.121, walnut)
  f.box(2.472, 1.777, 0.121, 2.982, 2.08, 0.132, 0x876c51)
  stoop(f, holes[2][1])
  cornice(f, fit.eave)
  roof(f, ring, fit)
}
