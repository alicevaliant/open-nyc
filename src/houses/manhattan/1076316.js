import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

function shell(f, { ring, fit }) {
  const { face, box, length: w } = f
  const [a, b] = ring
  const u = (b[0] - a[0]) * TILE / (4096 * w)
  const v = (b[1] - a[1]) * TILE / (4096 * w)
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  const top = fit.roof
  const at = (i, h) => [plan[i][0], h, plan[i][1]]
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) {
    face(ids.slice(i, i + 3).map((j) => at(j, top)), 0x88857e, 5)
  }
  for (let i = 1; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([at(i, -0.5), at(j, -0.5), at(j, top), at(i, top)], side, 0, i % 2 ? 0.83 : 0.94)
  }
  for (const [l, r, start, end, h] of fit.steps) {
    box(l, top - 0.1, -end, r, h, -start, 0x918c82)
  }
  // Approximate the high group at the east party wall; the scan gives
  // a cross-slope, but does not identify what produced these returns.
  const profile = fit.eastProfile
  const point = (i, d, base = false) => [profile[i][0], base ? top : profile[i][1], -d]
  for (let i = 1; i < profile.length; i++) {
    face([point(i - 1, 7.2), point(i, 7.2), point(i, 15.6), point(i - 1, 15.6)], 0x898681, 5)
    for (const d of [7.2, 15.6]) {
      face([point(i - 1, d, true), point(i, d, true), point(i, d), point(i - 1, d)], 0x8a8073)
    }
  }
  for (const i of [0, 2]) {
    face([point(i, 7.2, true), point(i, 15.6, true), point(i, 15.6), point(i, 7.2)], 0x796f63)
  }
}

// East 73rd Street, west to east. The arch centers run a little left of
// the axes below; in particular the portico is not centered on the wall.
const side = 0xb98e73, brick = 0xcfa796, pale = 0xe5d5be, stone = 0xcab7a2
const joint = 0x87705e, warm = 0xb29880, dark = 0x493633, iron = 0x312f34
const glass = 0x536471, sky = 0x8596a4, brass = 0xbba072

function elevation(f, { bays, piers }) {
  const { face, box, length: w } = f
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  const band = (y, h, d, color) => box(0, y, -0.02, w, h, d, color)

  function post(x, b, t, z, r, color) {
    for (let i = 0; i < 8; i++) {
      const point = (j, y) => [x + r * Math.cos(j * Math.PI / 4), y, z + r * Math.sin(j * Math.PI / 4)]
      face([point(i, b), point(i + 1, b), point(i + 1, t), point(i, t)], color, 0,
        [0.84, 0.98, 1.04, 0.92, 0.73, 0.75, 0.79, 0.8][i])
    }
  }
  function rosette(x, y, z, r) {
    for (let i = 0; i < 12; i++) {
      const p = (n) => {
        const a = n * Math.PI / 6, radius = n % 2 ? r * 0.66 : r
        return [x + radius * Math.cos(a), y + radius * Math.sin(a), z]
      }
      face([p(i), p(i + 1), [x, y, z + r * 0.64]], i % 2 ? pale : warm)
    }
  }
  // The wall stops at the jambs; reveal faces run back to the sash plane.
  function reveal(l, r, y, h, z, arch = false) {
    for (const x of [l, r]) face([[x, y, 0], [x, y, z], [x, h, z], [x, h, 0]], warm)
    face([[l, y, 0], [l, y, z], [r, y, z], [r, y, 0]], stone)
    if (!arch) face([[l, h, 0], [l, h, z], [r, h, z], [r, h, 0]], joint)
  }
  function light(x, b, h, r, split, z, color, arch = false) {
    reveal(x - r, x + r, b, h, z, arch)
    panel(x - r, b, x + r, h, z, color, 9.375)
    for (const a of [x - r, x, x + r]) {
      box(a - 0.063, b, z - 0.01, a + 0.063, h, z + 0.115, dark)
      panel(a - 0.029, b, a + 0.029, h, z + 0.122, stone)
    }
    if (split) {
      box(x - r, split - 0.085, z, x + r, split + 0.085, z + 0.079, dark)
      panel(x - r, split + 0.034, x + r, split + 0.075, z + 0.086, warm)
    }
  }
  function arch(x, r, z) {
    const spring = 19.92
    light(x, 18.74, spring, r, null, z, sky, true)
    const p = (i, radius, d) => [x + radius * Math.cos(i * Math.PI / 20),
      spring + radius * Math.sin(i * Math.PI / 20), d]
    for (let i = 0; i < 20; i++) {
      const strip = (a, b, d, e, color) => face([p(i, a, d), p(i + 1, a, d), p(i + 1, b, e), p(i, b, e)], color)
      face([[x, spring, z], p(i, r, z), p(i + 1, r, z)], sky, 9.375)
      strip(r - 0.095, r, z + 0.038, z + 0.038, dark)
      strip(r, r, z, 0.11, i % 2 ? joint : warm)
      strip(r, r + 0.12, 0.11, 0.16, pale)
      strip(r + 0.12, r + 0.23, 0.16, 0.05, i % 2 ? stone : warm)
      strip(r + 0.23, r + 0.36, 0.05, 0.24, pale)
      strip(r + 0.36, r + 0.36, 0.24, 0, joint)
      const a = p(i, r + 0.36, 0), b = p(i + 1, r + 0.36, 0)
      face([a, b, [b[0], 21.76, 0], [a[0], 21.76, 0]], brick)
    }
    box(x - 0.06, spring, z, x + 0.06, spring + r, z + 0.118, stone)
    box(x - 0.09, 21.06, 0, x + 0.09, 21.61, 0.28, warm)
    rosette(x, 21.51, 0.29, 0.135)
    for (const y of [18.82, 19.23]) box(x - r, y, 0.08, x + r, y + 0.046, 0.14, iron)
    for (const a of [x - r + 0.02, x + r - 0.02]) box(a - 0.02, 18.74, -0.01, a + 0.02, 19.29, 0.14, iron)
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 0.401
      for (const sign of [-1, 1]) {
        const edge = (s) => [a + 0.2 * s, 19.05 + sign * (1 - Math.abs(s)) * 0.2, 0.122]
        for (const t of [-1, 1]) {
          const [u, v, d] = edge(t), [, h] = edge(0)
          face([[u, v, d], [a, h, d], [a, h - sign * 0.05, d], [u, v - sign * 0.05, d]], iron)
        }
      }
    }
  }
  function course(axes, y, h, r, color, opening) {
    let left = 0
    for (const x of axes) {
      panel(left, y, x - r, h, 0, color)
      opening(x)
      left = x + r
    }
    panel(left, y, w, h, 0, color)
  }

  panel(0, 5.28, w, 5.54, 0, pale)
  course(bays.lower, 5.54, 8.23, 1.08, stone, (x) => {
    light(x, 5.54, 8.23, 1.08, 7.27, -0.3, glass)
    for (const a of [x - 1.19, x + 1.19]) box(a - 0.108, 5.54, -0.02, a + 0.108, 8.53, 0.078, pale)
    box(x - 1.31, 8.23, -0.02, x + 1.31, 8.63, 0.088, pale)
    box(x - 1.48, 8.63, -0.02, x + 1.48, 8.74, 0.24, joint)
    box(x - 1.56, 8.74, -0.02, x + 1.56, 8.84, 0.31, stone)
  })
  panel(0, 8.23, w, 9.62, 0, stone)
  band(9.37, 9.59, 0.22, pale)
  course(bays.lower, 9.62, 12.7, 1.14, brick, (x) => {
    light(x, 9.62, 12.7, 1.14, 11.44, -0.34, glass)
    for (const a of [x - 1.24, x + 1.24]) {
      for (let i = 0; i < 4; i++) {
        const y = 9.62 + i * 0.77
        box(a - 0.1, y, -0.03, a + 0.1, y + 0.738, 0.126, pale)
      }
    }
    box(x - 1.34, 12.7, 0, x + 1.34, 12.82, 0.15, pale)
    rosette(x, 12.95, 0.045, 0.17)
  })
  panel(0, 12.7, w, 14.11, 0, brick)
  band(13.12, 13.22, 0.108, pale)
  band(13.64, 13.79, 0.32, warm)
  band(13.79, 14.11, 0.48, pale)
  course(bays.upper, 14.11, 17.2, 1.05, brick, (x) => light(x, 14.11, 17.2, 1.05, 16.12, -0.22, sky))
  panel(0, 17.2, w, 18.74, 0, brick)
  for (const y of [17.36, 17.65, 18.45]) band(y, y + 0.13, 0.113, stone)
  band(18.61, 18.74, 0.18, pale)
  course(bays.upper, 18.74, 19.92, 1.09, brick, (x) => arch(x, 1.09, -0.32))
  course(bays.upper, 19.92, 21.76, 1.45, brick, () => {})
  for (const x of piers) {
    box(x - 0.572, 14.11, 0, x + 0.572, 15.1, 0.396, stone)
    box(x - 0.6, 15.1, 0, x + 0.6, 15.32, 0.482, pale)
    rosette(x, 14.68, 0.396, 0.43)
    for (const a of [x - 0.28, x + 0.28]) {
      post(a, 15.32, 18.91, 0.242, 0.213, pale)
      box(a - 0.23, 18.9, 0, a + 0.23, 19.14, 0.46, stone)
      rosette(a, 19.04, 0.46, 0.175)
    }
    box(x - 0.548, 19.14, 0, x + 0.548, 19.71, 0.417, warm)
    rosette(x, 19.41, 0.423, 0.269)
    box(x - 0.59, 19.71, 0, x + 0.59, 19.98, 0.57, pale)
  }
  // Broad bracket soffit and pale frieze; omit the inscription and flags.
  panel(0, 21.76, w, 24.23, 0, stone)
  band(21.76, 21.97, 0.26, pale)
  band(22.07, 22.16, 0.195, joint)
  for (const start of [0.46, 15.99]) {
    for (let i = 0; i < 6; i++) {
      const x = start + i * 0.936
      for (let j = -3; j <= 3; j++) rosette(x + j * 0.126, 22.35 + 0.025 * j * j, 0.07, 0.117)
    }
  }
  band(22.86, 23.02, 0.34, iron)
  for (let i = 0; i < 123; i++) {
    const x = 0.06 + i * 0.1795
    box(x, 22.87, 0.32, x + 0.095, 23.08, 0.462, warm)
  }
  band(23.02, 23.53, 0.48, 0x675e55)
  band(23.53, 24.77, 0.63, 0x645c51)
  for (let i = 0; i < 36; i++) {
    const x = (i + 0.5) * w / 36
    box(x - 0.128, 23.43, 0.463, x + 0.128, 24.71, 1.04, 0x797366)
    box(x - 0.17, 24.04, 1.019, x + 0.17, 24.84, 1.29, 0x8e8c7b)
  }
  box(-0.06, 24.77, -0.24, w + 0.06, 24.93, 1.35, 0x595950)
  box(-0.12, 24.93, -0.24, w + 0.12, 25.26, 1.43, 0x799089)
  box(0, 24.23, -0.2, w, 24.77, 0, 0x645c51)

  // A small entry on the left and a pair behind the portico.
  panel(0, -0.48, w, 5.28, -0.622, dark)
  for (const [l, r] of [[0, 1.51], [3.53, 4.65], [7.29, 7.54], [10.08, 11.06],
    [13.18, 14.7], [16.81, 18.18], [21.14, w]]) {
    box(l, -0.5, -0.65, r, 4.37, 0, stone)
    for (const [b, h, z] of [[0, 1.05, 0.11], [1.05, 1.2, 0.22], [4.01, 4.25, 0.15]]) {
      box(l, b, -0.018, r, h, z, pale)
    }
  }
  for (const x of [0.36, 0.96, 3.75, 4.38, 7.43]) {
    box(x - 0.19, 1.2, 0, x + 0.19, 4.09, 0.153, warm)
    box(x - 0.23, 3.93, 0, x + 0.23, 4.13, 0.21, pale)
  }
  for (const [l, r] of [[4.65, 7.29], [7.54, 10.08], [18.18, 21.14]]) {
    light((l + r) / 2, 1.14, 4.37, (r - l) / 2, 3.21, -0.21, glass)
    box(l, -0.5, -0.63, r, 1.14, 0.062, stone)
    box(l, 0.99, -0.03, r, 1.14, 0.18, pale)
  }
  for (const [l, r] of [[1.51, 3.53], [11.06, 13.18], [14.7, 16.81]]) {
    const x = (l + r) / 2
    panel(l, 3.34, r, 4.37, -0.59, glass, 9.375)
    box(l, 3.13, -0.622, r, 3.34, -0.44, pale)
    for (const a of [x - 0.485, x + 0.485]) {
      box(a - 0.47, 0.39, -0.63, a + 0.47, 3.13, -0.48, warm)
      panel(a - 0.341, 1.28, a + 0.341, 2.91, -0.47, 0x303a3a, 9.375)
      panel(a - 0.305, 0.57, a + 0.305, 1.08, -0.47, dark)
      box(a - 0.04, 1.22, -0.46, a + 0.04, 1.57, -0.385, brass)
    }
    for (let i = 0; i < 3; i++) box(l, -0.21, -0.66, r, 0.13 * (i + 1), 0.66 - i * 0.266, stone)
  }
  band(4.37, 4.58, 0.25, pale)
  band(4.58, 5.18, 0.124, stone)
  band(5.18, 5.32, 0.43, warm)
  band(5.32, 5.47, 0.54, pale)
  for (const x of [10.93, 14.55, 18.1]) {
    box(x - 0.723, -0.25, 0.06, x + 0.723, 1.17, 1.422, stone)
    box(x - 0.76, 1.17, 0.05, x + 0.76, 1.36, 1.49, pale)
    for (const a of [x - 0.329, x + 0.329]) {
      post(a, 1.36, 1.68, 1.06, 0.302, pale)
      post(a, 1.68, 4.08, 1.06, 0.237, warm)
      post(a, 4.08, 4.36, 1.06, 0.299, stone)
      box(a - 0.327, 4.36, 0.71, a + 0.327, 4.53, 1.43, pale)
    }
    box(x - 0.43, 4.66, 1.43, x + 0.43, 5.38, 1.57, pale)
    panel(x - 0.316, 4.79, x + 0.316, 5.27, 1.59, warm)
    post(x, 5.8, 6.21, 1.11, 0.224, stone)
    box(x - 0.198, 6.15, 0.912, x + 0.198, 6.28, 1.308, pale)
    rosette(x, 6.18, 1.313, 0.254)
  }
  box(10.13, 4.53, 0.08, 18.93, 4.67, 1.6, pale)
  box(10.13, 4.67, 0.08, 18.93, 5.46, 1.46, stone)
  box(10.03, 5.46, 0.08, 19.03, 5.65, 1.66, warm)
  box(9.95, 5.65, 0.08, 19.11, 5.8, 1.75, pale)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  elevation(f, spec.fit)
}
