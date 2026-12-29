import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Edey House: metres west from the east seam, outward toward West 56th.
const stone = 0xe6d5b9, cream = 0xf6e8d2, sand = 0xccb797, shadow = 0x997f68
const iron = 0x27272e, bronze = 0x564739, green = 0x5c6659
const spring = 8.744, axis = 4.145, radius = 1.42
const grate = [1.28, 0.01, 6.81, 3.06]
const high = [
  [1.97, 11.36, 2.76, 13.67], [3.225, 11.36, 5.218, 13.67], [5.767, 11.36, 6.608, 13.67],
  [1.62, 15.23, 2.99, 17.29], [3.515, 15.23, 4.88, 17.29], [5.41, 15.23, 6.845, 17.29],
]
const lower = [[1.25, 5.14, 2.35, spring], [axis - radius, 5.14, axis + radius, spring], [5.93, 5.14, 6.983, spring]]

function panel({ face }, l, b, r, h, z, tint, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], tint, kind)
}

function arch(i, r, z) {
  return [axis - r * Math.cos(i * Math.PI / 32), spring + r * Math.sin(i * Math.PI / 32), z]
}

function wall(f) {
  const { face, length: w } = f
  const holes = [grate, ...lower, ...high]
  const levels = [...new Set([-1.4, 11.24, 18.21, ...holes.flatMap(([, b, , h]) => [b, h])])].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], h = levels[i]
    if (y === spring) continue
    const cuts = [0, w]
    for (const [l, b, r, t] of holes) if (b <= y && t >= h) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) panel(f, cuts[j], y, cuts[j + 1], h, 0, stone)
  }
  panel(f, 0, spring, axis - radius, 11.24, 0, stone)
  panel(f, axis + radius, spring, w, 11.24, 0, stone)
  for (let i = 0; i < 32; i++) {
    const a = arch(i, radius, 0), b = arch(i + 1, radius, 0)
    face([a, b, [b[0], 11.24, 0], [a[0], 11.24, 0]], stone)
    const p = arch(i, radius, -0.41), q = arch(i + 1, radius, -0.41)
    face([a, b, q, p], sand, 0, 0.74)
    face([p, q, [axis, spring, -0.41]], 0x39414c, 9.375)
  }
  for (const hole of holes) {
    const [l, b, r, t] = hole, center = hole === lower[1]
    const z = hole === grate ? -0.245 : center ? -0.41 : -0.28
    const corners = [[l, b], [r, b], [r, t], [l, t]]
    for (let j = 0; j < 4; j++) {
      if (center && j === 2) continue
      const a = corners[j], p = corners[(j + 1) % 4]
      face([[...a, 0], [...p, 0], [...p, z], [...a, z]], sand, 0, [1, 0.75, 0.57, 0.83][j])
    }
    if (hole === grate) continue
    if (b < 6) panel(f, l, b, r, 5.89, z, 0x31282a)
    panel(f, l, Math.max(b, 5.89), r, t, z, b < 6 ? 0x39414c : b < 14 ? 0x586473 : 0x7c8a95, 9.375)
    for (const a of [l, r - 0.065]) f.box(a, b, z, a + 0.065, t, z + 0.102, iron)
    if (center) continue
    const y = b < 6 ? 8.03 : b < 14 ? 12.48 : 16.4
    f.box(l, y, z, r, y + 0.056, z + 0.071, iron)
    f.box(l, t - 0.091, z, r, t, z + 0.091, bronze)
    if (b > 14) f.box((l + r) / 2 - 0.028, b, z, (l + r) / 2 + 0.028, t, z + 0.076, iron)
  }
}

// Half-rounds proud of the panel: profile pairs [height, radius].
function turned({ face }, x, z, profile, segments) {
  const at = (i, [y, r]) => [x + r * Math.cos(i * Math.PI / segments), y, z + r * Math.sin(i * Math.PI / segments)]
  for (let i = 0; i < segments; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      face([at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], stone, 0, 0.72 + 0.32 * Math.sin((i + 0.7) * Math.PI / segments))
    }
  }
}

function balusters(f, l, r, b, height, n, z) {
  const step = (r - l) / n
  for (let i = 0; i < n; i++) {
    const profile = [[0, 0.39], [0.16, 0.38], [0.31, 0.17], [0.61, 0.31], [0.86, 0.16], [1, 0.35]]
    turned(f, l + (i + 0.5) * step, z, profile.map(([y, a]) => [b + y * height, a * step]), 4)
  }
  for (const y of [b - 0.08, b + height]) f.box(l, y, z - 0.144, r, y + 0.08, z + 0.141, cream)
}

function arcade(f) {
  const { box, face } = f
  box(1.035, 4.77, -0.035, 6.912, 5.14, 0.212, 0x504547)
  for (const [l, r, n] of [[1.27, 2.27, 3], [2.88, 5.43, 8], [6.075, 6.965, 3]]) balusters(f, l, r, 5.22, 0.56, n, 0.127)
  for (const x of [2.442, 5.846]) {
    box(x - 0.342, 5.14, -0.044, x + 0.342, 5.32, 0.361, sand)
    turned(f, x, 0.024, [[5.31, 0.342], [5.43, 0.338], [5.52, 0.286], [8.24, 0.231],
      [8.29, 0.274], [8.34, 0.239], [8.43, 0.294], [8.51, 0.322]], 10)
    box(x - 0.357, 8.51, -0.036, x + 0.357, spring, 0.389, cream)
  }
  for (const [l, r] of [[1.04, 2.72], [5.565, 7.151]]) {
    box(l, spring, -0.02, r, 8.82, 0.296, cream)
    box(l, 8.82, -0.023, r, 9.04, 0.212, sand)
    box(l - 0.066, 9.04, -0.012, r + 0.066, 9.161, 0.279, cream)
  }
  // Three receding stone orders around the black fanlight.
  for (const [l, r, z, color] of [
    [1.42, 1.51, 0.076, cream], [1.51, 1.75, 0.119, stone], [1.75, 1.87, 0.184, cream],
    [1.87, 2.01, 0.142, shadow], [2.01, 2.09, 0.207, cream], [2.09, 2.26, 0.124, sand],
  ]) {
    for (let i = 0; i < 32; i++) {
      const a = arch(i, l, z), b = arch(i + 1, l, z), c = arch(i + 1, r, z), d = arch(i, r, z)
      face([a, b, c, d], color, 0, i % 3 ? 1 : 0.945)
      face([a, b, arch(i + 1, l, 0), arch(i, l, 0)], sand, 0, 0.73)
      face([d, c, arch(i + 1, r, 0), arch(i, r, 0)], sand)
    }
  }
  for (let j = 2; j < 31; j++) {
    const [x, y] = arch(j, 1.94, 0)
    box(x - 0.057, y - 0.057, 0.13, x + 0.057, y + 0.057, 0.195, cream)
  }
  // A raised break in the transom and two slim uprights in the fan.
  box(axis - 0.051, 5.89, -0.414, axis + 0.051, 10.154, -0.304, iron)
  for (const s of [-1, 1]) {
    box(axis + s * 0.89 - 0.018, 8.16, -0.416, axis + s * 0.89 + 0.018, 9.847, -0.341, iron)
    const end = axis + s * radius
    face([[axis, 8.407, -0.285], [end, 8.11, -0.285], [end, 8.247, -0.285], [axis, 8.544, -0.285]], iron)
  }
  // The photograph shows a dark staff on each outer pier. Leave the
  // temporary hanging advertisement out of the architectural reading.
  for (const x of [0.585, 7.595]) {
    const ring = (i, r, y, z) => [x + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6), z]
    for (let i = 0; i < 12; i++) {
      const edge = (r, y, z) => [ring(i, r, y, z), ring(i + 1, r, y, z)]
      face([...edge(0.184, 8.14, 0.191), [x, 8.14, 0.191]], bronze)
      face([...edge(0.184, 8.14, 0.191), ...edge(0.184, 8.14, 0.114).reverse()], iron)
      face([...edge(0.051, 8.14, 0.19), ...edge(0.034, 9.85, 2.38).reverse()], iron)
    }
  }
  // Central relief and paired stone volutes below the sill.
  box(axis - 0.195, 10.22, 0.09, axis + 0.195, 11.265, 0.321, sand)
  for (let j = 0; j < 8; j++) {
    const angle = j * Math.PI / 4
    const x = axis + Math.cos(angle) * 0.249, y = 10.693 + Math.sin(angle) * 0.335
    box(x - 0.086, y - 0.102, 0.18, x + 0.086, y + 0.102, 0.415, cream)
  }
  for (const s of [-1, 1]) {
    const point = (i, add) => {
      const a = i * Math.PI / 11, r = 0.36 - i * 0.01 + add
      return [axis + s * (0.62 - r * Math.cos(a)), 10.861 + 0.73 * r * Math.sin(a), 0.275]
    }
    for (let i = 0; i < 29; i++) face([point(i, 0), point(i + 1, 0), point(i + 1, 0.081), point(i, 0.081)], cream)
  }
}

function ground(f) {
  const { box, face, length: w } = f
  const [l, b, r, h] = grate
  panel(f, l, b, r, h, -0.245, 0x25232a)
  // Alternating ties in the lowered grille, behind two dark jamb tracks.
  const step = (r - l - 0.24) / 18
  for (let i = 0; i < 36; i++) {
    const y = b + (h - b) * i / 36
    panel(f, l + 0.09, y, r - 0.09, y + 0.016, -0.092, 0x565256)
    for (let j = 0; j < 18; j++) {
      const x = l + 0.12 + (j + (i % 2) * 0.5) * step
      panel(f, x, y + 0.015, x + 0.018, y + 0.085, -0.094, 0x544e52)
    }
  }
  for (const x of [l, r - 0.116]) box(x, b, -0.248, x + 0.116, h, -0.051, iron)
  for (const [a, c] of [[0, l], [r, w]]) {
    const x = (a + c) / 2
    box(a, -0.27, -0.017, c, 0.45, 0.088, 0x827974)
    for (let i = 0; i < 8; i++) {
      const y = 0.45 + i * 0.47
      box(a, y, -0.012, c, y + 0.434, 0.071, 0xd6c3a5)
    }
    // Paired plaques without tenant text and lamps, bright on the west side.
    box(a + 0.055, 1.04, 0.064, c - 0.057, 1.54, 0.121, bronze)
    panel(f, a + 0.09, 1.078, c - 0.091, 1.503, 0.126, 0x3f3835)
    box(x - 0.091, 2.13, 0.064, x + 0.091, 2.35, 0.236, bronze)
    box(x - 0.142, 2.19, 0.219, x + 0.142, 2.32, 0.381, a ? 0xffd694 : shadow, a ? 9 : 0)
    box(x - 0.153, 2.32, 0.21, x + 0.153, 2.366, 0.384, bronze)
  }
  box(l, h, -0.014, r, 3.17, 0.119, cream)
  for (let i = 0; i <= 9; i++) {
    const x = l + (r - l) * i / 9, s = (x - (r + l) / 2) * 0.099
    face([[x, 3.17, 0.079], [x + 0.024, 3.17, 0.079], [x + s + 0.024, 4.096, 0.079], [x + s, 4.096, 0.079]], shadow)
  }
  for (const [y, t, z, tint] of [[4.1, 4.17, 0.115, shadow], [4.17, 4.43, 0.132, sand],
    [4.43, 4.56, 0.199, cream], [4.56, 4.77, 0.127, stone]]) box(0, y, -0.025, w, t, z, tint)
}

function crown(f) {
  const { length: w, box, face } = f
  for (const [l, r] of [[0, 1.176], [7.069, w]]) {
    box(l, 4.77, -0.01, r, 14.02, 0.083, stone)
    box(l + 0.039, 5.13, 0.078, r - 0.04, 13.73, 0.121, 0xeedec5)
    for (const y of [13.74, 13.89, 14.01]) box(l, y, -0.01, r, y + 0.066, 0.194, cream)
    box(l + 0.172, 15.87, -0.01, r - 0.16, 17.41, 0.091, stone)
    box(l + 0.173, 15.83, -0.01, r - 0.16, 15.88, 0.126, sand)
  }
  for (const [l, , r, t] of high.slice(0, 3)) {
    for (const x of [l - 0.117, r]) box(x, 11.36, -0.018, x + 0.117, t + 0.083, 0.085, cream)
    box(l - 0.163, t, -0.02, r + 0.163, t + 0.119, 0.127, cream)
  }
  for (const [x, b, h] of [[4.19, 13.67, 14.32], [2.306, 17.29, 17.891], [4.2, 17.29, 17.891], [6.128, 17.29, 17.891]]) {
    face([[x - 0.127, b, 0.185], [x + 0.127, b, 0.185], [x + 0.202, h, 0.185], [x - 0.202, h, 0.185]], stone)
    for (const s of [-1, 1]) face([[x + s * 0.127, b, 0], [x + s * 0.127, b, 0.185], [x + s * 0.202, h, 0.185], [x + s * 0.202, h, 0]], sand)
  }
  box(1.149, 11.236, -0.028, 7.081, 11.36, 0.207, cream)
  for (const [y, h, z, color] of [
    [14.12, 14.25, 0.156, sand], [14.25, 14.36, 0.232, cream], [14.36, 14.55, 0.16, shadow],
    [14.55, 14.63, 0.306, sand], [14.63, 14.94, 0.137, sand], [14.94, 15.08, 0.687, cream],
    [15.08, 15.19, 0.733, 0x92907a], [15.19, 15.23, 0.76, green],
    [17.638, 17.71, 0.123, sand], [17.71, 17.88, 0.096, shadow], [17.88, 18.03, 0.216, stone],
    [18.03, 18.17, 0.329, cream], [18.17, 18.21, 0.405, green],
  ]) box(0, y, -0.012, w, h, z, color)
  for (const y of [14.36, 17.71]) {
    for (let i = 0; i < 56; i++) {
      const x = 0.067 + i * (w - 0.217) / 55
      box(x, y, 0.091, x + 0.084, y + 0.161, y < 16 ? 0.244 : 0.151, cream)
    }
  }
  for (let j = 0; j < 13; j++) {
    const x = 0.197 + (w - 0.394) * j / 12
    box(x - 0.111, 14.635, 0.117, x + 0.111, 14.795, 0.395, sand)
    box(x - 0.139, 14.742, 0.353, x + 0.139, 14.94, 0.548, stone)
    box(x - 0.168, 14.867, 0.131, x + 0.168, 14.94, 0.61, cream)
  }
  let start = 0
  for (const x of [2.298, 4.203, 6.125]) {
    const l = x - 0.677, r = x + 0.677
    box(start, 18.21, -0.252, l, 19.029, 0.114, stone)
    balusters(f, l, r, 18.29, 0.651, 5, 0.034)
    start = r
  }
  box(start, 18.21, -0.252, w, 19.029, 0.114, stone)
  box(0, 19.026, -0.331, w, 19.14, 0.194, cream)
  for (const l of [0, w - 0.987]) {
    box(l, 19.14, -0.302, l + 0.987, 19.522, 0.089, sand)
    box(l, 19.522, -0.361, l + 0.987, 19.611, 0.196, cream)
  }
}

function shell(f, ring, fit) {
  const { face, box } = f, unit = TILE / 4096
  const [a, b] = ring, u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const [A, B, C, D, E, F] = ring.map(([x, z]) => {
    const i = (x - a[0]) * unit, j = (z - a[1]) * unit
    return [i * u + j * v, i * v - j * u]
  })
  const point = ([x, d], h) => [x, h, -d]
  const along = (p, q, d) => [p[0] + (d - p[1]) * (q[0] - p[0]) / (q[1] - p[1]), d]
  function wall(p, q, h, b = -1.4, color = 0xa38876) {
    face([point(p, b), point(q, b), point(q, h), point(p, h)], color, 0, 0.83)
  }
  function plate(l, r, p, q, h) {
    face([l, r, q, p].map((x) => point(x, h)), 0x8a8381, 5)
    wall(l, p, h)
    wall(r, q, h)
  }
  let l = A, r = B, last = 18.21
  for (const [depth, height] of [[0.83, 18.21], [2.33, 21.4], [5.07, fit.terrace], [E[1], fit.main]]) {
    const p = depth === E[1] ? F : along(A, F, depth), q = along(B, C, depth)
    if (last !== height) wall(l, r, height, last, 0xb8aa96)
    plate(l, r, p, q, height)
    l = p
    r = q
    last = height
  }
  // Receding cap visible beyond the three short balustrades.
  box(1.482, 19.87, -1.021, 6.947, 20.134, -0.702, 0x4a5150)
  box(1.395, 20.134, -0.928, 7.032, 20.255, -0.627, green)
  // The inboard corner E falls behind the line from F to the west seam.
  face([l, E, r].map((p) => point(p, last)), 0x8a8381, 5)
  wall(l, E, last)
  wall(E, r, last, fit.step)
  const p = along(E, D, 25), q = along(B, C, 25)
  plate(E, r, p, q, fit.step)
  wall(p, q, fit.tail, fit.step)
  plate(p, q, D, C, fit.tail)
  wall(D, C, fit.tail)
  box(5.055, fit.main, -21.851, 7.837, fit.peak, -19.143, 0x95857e)
  box(5.018, fit.peak - 0.11, -21.892, 7.876, fit.peak + 0.027, -19.103, 0x726d6a, 5)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  wall(f)
  ground(f)
  arcade(f)
  crown(f)
}
