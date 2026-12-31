import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { lancetHalf } from '../../kit/lancet.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { trimBands } from '../../kit/trim.js'

// Montague elevation: x east, d inward toward the north aisle.
const stone = 0x986e60, light = 0xbc9080, cap = 0x795649, dark = 0x4d3936
const louvre = 0x264743, copper = 0x42544a, slate = 0x484447

function octagon({ face }, x, d, levels, closed = true) {
  const point = (i, [y, r]) => [x + Math.cos((i + 0.5) * Math.PI / 4) * r, y, -d + Math.sin((i + 0.5) * Math.PI / 4) * r]
  for (let i = 0; i < 8; i++) {
    for (let j = 1; j < levels.length; j++) {
      const a = levels[j - 1], b = levels[j]
      face([point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)], b[2], 0, 0.96 + (i % 3) * 0.044)
    }
    const last = levels.at(-1)
    if (closed) face([point(i, last), point(i + 1, last), [x, last[0], -d]], cap)
  }
}

// Three lobed ends to each cross. The broad shadow below the arm is a
// separate stone ledge, not a window through the tower wall.
function cross(f, x) {
  const { box } = f, y = 22.63
  for (const [r, z, c] of [[0.22, 0.19, light], [0.153, 0.228, copper]]) {
    box(x - r, y - 2.24, 0, x + r, y + 0.89, z, c)
    box(x - 0.91, y - r, 0, x + 0.91, y + r, z + 0.007, c)
    for (const [u, v] of [[0, 0.94], [0.96, 0], [-0.96, 0]]) {
      roundel(f, { x: x + u, y: y + v, segments: 12 }, ({ fan }) => fan(r * 2, z + 0.012, c))
    }
  }
  for (let i = 0; i < 4; i++) {
    const w = 0.16 + 0.104 * i, h = 19.82 + 0.153 * i
    box(x - w, h, 0, x + w, h + 0.135, w, i % 2 ? dark : cap)
  }
}

// On each street face a narrow gable rises from the dark collar where the
// shaft steps back. Return the coping into the lighter, narrower octagon.
function shoulder(f, x) {
  const foot = 25.25, tip = 26.22
  f.face([[x - 0.38, foot, 0.95], [x + 0.38, foot, 0.95], [x, tip, 0.95]], stone)
  for (const s of [-1, 1]) {
    const edge = x + s * 0.38
    f.face([[edge, foot, 0.95], [edge, foot, 0.7], [x, tip, 0.7], [x, tip, 0.95]], cap)
    const end = x + s * 0.45
    rakeBands(f, [end, foot - 0.18], [x, tip], [[0, 0.17, 1.05, dark, slate]], { back: 0.7 })
    f.face([[end, foot - 0.18, 1.05], [end, foot - 0.18, 0.7], [x, tip, 0.7], [x, tip, 1.05]], dark)
  }
}

function belfry(f, visible) {
  const { face, box, length: width } = f, x = width / 2
  const w = 1.79, h = 2.81, spring = 30.12, base = 24.89, z = -0.54
  panel(f, 0, -1.4, width, base, 0, stone)
  panel(f, 0, base, x - w, 34.38, 0, stone)
  panel(f, x + w, base, width, 34.38, 0, stone)
  trimBands(f, 0, width, [
    [1.3, 1.53, 0, -0.022, 0.17, cap],
    [24.36, 24.57, 0, -0.022, 0.13, cap], [24.57, 24.89, 0, -0.022, 0.24, dark],
    [34.01, 34.17, 0, -0.022, 0.14, dark], [34.17, 34.38, 0, -0.022, 0.36, cap],
  ])
  for (let i = 0; i < 70; i++) {
    const y = 0.2 + i * 0.49
    if (y < base) panel(f, 0, y, width, y + 0.018, 0.019, cap)
    else for (const u of [0, x + w]) panel(f, u, y, u + x - w, y + 0.018, 0.019, cap)
  }
  if (visible) {
    cross(f, x)
    shoulder(f, 0)
    shoulder(f, width)
  }
  panel(f, x - w, base, x + w, spring, z, 0x132321)
  face([[x - w, base, z], [x + w, base, z], [x + w, base, 0], [x - w, base, 0]], cap)
  for (const s of [-1, 1]) {
    const a = x + s * w
    face([[a, base, 0], [a, spring, 0], [a, spring, z], [a, base, z]], dark)
    for (const [offset, depth, c] of [[0.065, 0.08, light], [0.234, 0.137, stone]]) {
      const b = a + s * offset
      box(b - 0.065, base, -0.02, b + 0.065, spring, depth, c)
    }
    // Two half arches. The cusp sits above the louvre pivots.
    lancetHalf(f, { x, spring, side: s, radius: w, rise: h, segments: 12 }, ({ spandrel, band, fan, course }) => {
      spandrel(34.38, 0, stone)
      band(0, 0, 0, z, dark)
      fan(z, 0x152421)
      course(0, 0.14, 0.08, light)
      course(0.14, 0.23, 0.101, dark)
      course(0.23, 0.38, 0.14, stone)
    })
    const m = x + s * w / 3
    box(m - 0.084, base, z, m + 0.084, spring, -0.07, light)
    for (const t of [-1, 1]) {
      const u = m + 0.545 * t
      face([[m - 0.084, spring, -0.13], [m + 0.084, spring, -0.13], [u + 0.036, spring + 1.03, -0.13], [u - 0.036, spring + 1.03, -0.13]], light)
    }
    const loop = (j, r) => [x + s * (0.55 + r * Math.sin(j * Math.PI / 8)), spring + 1.12 + r * 1.52 * Math.cos(j * Math.PI / 8), -0.21]
    for (let i = 0; i < 16; i++) face([loop(i, 0.41), loop(i, 0.535), loop(i + 1, 0.535), loop(i + 1, 0.41)], light)
  }
  // The bright blade edges stop at both stone mullions, not across them.
  const third = w / 3
  for (const [a, b] of [[-w, -third - 0.084], [-third + 0.084, third - 0.084], [third + 0.084, w]]) {
    for (let i = 0; i < 11; i++) {
      const y = base + i * 0.475
      face([[x + a, y, -0.09], [x + b, y, -0.09], [x + b, y + 0.42, -0.45], [x + a, y + 0.42, -0.45]], louvre)
      panel(f, x + a, y, x + b, y + 0.066, -0.08, 0x92a095)
    }
  }
}

function tower(f, frames, fit, local) {
  const { face } = f
  // At grade follow the actual map steps around the shaft feet.
  for (let j = 2; j < 12; j++) {
    const [a, d] = local[j], [b, e] = local[j + 1]
    face([[a, -1.4, -d], [b, -1.4, -e], [b, 1.31, -e], [a, 1.31, -d]], cap)
    face([[a, 1.31, -d], [b, 1.31, -e], [39.35, 1.31, -10.84]], light)
  }
  const corners = [[35.17, 6.74], [43.12, 6.74], [43.12, 14.9], [35.17, 14.9]]
  // The gridded eastern gable tapers west just short of the tower.
  f.box(35, -1.4, -14.89, 35.36, 18.62, -6.75, stone)
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % 4]
    belfry(frames(a, b), i < 2)
    face([[a[0], fit.perimeter, -a[1]], [b[0], fit.perimeter, -b[1]], [39.35, fit.hip, -10.84]], slate)
    octagon(f, ...a, [[-1.4, 1.01], [20.55, 1.01, cap], [20.76, 1.16, dark], [20.96, 1.05, light], [21.19, 1.11, cap], [21.34, 1.01, dark], [25.04, 1.01, stone], [25.11, 1.11, dark], [25.29, 1.11, dark], [25.42, 0.88, slate], [30.08, 0.88, light], [30.17, 1.01, dark], [30.42, 0.95, stone], [30.51, 1, dark], [30.67, 0.88, cap], [34.12, 0.88, light], [34.45, 1.08, dark], [34.65, 1.08, cap]])
  }
}

function pinnacle(f, x, d, top, base, small) {
  const shoulder = small ? top - 2.35 : top - 2.9, r = small ? 0.38 : 0.71
  octagon(f, x, d, [[base, r], [shoulder - 0.24, r, stone], [shoulder, r * 1.15, light], [top - (small ? 0.66 : 0), r * 0.29, cap]])
  // Tiny alternating triangular crockets at the foot of the taper.
  for (let i = 0; i < 8; i++) {
    const point = (j, y, s) => [x + r * s * Math.cos(j * Math.PI / 4), y, -d + r * s * Math.sin(j * Math.PI / 4)]
    f.face([point(i - 0.48, shoulder, 1.15), point(i, shoulder + 0.62, 1.02), point(i + 0.48, shoulder, 1.15)], light)
  }
  if (small) {
    f.box(x - 0.061, top - 0.72, -d - 0.061, x + 0.061, top, -d + 0.061, cap)
    f.box(x - 0.188, top - 0.39, -d - 0.117, x + 0.188, top - 0.21, -d + 0.117, stone)
  }
}

function montague(f, pins) {
  const { face, box, length } = f, axes = [0.31, 4.31, ...pins, length - 0.19]
  trimBands(f, 0, length, [
    [0.95, 1.27, 0, -0.04, 0.173, cap],
    [9.94, 10.22, 0, -0.04, 0.28, cap],
    [10.34, 10.5, 0, -0.04, 0.42, cap],
    [10.86, 11.19, 0, -0.04, 0.24, cap],
  ])
  for (let j = 0; j < 20; j++) panel(f, 0, 0.12 + 0.5 * j, length, 0.145 + 0.5 * j, 0.018, cap)
  for (let i = 0; i < axes.length; i++) {
    const x = axes[i], major = i < 2 || i === axes.length - 1
    box(x - 0.47, -1.4, -0.18, x + 0.47, 8.93, 0.57, stone)
    box(x - 0.52, 8.92, -0.18, x + 0.52, 9.21, 0.64, light)
    box(x - 0.38, 9.19, -0.28, x + 0.38, 11.25, 0.47, stone)
    box(x - 0.35, 11.41, -4.74, x + 0.35, 19.39, -3.98, stone)
    if (major) {
      pinnacle(f, x, -0.15, 15.57, 10.1, false)
      pinnacle(f, x, 3.97, i === 0 ? 23.15 : i === 1 ? 23.25 : 25, 11.31, false)
    } else {
      pinnacle(f, x, 4.35, 22.28, 18.07, true)
      const peak = 13.48
      face([[x - 0.38, 11.24, 0.47], [x + 0.38, 11.24, 0.47], [x, peak, 0.11]], cap)
      for (const s of [-1, 1]) face([[x + s * 0.38, 11.24, 0.47], [x, peak, 0.11], [x + s * 0.38, 11.24, -0.16]], light)
    }
    if (i === 0) continue
    const left = axes[i - 1], span = x - left
    // The photograph resolves the perforated edge, not what lies behind
    // the construction hoarding. No guessed aisle glazing or portals.
    bars(f, { x: left, count: 4, span, first: 0.5 }, [
      [0.27, 10.49, 10.89, -0.075, 0.26, stone],
      [0.24, 18.9, 19.44, -4.74, -4.14, stone],
    ])
  }
  box(0.1, 18.44, -4.6, length - 0.08, 18.98, -4.07, cap)
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const unit = TILE / 4096, u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const world = ([x, d]) => [a[0] + (u * x + v * d) / unit, a[1] + (v * x - u * d) / unit]
  const frames = (p, q) => rowFrame(batch, world(p), world(q), -0.68)
  const local = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * unit, ((x - a[0]) * v - (z - a[1]) * u) * unit])
  const [left, rear] = local[14], [right, north] = local[13]
  const section = [[0, 10.9], [4.46, 11.49], [4.46, 18.64], [5.34, 18.64], [10.98, fit.ridge], [16.61, 18.64], [17.32, 18.64], [17.32, 11.48], [north, 10.94]]
  const west = section.map(([d, y]) => [left * d / north, y, -rear * d / north])
  const east = section.map(([d, y]) => [f.length + (right - f.length) * d / north, y, -d])
  for (let i = 1; i < section.length; i++) {
    const vertical = section[i][0] === section[i - 1][0]
    f.face([west[i - 1], east[i - 1], east[i], west[i]], vertical ? stone : slate)
    if (vertical) continue
    for (const end of [west, east]) {
      const p = end[i - 1], q = end[i]
      f.face([p, q, [q[0], -1.4, q[2]], [p[0], -1.4, p[2]]], stone)
    }
  }
  for (const i of [0, section.length - 1]) {
    const p = west[i], q = east[i]
    f.face([p, q, [q[0], -1.4, q[2]], [p[0], -1.4, p[2]]], stone)
  }
  montague(f, fit.pinnacles)
  for (const x of fit.pinnacles) pinnacle(f, x, 17.44, 22.28, 17.65, true)
  for (const x of [0.55, 4.44, 34.81]) {
    pinnacle(f, x, 17.82, x > 30 ? 24.76 : 23.22, 11.22, false)
    pinnacle(f, x, 21.49, 15.28, 0, false)
  }
  tower(f, frames, fit, local)
}
