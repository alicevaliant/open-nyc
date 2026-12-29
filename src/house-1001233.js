import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const wall = 0xddd7cc, trim = 0xeee8da, grout = 0xada498, recess = 0xa49c94
const iron = 0x25252d, sash = 0x313036

function rect(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function strip(f, x, y, u, v, w, d, c) {
  const s = w / (2 * Math.hypot(v - y, u - x))
  const a = s * (v - y), b = s * (x - u)
  f.face([[x + a, y + b, d], [u + a, v + b, d], [u - a, v - b, d], [x - a, y - b, d]], c)
}

function roundel(f, x, y, r, d, n) {
  const p = (i, radius, z) => [x + r * radius * Math.cos(i * 2 * Math.PI / n), y + r * radius * Math.sin(i * 2 * Math.PI / n), z]
  for (let j = 0; j < n; j++) {
    const a = p(j, 1, d), b = p(j + 1, 1, d), c = p(j + 1, 0.87, d + 0.057), e = p(j, 0.87, d + 0.057)
    f.face([a, b, c, e], j < n / 2 ? trim : recess)
    f.face([c, e, [x, y, d + 0.042]], grout)
  }
}

function guard(f, x) {
  const l = x - 1.46, y = 5.234
  for (let i = 0; i <= 16; i++) {
    const u = l + i * 0.1825
    rect(f, u - 0.017, y, u + 0.017, y + 1.01, 0.43, iron)
    if (i < 16) {
      const s = i % 2 === 0 ? 1 : -1
      strip(f, u + 0.091 * (1 + s), y + 0.146, u + 0.091 * (1 - s), y + 0.857, 0.024, 0.435, iron)
    }
  }
  for (const t of [y, y + 0.13, y + 0.86, y + 0.96]) f.box(l, t, 0.408, x + 1.46, t + 0.042, 0.486, iron)
  for (const u of [l, x + 1.46]) {
    f.box(u - 0.031, y, 0.402, u + 0.031, y + 1.084, 0.494, iron)
    f.box(u - 0.032, y + 0.96, 0, u + 0.032, y + 1.002, 0.441, iron)
  }
}

function opening(f, x, [y, head, width], door, level) {
  const h = door ? 3.843 : head
  const depth = door ? -1.24 : -0.34, w = door ? 2.63 : width
  const l = x - w / 2, r = x + w / 2, s = door ? 0 : y
  const loop = [[l, s], [r, s], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = loop[i], b = loop[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, depth], [...a, depth]], recess, 0, [1, 0.93, 0.64, 0.8][i])
  }
  const color = door ? 0x272838 : [0x444e50, 0x516174, 0x737c87][level]
  rect(f, l, s, r, h, depth, color, 9.375)
  for (let i = 0; i <= 4; i++) {
    const a = l + w * i / 4, t = i === 2 ? 0.045 : 0.027
    rect(f, a - t, s, a + t, h, depth + 0.043, sash)
  }
  const divisions = [4, 6, 3][level]
  for (let i = 0; i <= divisions; i++) {
    const v = s + (h - s) * i / divisions, d = i === divisions - 2 ? 0.06 : 0.029
    rect(f, l, v - d, r, v + d, depth + 0.071, sash)
  }
  if (door) {
    f.box(l - 0.162, h, -0.023, r + 0.162, h + 0.119, 0.124, trim)
    for (const u of [l - 0.132, r]) f.box(u, 0, -0.038, u + 0.132, h, 0.098, trim)
    for (const t of [l, x]) f.box(t + 0.036, 0, depth - 0.01, t + 1.28, 0.65, depth + 0.118, sash)
    f.box(l, 2.61, depth, r, 2.78, depth + 0.13, iron)
  }
  if (level === 1) {
    guard(f, x)
    f.box(l - 0.103, h, -0.02, r + 0.103, h + 0.114, 0.098, trim)
  }
  if (level === 2) {
    f.box(x - 1.67, y - 0.254, -0.013, x + 1.67, y, 0.122, wall)
    for (const dx of [-1.364, 0, 1.364]) roundel(f, x + dx, y - 0.124, 0.084, 0.125, 8)
  }
  return [l, r]
}

function bays(f, fit) {
  const { length: w } = f
  let last = -0.51
  for (const [level, tier] of fit.tiers.entries()) {
    const [y, h] = tier
    let end = 0
    for (const [i, x] of fit.axes.entries()) {
      const door = i === 2 && !level
      const [l, r] = opening(f, x, tier, door, level)
      rect(f, end, last, l, h, 0, wall)
      rect(f, l, last, r, door ? 0 : y, 0, wall)
      if (level === 0 && !door) rect(f, l, h, r, 3.843, 0, wall)
      if (level === 0) rect(f, end, h, l, 3.843, 0, wall)
      if (!level) {
        for (let j = 1; j <= 6; j++) {
          const v = h - j * 0.468
          rect(f, end, v, l, v + 0.019, 0.012, grout)
          if (j % 2) rect(f, (l + end) / 2, v, (l + end) / 2 + 0.021, v + 0.468, 0.012, grout)
        }
        if (!door) for (let j = -2; j <= 2; j++) strip(f, x + j * 0.49, h, x + j * 0.72, 4.84, 0.027, 0.016, grout)
      }
      end = r
    }
    rect(f, end, last, w, h, 0, wall)
    last = level === 0 ? 3.843 : h
    if (level === 0) rect(f, end, h, w, last, 0, wall)
  }
  rect(f, 0, last, w, 17.815, 0, wall)
}

function sculpture(f, x, i) {
  const y = 10.978
  if (i === 0 || i === 4) {
    roundel(f, x, y, 0.74, 0.002, 24)
    roundel(f, x, y, 0.618, 0.046, 24)
    // Raised centre and framing arc, not a reading of the figure.
    roundel(f, x, y + 0.19, 0.14, 0.099, 10)
    f.face([[x - 0.3, y - 0.32, 0.099], [x + 0.28, y - 0.32, 0.099], [x, y + 0.14, 0.176]], trim)
    return
  }
  const { box } = f
  box(x - 1.09, y - 0.74, -0.015, x + 1.09, y + 0.74, 0.07, wall)
  for (const h of [y - 0.746, y + 0.674]) box(x - 1.12, h, 0.04, x + 1.12, h + 0.069, 0.136, trim)
  if (i === 2) {
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.199
      strip(f, x + a, y - 0.48, x + a + 0.112, y + 0.48, 0.029, 0.084, grout)
    }
  } else {
    for (let j = -6; j <= 6; j++) roundel(f, x + j * 0.127, y - 0.206 + 0.014 * j * j, 0.106, 0.078, 7)
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.78
      strip(f, u, y + 0.29, u + sign * 0.1, y - 0.38, 0.109, 0.126, trim)
    }
    roundel(f, x, y + 0.292, 0.133, 0.127, 10)
  }
}

function pilaster(f, x, edge) {
  const { box } = f
  const r = edge ? 0.246 : 0.49
  box(x - r, 5.216, 0, x + r, 14.938, 0.116, wall)
  for (const [y, h, d] of [[5.216, 5.862, 0.33], [5.862, 6.004, 0.392], [6.004, 6.211, 0.305], [13.934, 14.047, 0.26], [14.896, 15.03, 0.312]]) {
    box(x - r * 1.14, y, 0.072, x + r * 1.14, h, d, trim)
  }
  for (let j = 0; j < (edge ? 4 : 8); j++) {
    const u = x - r + 0.061 + j * 0.122
    rect(f, u - 0.026, 6.21, u + 0.026, 13.93, 0.125, grout)
    rect(f, u + 0.027, 6.21, u + 0.061, 13.93, 0.129, trim)
  }
  for (const dx of edge ? [0] : [-0.38, 0, 0.38]) {
    const u = x + dx
    roundel(f, u, 14.702, 0.164, 0.208, 10)
    for (const s of [-1, 1]) {
      f.face([[u, 14.127, 0.179], [u + 0.145 * s, 14.543, 0.208], [u, 14.434, 0.322]], s > 0 ? trim : grout)
    }
  }
}

function crown(f, axes) {
  const { box, length: w } = f
  for (const [y, h, z, c] of [[4.845, 5.25, 0.419, trim], [15.03, 15.208, 0.286, trim], [15.208, 15.961, 0.131, wall],
    [15.961, 16.243, 0.29, trim], [16.529, 16.731, 0.475, trim], [17.267, 17.464, 1.097, trim], [17.464, 17.815, 0.987, wall],
    [17.815, 18.204, 0.369, wall], [19.187, 19.407, 0.467, trim], [19.407, 19.615, 0.393, wall]]) {
    box(0, y, -0.18, w, h, z, c)
  }
  for (let j = 0; j < 31; j++) {
    const u = (j + 0.5) * w / 31
    box(u - 0.124, 16.731, 0, u + 0.124, 17.267, 0.793, wall)
    box(u - 0.163, 16.976, 0.472, u + 0.163, 17.265, 0.955, trim)
  }
  for (let j = 0; j < 93; j++) {
    const u = (j + 0.5) * w / 93
    box(u - 0.064, 16.243, 0, u + 0.064, 16.529, 0.384, wall)
  }
  for (const [i, x] of axes.entries()) {
    sculpture(f, x, i)
    roundel(f, x, 15.592, 0.181, 0.137, 12)
    for (let j = -4; j <= 4; j++) {
      const u = x + j * 0.379
      box(u - 0.063, 18.194, -0.03, u + 0.063, 19.204, 0.214, trim)
      f.face([[u - 0.118, 18.564, 0.228], [u, 18.329, 0.222], [u + 0.118, 18.564, 0.228], [u, 18.926, 0.221]], wall)
    }
  }
  for (let i = 0; i <= 5; i++) {
    const edge = i === 0 || i === 5
    const x = edge ? (i ? w - 0.286 : 0.286) : (axes[i - 1] + axes[i]) / 2
    pilaster(f, x, edge)
    const r = edge ? 0.284 : 0.534
    box(x - r, 18.196, -0.05, x + r, 19.218, 0.326, wall)
  }
}

function entrance(f, x) {
  const { box, face, length: w } = f
  const arc = (j, r, d) => [x + r * Math.cos(j * Math.PI / 24), 3.34 + r * Math.sin(j * Math.PI / 24), d]
  for (const s of [-1, 1]) {
    const u = x + s * 1.54
    box(u - 0.038, 0, 0.96, u + 0.038, 3.347, 1.066, iron)
    for (const y of [0.78, 2.93, 3.27]) box(u - 0.094, y, 0.894, u + 0.094, y + 0.107, 1.14, iron)
    box(u - 0.022, 3.26, 0, u + 0.022, 3.31, 1.06, iron)
    const end = s < 0 ? 0.38 : w - 0.38
    for (const y of [0.194, 1.56]) box(Math.min(u, end), y, 0.985, Math.max(u, end), y + 0.067, 1.035, iron)
    for (let i = 1; i <= 47; i++) {
      const q = u + (end - u) * i / 47
      rect(f, q - 0.015, 0, q + 0.015, 1.696, 1.014, iron)
      face([[q - 0.045, 1.69, 1.014], [q + 0.045, 1.69, 1.014], [q, 1.821, 1.014]], iron)
    }
  }
  for (let i = 0; i < 24; i++) {
    for (const r of [1.484, 1.573]) face([arc(i, r, 1.05), arc(i + 1, r, 1.05), arc(i + 1, r + 0.033, 1.05), arc(i, r + 0.033, 1.05)], iron)
    face([arc(i, 1.51, 1.04), arc(i, 1.602, 1.04), arc(i + 0.24, 1.602, 1.04), arc(i + 0.24, 1.51, 1.04)], iron)
  }
  box(x - 0.047, 4.76, 0, x + 0.047, 4.818, 1.14, iron)
  box(x - 0.164, 4.427, 0.887, x + 0.164, 4.923, 1.21, 0xe9daa4)
  for (const t of [4.356, 4.923]) box(x - 0.206, t, 0.842, x + 0.206, t + 0.074, 1.256, iron)
  for (const t of [-0.156, 0, 0.156]) box(x + t - 0.016, 4.414, 1.198, x + t + 0.016, 4.93, 1.226, iron)
}

function mass(f, ring, patches) {
  const { length: w, face, box } = f
  const [[a, b], [u, v], [p, q], [r, s]] = ring
  const k = (TILE / 4096) ** 2 / w
  const left = ((r - a) * (u - a) + (s - b) * (v - b)) * k
  const depth = (x, z) => ((x - a) * (v - b) - (z - b) * (u - a)) * k
  const ld = depth(r, s), rd = depth(p, q)
  const h = i => patches[i][1]
  const edge = (d, y) => [[left * d / ld, y, -d], [w, y, -d]]
  const foot = ([x, , z]) => [x, -0.51, z]
  const back = [[left, h(4), -ld], [w, h(4), -rd]]
  const join = (one, two, slope = true) => {
    face([one[0], one[1], two[1], two[0]], slope ? 0x777779 : 0xa69a8c, slope ? 5 : 0)
    if (slope) for (const j of [0, 1]) face([foot(one[j]), foot(two[j]), two[j], one[j]], 0xb0a399, 0, 0.82)
  }
  const start = edge(0, 17.815), step = edge(1.05, 17.815)
  join(start, step)
  const pitch = h(0) + 1.05 * patches[0][2]
  join(step, edge(1.05, pitch), false)
  // Hip the ends of the sloping apron below the full-width high roof.
  const a1 = edge(1.05, pitch), a2 = edge(6.39, 26.1)
  const hip = [[2.51, 26.1, -6.39], [w - 2.51, 26.1, -6.39]]
  face([a1[0], a1[1], hip[1], hip[0]], 0x837971, 5)
  for (const j of [0, 1]) {
    const lo = [a2[j][0], 23.61, -6.39]
    face([a1[j], hip[j], lo], 0x776a62, 5)
    face([foot(a1[j]), foot(lo), lo, a1[j]], 0xa69a8c)
    face([lo, hip[j], a2[j]], 0xa69a8c)
  }
  join(a2, edge(6.39, h(1)), false)
  join(edge(6.39, h(1)), edge(12.97, h(1)))
  // Narrow middle block between lower roofs. West lot line flares slightly.
  const front = edge(12.97, h(1)), rear = edge(20.96, h(3))
  for (const j of [0, 1]) {
    const y = h(5 + j), x = j ? 19.16 : 3.22
    const l = [front[j][0], y, -12.97], r = [rear[j][0], y, -20.96]
    const m = [x, y, -12.97], n = [x, y, -20.96]
    face([l, r, n, m], 0x706965, 5)
    face([foot(l), foot(r), r, l], 0xa69a8c)
    face([l, m, [x, h(1), -12.97], front[j]], 0xb2a39a)
    face([r, n, [x, h(3), -20.96], rear[j]], 0xb2a39a)
  }
  box(3.22, 18.54, -20.96, 19.16, h(2), -12.97, 0x958b84, 5)
  box(19.69, 26.56, -11.89, 22.32, h(7), -9.62, 0x827872, 5)
  join(rear, edge(25.32, h(3)))
  join(edge(25.32, h(3)), edge(25.32, h(4)), false)
  join(edge(25.32, h(4)), back)
  face([foot(back[0]), foot(back[1]), back[1], back[0]], recess)
}

export function draw(batch, { ring, fit }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(frame, ring, fit.roof)
  bays(frame, fit)
  crown(frame, fit.axes)
  entrance(frame, fit.axes[2])
}
