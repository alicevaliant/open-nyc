import { Batch } from './tiles.js'

// Snøhetta's 9/11 Museum pavilion. Plan stations [east, south, rise] in metres,
// © OpenStreetMap contributors via OpenFreeMap 14/4823/6160. The slopes,
// finishes and glazing are interpretations, not measured elevations.
// https://front.global/project/national-september-11-memorial-museum-pavilion/
// https://azahner.com/projects/9-11-museum/
const grade = -0.715
const steel = 0xd1d5d6,
  joint = 0x374754,
  bronze = 0x9a6242,
  lamp = 0xffe2ab

// Clockwise looking down, starting at the projecting glass corner. Each
// station ties the foot of the curtain wall to a point on the raking eaves.
const hem = [
  [-769.86, 257.53, 0],
  [-748.14, 262.5, 0],
  [-731.39, 262.5, 3.9],
  [-712.38, 263.86, 4.6],
  [-722.34, 299.17, 7],
  [-756.29, 282.42, 4.5],
  [-778.46, 268.39, 5.7],
  [-775.29, 264.32, 4.1],
]
const eaves = [
  [-768.15, 258.55, 22],
  [-751, 262.1, 21.4],
  [-732.5, 261.4, 19.8],
  [-713.8, 261.95, 18.2],
  [-721.5, 298.1, 18.9],
  [-757.3, 284.1, 21.5],
  [-777.5, 269.2, 22],
  [-774.6, 265.8, 22],
]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

function envelope(face) {
  for (let i = 0; i < hem.length; i++) {
    const j = (i + 1) % hem.length,
      a = hem[i],
      b = hem[j],
      c = eaves[i],
      d = eaves[j]
    const w = length(a, b),
      nx = (b[1] - a[1]) / w,
      nz = (a[0] - b[0]) / w
    const glass = i === 0 || i === 7,
      bays = Math.round(w / (glass ? 1.85 : 3.25)),
      courses = glass ? 14 : 46
    function at(u, v, out = 0) {
      const [x, z, y] = mix(mix(a, c, v), mix(b, d, v), u)
      return [x + out * nx, z + out * nz, y]
    }
    function panel(l, r, low, high, out, color, light = 1) {
      face([at(l, low, out), at(r, low, out), at(r, high, out), at(l, high, out)], color, light)
    }
    const exposure = [1, 0.94, 0.86, 0.8, 1.06, 0.95, 0.88, 0.81][i]
    // Narrow polished bands across a broader brushed course; near the
    // eye line one continuous darker ribbon reads through the joints.
    for (let k = 0; k < bays; k++) {
      const l = k / bays,
        r = (k + 1) / bays
      for (let row = 0; row < courses; row++) {
        const low = row / courses,
          high = (row + 1) / courses
        const shine = 0.97 + 0.045 * Math.sin(3.5 * k + i)
        const light = glass
          ? 0.64 + 0.42 * low + 0.08 * Math.cos(k * 1.7 + row * 0.22)
          : row % 2
            ? 1
            : row > 16 && row < 29
              ? 0.64
              : 0.86
        panel(l, r, low, high, 0, glass ? 0x80a8c2 : steel, exposure * shine * light)
        if (glass || row % 4 === 0) panel(l, r, low, low + 0.0025, 0.065, glass ? joint : 0x818c96)
      }
      panel(l, l + 0.048 / w, 0, 1, 0.07, glass ? joint : 0x91999f)
    }
    panel(0, 1, 0.992, 1, 0.035, 0xeff3f1)
    if (i === 0) {
      // The opaque city pass cannot see through panes. Suggest the two
      // salvaged steel tridents as silhouettes behind the mullion grid.
      for (const center of [0.29, 0.49]) {
        panel(center - 0.022, center + 0.022, 0.01, 0.36, 0.03, bronze)
        for (const s of [-1, 0, 1]) {
          const offset = center + 0.059 * s
          face(
            [
              at(center + s * 0.014 - 0.007, 0.36, 0.03),
              at(center + s * 0.014 + 0.007, 0.36, 0.03),
              at(offset + 0.011, 0.5, 0.03),
              at(offset - 0.011, 0.5, 0.03),
            ],
            bronze,
          )
          panel(offset - 0.011, offset + 0.011, 0.5, 0.86, 0.03, bronze)
          panel(offset - 0.011, offset - 0.006, 0.5, 0.86, 0.045, 0xd39369)
        }
      }
    }
    face([c, d, [-744, 274, 21.45]], i === 0 || i === 7 ? 0x7391a6 : 0xb6bcc2, 0.95 + i * 0.018)
  }
}

// A local elevation along the segment a..b, positive depth out of the wall.
function frontage(face, a, b) {
  const w = length(a, b),
    ux = (b[0] - a[0]) / w,
    uz = (b[1] - a[1]) / w
  const point = (x, y, depth) => [a[0] + x * ux + depth * uz, a[1] + x * uz - depth * ux, y]
  function panel(l, r, low, high, depth, color, kind = 0) {
    face(
      [point(l, low, depth), point(r, low, depth), point(r, high, depth), point(l, high, depth)],
      color,
      1,
      kind,
    )
  }
  function box(l, r, low, high, back, front, color) {
    const ring = (h) => [point(l, h, back), point(r, h, back), point(r, h, front), point(l, h, front)]
    const base = ring(low),
      top = ring(high)
    face(base, color, 0.6)
    face(top, color, 1.08)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([base[i], base[j], top[j], top[i]], color, [0.74, 0.84, 1, 0.88][i])
    }
  }
  return { w, point, panel, box }
}

function lobby(face) {
  // Undercroft below the raised corners; the recessed west doors break the
  // line at the jog in the ground outline (OFM 2780336042).
  const sill = [
    hem[0],
    hem[1],
    [-731.39, 262.9],
    [-714.2, 265.2],
    [-723.6, 296.3],
    [-756.29, 282.42],
    [-768.05, 275.18],
    [-767.15, 271.1],
    hem[6],
    hem[7],
  ]
  const soffit = [
    hem[0],
    hem[1],
    hem[2],
    hem[3],
    hem[4],
    hem[5],
    mix(hem[5], hem[6], 0.53),
    mix(hem[5], hem[6], 0.63),
    hem[6],
    hem[7],
  ]
  for (let i = 1; i < sill.length; i++) {
    const j = (i + 1) % sill.length,
      a = sill[i],
      b = sill[j],
      c = soffit[i],
      d = soffit[j]
    const { w, panel, point, box } = frontage(face, a, b)
    const topA = point(0, c[2], 0),
      topB = point(w, d[2], 0)
    if (length(a, c)) face([c, d, topA], joint, 0.72)
    if (length(b, d)) face([topA, d, topB], joint, 0.72)
    const bays = Math.max(1, Math.round(w / 1.5))
    for (let k = 0; k < bays; k++) {
      const l = (k * w) / bays,
        r = ((k + 1) * w) / bays
      const h = (x) => c[2] + ((d[2] - c[2]) * x) / w
      const pane = [point(l, 0, 0), point(r, 0, 0)]
      if (h(r)) pane.push(point(r, h(r), 0))
      if (h(l)) pane.push(point(l, h(l), 0))
      face(pane, k % 3 ? 0x394e5d : 0x475d68)
      if (h(l)) panel(l, l + 0.075, 0, h(l), 0.025, joint)
      if (Math.min(h(l), h(r)) > 3) panel(l, r, 2.88, 2.96, 0.04, steel)
    }
    if (i !== 7 && i !== 3 && i !== 5) continue
    const x = w / 2
    box(x - 4.4, x + 4.4, 3.17, 3.36, -0.15, 1.35, steel)
    panel(x - 4.3, x + 4.3, 3.21, 3.25, 1.37, lamp, 9)
    for (let k = -4; k < 4; k++) {
      const l = x + k * 1.03,
        grip = l + (k % 2 ? 0.12 : 0.91)
      panel(l, l + 1, 0, 2.86, 0.08, 0x9caaae)
      panel(l + 0.05, l + 0.95, 0.26, 2.77, 0.11, 0x223444)
      box(grip - 0.02, grip + 0.02, 0.77, 1.51, 0.11, 0.21, steel)
    }
    for (let k = 0; k < 2; k++)
      box(x - 4.3, x + 4.3, 0, 0.06 + 0.07 * k, -0.02, 1.25 - 0.52 * k, 0xaba79f)
  }
}

function tickets(face) {
  // Low separate fan of ticket windows along the north side (2780535410).
  const tip = [-724.15, 257.07]
  for (const [a, b] of [
    [[-733.66, 258.88], tip],
    [tip, [-713.74, 258.43]],
  ]) {
    const { box, panel, w } = frontage(face, a, b)
    box(0, w, 0, 3.3, -5, 0, joint)
    box(-0.1, w + 0.1, 3.3, 3.58, -5, 0.62, steel)
    for (let k = 0; k < 5; k++) {
      const x = ((k + 0.5) * w) / 5
      panel(x - 0.81, x + 0.81, 0.97, 2.45, 0.032, 0x829bac)
      panel(x - 0.74, x + 0.74, 2.69, 2.75, 0.032, lamp, 9)
      box(x - 0.85, x + 0.85, 0.88, 0.97, 0, 0.3, steel)
      panel(x - 0.17, x + 0.17, 1, 1.12, 0.06, joint)
    }
  }
}

// Greenwich Street leads into the 1 station here, not a second PATH headhouse.
// OSM nodes 6551584146/9; https://www.mta.info/document/2526
// Show receding treads optically, without cutting a hole through the plaza.
function stair(face, x, z, direction) {
  const { box, panel } = frontage(face, [x, z], [x + 0.961 * direction, z + 0.276 * direction])
  const glass = 0x8aa6af
  box(-1.46, 1.46, 0, 0.06, -6.2, 0, 0x1f2a32)
  for (let k = 0; k < 12; k++) {
    const d = -0.32 * k
    box(-1.28, 1.28, 0.06, 0.098 - k * 0.003, d - 0.3, d, 0x8a8f91 - k * 0x080808)
  }
  for (const side of [-1, 1]) {
    const s = side * 1.38
    box(s - 0.12, s + 0.12, 0, 0.23, -6.25, 0.06, joint)
    box(s - 0.025, s + 0.025, 0.23, 1.14, -6.17, 0, glass)
    box(s - 0.06, s + 0.06, 1.14, 1.21, -6.25, 0.04, steel)
    for (let j = 0; j < 5; j++) {
      const d = -1.54 * j
      box(s - 0.05, s + 0.05, 0.22, j ? 1.17 : 2.88, d - 0.06, d + 0.06, joint)
    }
  }
  box(-1.42, 1.42, 0.06, 1.14, -6.22, -6.17, glass)
  box(-1.42, 1.42, 1.14, 1.21, -6.24, -6.15, steel)
  box(-1.44, 1.44, 2.32, 2.86, -0.105, 0.105, 0x141a22)
  panel(-1.34, 1.34, 2.76, 2.79, 0.12, steel)
  panel(-1.28, -0.99, 2.4, 2.69, 0.12, 0xbb3736)
  panel(-1.16, -1.11, 2.44, 2.65, 0.14, 0xffffff, 9)
  panel(-0.81, 0.93, 2.53, 2.57, 0.12, 0xf4f2e7, 9)
}

export function museum() {
  const batch = new Batch()
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([x, z, y]) => batch.vertex(x, y + grade, z, color, light, kind))
    if (ids.length === 3) batch.indices.push(...ids)
    else batch.quad(...ids)
  }
  envelope(face)
  lobby(face)
  tickets(face)
  const roof = frontage(face, [-746.33, 275.18], [-740.45, 276.08])
  roof.box(0, roof.w, 19, 22.85, -9.55, 0, steel)
  roof.box(0.25, roof.w - 0.25, 22.85, 23, -9.3, -0.25, joint)
  for (let k = 0; k < 7; k++) {
    const d = -0.35 - 1.26 * k
    roof.box(0.36, roof.w - 0.36, 23, 23.04, d - 1.18, d, 0x88a3b5)
  }
  stair(face, -724.15, 325.87, 1)
  stair(face, -728.68, 341.26, -1)
  return batch.pack()
}
