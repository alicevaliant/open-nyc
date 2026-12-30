import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { cappedSteps } from '../../kit/entrances.js'
import { panel, opening, wall, reveal, sash, windowBox, dormer } from './3001784.js'

// 157 Willow. x from the 155 joint, z positive out to the pavement.
const brick = 0xa95146, joint = 0xb25b4e, stone = 0xa47f6f, edge = 0xc19c85,
  base = 0x825f53, shade = 0x66483f, slate = 0x57565c, iron = 0x282427,
  trim = 0x30292a, lead = 0x51474a, dark = 0x201c1e, brass = 0xb79459

function shell({ face, length: w }, ring, { profile, rearSlope, wing }) {
  const [[i, j], [k, l]] = ring, unit = TILE / 4096
  const u = (k - i) * unit / w, v = (l - j) * unit / w
  const [, , C, D, E, F] = ring.map(([x, z]) => [
    ((x - i) * u + (z - j) * v) * unit, ((x - i) * v - (z - j) * u) * unit,
  ])
  // C–D is the rear eave. Continue it to the north side over the low wing.
  const north = F[0] / F[1], south = (C[0] - w) / C[1]
  const skew = (C[1] - D[1]) / (C[0] - D[0])
  const end = (D[1] - D[0] * skew) / (1 - north * skew), J = [north * end, end]
  const [bend, shoulder] = profile.at(-1)
  const rear = (d) => shoulder + (d - bend) * rearSlope
  const at = ([x, d], h) => [x, h, -d]
  const eave = (p) => at(p, rear(p[1]))
  const side = (a, b, foot = -0.6) => {
    face([a, b, [b[0], foot, b[2]], [a[0], foot, a[2]]], brick, 0, 0.77)
  }
  const cuts = profile.map(([d, h]) => [[north * d, h, -d], [w + south * d, h, -d]])
  cuts.push([eave(J), eave(C)])
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = cuts[i - 1], [c, d] = cuts[i]
    side(a, c)
    side(b, d)
    face([a, b, d, c], slate, 5, [0, 1.04, 1.1, 0.95, 0.86][i])
    for (let j = 1; j < 16; j++) {
      const rib = (l, r, dx) => [l[0] + (r[0] - l[0]) * j / 16 + dx,
        l[1] + (r[1] - l[1]) * j / 16 + 0.014, l[2] + (r[2] - l[2]) * j / 16]
      face([rib(a, b, 0), rib(a, b, 0.025), rib(c, d, 0.025), rib(c, d, 0)], 0x413f44)
    }
  }
  side(eave(C), eave(D))
  side(eave(D), eave(J), wing)
  const lower = [D, E, F, J].map((p) => at(p, wing))
  face(lower, 0x77706b, 5)
  for (let i = 1; i < lower.length; i++) side(lower[i - 1], lower[i])

  // Separate high patches either side of a strip that falls with the main pitch.
  for (const [x, peak] of [[3.69, 11.73], [5.83, 11.62]]) {
    const lip = 12.68, a = [x, peak, -lip], b = [x, peak, -bend - (peak - shoulder) / rearSlope]
    for (const sign of [-1, 1]) {
      const s = x + sign * 0.57, h = peak - 0.24
      const c = [s, h, -lip], d = [s, h, -bend - (h - shoulder) / rearSlope]
      const toe = [s, rear(lip), -lip]
      face([a, b, d, c], 0x737074, 5, sign > 0 ? 1.05 : 0.88)
      face([c, d, toe], lead)
      face([a, c, toe, [x, rear(lip), -lip]], 0x474348)
    }
  }
}

// The carved stone heads have three broad fields and a square stop at either end.
function tablets(f, { l, r, h }, height) {
  const a = l - 0.135, b = r + 0.135, x = (l + r) / 2
  f.box(a, h, -0.025, b, h + height, 0.068, base)
  const stops = [a, a + 0.19, x - 0.214, x + 0.214, b - 0.19, b]
  for (let i = 1; i < stops.length; i++) {
    const p = stops[i - 1] + 0.011, q = stops[i] - 0.011
    panel(f, p, h + 0.013, q, h + height - 0.013, 0.077, stone)
    panel(f, p + 0.023, h + 0.034, q - 0.023, h + height - 0.034, 0.083, i % 2 ? edge : shade)
    if (i % 2 === 0) panel(f, p + 0.028, h + 0.034, q - 0.028, h + height - 0.066, 0.088, stone)
  }
}

function oval({ face }, x, y, z, rx, ry, thickness, color) {
  const p = (i, t) => [x + (rx - t) * Math.cos(i * Math.PI / 6), y + (ry - t) * Math.sin(i * Math.PI / 6), z]
  for (let i = 0; i < 12; i++) face([p(i, 0), p(i + 1, 0), p(i + 1, thickness), p(i, thickness)], color)
}

function doorway(f, bay) {
  const { l, y, r, h } = bay, { face, box } = f, mid = (l + r) / 2
  reveal(f, bay, 0, -0.52, trim)
  tablets(f, bay, 0.246)
  box(l, y - 0.08, -0.52, r, y + 0.029, 0.074, edge)
  panel(f, l, y, r, 4.046, -0.52, dark)
  for (const x of [mid - 0.498, mid + 0.044]) {
    for (const [a, b] of [[1.59, 2.23], [2.35, 2.64], [2.75, 3.51], [3.61, 3.89]]) {
      box(x, a, -0.53, x + 0.454, b, -0.49, lead)
      box(x + 0.029, a + 0.032, -0.5, x + 0.425, b - 0.032, -0.465, 0x463931)
    }
  }
  box(mid - 0.145, 2.255, -0.53, mid + 0.145, 2.304, -0.444, brass)
  box(mid + 0.51, 2.4, -0.53, mid + 0.563, 2.575, -0.411, brass)
  for (const x of [l + 0.211, r - 0.211]) {
    box(x - 0.155, y, -0.53, x + 0.155, 4, -0.238, trim)
    const p = (i, h, rad) => [x + rad * Math.sin(i * Math.PI / 6), h, -0.116 + rad * Math.cos(i * Math.PI / 6)]
    for (let i = 0; i < 12; i++) {
      face([p(i, 1.72, 0.129), p(i + 1, 1.72, 0.129), p(i + 1, 3.88, 0.102), p(i, 3.88, 0.102)],
        0x493e37, 0, 0.77 + 0.33 * Math.sin(i * Math.PI / 6))
    }
    for (const [a, b, s] of [[1.45, 1.65, 0.146], [1.65, 1.72, 0.161], [3.88, 3.94, 0.12], [3.94, 4, 0.166]])
      box(x - s, a, -0.261, x + s, b, s - 0.113, trim)
  }
  box(l, 4, -0.53, r, 4.072, 0.084, trim)
  box(l, 4.072, -0.4, r, 4.104, 0.113, lead)
  for (const a of [l - 0.123, r - 0.105]) {
    box(a, 3.968, -0.066, a + 0.228, 4.169, 0.123, stone)
    panel(f, a + 0.03, 4, a + 0.198, 4.137, 0.131, edge)
  }
  panel(f, l, 4.104, r, h, -0.273, 0xac997b, 9.25)
  for (const a of [l, r - 0.11]) box(a, 4.1, -0.29, a + 0.11, h, -0.184, trim)
  box(l, h - 0.052, -0.294, r, h, -0.152, trim)
  for (const x of [mid - 0.532, mid, mid + 0.532]) {
    oval(f, x, 4.354, -0.24, 0.265, 0.184, 0.019, trim)
    panel(f, x - 0.011, 4.106, x + 0.011, 4.61, -0.224, trim)
  }
}

function frontage(f, { openings, profile }) {
  const { box, length: w } = f, eave = profile[0][1]
  const bays = openings.map((p) => opening(...p))
  wall(f, [[0, -0.6], [w, -0.6], [w, eave], [0, eave]], bays, 0, brick)
  box(0, -0.56, -0.012, w, 1.277, 0.061, base)
  box(0, 1.277, -0.014, w, 1.418, 0.092, stone)
  for (const y of [0.313, 0.636, 0.959]) panel(f, 0, y, w, y + 0.011, 0.068, shade)
  // Stop both bed joints and the scattered vertical joints at the masonry cuts.
  for (let row = 0; row < 96; row++) {
    const y = 1.497 + row * 0.075
    let l = 0
    const course = (r) => {
      panel(f, l, y, r, y + 0.008, 0.008, joint)
      for (let x = 0.112 * ((row * 7) % 16); x < r - 0.02; x += 1.792)
        if (x > l + 0.02) panel(f, x, y - 0.067, x + 0.009, y, 0.008, 0xae574a)
    }
    for (const bay of bays) {
      if (y + 0.008 < bay.y || y - 0.067 > bay.h) continue
      course(bay.l)
      l = bay.r
    }
    course(w)
  }
  doorway(f, bays[0])
  for (const bay of bays.slice(1)) {
    const { l, r, y } = bay
    sash(f, bay, 0, y < 3 || l === 3.45)
    tablets(f, bay, 0.22)
    box(l - 0.085, y - 0.099, -0.086, r + 0.085, y + 0.012, 0.135, stone)
    if (y < 3) windowBox(f, bay)
  }
  // Short blocks beneath the projecting gutter are visible against the dark fascia.
  corniceBands(f, 0.003, w - 0.006, 8.64, [
    [8.7, -0.022, 0.083, trim], [8.77, -0.022, 0.057, lead], [8.835, -0.022, 0.104, stone],
    [9.06, -0.022, 0.142, trim], [9.123, -0.022, 0.269, iron], [9.19, -0.022, 0.328, lead],
    [9.247, -0.022, 0.39, trim], [eave + 0.044, -0.022, 0.421, lead],
  ])
  bars(f, { x: 0, count: 23, span: w, first: 0.5 }, [[0.059, 9.025, 9.146, 0.113, 0.304, 0x716565]])
  // Only the joint with 159: the pipe on the other side is part of 155.
  box(w - 0.169, 0.045, 0.043, w - 0.062, 8.99, 0.17, iron)
  for (const y of [0.18, 1.53, 3.15, 4.53, 6.2, 7.68, 8.55])
    box(w - 0.192, y, 0.013, w - 0.039, y + 0.044, 0.19, lead)
}

function stoop(f) {
  const { face, box } = f, run = 0.252, height = 1.43, risers = 8, landing = 0.913
  const rise = height / risers
  // Leave the space beneath the landing open at the garden side.
  box(0.29, 0, 0.02, 0.515, 1.24, landing, base)
  box(0.29, 1.24, 0.033, 2.27, 1.368, landing, base)
  box(0.256, 1.368, 0.04, 2.304, height, landing + 0.032, stone)
  const end = cappedSteps(f, {
    start: landing, height, risers, run,
    bottom: -0.04, thickness: 0.064, nosing: 0.032,
    body: [0.33, 2.23, base], tread: [0.288, 2.272, edge],
  })
  for (const x of [0.363, 2.197]) {
    const p = (s, h, i) => [x + s, 2.348 + h - rise * i, landing + run * i]
    for (const s of [-0.024, 0.024]) face([p(s, 0, 0), p(s, 0, 7), p(s, 0.05, 7), p(s, 0.05, 0)], iron)
    for (const t of [0, 0.05]) face([p(-0.024, t, 0), p(0.024, t, 0), p(0.024, t, 7), p(-0.024, t, 7)], lead)
    box(x - 0.024, 2.348, 0.015, x + 0.024, 2.398, landing, iron)
    box(x - 0.019, 2.184, 0.024, x + 0.019, 2.211, landing, iron)
    box(x - 0.035, 1.4, landing - 0.035, x + 0.035, 2.421, landing + 0.035, iron)
    // Cast rings between the two level rails on each side of the landing.
    const side = { face: (pts, color) => face(pts.map(([a, b]) => [x, b, a]), color) }
    for (let i = 0; i < 6; i++) {
      const z = landing * (i + 0.5) / 6
      box(x - 0.013, 1.419, z - 0.013, x + 0.013, 2.365, z + 0.013, iron)
      box(x - 0.026, 1.933, z - 0.026, x + 0.026, 1.97, z + 0.026, lead)
      if (i < 5) oval(side, z + landing / 12, 2.28, 0, 0.071, 0.079, 0.014, iron)
    }
    for (let i = 1; i <= 14; i++) {
      const z = landing + i * run / 2
      box(x - 0.014, 1.42 - Math.ceil(i / 2) * rise, z - 0.014,
        x + 0.014, 2.364 - rise * i / 2, z + 0.014, iron)
    }
    box(x - 0.032, 1.097, end, x + 0.032, 1.147, 2.958, iron)
    // Four uprights and a raised crown leave light through the newels.
    for (const s of [-0.077, 0.077]) {
      for (const z of [2.843, 2.997]) box(x + s - 0.014, 0, z - 0.014, x + s + 0.014, 1.237, z + 0.014, iron)
      face([[x + s, 1.246, 2.997], [x, 1.443, 2.997], [x, 1.396, 2.997], [x + s, 1.209, 2.997]], iron)
    }
    box(x - 0.101, 1.214, 2.819, x + 0.101, 1.254, 3.021, iron)
    box(x - 0.092, 1.096, 2.83, x + 0.092, 1.148, 2.869, iron)
    for (const h of [0.159, 0.798]) box(x - 0.087, h, 2.845, x + 0.087, h + 0.033, 2.992, iron)
    box(x - 0.024, 1.246, 2.973, x + 0.024, 1.466, 3.021, lead)
    box(x - 0.038, 1.439, 2.959, x + 0.038, 1.491, 3.035, brass)
  }
}

function court({ box, face, length: w }) {
  const l = 2.274, r = w - 0.155
  for (const h of [0.159, 0.798]) box(l, h, 2.902, r, h + 0.033, 2.94, iron)
  for (let i = 1; i <= 36; i++) {
    const x = l + (r - l) * i / 36
    box(x - 0.013, -0.015, 2.907, x + 0.013, 0.974, 2.933, iron)
  }
  box(2.301, -0.021, 0.264, r, 0.051, 2.882, 0x465038)
  for (const [x, z, radius, h, foot] of [[3.24, 1.631, 0.634, 1.02, 0], [5.92, 1.92, 0.565, 0.893, 0],
    [0.554, 0.52, 0.202, 0.297, 1.619], [1.989, 0.52, 0.193, 0.318, 1.619]]) {
    if (foot > 0) {
      box(x - 0.128, 1.43, z - 0.128, x + 0.128, 1.585, z + 0.128, trim)
      box(x - 0.149, 1.585, z - 0.149, x + 0.149, 1.643, z + 0.149, lead)
    }
    const p = (i, scale, y) => [x + radius * scale * Math.cos(i * Math.PI / 6), foot + y * h,
      z + radius * scale * Math.sin(i * Math.PI / 6)]
    const rim = (i) => p(i, 1, 0.61 + 0.082 * Math.sin(i * Math.PI * 5 / 6))
    for (let i = 0; i < 12; i++) {
      const a = p(i, 0.645, 0.914), b = p(i + 1, 0.645, 0.914)
      face([p(i, 0.71, 0.04), p(i + 1, 0.71, 0.04), rim(i + 1), rim(i)], 0x31402a)
      face([rim(i), rim(i + 1), b, a], i % 2 ? 0x435732 : 0x475f33)
      face([a, b, [x, foot + h, z]], 0x5e743f)
    }
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  // The same pair of gabled casings as 155, raised to this gutter and reset on this pitch.
  const [[, gutter], [d, h]] = fit.profile
  const attic = rowFrame(m, ring[0], ring[1], -0.68 + gutter - 9.2)
  const pitch = (h - gutter) / d
  fit.frontGables.forEach((x, i) => {
    dormer(attic, x, pitch, i === 0)
    // Fine vertical folds on the lit cheeks stop at the inclined metal roof.
    for (const side of [-1, 1]) {
      const a = x + 0.649 * side
      for (const t of [0.65, 1.03, 1.41, 1.79, 2.17]) {
        const bottom = 9.2 + pitch * (t + 0.026)
        attic.face([[a, bottom, -t], [a, bottom, -t - 0.025], [a, 11.19, -t - 0.025], [a, 11.19, -t]], 0x6d6560)
      }
    }
  })
  frontage(f, fit)
  stoop(f)
  court(f)
}
