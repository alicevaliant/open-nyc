import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { roundel } from '../../kit/roundels.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xd6b597, course = 0xbb9374, shade = 0x704b39, stone = 0xddd0b7
const jamb = 0xc5a77f, iron = 0x292731, lead = 0x493c39, cream = 0xffedca
const blue = 0x207b9c, frame = 0xa28468
const grade = -0.68

function shell(m, f, ring) {
  const [a, b] = ring, s = TILE / 4096
  const u = (b[0] - a[0]) * s / f.length, v = (b[1] - a[1]) * s / f.length
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * s,
    ((z - a[1]) * u - (x - a[0]) * v) * s,
  ])
  const roof = plan.map(([x, z]) => [x, 9.47 + 0.03163 * z - 0.02308 * (x - 3), z])
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) {
    f.face(ids.slice(i, i + 3).map(j => roof[j]), 0x807d7c)
  }
  for (let i = 1; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    const foot = k => [plan[k][0], -0.56, plan[k][1]]
    f.face([foot(i), foot(j), roof[j], roof[i]], 0x956658)
  }
  f.box(1.18, 9.12, -5.04, 5.86, 10.46, -4.22, 0x918985)
  f.box(2.61, 8.75, -11.1, 4.04, 10.1, -8.93, 0x989699)
  f.box(2.64, 8.62, -17.7, 4, 9.9, -14.89, 0x989699)

  const code = wallPlan(f.length, 9.78, 1, f.length, 2, 1927, 'blank').code
  function vertex(x, y) {
    return m.vertex(a[0] * s + x * u, grade + y, a[1] * s + x * v, brick, 3, code, x / 2.39)
  }
  // Full-depth reveals. The circular opening has a separate ring within its square cut.
  function strip(l, r, holes) {
    let base = -0.56
    for (const [y, h] of [...holes, [9.78]]) {
      m.quad(vertex(l, base), vertex(r, base), vertex(r, y), vertex(l, y))
      if (!h) break
      const p = [[l, y], [r, y], [r, h], [l, h]]
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4]
        f.face([[...a, 0], [...b, 0], [...b, -0.36], [...a, -0.36]], shade)
      }
      base = h
    }
  }
  const windows = [[2.54, 4.52], [5.78, 8]]
  strip(0, 0.41, [])
  strip(0.41, 1.61, [[0.13, 1.21], ...windows])
  strip(1.61, 2.35, [])
  strip(2.35, 3.91, [[0.57, 3.07], [5.77, 7.33]])
  strip(3.91, 4.67, [])
  strip(4.67, 5.87, [[0.12, 2.42], ...windows])
  strip(5.87, f.length, [])
}

// Two brick orders follow the shoulders of the carved head, not an ellipse.
function portal(f, x) {
  const { face, box } = f
  const center = 3.82
  const contour = [ // half-width, height, outward normal
    [0.774, 3.26, 1, 0], [0.748, 3.44, 0.95, 0.3], [0.674, 3.62, 0.87, 0.49],
    [0.558, 3.81, 0.93, 0.36], [0.515, 3.98, 0.93, 0.38], [0.441, 4.11, 0.8, 0.6],
    [0.318, 4.227, 0.6, 0.8], [0.166, 4.307, 0.3, 0.95], [0, 4.334, 0, 1],
  ]
  const profile = [ // start of each return, depth, material
    [0, 0.04, shade], [0.019, 0.107, course], [0.128, 0.107, shade],
    [0.157, 0.179, brick], [0.272, 0.179, shade], [0.272, 0, null],
  ]
  for (const s of [-1, 1]) {
    const at = ([w, h, u, v], [r, z]) => [x + s * (w + u * r), h + v * r, z]
    const jambFoot = [0.774, -0.02, 1, 0]
    face([at(jambFoot, [0, 0]), at(contour[0], [0, 0]), at(contour[0], profile[0]), at(jambFoot, profile[0])], shade)
    for (let i = 0; i < contour.length; i++) {
      const a = i ? contour[i - 1] : jambFoot, b = contour[i]
      if (i) face([[x, 3.26, 0.04], at(a, profile[0]), at(b, profile[0])], stone)
      for (let j = 1; j < profile.length; j++) {
        const p = profile[j - 1], q = profile[j]
        face([at(a, p), at(b, p), at(b, q), at(a, q)], p[2])
      }
    }
    // Four fan folds rise from each end of the lintel towards the stone ring.
    const foot = [x + s * 0.292, 3.299, 0.048]
    const rim = [[0.713, 3.307], [0.694, 3.435], [0.651, 3.55], [0.587, 3.669], [0.526, 3.76]]
    for (let i = 1; i < rim.length; i++) {
      const [u, y] = rim[i - 1], [v, h] = rim[i]
      const peak = [x + s * (u + v) / 2, (y + h) / 2, 0.113]
      face([foot, [x + s * u, y, 0.048], peak], jamb)
      face([foot, peak, [x + s * v, h, 0.048]], stone)
      face([[x + s * u, y, 0.048], peak, [x + s * v, h, 0.048]], jamb)
    }
    const t = x + s * 0.077
    box(t - 0.07, 3.555, 0.064, t + 0.07, 3.965, 0.178, stone)
    // Each tablet has a rounded top.
    roundel(f, { x: t, y: 3.965, segments: 12 }, ({ disc, band }, i) => {
      if (i >= 6) return
      disc(0.07, 0.178, stone)
      band(0.07, 0.178, 0.07, 0.064, jamb)
    })
  }
  roundel(f, { x, y: center, segments: 24 }, ({ disc, band }) => {
    disc(0.354, 0.063, frame)
    band(0.354, 0.063, 0.382, 0.144, shade)
    band(0.382, 0.144, 0.486, 0.144, stone)
    band(0.486, 0.144, 0.51, 0.066, jamb)
    band(0.51, 0.066, 0.51, 0.04, shade)
  })
  box(x - 0.104, 4.375, -0.01, x + 0.104, 4.735, 0.236, stone)
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], grade)
  const { face, box } = f
  shell(m, f, spec.ring)
  const panel = (l, y, r, h, z, c, kind = 0) => face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
  function band(a, b, t, color) {
    const [x, y, z] = a, [X, Y] = b, d = t / Math.hypot(X - x, Y - y) / 2
    const u = (Y - y) * d, v = (x - X) * d
    face([[x - u, y - v, z], [X - u, Y - v, z], [X + u, Y + v, z], [x + u, y + v, z]], color)
  }
  function star(x, y, z, r, t, color) {
    for (const sign of [-1, 1]) {
      const p = [[x, y + sign * r, z], [x + r * 0.866, y - sign * r / 2, z], [x - r * 0.866, y - sign * r / 2, z]]
      for (let i = 0; i < 3; i++) band(p[i], p[(i + 1) % 3], t, color)
    }
  }
  function arc(x, y, r, z, R, Z, color, half = true, scale = 1) {
    const point = (i, radius, depth) => [x + radius * Math.cos(i * Math.PI / 16), y + radius * scale * Math.sin(i * Math.PI / 16), depth]
    for (let i = 0; i < (half ? 16 : 32); i++) {
      const q = [point(i, R, Z), point(i + 1, R, Z), point(i + 1, r, z)]
      if (r) q.push(point(i, r, z))
      face(q, color)
    }
  }

  // Stacked courses, with the soldier lintel directly over the opening below.
  function apron(x, base, rows) {
    const l = x - 0.6, r = x + 0.6, y = base + 0.21, top = y + rows * 0.11
    const mortar = 0xbc9d82
    panel(l, base, r, y, 0.012, mortar)
    for (let i = 0; i < 15; i++) panel(l + i * 0.08, base, l + i * 0.08 + 0.068, y, 0.031, 0xa37f68)
    panel(l, y, r, top, 0.018, 0xa88669)
    for (let i = 1; i < 11; i++) {
      const u = l + i * 1.2 / 11
      panel(u, y, u + 0.017, top, 0.025, mortar)
    }
    for (let i = 1; i < rows; i++) panel(l, y + i * 0.11, r, y + i * 0.11 + 0.016, 0.03, mortar)
  }

  // Coping follows the round middle and the two angular peaks; the parapet has a back and soffits.
  const outline = [[0, 9.78], [0.42, 9.78], [1.04, 10.41], [1.66, 9.78]]
  for (let i = 0; i <= 20; i++) {
    outline.push([3.14 - 1.04 * Math.cos(i * Math.PI / 20), 9.78 + 0.93 * Math.sin(i * Math.PI / 20)])
  }
  outline.push([4.62, 9.78], [5.25, 10.41], [5.88, 9.78], [f.length, 9.78])
  for (let i = 1; i < outline.length; i++) {
    const [a, h] = outline[i - 1], [b, k] = outline[i]
    const edge = (dh, z) => [[a, h + dh, z], [b, k + dh, z]]
    const span = (top, low, c) => face([...top, ...low.reverse()], c)
    span(edge(-0.09, -0.016), [[a, 9.32, -0.005], [b, 9.32, -0.005]], brick)
    span(edge(0, -0.32), [[a, 9.28, -0.32], [b, 9.28, -0.32]], course)
    span(edge(0, 0.085), edge(0, -0.32), stone)
    span(edge(0, 0.085), edge(-0.094, 0.085), stone)
    span(edge(-0.094, 0.085), edge(-0.094, -0.016), shade)
    span(edge(-0.094, 0.086), edge(-0.14, 0.02), shade)
  }
  arc(3.14, 9.62, 0, 0.035, 0.52, 0.035, stone)
  for (const x of [2.9, 3.38]) {
    box(x - 0.196, 8.64, 0, x + 0.196, 9.56, 0.07, stone)
    arc(x, 9.56, 0, 0.07, 0.196, 0.07, stone)
    arc(x, 9.56, 0.196, 0.07, 0.224, 0.08, shade)
    for (let i = 0; i < 6; i++) panel(x - 0.136, 8.72 + i * 0.15, x + 0.136, 8.737 + i * 0.15, 0.079, frame)
  }
  star(3.14, 9.94, 0.08, 0.112, 0.014, iron)
  box(2.44, 8.53, 0, 3.84, 8.64, 0.109, course)
  box(1.61, 7.96, 0, 4.67, 8.01, 0.072, shade)
  for (let i = 0; i < 35; i++) box(1.62 + i * 0.087, 8.01, 0, 1.696 + i * 0.087, 8.21, 0.048, course)
  for (const x of [1.01, 5.27]) {
    box(x - 0.027, 10.33, -0.14, x + 0.027, 10.71, -0.09, iron)
    star(x, 10.72, -0.071, 0.262, 0.035, iron)
    for (const [r, z, col] of [[0.176, 0.052, shade], [0.151, 0.071, stone], [0.092, 0.084, frame]]) {
      face([[x - r, 9.53, z], [x, 9.53 + r * 1.6, z], [x + r, 9.53, z], [x, 9.53 - r * 1.6, z]], col)
    }
    arc(x, 8.22, 0, 0.03, 0.58, 0.03, stone, true, 0.82)
    arc(x, 8.22, 0.56, 0.04, 0.63, 0.095, shade, true, 0.82)
    arc(x, 8.22, 0.63, 0.095, 0.804, 0.019, course, true, 0.82)
    box(x - 0.079, 8.61, 0.03, x + 0.079, 9.06, 0.142, stone)
    box(x - 0.593, 7.99, 0, x + 0.593, 8.22, 0.08, course)
    for (const [y, h, t] of [[2.54, 4.04, 4.52], [5.78, 7.31, 8]]) {
      panel(x - 0.61, y - 0.01, x + 0.61, t + 0.01, -0.33, 0x262328)
      box(x - 0.626, y - 0.132, -0.31, x + 0.626, y, 0.091, stone)
      box(x - 0.56, h, -0.332, x + 0.56, h + 0.063, -0.151, lead)
      box(x - 0.56, t - 0.149, -0.332, x + 0.56, t, -0.105, 0x513c32)
      box(x - 0.56, y, -0.291, x + 0.56, h, -0.149, jamb)
      for (const u of [x - 0.264, x + 0.264]) {
        panel(u - 0.194, y + 0.08, u + 0.194, h - 0.062, -0.142, 0x748085, 9.375)
        for (const v of [y + 0.33, y + 0.86]) panel(u - 0.19, v, u + 0.19, v + 0.028, -0.126, lead)
        for (const v of [u - 0.115, u + 0.115]) panel(v, y + 0.08, v + 0.023, h - 0.06, -0.126, frame)
        arc(u, h - 0.383, 0, -0.12, 0.164, -0.12, blue, false)
        star(u, h - 0.383, -0.107, 0.14, 0.018, cream)
      }
      box(x - 0.037, y, -0.15, x + 0.037, h, -0.087, stone)
    }
    apron(x, 4.52, 8)
    if (x < 2) apron(x, 1.21, 9)
  }

  // Rose: square backing, deep reveal, segmented lights, four radial keys.
  const X = 3.13, Y = 6.55
  panel(X - 0.78, Y - 0.78, X + 0.78, Y + 0.78, 0, brick)
  arc(X, Y, 0.524, 0.011, 0.687, 0.151, shade, false)
  arc(X, Y, 0.687, 0.151, 0.904, 0.104, course, false)
  arc(X, Y, 0.904, 0.104, 0.904, -0.012, shade, false)
  arc(X, Y, 0, 0.018, 0.517, 0.018, blue, false)
  arc(X, Y, 0.33, 0.024, 0.5, 0.024, 0x8f7283, false)
  for (let i = 0; i < 12; i++) {
    const at = r => [X + r * Math.cos(i * Math.PI / 6), Y + r * Math.sin(i * Math.PI / 6), 0.033]
    band(at(0.32), at(0.514), 0.024, lead)
  }
  star(X, Y, 0.043, 0.295, 0.027, cream)
  for (const s of [-1, 1]) {
    box(X - 0.09, Y + s * 0.855 - 0.166, 0.03, X + 0.09, Y + s * 0.855 + 0.166, 0.206, stone)
    box(X + s * 0.855 - 0.166, Y - 0.09, 0.03, X + s * 0.855 + 0.166, Y + 0.09, 0.206, stone)
  }

  box(2.36, 0.55, -0.316, 3.9, 3.07, -0.152, jamb)
  for (const x of [2.79, 3.47]) {
    for (let i = 0; i < 4; i++) {
      const y = 0.86 + i * 0.53
      box(x - 0.221, y, -0.16, x + 0.221, y + 0.41, -0.105, shade)
      box(x - 0.193, y + 0.035, -0.11, x + 0.193, y + 0.379, -0.085, i === 2 ? stone : 0xd2b891)
    }
  }
  box(3.103, 0.58, -0.16, 3.146, 3.06, -0.12, shade)
  box(3.006, 1.33, -0.16, 3.056, 1.72, -0.033, iron)
  box(3.25, 1.24, -0.14, 3.62, 1.313, -0.031, cream)
  box(2.36, 3.07, -0.03, 3.91, 3.26, 0.11, course)
  portal(f, X)
  for (const s of [-1, 1]) {
    const lamp = X + s * 1.216
    box(lamp - 0.041, 2.99, 0, lamp + 0.041, 3.71, 0.158, iron)
    box(lamp - 0.075, 3.42, 0.12, lamp + 0.075, 3.71, 0.28, frame)
    box(lamp - 0.102, 3.7, 0.095, lamp + 0.102, 3.78, 0.303, iron)
    const rail = X + s * 0.88
    for (const z of [0.12, 0.92]) box(rail - 0.029, -0.02, z, rail + 0.029, 1.3 - z * 0.5, z + 0.058, iron)
    for (const side of [-0.029, 0.029]) {
      const r = rail + side
      face([[r, 1.18, 0.12], [r, 1.25, 0.12], [r, 0.85, 0.98], [r, 0.78, 0.98]], iron)
    }
  }
  for (let i = 0; i < 3; i++) box(2.296, -0.12, i ? 0.33 + (i - 1) * 0.312 : -0.25, 3.964, 0.57 - i * 0.19, 0.33 + i * 0.312, stone)
  panel(0.41, 0.11, 1.61, 1.21, -0.282, 0x323338)
  for (let i = 0; i < 10; i++) box(0.427 + i * 0.126, 0.12, -0.061, 0.459 + i * 0.126, 1.21, 0.022, frame)
  for (const y of [0.24, 0.81, 1.01]) box(0.41, y, -0.04, 1.61, y + 0.04, 0.044, frame)
  box(0.71, 1.67, 0, 1.28, 2.13, 0.074, iron)
  box(0.768, 1.722, 0.073, 1.222, 2.078, 0.081, 0x49342a)
  box(4.67, 0.12, -0.326, 5.87, 2.42, -0.133, frame)
  for (const x of [4.986, 5.554]) box(x - 0.25, 0.19, -0.146, x + 0.25, 2.108, -0.105, jamb)
  box(5.21, 1.1, -0.137, 5.259, 1.31, -0.058, iron)
}
