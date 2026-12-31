import earcut from 'earcut'
import { panel } from '../../kit/panel.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { rowFrame, brickFace } from '../../row-frame.js'

// Immanuel Union Church, Jewett Avenue. Frontage x increases to the south.
const brick = 0x895346, clapboard = 0x885b4e, tile = 0xa14e39, dark = 0x3b302d
const light = 0xeee3ce, stone = 0xd1baa2, trim = 0x674039, glass = 0x596673

// Clip a gable at either end of the ridge. u runs across the slopes, v along
// the ridge. The hidden lower part of a crossing can pass inside another roof.
function gable(f, across, l, r, front, back, [h, slope, c], options = {}) {
  const { hip, start, open, base = -1.1, color = tile } = options
  const point = (u, y, v) => across ? [v, y, -u] : [u, y, -v]
  const top = (u) => h - slope * Math.abs(u - c)
  const pitch = (v) => hip ? hip[0] - hip[1] * v : Infinity
  const end = hip ? (hip[0] - h) / hip[1] : back
  const bottom = start ? (h - start[0]) / start[1] : front
  const crown = point(c, h, end), head = point(c, h, bottom)
  for (const u of [l, r]) {
    const y = top(u), a = point(u, y, front), b = point(u, y, back)
    const startAt = start ? Math.max(front, (y - start[0]) / start[1]) : front
    const endAt = hip ? Math.min(back, (hip[0] - y) / hip[1]) : back
    const first = point(u, y, startAt), last = point(u, y, endAt)
    const roof = (points, brightness) => f.face(points, color, 5, brightness)
    roof([first, last, crown, head], u === l ? 0.94 : 0.78)
    const wall = (p, q, x, z) => f.face([p, q, point(u, base, z), point(u, base, x)], brick)
    wall(first, last, startAt, endAt)
    if (start) {
      const low = start[0] + start[1] * front
      const q = point(u, low, front), m = point(c, low, front)
      roof([q, m, head, first], 0.89)
      wall(q, first, front, startAt)
      f.face([q, m, point(c, base, front), point(u, base, front)], brick)
    } else if (!open) {
      f.face([a, head, point(c, base, front), point(u, base, front)], brick)
    }
    if (hip) {
      const low = pitch(back), q = point(u, low, back), m = point(c, low, back)
      roof([last, crown, m, q], 0.84)
      wall(last, q, endAt, back)
      f.face([q, m, point(c, base, back), point(u, base, back)], brick)
    } else {
      f.face([b, crown, point(c, base, back), point(u, base, back)], brick)
    }
  }
}

function roofs(f, fit) {
  // High transverse hall and a lower hip to its north. The inset roof has
  // its own ridge, below the tall one visible behind the timbered gable.
  const [h, s, mid, peak, slope, x] = fit.nave
  gable(f, true, 0, 16.34, 4.08, 20.84, [h, s, mid])
  gable(f, true, 4.08, 12.94, -2.67, 4.05, [9.943, 0.926, 8.32], { start: [7.899, 0.89] })
  for (const edge of [0, 16.34]) {
    const eave = h - s * Math.abs(edge - mid)
    const strip = (u) => {
      const y = 5.91 + 0.94 * u
      const d = mid + Math.sign(edge - mid) * (h - y) / s
      return [[u, eave, -edge], [u, y, -d], [u, y, -mid]]
    }
    const [a, b, c] = strip(0), [d, e, g] = strip(4.08)
    f.face([a, b, e, d], tile, 5)
    f.face([b, c, g, e], tile, 5, 0.82)
    f.face([a, b, [0, -1.1, b[2]], [0, -1.1, a[2]]], brick)
    f.face([b, c, [0, -1.1, c[2]], [0, -1.1, b[2]]], brick)
    f.face([a, d, [4.08, -1.1, d[2]], [0, -1.1, a[2]]], brick)
  }
  gable(f, false, 7.96, 17.45, 0.02, 16.38, [peak, slope, x], { open: true })
  gable(f, false, 20.34, 32.18, -1.4, 13.26, fit.south, { open: true })
  gable(f, false, 20.11, 32.19, 13.25, 24.56, fit.hip, { hip: fit.hip.slice(3) })
  gable(f, false, 1, 17.78, 16.29, 45.42, fit.rear, { color: 0x785851 })
  gable(f, true, 35.86, 45.42, 17.75, 25.1, fit.wing, { color: 0x785851 })
}

// Each cut has its own reveal and sill. Door points use two circular arcs,
// the broad south arch springs well above the window transom.
function opening(f, x, foot, w, spring, top, z, type) {
  const { box, face } = f, door = type === 'entry', triple = type === 'triple'
  const depth = z - (door ? 0.39 : 0.19), rise = top - spring
  const transom = triple ? 5.16 : spring
  const arch = (i, dw = 0) => {
    const t = (i - 8) / 8
    const a = Math.abs(t), radius = (w * w + rise * rise) / (2 * w)
    let y = Math.sqrt(1 - t * t)
    if (door) y = Math.sqrt(Math.max(0, radius ** 2 - (radius - w * (1 - a)) ** 2)) / rise
    if (triple) y = 1 - t * t
    if (type === 'porch') y = 0.52 * y + 0.48 * (1 - a)
    return [x + t * (w + dw), spring + y * (rise + dw * (triple ? 1 : rise / w))]
  }
  const cut = [[x - w, foot], ...Array.from({ length: 17 }, (_, i) => arch(i)), [x + w, foot]]
  const tone = type === 'porch' ? stone : trim
  for (let i = 0; i < cut.length; i++) {
    const a = cut[i], b = cut[(i + 1) % cut.length]
    face([[...a, z], [...a, depth], [...b, depth], [...b, z]], dark)
    if (i === 0 || i > 16) continue
    face([[...a, depth], [...b, depth], [x, spring, depth]], glass, 9.375)
    const outer = arch(i - 1, 0.15), next = arch(i, 0.15)
    const tint = type === 'porch' && i % 3 === 0 ? light : tone
    face([[...a, z], [...b, z], [...next, z + 0.06], [...outer, z + 0.06]], tint)
    face([[...outer, z], [...next, z], [...next, z + 0.06], [...outer, z + 0.06]], trim)
  }
  const pane = (l, b, r, t, d, color) =>
    face([[l, b, d], [r, b, d], [r, t, d], [l, t, d]], color, 9.375)
  pane(x - w, foot, x + w, spring, depth, glass)
  box(x - w - 0.1, foot - 0.11, depth, x + w + 0.1, foot, z + 0.11, stone)
  box(x - w, transom - 0.1, depth, x + w, transom, depth + 0.12, dark)
  for (const s of [-1, 1]) {
    const edge = x + s * (w + 0.06)
    box(edge - 0.07, foot, z - 0.03, edge + 0.07, spring, z + 0.07, tone)
    if (door || type === 'porch') {
      const m = x + s * w * 0.5, r = w * 0.49
      box(m - r, foot, depth, m + r, spring - 0.09, depth + 0.08, 0x673a2e)
      pane(m - 0.092, foot + 0.76, m + 0.092, foot + 1.33, depth + 0.09, 0x9c9a92)
      box(x + s * 0.13 - 0.024, foot + 0.58, depth + 0.08, x + s * 0.13 + 0.024, foot + 0.88, depth + 0.14, stone)
    } else if (triple) {
      const m = x + s * w / 3
      box(m - 0.084, foot, depth, m + 0.084, transom, depth + 0.15, dark)
      box(m - 0.034, transom, depth, m + 0.034, top - 0.055, depth + 0.07, dark)
    }
  }
  if (triple) {
    // Pale upper fields with dark clustered centers; quieter lower glass.
    for (const k of [-1, 0, 1]) {
      const m = x + k * 2 * w / 3, d = depth + 0.012
      pane(m - 0.39, 3.81, m + 0.39, transom - 0.1, d, 0x97afb4)
      pane(m - 0.21, foot + 0.09, m + 0.21, 3.81, d, 0x75868b)
      box(m - 0.42, 3.77, depth, m + 0.42, 3.83, depth + 0.052, dark)
      for (const [dx, dy] of [[-0.125, 0], [0.125, 0], [0, -0.125], [0, 0.125]]) {
        const u = m + dx, h = 4.63 + dy
        face([[u - 0.083, h, d + 0.012], [u, h + 0.096, d + 0.012],
          [u + 0.083, h, d + 0.012], [u, h - 0.096, d + 0.012]], glass, 9.375)
      }
    }
    box(x - w - 0.19, foot - 0.18, z - 0.02, x + w + 0.19, foot - 0.03, z + 0.16, trim)
  } else if (!door) box(x - w, foot + 0.57, depth, x + w, foot + 0.61, z, dark)
  return cut
}

function wall({ face }, outline, z, holes, color) {
  const pts = [...outline], starts = []
  for (const hole of holes) {
    starts.push(pts.length)
    pts.push(...hole)
  }
  const ids = earcut(pts.flat(), starts)
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => [...pts[j], z]), color, color === brick ? brickFace : 0)
}

function timber(f, x, y, w, peak, z) {
  const { face, box } = f
  face([[x - w, y, z], [x, peak, z], [x + w, y, z]], light)
  const attic = (dx, dy) => [x + dx, y + dy, z + 0.025]
  for (const s of [-1, 1]) {
    face([attic(0, 0.69), attic(2.22 * s, 0.69), attic(2.22 * s, 1.7), attic(0, 2.79)], 0x4b4747)
  }
  const beam = (a, b, c, d, h, front) => {
    const pts = [[a, b], [c, d], [c, d - h], [a, b - h]]
    face(pts.map(p => [...p, front]), dark)
    for (const i of [0, 2]) {
      const p = pts[i], q = pts[i + 1]
      face([[...p, z - 0.17], [...q, z - 0.17], [...q, front], [...p, front]], trim)
    }
  }
  box(x - w, y - 0.12, z - 0.14, x + w, y + 0.18, z + 0.25, dark)
  for (let i = -3; i <= 3; i++) {
    const m = x + i * w / 4, top = peak - Math.abs(i) * (peak - y) / 4
    box(m - 0.064, y, z - 0.045, m + 0.064, top - 0.1, z + 0.13, dark)
  }
  for (const s of [-1, 1]) {
    beam(x, peak, x + s * w, y, 0.32, z + 0.26)
    beam(x - s * w * 0.24, peak - 1.04, x + s * w * 0.64, y + 1.21, 0.14, z + 0.14)
  }
  box(x - 0.77 * w, y + 0.63, z - 0.1, x + 0.77 * w, y + 0.76, z + 0.19, dark)
}

// The upper lights sit between the posts, not across the whole dark web.
// Set the center light over the lower window, just right of the roof ridge.
function southAttic(f, y, z) {
  const { face, box } = f, ridge = 26.01, peak = 11.38, center = 26.22
  const sill = 7.84, depth = z - 0.14, holes = []
  for (const [l, r, shoulder, point] of [[24.79, 25.62, 8.85, 9.07],
    [25.68, 26.76, 9.34, 9.63], [26.82, 27.65, 8.85, 9.07]]) {
    const m = (l + r) / 2
    const cut = [[l, sill], [r, sill], [r, shoulder], [m, point], [l, shoulder]]
    holes.push(cut)
    for (let i = 0; i < cut.length; i++) {
      const a = cut[i], b = cut[(i + 1) % cut.length]
      face([[...a, depth], [...b, depth], [...b, z], [...a, z]], dark)
    }
    panel(f, l, sill, r, shoulder, depth, glass, 9.375)
    face([[l, shoulder, depth], [m, point, depth], [r, shoulder, depth]], glass, 9.375)
    if (l < center && r > center) box(l, 8.56, depth, r, 8.64, depth + 0.055, dark)
    for (const edge of [l, r]) {
      traceryBar(f, [edge, shoulder], [m, point], 0.1, z + 0.05, dark, { back: z, shade: trim })
    }
  }
  wall(f, [[21.39, y], [ridge, peak], [30.63, y]], z, holes, light)
  for (const side of [-1, 1]) {
    const edge = ridge + side * 4.62
    // The front and soffit project beyond the plaster and timber face.
    rakeBands(f, [ridge, peak], [edge, y], [[-0.39, 0, z + 0.31, dark, tile]], { back: 1.37 })
    face([[ridge, peak - 0.39, z], [edge, y - 0.39, z],
      [edge, y - 0.39, z + 0.31], [ridge, peak - 0.39, z + 0.31]], dark, 0, 0.61)
    for (const offset of [0.57, 1.46, 2.14]) {
      const m = center + side * offset
      const head = peak - Math.abs(m - ridge) * (peak - y) / 4.62
      box(m - 0.066, y, z - 0.15, m + 0.066, head - 0.19, z + 0.09, dark)
    }
    // Run both braces into the rake, allowing for the off-center glazing.
    const foot = side < 0 ? [22.8, 7.98] : [28.97, 8.32]
    traceryBar(f, [center - side * 0.57, 9.99], foot, 0.12, z + 0.105, dark, { back: z, shade: trim })
  }
  box(22.54, 7.72, z - 0.15, 29.49, sill + 0.045, z + 0.14, dark)
  box(21.39, y - 0.23, 1.39, 30.63, y + 0.16, z + 0.33, dark)
  box(21.36, y - 0.22, z + 0.31, 30.66, y - 0.14, z + 0.38, trim)
}

function windows(f, fit) {
  const { face, box } = f
  const end = ([h, s, c], l, r) => [[l, -1.1], [r, -1.1], [r, h - s * (r - c)], [c, h], [l, h - s * (c - l)]]
  // The tower masks most of the left half-timbered gable and the bay below.
  const left = fit.nave.slice(3)
  wall(f, end(left, 7.96, 17.45), 0.24, [opening(f, 13.39, 2.41, 0.55, 3.35, 4, 0.24)], clapboard)
  timber(f, 12.707, 6.44, 4.07, 10.96, 0.34)
  for (const [x, y] of [[7.96, 5.635], [17.45, 5.64]]) {
    face([[x, y, 0.25], [12.707, 10.86, 0.25], [12.707, 10.86, -0.02], [x, y, -0.02]], tile, 5)
  }
  box(0, 5.29, -0.24, 8.5, 5.48, 0.25, dark)
  const top = 6.97, z = 2.34
  wall(f, end(fit.south, 20.34, 32.18), 1.4, [opening(f, 22, 2.24, 0.54, 3.22, 3.84, 1.4)], clapboard)
  wall(f, [[23.99, -0.6], [28.5, -0.6], [28.5, top], [23.99, top]], z,
    [opening(f, 26.3, 2.38, 1.42, 5.77, 6.16, z, 'triple')], clapboard)
  for (const u of [23.99, 28.5]) {
    face([[u, -0.6, 1.4], [u, -0.6, z], [u, top, z], [u, top, 1.4]], brick)
  }
  // Horizontal siding courses stop either side of the tripartite light.
  for (let y = 0.48; y < top; y += 0.18) {
    for (const [l, r] of (y > 2.22 && y < 6.35 ? [[24, 24.7], [27.89, 28.49]] : [[24, 28.49]])) {
      face([[l, y, z + 0.01], [r, y, z + 0.01], [r, y + 0.024, z + 0.037], [l, y + 0.024, z + 0.037]], trim)
    }
  }
  // The braces fall inward. Two short roof aprons wrap the projecting bay.
  for (const [outer, inner, end] of [[22.64, 23.98, 20.32], [29.74, 28.51, 32.24]]) {
    const l = Math.min(outer, inner), r = Math.max(outer, inner)
    box(l, 5.66, 1.39, r, 6.81, 2.04, light)
    traceryBar(f, [outer, 6.74], [inner, 5.7], 0.14, 2.13, dark, { back: 2.03, shade: trim })
    for (const m of [l, r]) box(m - 0.066, 5.61, 2.02, m + 0.066, 6.8, 2.15, dark)
    box(l, 5.58, 1.38, r, 5.72, 2.16, dark)
    face([[end, 5.49, 2.32], [inner, 5.49, 2.32], [inner, 5.72, 1.38], [end, 5.72, 1.38]], tile, 5)
    box(Math.min(inner, end), 5.34, 1.38, Math.max(inner, end), 5.49, 2.32, dark)
  }
  southAttic(f, top, z + 0.02)
  gable(f, false, 28.66, 32.17, -2.48, -1.37, [4.39, 0.66, 30.56], { open: true })
  wall(f, end([4.39, 0.66, 30.56], 28.66, 32.17), 2.48,
    [opening(f, 30.63, 0.63, 0.92, 2.55, 3.04, 2.48, 'porch')], brick)
  for (const edge of [28.52, 32.31]) {
    const eave = 4.39 - 0.66 * Math.abs(edge - 30.56)
    rakeBands(f, [30.56, 4.39], [edge, eave], [[-0.17, 0, 2.69, dark, tile]], { back: 2.48 })
    box(edge - 0.14, eave - 0.18, 1.39, edge + 0.14, eave, 2.71, dark)
  }
  box(30.43, 3.32, 2.46, 30.68, 3.75, 2.56, dark)
  box(30.49, 3.38, 2.55, 30.62, 3.71, 2.67, light)
  for (const u of [29.48, 31.79]) {
    for (let y = 0.63; y < 2.5; y += 0.32) box(u - 0.16, y, 2.46, u + 0.16, y + 0.296, 2.64, stone)
    box(u - 0.22, 2.51, 2.46, u + 0.22, 2.81, 2.62, stone)
    const step = u + Math.sign(30.63 - u) * 0.32
    box(step - 0.19, 2.74, 2.46, step + 0.19, 3.02, 2.59, stone)
  }
}

function tower(f) {
  const { box, face } = f, x = 18.19, z = 2.31
  wall(f, [[16.14, -1.1], [20.24, -1.1], [20.24, 6.11], [16.14, 6.11]], z,
    [opening(f, x, 1.81, 0.86, 3.49, 5.24, z, 'entry')], brick)
  box(16.14, -1.1, -1.73, 20.24, 6.11, 1.83, brick)
  box(16.15, 6.09, -1.56, 20.23, 16.33, 2.28, light)
  for (let i = 1; i < 33; i++) {
    const y = 6.09 + i * 0.31
    face([[16.15, y, 2.29], [20.23, y, 2.29], [20.23, y + 0.014, 2.29], [16.15, y + 0.014, 2.29]], stone)
  }
  const corners = [[16.1, 2.34], [20.28, 2.34], [20.28, -1.6], [16.1, -1.6]]
  for (let i = 0; i < 4; i++) {
    const [a, b] = corners[i], [c, d] = corners[(i + 1) % 4]
    face([[a, 16.33, b], [c, 16.33, d], [x, 16.93, 0.33]], 0xbfb5a1, 5, i % 2 ? 0.83 : 1)
  }
  box(x - 0.076, 8.18, 2.29, x + 0.076, 14.68, 2.42, dark)
  box(x - 1.34, 12.36, 2.29, x + 1.34, 12.56, 2.42, dark)
  for (const m of [16.19, 20.19]) {
    box(m - 0.29, 0.09, 1.73, m + 0.29, 6.1, 2.68, brick)
    box(m - 0.31, 1.02, 1.62, m + 0.31, 1.21, 2.7, stone)
    for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) {
      face([[m + a * 0.36, 6.13, 2.22 + b * 0.51], [m, 6.4, 2.22], [m + c * 0.36, 6.13, 2.22 + d * 0.51]], tile, 5)
    }
    box(m - 0.36, 6.04, 1.71, m + 0.36, 6.13, 2.73, tile)
  }
  box(16.28, 6.04, 1.7, 20.1, 6.12, 2.54, tile)
  box(x - 1.56, -0.36, 1.73, x + 1.56, 1.81, 3.38, brick)
  for (let i = 1; i <= 10; i++) {
    const y = 1.81 * (1 - i / 11), d = 3.38 + i * 0.29
    box(x - 1.56, -0.27, d - 0.29, x + 1.56, y, d, trim)
    box(x - 1.56, y - 0.056, d - 0.28, x + 1.56, y + 0.016, d + 0.03, stone)
  }
  for (const s of [-1, 1]) {
    const a = x + 1.55 * s, b = x + 1.84 * s
    for (const u of [a, b]) {
      face([[u, -0.2, 3.38], [u, -0.2, 6.42], [u, 0.62, 6.42], [u, 2.35, 3.38]], brick)
    }
    face([[a, 2.35, 3.38], [b, 2.35, 3.38], [b, 0.62, 6.42], [a, 0.62, 6.42]], stone)
    face([[a, -0.2, 6.42], [b, -0.2, 6.42], [b, 0.62, 6.42], [a, 0.62, 6.42]], trim)
    box(Math.min(a,b), -0.15, 2.67, Math.max(a,b), 2.35, 3.38, brick)
  }
  for (const u of [x - 1.48, x, x + 1.48]) {
    for (const [d, h] of [[3.34, 2.73], [4.8, 1.86], [6.27, 0.99]]) box(u - 0.026, h - 1, d - 0.026, u + 0.026, h, d + 0.026, dark)
    face([[u, 2.73, 3.34], [u, 0.99, 6.27], [u, 0.93, 6.27], [u, 2.67, 3.34]], dark)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  roofs(f, spec.fit)
  windows(f, spec.fit)
  tower(f)
}
