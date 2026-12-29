import earcut from 'earcut'
import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb65742,
  render = 0xdaa87d,
  relief = 0xe5b587,
  shade = 0x975e40,
  clay = 0xc48059,
  buff = 0xe0b488,
  steel = 0x3b3b3b,
  iron = 0x262525

function panel({ face }, l, b, r, t, z, tint, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
}

// Both the untrimmed barrels and the cast ornament have visible returns.
function edges({ face }, outline, back, front, color) {
  let a = outline.at(-1)
  for (const b of outline) {
    face([[...a, back], [...b, back], [...b, front], [...a, front]], color, 0, 0.68)
    a = b
  }
}

function slab(f, shape, back, front, color) {
  edges(f, shape, back, front, color)
  const idx = earcut(shape.flat())
  for (let i = 0; i < idx.length; i += 3) {
    f.face(idx.slice(i, i + 3).map((j) => [...shape[j], front]), color)
  }
}

function arch(x, radius, spring, rise, depth) {
  const curve = Array.from({ length: 17 }, (_, i) => {
    const a = (i * Math.PI) / 16
    return [x - radius * Math.cos(a), spring + rise * Math.sin(a)]
  })
  const l = x - radius, r = x + radius
  return { x, l, r, spring, depth, curve, hole: [[l, 0.035], ...curve, [r, 0.035]] }
}

function doors(f, { x, l, r, spring, depth, curve, hole }, small) {
  const { box, face } = f, z = -depth
  edges(f, hole, z, 0, 0x886249)
  box(l, -0.04, z, r, 0.035, 0.013, 0x8c7965)
  const base = small ? 1.83 : 1.36
  const glass = small ? 0x59574f : 0x526068
  panel(f, l, 0.035, r, base, z, iron)
  panel(f, l, base, r, spring, z, glass, 9.375)
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1], b = curve[i]
    face([[x, spring, z], [...a, z], [...b, z]], glass, 9.375)
    const inside = ([u, v]) => [x + (u - x) * 0.925, spring + (v - spring) * 0.86, z + 0.047]
    face([[...a, z + 0.047], [...b, z + 0.047], inside(b), inside(a)], iron)
  }
  for (const a of [l, r - 0.074]) box(a, 0.035, z - 0.01, a + 0.074, spring, z + 0.062, iron)
  for (const y of [base, spring]) box(l, y - 0.065, z - 0.01, r, y, z + 0.049, iron)
  if (small) {
    for (let i = 2; i <= 14; i += 2) {
      const [u, v] = curve[i]
      face([[x - 0.019, spring, z + 0.03], [u - 0.018, v, z + 0.03],
        [u + 0.018, v, z + 0.03], [x + 0.019, spring, z + 0.03]], iron)
    }
    box(l + 0.07, 1.12, z, r - 0.07, 1.23, z + 0.045, steel)
    box(r - 0.17, 0.88, z, r - 0.135, 1.1, z + 0.104, 0xb89b6b)
    return
  }
  // Full-height meeting stile. The glazed grids terminate on the arch.
  box(x - 0.046, 0.04, z, x + 0.046, curve[8][1], z + 0.077, iron)
  for (let i = 1; i < 8; i++) {
    if (i === 4) continue
    const u = l + ((r - l) * i) / 8
    const h = spring + (curve[8][1] - spring) * Math.sqrt(1 - ((i - 4) / 4) ** 2)
    panel(f, u - 0.013, base, u + 0.013, h, z + 0.026, steel)
  }
  for (let i = 1; i < 5; i++) {
    const v = base + ((spring - base) * i) / 5
    panel(f, l, v - 0.012, r, v + 0.012, z + 0.035, steel)
  }
  for (const sign of [-1, 1]) {
    const a = x + sign * 0.112
    box(a - 0.016, 0.92, z + 0.02, a + 0.016, 1.14, z + 0.137, 0x89735a)
    const p = sign < 0 ? l : x
    panel(f, p + 0.078, 0.107, p + (r - l) / 2 - 0.078, 1.24, z + 0.014, 0x313134)
    for (const y of [0.15, 0.39, 1.18]) {
      box(p + 0.072, y, z, p + (r - l) / 2 - 0.068, y + 0.032, z + 0.033, iron)
    }
  }
}

const sill = 4.64
function entrance(f) {
  const { length: w, box } = f
  const arches = [arch(1.07, 0.54, 2.48, 0.49, 0.68), arch(3.28, 1.145, 2.64, 0.54, 0.34),
    arch(5.8, 1.135, 2.62, 0.54, 0.34)]
  const pts = [[0, -0.65], [w, -0.65], [w, sill], [0, sill]]
  const holes = arches.map(({ hole }) => {
    const start = pts.length
    pts.push(...hole)
    return start
  })
  const indices = earcut(pts.flat(), holes)
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map((j) => [...pts[j], 0]), render)
  }
  arches.forEach((a, i) => doors(f, a, i === 0))
  for (const [l, r] of [[0, arches[0].l], [arches[0].r, arches[1].l],
    [arches[1].r, arches[2].l], [arches[2].r, w]]) {
    box(l, -0.15, -0.015, r, 0.28, 0.032, 0xbd9172)
    box(l, 0.28, -0.012, r, 0.31, 0.05, buff)
  }
  for (const x of [0.29, 1.81]) {
    box(x - 0.094, 1.93, -0.013, x + 0.094, 2.21, 0.07, iron)
    box(x - 0.065, 1.947, 0.055, x + 0.065, 2.195, 0.145, 0xffecc5, 9)
    for (const a of [x - 0.082, x + 0.06]) box(a, 1.925, 0.066, a + 0.022, 2.21, 0.157, steel)
  }
  box(0, 4.52, -0.015, w, sill, 0.056, buff)
}

// A narrow raised strip following a sampled tendril. Keep the shadow return
// visible at street level rather than using black lines on the plaster.
function curl(f, x, y, sign, radius, z, start = 0) {
  function point(i, inside) {
    const t = i / 13, a = start + t * 2.53 * Math.PI
    const r = radius * (1 - 0.83 * t) * (inside ? 0.69 : 1)
    return [x + sign * r * Math.cos(a), y + r * Math.sin(a), z]
  }
  for (let i = 0; i < 13; i++) {
    const a = point(i, false), b = point(i + 1, false)
    f.face([a, b, point(i + 1, true), point(i, true)], relief)
    f.face([a, b, [b[0], b[1], 0], [a[0], a[1], 0]], shade)
  }
}

function crest(f) {
  const x = 4.54
  function ribbon(word, half, y, h, drop, z) {
    const bend = (u) => y - drop * ((u - x) / half) ** 2
    const path = Array.from({ length: 19 }, (_, i) => x - half + (half * i) / 9)
    const edge = path.map((u) => [u, bend(u)])
    slab(f, [...edge, ...edge.map(([u, b]) => [u, b + h]).reverse()], 0, z, 0xcc9061)
    for (let i = 1; i < edge.length; i++) {
      const [u, a] = edge[i - 1], [v, b] = edge[i]
      for (const t of [0, h - 0.012]) {
        f.face([[u, a + t, z + 0.004], [u, a + t + 0.012, z + 0.004],
          [v, b + t + 0.012, z + 0.004], [v, b + t, z + 0.004]], t ? relief : shade)
      }
    }
    // Warp the cap strokes with the baselines of the two scrolls.
    const cast = { face(points) {
      const q = points.map(([u, v, d]) => [u, v + bend(u), d])
      f.face(q, 0xf4cc9b)
      const [a, b] = q
      f.face([a, b, [b[0], b[1], z], [a[0], a[1], z]], shade)
    } }
    lettering(cast, word, x, h * 0.129, z + 0.022, half * 1.76, h * 0.735, relief, 0.83, 0)
    for (const s of [-1, 1]) {
      const u = x + s * half, b = bend(u)
      const tail = [[-0.14, 0.04], [0.13, -0.13], [0.51, 0.04], [1.04, -0.01], [1.14, 0.74],
        [0.85, 0.79], [0.54, 0.69], [0.16, 0.27], [-0.08, 0.33]]
      slab(f, tail.map(([dx, dy]) => [u + s * h * dx, b + h * dy]), 0, z * 0.55, 0xc5885a)
      curl(f, u + s * h * 0.87, b + h * 0.026, -s, h * 0.235, z * 0.7, 1.23)
      curl(f, u - s * 0.027, b - 0.016, s, h * 0.29, z + 0.008, 1.2)
    }
  }
  ribbon('J. GOEBEL & CO.', 1.195, 3.56, 0.231, 0.164, 0.068)
  ribbon('EST. 1865', 0.478, 3.357, 0.149, 0.025, 0.049)
  for (const s of [-1, 1]) {
    curl(f, x + s * 0.55, 3.88, s, 0.211, 0.052, -0.05)
    curl(f, x + s * 0.334, 4.099, s, 0.158, 0.059, 2.64)
    curl(f, x + s * 0.306, 3.875, -s, 0.127, 0.048, 0.1)
  }
  const shield = [[-0.242, 4.257], [-0.077, 4.285], [0.09, 4.285], [0.242, 4.257],
    [0.186, 4.154], [0.166, 3.928], [0, 3.797], [-0.166, 3.928], [-0.186, 4.154]]
  slab(f, shield.map(([a, b]) => [x + a, b]), 0, 0.075, 0xc68f68)
  for (let i = 0; i < shield.length; i++) {
    const edge = (j, s) => {
      const [u, y] = shield[j % shield.length]
      return [x + s * u, 4.04 + (y - 4.04) * s, 0.085]
    }
    f.face([edge(i, 1), edge(i + 1, 1), edge(i + 1, 0.91), edge(i, 0.91)], relief)
  }
  for (const [u, y] of [[x - 0.067, 3.951], [x + 0.067, 3.951], [x, 4.061]]) {
    slab(f, [[u - 0.032, y], [u + 0.032, y], [u + 0.043, y + 0.097],
      [u - 0.043, y + 0.097]], 0.07, 0.11, relief)
    f.box(u - 0.046, y + 0.093, 0.071, u + 0.046, y + 0.105, 0.12, buff)
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const u = x + s * (0.106 + i * 0.028), y = 3.896 + i * 0.022
    slab(f, [[u - 0.022, y], [u, y + 0.022], [u + 0.022, y], [u, y - 0.022]], 0.072, 0.108, relief)
  }
}

const bays = [1.42, 3.68, 5.92]
function casement(f, x, b, h, tilted, warm) {
  const { face, box } = f, l = x - 0.535, r = x + 0.535
  edges(f, [[l, b], [r, b], [r, h], [l, h]], -0.179, 0, 0x854732)
  for (const u of [l, r - 0.045]) box(u, b, -0.185, u + 0.045, h, -0.103, steel)
  for (const v of [b, h - 0.053]) box(l + 0.045, v, -0.182, r - 0.045, v + 0.053, -0.115, steel)
  // The two leaves of the open pair stand proud towards the meeting rail.
  for (const s of [-1, 1]) {
    const edge = x + s * 0.49, inner = x + s * (tilted ? 0.058 : 0)
    const z = tilted ? 0.062 : -0.17
    const point = (t, v, offset) => [edge + t * (inner - edge), v, -0.17 + (z + 0.17) * t + offset]
    function leaf(a, v, c, y, d, color, kind) {
      face([point(a, v, d), point(c, v, d), point(c, y, d), point(a, y, d)], color, kind)
    }
    leaf(0, b, 1, h, 0, warm ? 0xb79977 : 0x85969e, warm ? 9.25 : 9.375)
    leaf(0.465, b, 0.535, h, 0.019, steel)
    leaf(0.94, b, 1, h, 0.033, steel)
    for (let i = 1; i <= 5; i++) {
      const y = b + ((h - b) * i) / 6
      leaf(0, y - 0.017, 0.94, y + 0.017, 0.029, steel)
    }
    if (tilted) {
      for (const v of [h, b]) face([[x, v, -0.17], point(1, v, 0), point(0, v, 0)], iron)
    }
  }
  if (tilted) panel(f, x - 0.24, b, x + 0.24, h, -0.28, 0x222224)
}

function uppers(f) {
  const { length: w, box } = f
  const floors = [[sill, 6.68], [7.84, 9.94], [10.95, 13.15]]
  // Bed joints stop at the reveals, including on the pale courses.
  const cuts = [0, ...bays.flatMap((x) => [x - 0.535, x + 0.535]), w]
  for (let j = 0; j < 3; j++) {
    const [b, h] = floors[j], top = floors[j + 1]?.[0] ?? 13.95
    for (const [lo, hi, full] of [[b, h, false], [h, top, true]]) {
      const n = Math.round((hi - lo) / 0.077), step = (hi - lo) / n
      for (let i = 0; i < n; i++) {
        const v = lo + i * step
        const light = full ? i < 3 || i >= n - 1 : i >= n - 2 || i < 2
        const slices = full ? [0, w] : cuts
        for (let k = 0; k < slices.length; k += 2) {
          const l = slices[k], r = slices[k + 1]
          const tint = light ? 0xd98861 : [brick, 0xba5843, 0xb05442, 0xb85743][(i + k) % 4]
          panel(f, l, v, r, v + step - 0.008, 0, tint)
          panel(f, l, v + step - 0.008, r, v + step, 0, light ? 0xedb387 : 0xd78765)
          for (let u = 0.11 * ((i * 5) % 8); u < r - 0.02; u += 0.88) {
            if (u > l + 0.02) panel(f, u, v, u + 0.009, v + step - 0.008, 0.006, 0xce8264)
          }
        }
      }
    }
    for (const [i, x] of bays.entries()) {
      casement(f, x, b, h, j === 1 && i === 0, (j === 0 && i === 1) || (j === 2 && i === 0))
      slab(f, [[x - 0.54, h], [x + 0.54, h], [x + 0.66, h + 0.274], [x - 0.66, h + 0.274]],
        -0.01, 0.04, buff)
      box(x - 0.675, h + 0.274, -0.018, x + 0.675, h + 0.348, 0.103, clay)
      box(x - 0.712, h + 0.348, -0.02, x + 0.712, h + 0.411, 0.166, buff)
      if (!j) continue
      box(x - 0.615, b - 0.102, -0.012, x + 0.615, b, 0.136, buff)
      const y = floors[j - 1][1] + 0.445, t = b - 0.126
      panel(f, x - 0.515, y, x + 0.515, t, 0.014, shade)
      panel(f, x - 0.38, y + 0.104, x + 0.38, t - 0.104, 0.026, 0xcd7353)
      for (const u of [x - 0.502, x + 0.414]) box(u, y, -0.015, u + 0.088, t, 0.086, clay)
      for (const v of [y, t - 0.079]) box(x - 0.414, v, -0.012, x + 0.414, v + 0.079, 0.072, buff)
    }
  }
}

function cornice(f, { cornice: cap, crest: apex }) {
  const { box, face, length: w } = f, mid = w / 2
  box(0, 13.95, -0.255, w, cap - 0.33, 0.03, clay)
  box(0, 13.95, -0.015, w, 14.04, 0.14, buff)
  for (let i = 0; i < 6; i++) {
    const x = 0.855 + i * 1.12
    box(x - 0.501, 14.084, 0.016, x + 0.501, 14.466, 0.088, buff)
    box(x - 0.428, 14.148, 0.072, x + 0.428, 14.4, 0.104, clay)
    if (i === 2 || i === 3) {
      for (const s of [-1, 1]) curl(f, x + 0.19 * s, 14.26, s, 0.142, 0.133, 0.82)
    }
  }
  box(0, 14.515, 0.01, w, 14.6, 0.178, buff)
  for (let i = 0; i < 48; i++) {
    const x = (i + 0.5) * w / 48
    box(x - 0.046, 14.6, 0.018, x + 0.046, 14.704, 0.129, render)
  }
  box(0, 14.704, -0.01, w, 14.776, 0.195, buff)
  box(0, 14.776, 0.014, w, 15.254, 0.047, shade)
  for (let i = 1; i < 16; i++) {
    const x = (w * i) / 16
    box(x - 0.062, 14.8, 0.021, x + 0.062, 15.246, 0.215, clay)
    box(x - 0.079, 15.04, 0.15, x + 0.079, 15.247, 0.329, buff)
  }
  for (const x of [0.158, 2.41, 4.9, w - 0.158]) {
    box(x - 0.118, 14.12, 0.024, x + 0.118, 14.91, 0.264, clay)
    box(x - 0.149, 14.87, 0.08, x + 0.149, 15.31, 0.382, render)
    curl(f, x, 15.079, 1, 0.123, 0.412, 0.89)
  }
  box(0, 15.24, -0.196, w, cap - 0.448, 0.392, buff)
  box(0, cap - 0.448, -0.247, w, cap - 0.183, 0.291, clay)
  box(0, cap - 0.183, -0.28, w, cap - 0.09, 0.446, render)
  box(0, cap - 0.09, -0.33, w, cap, 0.534, buff)

  // The fan is a folded surface below two raking mouldings, not a sign.
  const half = 1.457, rise = apex - cap
  const triangle = [[mid - half, cap], [mid, apex], [mid + half, cap]]
  slab(f, triangle, -0.185, 0.354, shade)
  face(triangle.map(([x, y]) => [x, y, -0.185]), clay)
  for (const s of [-1, 1]) {
    const u = mid + s * half
    slab(f, [[u, cap], [mid, apex], [mid, apex - 0.087], [u - s * 0.147, cap]], 0.342, 0.463, buff)
  }
  const root = [mid, cap + 0.008, 0.356]
  function ray(i) {
    const a = (i / 26) * Math.PI, u = Math.cos(a), v = Math.sin(a)
    const r = (rise - 0.14) / (Math.abs(u) * rise / half + v)
    return [mid + u * r, cap + 0.015 + v * r, i % 2 ? 0.447 : 0.36]
  }
  for (let i = 0; i < 26; i++) face([root, ray(i), ray(i + 1)], i % 2 ? buff : 0xb6744e)
}

function envelope(f, ring, { front, rear, crossing }) {
  const [a, b, c, d] = ring, unit = TILE / 4096
  const u = ((b[0] - a[0]) * unit) / f.length, v = ((b[1] - a[1]) * unit) / f.length
  function local([i, j]) {
    const dx = (i - a[0]) * unit, dz = (j - a[1]) * unit
    return [dx * u + dz * v, dx * v - dz * u]
  }
  const C = local(c), D = local(d)
  const left = (z) => [(D[0] * z) / D[1], z]
  const right = (z) => [f.length + ((C[0] - f.length) * z) / C[1], z]
  const at = ([x, depth], y) => [x, y, -depth]
  const gray = 0xaaa29b, roof = 0x797779
  function wall(l, r, lo, h, top = h, tint = gray) {
    f.face([at(l, lo), at(r, lo), at(r, top), at(l, h)], tint, 0, 0.88)
  }
  function span(l, r, L, R, h, t, color = roof) {
    f.face([at(l, h), at(r, h), at(R, t), at(L, t)], color, 5)
    wall(l, L, -0.65, h, t, brick)
    wall(r, R, -0.65, h, t)
  }
  const start = 15.55, end = 18.45, h = front.height + start * front.slope
  span(left(0), right(0), left(start), right(start), front.height, h)
  span(left(end), right(end), D, C, rear.height, rear.height, 0x85817d)
  wall(D, C, -0.65, rear.height)

  // The scan resolves three different levels across the mid-lot break.
  const cross = (z) => [left(z), [1.91, z], [3.77, z], right(z)]
  const lo = cross(start), hi = cross(end)
  for (const [i, { height: y }] of crossing.entries()) {
    f.face([at(lo[i], y), at(hi[i], y), at(hi[i + 1], y), at(lo[i + 1], y)], 0x716e6b, 5)
    wall(lo[i], lo[i + 1], y, h)
    wall(hi[i], hi[i + 1], y, rear.height)
    if (i) wall(lo[i], hi[i], y, crossing[i - 1].height)
  }
  wall(lo[0], hi[0], -0.65, crossing[0].height)
  wall(lo[3], hi[3], -0.65, crossing[2].height)

  const top = (z) => front.height + z * front.slope
  // Low right parapet stops before the transverse cut.
  const coping = (z) => [right(z)[0] - 0.18, z]
  for (const p of [right, coping]) {
    const q = (z, rise) => at(p(z), top(z) + rise)
    f.face([q(0.24, 0), q(start, 0), q(start, 0.47), q(0.24, 0.47)], gray)
  }
  f.face([at(right(0.24), top(0.24) + 0.47), at(right(start), h + 0.47),
    at(coping(start), h + 0.47), at(coping(0.24), top(0.24) + 0.47)], 0xbfb1a5)
  wall(coping(start), right(start), h, h + 0.47)
  // Approximate inclined shoulder and short upper landing by the left edge.
  const side = (z) => [[0.09, z], [1.69, z]]
  for (const [z, y, t, high] of [[6.3, 15.78, 8.17, 16.82], [8.17, 16.82, 9.66, 16.82]]) {
    const [l, r] = side(z), [L, R] = side(t)
    f.face([at(l, y), at(r, y), at(R, high), at(L, high)], 0x716d68, 5)
    wall(l, L, 14.42, y, high)
    wall(r, R, 14.42, y, high)
  }
  wall(...side(6.3), 14.42, 15.78)
  wall(...side(9.66), 14.42, 16.82)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  envelope(f, ring, fit)
  entrance(f)
  crest(f)
  uppers(f)
  cornice(f, fit)
}
