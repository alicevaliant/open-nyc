import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { turned } from '../../kit/profiles.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal } from '../../kit/sash.js'
import { traceryBar } from '../../kit/rake.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0x954f38, fired = 0x80412f, dark = 0x5b382f, ochre = 0xc78a58
const buff = 0xd4b989, cap = 0xeee2c6, mosaic = 0x728981, blue = 0x34586a
const roof = 0x776662, light = 0x55413e, sash = 0x692d29, glass = 0x31404a

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, -d], [r, y, -d], [r, h, -d], [l, h, -d]], color, kind)
}

function mass({ face }, plan, h, color, lights = {}) {
  const base = -1.2
  const indices = earcut(plan.flat())
  const top = plan.map(([x, d]) => [x, h, -d])
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map(j => top[j]), roof)
  }
  for (let i = 0; i < top.length; i++) {
    const a = top[i], b = top[(i + 1) % top.length]
    if (lights[i] != null) {
      // Follow the actual slope of each aisle wall along the frontage.
      const slope = (b[2] - a[2]) / (b[0] - a[0])
      const offset = ([x, y, z]) => [x, y, z + a[2] + slope * (x - a[0])]
      const wall = { face: (points, ...args) => face(points.map(offset), ...args) }
      aisleLight(wall, lights[i], a[0], b[0], base, h)
      continue
    }
    face([[a[0], base, a[2]], [b[0], base, b[2]], b, a], color, 0, i % 2 ? 0.84 : 1)
  }
}

function cross({ box }, x, h, d, scale) {
  box(x - 0.095 * scale, h, -d - 0.09, x + 0.095 * scale, h + 1.12 * scale, -d + 0.09, cap)
  box(x - 0.35 * scale, h + 0.65 * scale, -d - 0.085, x + 0.35 * scale, h + 0.82 * scale, -d + 0.085, cap)
  box(x - 0.22 * scale, h - 0.05, -d - 0.2, x + 0.22 * scale, h + 0.19, -d + 0.2, buff)
}

// Radii and heights are from concentric sections, not hemispheres.
function dome({ face }, d, main, lift = 0) {
  const profile = main ? [[0, 19.72], [2, 19.5], [3.5, 19.15], [5.5, 18.4], [7.7, 17.89], [8.22, 17.84]] :
    [[0, 15.98], [2.5, 15.66], [4.5, 14.98], [6.5, 14.24], [7.7, 13.85]]
  const [r, h] = profile.at(-1), n = 32
  function point(i, radius, y) {
    const a = i * 2 * Math.PI / n
    return [5.8 + radius * Math.cos(a), y + lift, -d + radius * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    const strip = (a, b, u, y, v, t, paint) => face([point(a, u, y), point(b, u, y), point(b, v, t), point(a, v, t)], paint)
    face([point(0, ...profile[0]), point(i, ...profile[1]), point(i + 1, ...profile[1])], roof)
    for (let j = 2; j < profile.length; j++) strip(i, i + 1, ...profile[j - 1], ...profile[j], roof)
    strip(i, i + 1, r, 9, r, h, fired)
    strip(i, i + 1, r + 0.025, h - 0.145, r + 0.025, h, buff)
    strip(i + 0.21, i + 0.79, r + 0.045, h - 1.22, r + 0.045, h - 0.46, dark)
    strip(i + 0.27, i + 0.73, r + 0.067, h - 1.105, r + 0.067, h - 0.53, glass)
    if (main) strip(i + 0.01, i + 0.14, r + 0.055, h - 1.31, r + 0.055, h - 0.16, buff)
  }
}

function wings(f) {
  const { box, face } = f
  // One map part includes the lower link, two higher wings and the church.
  mass(f, [[23.743, -1.805], [41.35, -1.458], [41.065, 14.961], [40.648, 38.08],
    [37.455, 38.288], [37.281, 40.544], [20.48, 40.614], [20.72, 38.26], [23.778, 38.26], [23.778, 3.645]], 16.89, fired)
  mass(f, [[41.35, -1.458], [71.334, -0.868], [71.195, 12.739], [41.065, 14.961]], 11.97, brick)
  mass(f, [[16.24, 3.625], [23.778, 3.645], [23.778, 38.26], [20.72, 38.26],
    [20.48, 40.614], [15.621, 50.68], [15.68, 45.77], [16.24, 45.77]], 4.62, fired)
  mass(f, [[-7.151, 4.443], [-3.957, 4.235], [-4.894, 45.925], [-7.602, 45.716]], 4.48, fired)
  mass(f, [[-4.894, 45.925], [15.68, 45.77], [15.621, 50.68], [15.829, 53.874], [-5.033, 53.631]], 4.12, fired)
  box(0.18, 4, -53.685, 11.38, 6.82, -45.68, brick)
  mass(f, [[-4.304, 2.846], [0.208, 3.194], [11.525, 3.61], [16.24, 3.625], [16.24, 45.77], [-4.894, 45.925], [-3.957, 4.235]], 9.18, brick, { 0: -1.98, 2: 13.73 })
  box(0.2, 9.15, -44.54, 11.53, 12.32, -3.99, fired)
  // Shallow barrel behind the curved front screen, and the lower return.
  for (let i = 0; i < 20; i++) {
    const arc = (j, d) => [0.2 + j * 0.5665, 13.44 - 1.12 * ((j - 10) / 10) ** 2, -d]
    face([arc(i, 3.99), arc(i + 1, 3.99), arc(i + 1, 44.54), arc(i, 44.54)], roof)
    face([arc(i, 44.54), arc(i + 1, 44.54), [5.86, 12.22, -44.54]], fired)
  }
  box(-4.42, 9, -32.45, 16.19, 13.94, -14.06, fired)
  dome(f, 15.1, false)
  dome(f, 31.5, false, 0.14)
  dome(f, 23.25, true)
  cross(f, 5.8, 19.67, 23.25, 1.14)
}

// An arch ring in a plane facing Tinton. Alternate small tile insets rather
// than stretching a generic stripe around the arch.
function band({ face }, x, y, d, inner, outer, color, tiles = false) {
  const n = outer > 3 ? 48 : 24
  const p = (i, r, h = d) => [x + r * Math.cos(Math.PI * i / n), y + r * Math.sin(Math.PI * i / n), -h]
  for (let i = 0; i < n; i++) {
    face([p(i, inner), p(i, outer), p(i + 1, outer), p(i + 1, inner)], color)
    if (tiles) {
      const m = (inner + outer) / 2
      face([p(i + 0.5, inner, d - 0.01), p(i + 0.1, m, d - 0.01), p(i + 0.5, outer, d - 0.01), p(i + 0.9, m, d - 0.01)], i % 3 ? blue : ochre)
    }
  }
}

function lightArch(f, x, sill, spring, r, d) {
  const { box } = f
  panel(f, x - r, sill, x + r, spring, d, glass, 9.375)
  archHead(f, { x, spring, radius: r, segments: 16 }, head => {
    head.fan(-d, glass, 9.375)
    head.band(0, -d, 0.09, -d + 0.042, sash)
    head.band(0.09, -d + 0.042, 0.09, -d + 0.11, ochre)
    head.band(0.09, -d + 0.11, 0.26, -d + 0.11, cap)
    head.band(0.26, -d + 0.11, 0.26, -3.55, buff)
  })
  for (const a of [x - r - 0.045, x + r + 0.045]) box(a - 0.045, sill, -d - 0.06, a + 0.045, spring, -d + 0.042, sash)
  box(x - r - 0.13, sill - 0.082, -d - 0.07, x + r + 0.13, sill, -d + 0.14, cap)
  panel(f, x - 0.022, sill, x + 0.022, spring + r, d - 0.019, sash)
  for (const h of [spring, (sill + spring) / 2]) panel(f, x - r, h - 0.027, x + r, h + 0.027, d - 0.022, sash)
}

function arcade(f) {
  const { box, face, length } = f
  const spring = 4.48, r = 1.268
  for (const x of [2.91, 5.805, 8.7]) {
    const at = (i, d) => [x + r * Math.cos(Math.PI * i / 20), spring + r * Math.sin(Math.PI * i / 20), -d]
    const top = (i, d) => [at(i, d)[0], 6.74, -d]
    for (let i = 0; i < 20; i++) {
      face([at(i, 0), at(i + 1, 0), top(i + 1, 0), top(i, 0)], brick)
      face([at(i, 0.74), at(i + 1, 0.74), top(i + 1, 0.74), top(i, 0.74)], fired)
      face([at(i, 0), at(i, 0.74), at(i + 1, 0.74), at(i + 1, 0)], dark)
    }
    archHead(f, { x, spring, radius: r, segments: 20 }, head => {
      head.band(0, 0, 0, 0.1, ochre)
      head.band(0, 0.1, 0.085, 0.1, cap)
      head.band(0.085, 0.1, 0.085, 0, buff)
    })
    band(f, x, spring, -0.045, r + 0.085, r + 0.176, buff, true)
    // Recessed paired doors behind each opening.
    panel(f, x - 1.14, 1.27, x + 1.14, 4.4, 3.19, dark)
    for (const a of [x - 0.48, x + 0.48]) {
      panel(f, a - 0.465, 1.27, a + 0.465, 4.04, 3.16, sash)
      for (let j = 0; j < 4; j++) {
        const y = 1.57 + 0.6 * j
        panel(f, a - 0.33, y, a + 0.33, y + 0.43, 3.12, j % 2 ? buff : ochre)
      }
    }
  }
  for (const [l, b] of [[0, 1.642], [9.968, length]]) {
    // The two narrow openings look through the full thickness of the piers.
    const x = (l + b) / 2, left = x - 0.39, right = x + 0.39
    for (const d of [0, 0.78]) {
      panel(f, l, -1.2, left, 6.74, d, brick)
      panel(f, right, -1.2, b, 6.74, d, brick)
      panel(f, left, -1.2, right, 3.02, d, brick)
      panel(f, left, 4.22, right, 6.74, d, brick)
    }
    rectReveal(f, l, -1.2, b, 6.74, { from: 0, to: -0.78, color: fired })
    rectReveal(f, left, 3.02, right, 4.22, { from: 0, to: -0.78, color: dark })
    trimBands(f, left, right, [
      [2.95, 3.02, 0.06, -0.11, 0.065, buff],
      [4.22, 4.32, 0.14, -0.12, 0.083, buff],
      [4.56, 4.68, 0.2, -0.11, 0.095, cap],
    ])
    for (let i = 0; i < 7; i++) panel(f, l, 4.56 + i * 0.27, b, 4.58 + i * 0.27, -0.017, ochre)
  }
  for (const x of [4.3575, 7.2525]) {
    box(x - 0.1795, spring, -0.74, x + 0.1795, 6.74, 0, brick)
    turned(f, x, -0.34, {
      segments: 12, color: buff,
      profile: [[0.78, 0.232], [3.95, 0.188], [4.02, 0.23], [4.11, 0.23], [4.31, 0.32]],
    })
    roundel(f, { x, y: 5.93, segments: 12 }, medallion => {
      medallion.disc(0.16, 0.05, ochre)
      medallion.band(0.16, 0.05, 0.22, 0.1, buff)
      medallion.band(0.22, 0.1, 0.255, 0, fired)
    })
    trimBands(f, x, x, [
      [0.63, 1.17, 0.32, -0.68, 0.032, light],
      [4.27, 4.36, 0.33, -0.68, -0.01, ochre],
      [4.36, spring, 0.355, -0.765, 0.047, cap],
    ])
  }
  box(1.01, -1.2, -3.58, 10.57, 1.28, -1.046, 0xaf9e89)
  for (let j = 0; j < 8; j++) {
    const d = -1.12 + j * 0.271
    box(1.03, -0.43, -d - 0.271, 10.55, 0.16 * (j + 1), -d, 0xaf9e89)
  }
  for (const x of [0.32, 11.45]) {
    trimBands(f, x, x, [
      [-1.2, 2.65, 0.29, -3.61, -0.72, brick],
      [2.65, 2.76, 0.32, -3.61, -0.72, buff],
    ])
    for (const [a, b] of [[0.72, 1.22], [3.1, 3.61]]) box(x - 0.29, 2.76, -b, x + 0.29, 6.74, -a, brick)
    const edge = (j, t, top = false) => [t, top ? 6.74 : 4.62 + 0.98 * Math.sin(j * Math.PI / 16), -2.16 - 0.94 * Math.cos(j * Math.PI / 16)]
    for (let i = 0; i < 16; i++) {
      for (const t of [x - 0.29, x + 0.29]) {
        face([edge(i, t), edge(i + 1, t), edge(i + 1, t, true), edge(i, t, true)], fired)
      }
      face([edge(i, x - 0.29), edge(i, x + 0.29), edge(i + 1, x + 0.29), edge(i + 1, x - 0.29)], dark)
    }
  }
  for (const x of [1.34, 4.35, 7.25, 10.18]) {
    for (let i = 0; i < 8; i++) {
      const y = (i + 1) * 0.16, z = 1.02 - i * 0.271
      box(x - 0.023, y, z - 0.023, x + 0.023, y + 0.89, z + 0.023, 0x302a29)
    }
    for (const a of [x - 0.03, x + 0.03]) face([[a, 1, 1.12], [a, 2.28, -1.048], [a, 2.22, -1.048], [a, 0.94, 1.12]], 0x302a29)
  }
  trimBands(f, 0, length, [
    [6.74, 7.48, 0, -3.61, 0, brick],
    [6.78, 6.89, 0.04, -3.62, 0.078, buff],
    [7.25, 7.42, 0.075, -3.62, 0.12, dark],
    [7.42, 7.59, 0.11, -3.62, 0.16, buff],
  ])
  for (let j = 0; j < 56; j++) {
    const x = 0.114 + 0.21 * j
    face([[x - 0.095, 7.1, 0.015], [x, 6.996, 0.015], [x + 0.095, 7.1, 0.015], [x, 7.204, 0.015]], j % 2 ? blue : ochre)
  }
}

function screen(f) {
  const { box, face } = f
  const x = 5.8, spring = 8.2
  // The broad blind arch rises above the porch into the curved coping.
  box(0.24, 7.56, -4.13, 11.49, 12.36, -3.55, brick)
  const arc = (i, radius, d) => {
    const a = (i - 18) * 0.046
    return [x + radius * Math.sin(a), spring + radius * Math.cos(a), -d]
  }
  for (let i = 0; i < 36; i++) {
    const p = arc(i, 6, 3.55), q = arc(i + 1, 6, 3.55)
    face([[p[0], 11.93, p[2]], [q[0], 11.93, q[2]], q, p], brick)
    face([p, q, arc(i + 1, 6, 4.13), arc(i, 6, 4.13)], buff)
    face([arc(i, 6, 4.13), arc(i + 1, 6, 4.13), [x, 12.28, -4.13]], brick)
    face([arc(i, 6, 3.51), arc(i + 1, 6, 3.51), arc(i + 1, 5.9, 3.51), arc(i, 5.9, 3.51)], cap)
    face([arc(i, 5.9, 3.51), arc(i + 1, 5.9, 3.51), arc(i + 1, 5.64, 3.51), arc(i, 5.64, 3.51)], mosaic)
  }
  band(f, x, spring, 3.501, 4.04, 4.22, cap, true)
  band(f, x, spring, 3.49, 4.22, 4.38, fired)
  band(f, x, spring, 3.48, 4.4, 4.64, ochre, true)
  band(f, x, spring, 3.47, 4.81, 5.18, brick, true)
  for (let i = -7; i < 8; i++) {
    const a = x + i * 0.49
    for (let j = 0; j < 8; j++) {
      const h = 8.07 + j * 0.49 + Math.abs(i % 2) * 0.245
      if (Math.hypot(a - x, h - spring) > 4.27) continue
      face([[a, h + 0.184, -3.516], [a + 0.17, h, -3.516], [a, h - 0.184, -3.516], [a - 0.17, h, -3.516]], i % 2 ? fired : 0xaa6042)
    }
  }
  for (const a of [0.74, 10.95]) {
    box(a - 0.56, 7.45, -4.31, a + 0.56, 12.92, -3.43, fired)
    box(a - 0.59, 12.84, -3.96, a + 0.59, 13.02, -3.37, buff)
    face([[a - 0.323, 11.95, -3.399], [a, 10.61, -3.399], [a + 0.323, 11.95, -3.399]], buff)
    face([[a - 0.18, 11.84, -3.388], [a, 10.79, -3.388], [a + 0.18, 11.84, -3.388]], blue)
    box(a - 0.55, 12.27, -4.28, a + 0.55, 12.35, -3.35, ochre)
  }
  for (const a of [4.19, 5.8, 7.41]) lightArch(f, a, 9.26, a === x ? 11.12 : 10.65, 0.381, 3.42)
  // The outer hoods join at one level and turn up the taller central jambs.
  for (const sign of [-1, 1]) {
    const a = x + sign * 0.556
    box(a - 0.085, 10.78, -3.56, a + 0.085, 11.12, -3.31, cap)
    const b = x + sign * 0.78
    box(b - 0.309, 10.65, -3.57, b + 0.309, 10.8, -3.32, cap)
  }
  cross(f, 5.8, 14.16, 3.79, 1.05)
}

// The fan and sash sit well inside the brick opening. The broad tiled
// hood has more than twice the radius of the glazed head.
function aisleLight(f, x, left, right, base, top) {
  const spring = 4.63, sill = 3.31, r = 0.65, pane = 0.45
  panel(f, left, base, x - r, top, 0, brick)
  panel(f, x + r, base, right, top, 0, brick)
  panel(f, x - r, base, x + r, sill, 0, brick)
  archHead(f, { x, spring, radius: r, segments: 16 }, head => {
    head.spandrel(top, brick)
    head.band(0, 0, 0, -0.21, dark)
    head.band(0, -0.21, pane - r, -0.21, fired)
  })
  archHead(f, { x, spring, radius: pane, segments: 16 }, head => {
    head.band(0, -0.21, 0.085, -0.18, sash)
    head.fan(-0.21, glass, 9.375)
  })
  for (const sign of [-1, 1]) {
    const jamb = x + sign * r
    f.face([[jamb, sill, 0], [jamb, spring, 0], [jamb, spring, -0.21], [jamb, sill, -0.21]], dark)
    panel(f, jamb, sill, x + sign * pane, spring, 0.21, fired)
    panel(f, x + sign * (pane + 0.085), sill, x + sign * pane, spring, 0.18, sash)
    traceryBar(f, [x, spring], [x + sign * 0.32, spring + 0.32], 0.052, -0.185, sash)
  }
  panel(f, x - pane, sill, x + pane, spring, 0.21, glass, 9.375)
  panel(f, x - 0.032, sill, x + 0.032, spring + pane, 0.16, sash)
  for (const y of [3.37, 3.99, spring]) panel(f, x - pane, y - 0.035, x + pane, y + 0.035, 0.17, sash)
  band(f, x, spring, -0.035, r, 0.79, fired)
  band(f, x, spring, -0.055, 1.01, 1.31, buff, true)
}

function aisles(f) {
  const { box, face } = f
  for (const [x, d] of [[-1.98, 2.83], [13.81, 3.55]]) {
    const center = x < 0 ? x : 13.73
    box(center - 0.65, 3.19, -d - 0.5, center + 0.65, 3.31, -d + 0.06, cap)
    for (const t of [x - 0.67, x, x + 0.67]) {
      box(t - 0.19, 7.25, -d - 0.19, t + 0.19, 8.32, -d + 0.037, sash)
      panel(f, t - 0.114, 7.31, t + 0.114, 8.23, d - 0.044, glass, 9.375)
    }
    for (const t of [x - 1.48, x + 1.48]) {
      for (let i = 0; i < 5; i++) {
        const h = 7.122 + i * 0.314
        face([[t, h - 0.15, -d], [t + 0.158, h, -d], [t, h + 0.15, -d], [t - 0.158, h, -d]], i % 2 ? ochre : dark)
      }
    }
    box(x - 2.22, 9.1, -d - 0.4, x + 2.22, 9.235, -d + 0.06, buff)
  }
  // Pair of pale, round-topped tablets below the photographed aisle light.
  for (const x of [13.28, 14.12]) {
    box(x - 0.39, 1.18, -3.64, x + 0.39, 2.45, -3.47, buff)
    archHead(f, { x, spring: 2.45, radius: 0.39, segments: 10 }, head => {
      head.fan(-3.47, buff)
      head.band(0, -3.47, 0, -3.64, ochre)
    })
  }
  // Break up the brick spandrels either side of the clerestory lights.
  for (const [l, r, d] of [[-3.9, -3.18, 2.82], [-0.72, 0.04, 3.1], [11.61, 12.45, 3.57], [15.16, 16.19, 3.57]]) {
    for (let i = 0; i < 47; i++) {
      const h = 1.2 + 0.164 * i
      panel(f, l, h, r, h + 0.017, d, i % 3 ? 0xad7357 : 0x6b3525)
    }
  }
  // The connector has two different shutter heights, with a ribbon of small lights above.
  box(16.24, 4.56, -4.92, 23.77, 5.88, -3.61, fired)
  box(16.21, 5.81, -4.95, 23.79, 5.99, -3.422, light)
  for (let i = 0; i < 5; i++) {
    const x = 16.41 + i * 1.471
    panel(f, x, 4.78, x + 1.15, 5.59, 3.59, sash)
    for (const a of [x + 0.07, x + 0.601]) panel(f, a, 4.86, a + 0.474, 5.51, 3.565, glass, 9.375)
  }
  for (const [l, r, h] of [[16.91, 18.79, 3.7], [19.62, 22.98, 2.48]]) {
    box(l - 0.175, h, -3.71, r + 0.175, h + 0.211, -3.32, sash)
    panel(f, l, 0, r, h, 3.565, 0x988c7d)
    for (let a = 0.13; a < h; a += 0.124) panel(f, l, a, r, a + 0.022, 3.551, light)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  wings(f)
  screen(f)
  arcade(f)
  aisles(f)
}
