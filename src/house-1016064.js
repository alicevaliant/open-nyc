import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

// 5 Union Square West. Heights relative to the sidewalk, depth into the lot.
const grade = -0.9
const base = 5.48
const roof = 0x807674
const height = (d) => d < 33.1 ? 38.71 - 0.0387 * d
  : d < 43.7 ? 37.429 + 0.0554 * (d - 33.1) : 38.016 - 0.0427 * (d - 43.7)

function shell(batch, f, ring) {
  const [a, b] = ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(angle), s = Math.sin(angle)
  const p = ring.map(([x, z]) => {
    const u = (x - a[0]) * TILE / 4096, v = (z - a[1]) * TILE / 4096
    return [c * u + s * v, s * u - c * v]
  })
  const at = ([x, d]) => [x, height(d), -d]
  function deck(points) {
    const tris = earcut(points.flat())
    for (let i = 0; i < tris.length; i += 3) f.face(tris.slice(i, i + 3).map(j => at(points[j])), roof)
  }
  function cut(i, j, d) {
    const [x, z] = p[i], [X, Z] = p[j]
    return [x + (X - x) * (d - z) / (Z - z), d]
  }
  const drain = cut(1, 2, p[5][1]), r = cut(1, 2, 43.7), l = cut(4, 3, 43.7)
  deck([p[0], p[1], drain, ...p.slice(5)])
  deck([drain, r, l, p[4], p[5]])
  deck([r, p[2], p[3], l])

  // Keep the map shader on the ground storey and returns, in original MVT order.
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const dx = (ring[i][0] - ring[j][0]) * TILE / 4096
    const dz = (ring[i][1] - ring[j][1]) * TILE / 4096
    const span = Math.hypot(dx, dz), sun = (-dz * 0.86 - dx * 0.51) / span
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const plan = wallPlan(span, 39, 1, 0, 8, 1900, undefined, 'retail')
    const path = i === 1 ? [p[j], r, drain, p[i]] : i === 3 ? [p[j], l, p[i]] : [p[j], p[i]]
    function vertex([x, d], top) {
      const t = Math.hypot(x - p[j][0], d - p[j][1]) / span
      const y = top ? grade + (i === 0 ? base : height(d)) : -2
      return batch.vertex(a[0] * TILE / 4096 + c * x + s * d, y, a[1] * TILE / 4096 + s * x - c * d,
        0xe3a68b, light * (0.75 + 0.25 * (y + 2) / 41), plan.code, plan.left + plan.bays * t)
    }
    for (let k = 1; k < path.length; k++) {
      const from = path[k - 1], to = path[k]
      batch.quad(vertex(from, false), vertex(to, false), vertex(to, true), vertex(from, true))
    }
  }

  // Long narrow raised strip; the scan does not identify its function.
  const top = d => 42.07 - 0.0411 * d
  const corners = [[9.33, 7.6], [14.31, 7.6], [14.31, 22.8], [9.33, 22.8]]
  const cap = ([x, d]) => [x, top(d), -d]
  f.face(corners.map(cap), roof)
  corners.forEach((start, i) => {
    const end = corners[(i + 1) % 4]
    f.face([at(start), at(end), cap(end), cap(start)], 0x967464)
  })
}

const brick = 0xd5ae82, stone = 0xe1d7c5, limestone = 0xaca396, bright = 0xf3e7d1
const sash = 0x352f32, shade = 0x705949, iron = 0x776b63
const bays = [2.35, 6.69, 11.02, 15.34, 20.43]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function carved(f, x, y, z, color) {
  // Simplified relief pattern between the windows, not a carving inventory.
  panel(f, x - 1.46, y, x + 1.46, y + 0.69, z, shade)
  for (const dir of [-1, 1]) for (const side of [-1, 1]) {
    const p = (a, b) => [x + side * a, y + 0.35 + dir * b, z + 0.016]
    f.face([p(0, 0.29), p(0.52, 0), p(0.36, 0), p(0, 0.19)], color)
    f.face([p(0.44, 0), p(0.95, 0.32), p(1.15, 0.32), p(0.61, 0)], color)
    f.face([p(0.9, 0), p(1.43, 0.31), p(1.43, 0.13), p(1.2, 0)], color)
  }
}

function arch(f, x, spring, radius, rise, z, color) {
  const at = (i, t, d) => {
    const a = i * Math.PI / 16
    return [x + (radius + t) * Math.cos(a), spring + (rise + t) * Math.sin(a), d]
  }
  for (let i = 0; i < 16; i++) {
    f.face([[x, spring, -0.126], at(i, 0, -0.126), at(i + 1, 0, -0.126)], 0x465667, 9.375)
    f.face([at(i, 0, -0.126), at(i + 1, 0, -0.126), at(i + 1, 0, z), at(i, 0, z)], shade)
    f.face([at(i, 0, z), at(i + 1, 0, z), at(i + 1, 0.17, z), at(i, 0.17, z)], color)
    const top = (k) => [at(k, 0.17, z)[0], spring + rise + 0.32, z - 0.08]
    f.face([at(i, 0.17, z), at(i + 1, 0.17, z), top(i + 1), top(i)], brick)
  }
}

// The central three bays share a broad arch over each pair; the ends get twin small heads.
function windowPair(f, x, y, h, row, middle) {
  const { box } = f, arched = row === 5
  const z = middle ? 0.015 : 0.165
  const half = middle || row < 2 ? 1.42 : 1.45
  const gap = middle || row < 2 || row === 6 ? 0.083 : 0.28
  const trim = row === 0 ? limestone : row === 6 ? stone : brick
  const rise = middle ? 1.27 : 0.78
  const top = arched ? h - rise : h
  panel(f, x - half, y, x + half, top, -0.128, row % 2 ? 0x435972 : 0x526477, 9.375)
  for (const dir of [-1, 1]) {
    const at = x + dir * half
    box(at - 0.065, y, -0.15, at + 0.065, top, z, trim)
    panel(f, at - 0.1, y, at + 0.1, top, -0.092, sash)
    if (arched && !middle) arch(f, x + dir * (half + gap) / 2, top, (half - gap) / 2, rise, z, brick)
  }
  if (arched && middle) arch(f, x, top, half, rise, z + 0.16, bright)
  const tall = arched && middle
  box(x - gap, y, -0.153, x + gap, tall ? h : top, gap > 0.1 ? z : -0.042, gap > 0.1 ? brick : sash)
  for (const line of [y + (top - y) * 0.42, top - (arched ? 0.1 : 0.78)]) {
    panel(f, x - half, line, x + half, line + (row === 1 ? 0.16 : 0.09), -0.074, sash)
  }
  box(x - half - 0.09, y - 0.127, -0.22, x + half + 0.09, y, z + 0.125, stone)
  if (row === 0) {
    for (let j = 1; j <= 6; j++) panel(f, x - half, h - j * 0.1, x + half, h - j * 0.1 + 0.06, -0.068, sash)
    carved(f, x, 5.55, 0.084, limestone)
  }
}

function facade(f) {
  const { box, length: w } = f
  const courses = [[6.56, 9.64], [12.08, 14.89], [16.32, 19.22], [20.23, 23.02],
    [24.32, 26.96], [28.35, 31.36], [33.01, 35.49]]
  box(0, base, -0.41, w, 38.74, -0.226, brick)
  for (const [i, [y, h]] of courses.entries()) {
    const low = i === 0 ? base : courses[i - 1][1] + (i === 6 ? 0.32 : 0)
    const color = i === 0 ? limestone : i === 6 ? stone : brick
    const cap = i === 5 ? h + 0.32 : h
    box(0, low, -0.24, w, y, 0.027, color)
    let end = 0
    for (const [k, x] of bays.entries()) {
      const middle = k !== 0 && k !== 4
      const r = middle || i < 2 ? 1.42 : 1.45
      box(end, y, -0.24, x - r, cap, 0, color)
      windowPair(f, x, y, h, i, middle)
      end = x + r
      if (middle && i > 2 && i < 6) carved(f, x, y - 1.01, 0.07, stone)
    }
    box(end, y, -0.24, w, cap, 0, color)
  }
  // End risalits, projecting piers and the striped third storey.
  for (const x of [0.42, 4.51, 8.83, 13.18, 17.94, 22.9]) {
    const wide = x === 0.42 ? 0.41 : x === 22.9 ? 0.72 : 0.556
    box(x - wide, base, -0.1, x + wide, 9.67, 0.22, limestone)
    for (let j = 0; j < 3; j++) box(x - wide - 0.035 * j, 9.48 + j * 0.112, -0.08,
      x + wide + 0.035 * j, 9.592 + j * 0.112, 0.28 + 0.053 * j, stone)
    for (let j = 0; j < 4; j++) panel(f, x - wide, 12.39 + j * 0.65, x + wide, 12.54 + j * 0.65, 0.084, stone)
    if (x === 4.51 || x === 17.94) {
      box(x - 0.3, 16, -0.08, x + 0.3, 31.8, 0.32, brick)
      for (const y of [16, 29.2, 31.76]) box(x - 0.36, y, 0, x + 0.36, y + 0.29, 0.435, stone)
    }
  }
  for (const [y, h, d, color] of [[9.83, 10.08, 0.42, stone], [10.08, 11.42, 0.13, limestone],
    [11.41, 11.83, 0.78, shade], [11.82, 12.01, 0.83, stone], [15.14, 15.66, 0.34, stone],
    [15.66, 15.86, 0.49, limestone], [15.87, 16.14, 0.52, bright], [32.55, 32.8, 0.49, bright],
    [35.49, 37.9, 0.21, stone], [35.58, 35.83, 0.49, bright], [37.9, 38.39, 0.69, limestone],
    [38.39, 38.77, 0.93, bright], [38.77, 39.35, 0.32, stone]]) box(0, y, y > 35 ? -1.15 : -0.23, w, h, d, color)
  for (let j = 0; j < 25; j++) {
    const x = (j + 0.5) * w / 25
    box(x - 0.2, 11, 0.1, x + 0.2, 11.41, 0.65, limestone)
    box(x - 0.165, 37.3, 0.2, x + 0.165, 37.9, 0.61, bright)
  }
}

function fireEscape(f) {
  const { box, face } = f
  const levels = [6.86, 11.93, 16.22, 20.04, 24.12, 28.22, 32.87]
  // Each inclined flight runs back across the landing, with the low ladder offset right.
  function ladder(x, y, X, Y, n, z) {
    const at = (t, u) => [x + t * (X - x) + u, y + t * (Y - y), z]
    for (const s of [-0.39, 0.39]) face([at(0, s), at(0, s + 0.069), at(1, s + 0.069), at(1, s)], iron)
    for (let j = 1; j < n; j++) {
      const t = j / n
      face([at(t, -0.39), at(t, 0.39), at(t + 0.14 / n, 0.39), at(t + 0.14 / n, -0.39)], iron)
    }
  }
  for (const [i, y] of levels.entries()) {
    const l = 9.54, r = i < 2 ? 17.36 : 16.45
    box(l, y - 0.13, 0, r, y, 1.24, iron)
    for (const h of [y + 0.81, y + 1.01]) box(l, h, 1.195, r, h + 0.053, 1.255, iron)
    for (const x of [l, r]) box(x, y + 1, 0, x + 0.063, y + 1.063, 1.197, iron)
    for (let k = 0; k <= 22; k++) {
      const x = l + k * (r - l) / 22
      panel(f, x, y, x + 0.039, y + 1.01, 1.223, iron)
    }
    if (i + 1 < levels.length) ladder(11.3, y, 14.53, levels[i + 1], 15, 1.14)
  }
  ladder(16.46, 3.36, 16.46, 7.73, 16, 1.34)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  shell(batch, f, ring)
  facade(f)
  fireEscape(f)
}
