import { brickFace, rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { cappedSteps } from '../../kit/entrances.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'

const brick = 0xbea47b, stone = 0xece2cf, shade = 0x9a8b78, ashlar = 0x958875
const gold = 0xcda548, iron = 0x292625, wood = 0x774220, copper = 0x80a5a9
const cx = 3.85

function nave({ face, box, length }) {
  // Surveyed rear plane; keep the small skew in both side walls.
  const plan = [[0, 0], [length, 0], [7.987, -19.648], [0.293, -19.648]]
  const roof = plan.map(([x, z]) => [x, 8.95 + 0.023 * z, z])
  face(roof, 0x716e69, 5)
  // The two low returns need fascia; the center is behind the brick gable.
  for (const [a, b] of [[0, 1.62], [6.08, length]]) panel({ face }, a, 8.8, b, 8.95, 0, 0x776d5d)
  for (let i = 1; i <= 3; i++) {
    const j = (i + 1) % 4
    face([[plan[i][0], -0.5, plan[i][1]], [plan[j][0], -0.5, plan[j][1]], roof[j], roof[i]], brick, 1, 0.84)
  }
  // Gable and the low returns under its shoulders.
  const heights = [[0, 8.8], [1.62, 8.8], [1.62, 9.52], [cx, 10.4], [6.08, 9.52], [6.08, 8.8], [length, 8.8]]
  for (let i = 1; i < heights.length; i++) {
    const [a, h] = heights[i - 1], [b, k] = heights[i]
    if (a !== b) face([[a, 8, 0], [b, 8, 0], [b, k, 0], [a, h, 0]], brick, brickFace)
    face([[a, h, 0], [b, k, 0], [b, k, -0.66], [a, h, -0.66]], 0x7d7464, 5)
    if (a === b) continue
    for (const [offset, depth, thickness, tint] of [[-0.34, 0.1, 0.085, shade], [-0.255, 0.2, 0.19, stone], [-0.065, 0.24, 0.065, 0x625847]]) {
      const l = h + offset, r = k + offset
      face([[a, l, depth], [b, r, depth], [b, r + thickness, depth], [a, l + thickness, depth]], tint)
      face([[a, l, 0], [b, r, 0], [b, r, depth], [a, l, depth]], tint, 0, 0.67)
      face([[a, l + thickness, depth], [b, r + thickness, depth], [b, r + thickness, 0], [a, l + thickness, 0]], tint)
    }
  }
  box(1.82, 8.8, -4.66, 5.95, 10.77, -0.59, brick, 1)
  box(1.75, 10.67, -4.75, 6.02, 10.8, -0.51, shade)
  box(1.59, 10.8, -4.84, 6.18, 11.04, -0.33, stone)
  box(1.55, 11.04, -4.89, 6.22, 11.12, -0.3, 0x9f9c91, 5)
}

function cupola({ face, box }) {
  const n = 32
  function point(i, radius, y) {
    const a = i * 2 * Math.PI / n
    return [3.94 + radius * Math.sin(a), y, -2.53 + radius * Math.cos(a)]
  }
  // The scan resolves the cap, not the cross. Infer the profile between rings.
  const profile = [
    [1.68, 11.1], [1.2, 11.46, 0xd1cfbd], [1.11, 11.54, shade], [1.03, 11.61, stone],
    [1.03, 12.4, 0xece5d9], [1.11, 12.47, shade], [1.1, 12.57, stone],
    [1.23, 12.82], [1.28, 13.18], [1.25, 13.52], [1.12, 13.95], [0.88, 14.31],
    [0.5, 14.63], [0.23, 14.84], [0.085, 15.18], [0.17, 15.27, gold], [0.08, 15.44, gold],
  ]
  for (let i = 0; i < n; i++) {
    const p = (r, y) => point(i, r, y), q = (r, y) => point(i + 1, r, y)
    for (let j = 1; j < profile.length; j++) {
      const [r, y] = profile[j - 1], [s, h, tint] = profile[j]
      const color = tint ?? (i % 4 === 1 ? 0x92b7ba : copper)
      face([p(r, y), q(r, y), q(s, h), p(s, h)], color, 0, 0.92 + 0.15 * Math.cos(i * 2 * Math.PI / n))
      if (j >= 7 && j < 15 && i % 2 === 0)
        face([p(r + 0.012, y), point(i + 0.1, r + 0.012, y), point(i + 0.1, s + 0.012, h), p(s + 0.012, h)], 0x577d86)
    }
    face([p(1.038, 11.62), point(i + 0.2, 1.038, 11.62), point(i + 0.2, 1.038, 12.4), p(1.038, 12.4)], 0xbab3a6)
    if (i % 4 === 0) face([p(1.275, 13.67), point(i + 0.43, 1.293, 13.51), p(1.31, 13.32), point(i - 0.43, 1.293, 13.51)], gold)
  }
  box(3.904, 15.36, -2.57, 3.976, 16.45, -2.49, gold)
  for (const [width, h] of [[0.14, 16.31], [0.31, 16.17]])
    box(3.94 - width, h, -2.57, 3.94 + width, h + 0.055, -2.49, gold)
  face([[3.78, 15.76, -2.48], [4.1, 15.61, -2.48], [4.1, 15.68, -2.48], [3.78, 15.83, -2.48]], gold)
}

// Match the horizontal brick coordinate across the wall and all three spandrels.
function spandrel({ face }, x, spring, radius, segments) {
  const p = i => [x + radius * Math.cos(i * Math.PI / segments), spring + radius * Math.sin(i * Math.PI / segments), 0]
  for (let i = 0; i < segments; i++) {
    const a = p(i + 1), b = p(i)
    face([a, b, [b[0], 8, 0], [a[0], 8, 0]], brick, brickFace)
  }
}

// Six equal lights below each dark semicircle. Carry the glass setback
// through the spring and step the pale hood out from the brickwork.
function sideLight(f, left, x, right) {
  const sill = 2.05, spring = 6.25, radius = 0.36
  const a = x - radius, b = x + radius
  panel(f, left, -0.45, right, 0.98, 0, ashlar)
  panel(f, left, 0.98, right, sill, 0, brick, brickFace)
  for (const [l, r] of [[left, a], [b, right]]) panel(f, l, sill, r, 8, 0, brick, brickFace)
  for (const t of [a, b])
    f.face([[t, sill, 0], [t, spring, 0], [t, spring, -0.16], [t, sill, -0.16]], shade)
  panel(f, a, sill, b, spring, -0.16, 0x202b32, 9.375)
  sashFrame(f, a, sill, b, spring, {
    stiles: [0.046, -0.15, -0.06, 0xb7ac97],
    rails: [0.07, -0.15, -0.045, stone], inset: 0.046,
    at: Array.from({ length: 6 }, (_, i) => sill + (i + 1) * (spring - sill) / 6 - 0.035),
  })
  f.box(a - 0.025, 1.89, -0.16, b + 0.025, sill, 0.095, 0x99805f)
  const segments = 16
  spandrel(f, x, spring, radius, segments)
  archHead(f, { x, spring, radius, segments }, head => {
    head.fan(-0.16, 0x232425)
    head.band(0, -0.16, 0, 0.05, shade)
    head.band(0, 0.05, 0.055, 0.05, stone)
    head.band(0.055, 0.05, 0.125, 0.14, shade)
    head.band(0.125, 0.14, 0.24, 0.14, stone)
    head.band(0.24, 0.14, 0.24, 0, shade)
  })
}

// Taper back to the wall below the ends of the pointed hood.
function bracket({ box, face }, x) {
  box(x - 0.11, 4.43, 0, x + 0.11, 4.52, 0.67, stone)
  box(x - 0.085, 4.33, 0, x + 0.085, 4.43, 0.6, 0xd5c6ad)
  const a = x - 0.06, b = x + 0.06
  for (const t of [a, b]) face([[t, 3.43, 0], [t, 3.43, 0.1], [t, 4.33, 0.54], [t, 4.33, 0]], shade)
  face([[a, 3.43, 0.1], [b, 3.43, 0.1], [b, 4.33, 0.54], [a, 4.33, 0.54]], stone)
  box(x - 0.07, 3.36, 0, x + 0.07, 3.43, 0.13, stone)
}

function front(f) {
  const { box, face, length } = f
  // Circular mouldings; raise only the outer archivolt to a point at the crown.
  function arc(x, y, inner, outer, color, full = false) {
    function p([r, z, rise = 0], i) {
      const a = i * Math.PI / 24
      return [x + r * Math.cos(a), y + r * Math.sin(a) + rise * (1 - Math.abs(Math.cos(a))) ** 5, z]
    }
    for (let i = 0; i < (full ? 48 : 24); i++) {
      const points = [p(inner, i), p(outer, i), p(outer, i + 1)]
      if (inner[0]) points.push(p(inner, i + 1))
      face(points, color)
    }
  }
  sideLight(f, 0, 1.1, 2.39)
  sideLight(f, 5.31, 6.59, length)
  panel(f, 2.39, -0.45, 5.31, 8, -0.32, shade)
  spandrel(f, cx, 4.52, 1.46, 24)
  for (const x of [cx - 1.68, cx + 1.68]) bracket(f, x)
  for (const x of [2.61, 5.09]) {
    box(x - 0.26, 0.98, -0.31, x + 0.26, 4.55, 0.19, shade)
    box(x - 0.216, 0.98, 0.19, x + 0.216, 4.55, 0.21, 0xd5c6ad)
    for (let y = 1.43; y < 4.5; y += 0.52) panel(f, x - 0.216, y, x + 0.216, y + 0.018, 0.22, shade)
    box(x - 0.31, 4.41, 0.17, x + 0.31, 4.55, 0.37, stone)
  }
  for (const [inner, outer, tint] of [
    [[0, -0.23], [0.94, -0.23], 0x3f4b51], [[0.94, -0.22], [1, -0.22], gold],
    [[1, -0.22], [1.07, 0.2], shade], [[1.07, 0.2], [1.36, 0.2], 0xd5c6ad],
    [[1.36, 0.2], [1.57, 0.67], 0x58746b], [[1.57, 0.67], [1.79, 0.67, 0.59], stone],
    [[1.79, 0.67, 0.59], [1.79, 0, 0.59], shade],
  ]) arc(cx, 4.52, inner, outer, tint)
  panel(f, 2.86, 0.98, 4.84, 4.52, -0.24, wood)
  const carving = 0x8c5225
  for (const x of [3.37, 4.33]) {
    box(x - 0.46, 1, -0.23, x + 0.46, 3.88, -0.18, 0xa96b32)
    for (const [b, t] of [[1.1, 1.36], [1.45, 3.71]]) {
      panel(f, x - 0.35, b, x + 0.35, t, -0.165, wood)
      panel(f, x - 0.31, b + 0.04, x + 0.31, t - 0.04, -0.158, 0xba7b40)
    }
    box(x - 0.055, 1.76, -0.16, x + 0.055, 3.48, -0.115, carving)
    for (const [y, half] of [[3.34, 0.14], [3.06, 0.23]])
      box(x - half, y - 0.055, -0.16, x + half, y + 0.055, -0.095, carving)
    traceryBar(f, [x - 0.16, 2.33], [x + 0.16, 2.14], 0.104, -0.095, carving, { back: -0.16, shade: 0x532f16 })
    const latch = x < cx ? 3.75 : 3.95
    box(latch - 0.036, 1.94, -0.18, latch + 0.036, 2.27, -0.04, iron)
  }
  for (const y of [3.89, 4.48]) box(2.83, y, -0.23, 4.87, y + 0.067, -0.08, 0x532f16)
  // Roundel and tympanum: abstract gold and enamel insets, not pictorial copies.
  for (const [y, radius, z, tint] of [[8.3, 0.62, 0.07, stone], [8.3, 0.52, 0.08, shade], [8.3, 0.47, 0.09, stone],
    [8.3, 0.37, 0.1, gold], [8.3, 0.29, 0.11, 0x64464b], [4.97, 0.41, -0.2, gold], [4.97, 0.31, -0.19, 0x703e31]])
    arc(cx, y, [0, z], [radius, z], tint, true)
  for (const x of [1.91, 5.79]) {
    box(x - 0.075, 3.59, 0, x + 0.075, 3.97, 0.2, iron)
    box(x - 0.112, 3.69, 0.2, x + 0.112, 3.95, 0.38, 0x665640)
    box(x - 0.16, 3.95, 0.13, x + 0.16, 4.04, 0.43, iron)
  }
  box(cx - 0.025, 6.84, 0.64, cx + 0.025, 7.16, 0.7, gold)
  box(cx - 0.1, 7.02, 0.64, cx + 0.1, 7.065, 0.7, gold)
  box(2.19, -0.28, -0.32, 5.51, 0.94, 1.1, shade)
  box(2.19, 0.94, -0.32, 5.51, 1, 1.14, 0xb8aa95)
  cappedSteps(f, {
    start: 1.1, height: 1, risers: 6, run: 0.31, bottom: -0.28, thickness: 0.06, nosing: 0.04,
    body: [2.19, 5.51, shade], tread: [2.19, 5.51, 0xb8aa95],
  })
  for (const x of [2.22, 5.48]) {
    for (let i = 0; i <= 10; i++) {
      const z = 0.42 + i * 0.223
      box(x - 0.022, 0, z - 0.022, x + 0.022, Math.min(1.97, 2.53 - 0.53 * z), z + 0.022, iron)
    }
    box(x - 0.04, 1.93, 0.4, x + 0.04, 2, 1.1, iron)
    for (const t of [x - 0.04, x + 0.04]) face([[t, 1.93, 1.05], [t, 1.07, 2.68], [t, 1.14, 2.68], [t, 2, 1.05]], iron)
  }
}

export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  nave(frame)
  cupola(frame)
  front(frame)
}
