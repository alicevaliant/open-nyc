import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const stone = 0xdccdbb, trim = 0xe8dbca, shade = 0x928070, relief = 0xbbab9a
const metal = 0x302f32, shadow = 0x52463f

function panel(f, l, y, r, h, depth, color, kind = 0) {
  f.face([[l, y, depth], [r, y, depth], [r, h, depth], [l, h, depth]], color, kind)
}

function apertures() {
  const rows = [[3.98, 6.1], [7.68, 9.34], [10.55, 12.65], [13.86, 15.63],
    [16.95, 18.82], [20.01, 21.85], [23.42, 25]]
  const holes = [[0.91, 0, 1.81, 2.62], [2.48, 0, 5.2, 6.1], [5.94, 0, 6.85, 2.66]]
  for (const [y, h] of rows) {
    const shift = y < 10 ? 0 : 0.1
    holes.push([0.83 + shift, y, 1.82 + shift, h], [5.89 + shift, y, 6.91 + shift, h])
    if (y > 7) holes.push([2.4, y, 5.3, h])
  }
  return holes
}

// Break the ashlar courses around the holes; no pane sits on a backing wall.
function ashlar(f, holes, top) {
  const lines = new Set([-0.6, top])
  for (const [, b, , t] of holes) { lines.add(b); lines.add(t) }
  const levels = [...lines].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const lo = levels[i - 1], hi = levels[i], cuts = [0, f.length]
    for (const [l, y, r, h] of holes) if (y <= lo && h >= hi) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    const n = Math.max(1, Math.round((hi - lo) / 0.52))
    for (let k = 0; k < cuts.length; k += 2) {
      const l = cuts[k], r = cuts[k + 1]
      panel(f, l, lo, r, hi, 0, lo < 0 ? shadow : stone)
      for (let j = 0; j < n; j++) {
        const y = lo + (hi - lo) * j / n, h = y + (hi - lo) / n
        panel(f, l, y, r, y + 0.011, 0.006, relief)
        for (let x = 0.41 + (j % 2) * 0.54; x < r - 0.02; x += 1.08) {
          if (x > l) panel(f, x, y + 0.011, x + 0.01, h, 0.006, relief)
        }
      }
    }
  }
}

function window(f, [l, y, r, h]) {
  const door = !y && h < 3, center = !y && !door, wide = r - l > 2
  const z = door ? -0.42 : center ? -0.265 : -0.184
  const ends = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = ends[i], b = ends[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], shade, 0, [1, 0.81, 0.56, 0.66][i])
  }
  const tint = door ? 0x3d3633 : y > 22 ? 0x91a0aa : y > 10 ? 0x536170 : 0x4c515c
  panel(f, l, y, r, h, z, tint, door ? 0 : 9.375)
  const cols = door ? 1 : center ? 6 : wide ? 8 : 3
  for (let i = 0; i <= cols; i++) {
    const x = l + (r - l) * i / cols, t = i % 2 || !wide ? 0.014 : 0.032
    f.box(x - t, y, z - 0.006, x + t, h, z + t + 0.032, metal)
  }
  const bars = door ? [0, 0.36, 2.29] : center ? [0, 0.35, 1.2, 2.15, 2.87, 3.82, 4.67, 5.43]
    : [y, y + 0.48 * (h - y), y + 0.75 * (h - y)]
  for (const b of [...bars, h - 0.054]) f.box(l, b, z, r, b + 0.054, z + 0.076, metal)
  if (door) {
    panel(f, l + 0.07, 1.1, r - 0.07, 2.26, z + 0.02, 0x535563, 9.375)
    f.box(r - 0.14, 0.8, z, r - 0.11, 1.14, z + 0.084, 0xaf925b)
  } else if (center) {
    f.box(l, 2.97, z, r, 3.78, z + 0.086, metal)
    for (let i = 0; i < 3; i++) panel(f, l + 0.11 + 0.9 * i, 3.09, l + 0.81 + 0.9 * i, 3.68, z + 0.096, 0x45454a)
  }
  if (y) f.box(l - 0.076, y - 0.112, -0.023, r + 0.076, y, 0.114, shade)
  f.box(l - 0.062, h, -0.03, r + 0.062, h + 0.075, 0.076, trim)
}

function medallion(f, x, y, radius, z) {
  const at = (i, r, d) => [x + r * radius * Math.cos(i * Math.PI / 8),
    y + r * radius * Math.sin(i * Math.PI / 8), z + d]
  for (let j = 0; j < 16; j++) {
    f.face([at(j, 1, 0), at(j + 1, 1, 0), at(j + 1, 0.81, 0.062), at(j, 0.81, 0.062)], j < 8 ? relief : shade)
    f.face([at(j, 0.81, 0.062), at(j + 1, 0.81, 0.062), [x, y, z + 0.034]], shadow)
    const t = j % 2 ? 0.42 : 0.69, b = j % 2 ? 0.69 : 0.42
    f.face([at(j, t, 0.07), at(j + 1, b, 0.07), [x, y, z + 0.13]], j % 2 ? shade : trim)
  }
}

function portal(f, x, head) {
  for (const s of [-1, 1]) {
    const p = x + s * 0.61
    f.box(p - 0.122, 0, 0, p + 0.122, head + 0.4, 0.17, relief)
    f.box(p - 0.075, 0.2, 0.17, p + 0.075, head + 0.22, 0.2, trim)
    f.box(p - 0.16, 0, -0.03, p + 0.16, 0.26, 0.24, shadow)
  }
  f.box(x - 0.76, head, 0.085, x + 0.76, head + 0.42, 0.19, stone)
  panel(f, x - 0.52, head + 0.093, x + 0.52, head + 0.341, 0.2, shade)
  const b = head + 0.45
  f.box(x - 0.9, b - 0.09, -0.02, x + 0.9, b + 0.05, 0.33, trim)
  f.face([[x - 0.91, b, 0.178], [x + 0.91, b, 0.178], [x, b + 0.76, 0.178]], shadow)
  for (const s of [-1, 1]) {
    const strip = (z) => [[x + s * 0.98, b, z], [x, b + 0.72, z], [x, b + 0.85, z], [x + s * 0.98, b + 0.13, z]]
    const a = strip(0.36), c = strip(0)
    f.face(a, trim)
    for (const j of [0, 2, 3]) f.face([a[j], a[(j + 1) % 4], c[(j + 1) % 4], c[j]], shade)
  }
  medallion(f, x, b + 0.3, 0.22, 0.19)
}

function courses(f, top) {
  const w = f.length
  for (const [x, h] of [[1.36, 2.62], [6.395, 2.66]]) {
    portal(f, x, h)
    medallion(f, x, 6.93, 0.44, 0.01)
    medallion(f, x + 0.07, 13.24, 0.28, 0.01)
  }
  lettering(f, 'MERCANTILE LIBRARY', w / 2, 6.98, 0.035, 3.68, 0.241, shadow, 0.57, 0)
  for (const x of [2.14, 5.62]) {
    f.box(x - 0.143, 10.45, 0, x + 0.143, 21.91, 0.163, relief)
    f.box(x - 0.082, 10.53, 0.16, x + 0.082, 21.94, 0.201, stone)
    f.box(x - 0.22, 21.89, 0.04, x + 0.22, 22.07, 0.237, trim)
    medallion(f, x, 22.24, 0.267, 0.06)
  }
  for (const x of [0.49, w - 0.49]) medallion(f, x, 22.24, 0.238, 0.06)
  for (const y of [9.37, top - 1.4]) {
    f.box(0, y, 0, w, y + 0.8, 0.094, shade)
    for (let i = 0; i < 12; i++) {
      const x = (i + 0.5) * w / 12
      medallion(f, x, y + 0.41, 0.314, 0.1)
      f.box(x - 0.086, y + 0.75, 0.08, x + 0.086, y + 0.88, 0.26, relief)
    }
  }
  for (const y of [10.24, 23.08, top - 0.46]) {
    f.box(0, y - 0.11, 0, w, y, 0.242, shade)
    f.box(0, y, 0, w, y + 0.12, 0.37, relief)
    f.box(0, y + 0.12, 0, w, y + 0.18, 0.408, trim)
  }
  f.box(0, top - 0.27, -0.26, w, top, 0.17, shade)
  for (const [a, b] of [[0.73, 2.09], [2.29, 5.42], [5.76, 7.05]]) {
    f.box(a, 10.42, 0, b, 10.51, 0.43, relief)
    const n = Math.round((b - a) / 0.123)
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n
      f.box(x - 0.012, 10.51, 0.372, x + 0.012, 11.29, 0.4, metal)
    }
    for (const y of [10.62, 11.28]) f.box(a, y, 0.36, b, y + 0.037, 0.413, metal)
  }
}

function mass(f, ring, { crown, deck, step, rear }) {
  const [[x, z], [r, s], , [a, b]] = ring, w = f.length
  const p = TILE / 4096, scale = p * p / w
  const depth = ((a - x) * (s - z) - (b - z) * (r - x)) * scale
  const skew = ((a - x) * (r - x) + (b - z) * (s - z)) * scale / depth
  // Give the low rear extension the full mapped width, not the main roof height.
  const edge = (d, y) => [[skew * d, y, -d], [w + skew * d, y, -d]]
  const span = ([l, r], [a, b], c, kind = 0) => f.face([l, r, b, a], c, kind)
  for (const [d, t, h] of [[0, step, deck], [step, depth, rear]]) {
    for (const j of [0, 1]) {
      f.face([edge(d, -0.6)[j], edge(t, -0.6)[j], edge(t, h)[j], edge(d, h)[j]], 0xa38b74)
    }
    span(edge(d, h), edge(t, h), 0x817a73, 5)
  }
  span(edge(step, rear), edge(step, deck), 0xa58f7a)
  span(edge(depth, -0.6), edge(depth, rear), 0x93806c)
  f.box(0, deck, -0.28, w, crown - 0.27, -0.018, relief)
  f.box(0.26, deck, -step, w + 0.15, 26.8, -step + 0.21, shade)
  for (const [l, r, d, end, h] of [[4.25, 6.91, 5.96, 9.95, 30.96], [4.15, 6.64, 9.95, 11.83, 28.9],
    [4.15, 6.64, 11.83, 15.1, 29.38], [4.12, 5.48, 15.1, 17.65, 28.64], [1.4, 2.4, 17.3, 22.6, 27.2]]) {
    f.box(l, deck, -end, r, h - 0.11, -d, 0xa69684)
    f.box(l - 0.04, h - 0.11, -end - 0.04, r + 0.04, h, -d + 0.04, 0x8a827d, 5)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const holes = apertures()
  mass(f, ring, fit)
  ashlar(f, holes, fit.crown)
  for (const hole of holes) window(f, hole)
  courses(f, fit.crown)
}
