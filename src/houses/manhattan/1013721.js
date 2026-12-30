import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const chalk = 0xe5dcc5, trim = 0xf4e9d4, cool = 0xa79f8c, gray = 0xbfb7a6
const metal = 0x272631, shadow = 0x443935, brass = 0x997349, center = 3.87

function shell(m, { ring: [a, b], fit }) {
  const f = rowFrame(m, a, b, -0.68), { length, face, box } = f
  const [upper, lower] = fit.planes
  const section = (d, [h, slope]) => {
    const y = h + slope * d
    return [[0.74545 * d / 33.22578, y, -d], [length + 0.3461 * d / 33.0128, y, -d]]
  }
  const high = section(0, upper), step = section(fit.step, upper), base = section(fit.step, lower)
  const rear = [section(33.22578, lower)[0], section(33.0128, lower)[1]]
  const wall = (u, v) => face([[u[0], -0.54, u[2]], [v[0], -0.54, v[2]], v, u], 0x966659)
  for (const [s, t] of [[high, step], [base, rear]]) {
    face([s[0], s[1], t[1], t[0]], 0x77706a, 5)
    wall(s[0], t[0])
    wall(s[1], t[1])
  }
  face([base[0], base[1], step[1], step[0]], 0x976455)
  wall(rear[0], rear[1])
  box(3.74, 11.16, -23.27, 5.08, 12.7, -21.8, 0x716f69, 5)

  // Only the first row of openings appears at the edge of the photograph.
  // Continue those axes quietly up to the laser parapet, not onto party walls.
  const kind = wallPlan(length, 20.4, 1, length, 6, 0, 'blank').code
  const vertex = (x, h) => m.vertex((a[0] + x / length * (b[0] - a[0])) * TILE / 4096, h - 0.68,
    (a[1] + x / length * (b[1] - a[1])) * TILE / 4096, 0xb77b64, 3, kind, x / 2.4)
  m.quad(vertex(0, 9.94), vertex(length, 9.94), vertex(length, 19.33), vertex(0, 19.33))
  for (const y of [11.46, 14.28, 17.1]) for (const x of [1.44, 3.87, 6.26]) {
    box(x - 0.611, y, 0, x + 0.611, y + 1.73, 0.077, chalk)
    box(x - 0.496, y + 0.095, 0.061, x + 0.496, y + 1.635, 0.09, 0x64717b, 9.375)
    box(x - 0.505, y + 0.84, 0.08, x + 0.505, y + 0.89, 0.116, trim)
    box(x - 0.652, y - 0.073, 0, x + 0.652, y + 0.013, 0.145, gray)
  }
  box(0, 19.31, -0.31, length, 20.31, 0.095, 0xa66e5f)
  box(0, 20.31, -0.34, length, 20.41, 0.195, gray)
  return f
}

function screen(f, { holes, screenDepth }) {
  const { length, face, box } = f, z = screenDepth
  const rows = [...new Set([-0.54, 3.54, 10.04, ...holes.flatMap(([, y, , h]) => [y, h])])].sort((a, b) => a - b)
  for (let i = 1; i < rows.length; i++) {
    const y = rows[i - 1], h = rows[i], edges = [0, length]
    for (const [l, b, r, t] of holes) if (y >= b && h <= t) edges.push(l, r)
    edges.sort((a, b) => a - b)
    for (let j = 0; j < edges.length; j += 2) {
      const x = edges[j], u = edges[j + 1]
      face([[x, y, z], [u, y, z], [u, h, z], [x, h, z]], h <= 3.54 ? gray : chalk)
    }
  }
  for (const x of [0, length]) face([[x, -0.54, 0], [x, -0.54, z], [x, 10.04, z], [x, 10.04, 0]], cool)
  for (const [l, y, r, h] of holes) {
    const edges = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const a = edges[i], b = edges[(i + 1) % 4]
      face([[...a, z], [...b, z], [...b, 0.84], [...a, 0.84]], cool, 0, [1, 0.8, 0.53, 0.72][i])
    }
    face(edges.map(p => [...p, 0.85]), 0x342d35)
  }
  for (const y of [0.78, 1.53, 2.28, 3.03, 4.23, 4.97, 5.71, 6.45, 7.19, 7.93, 8.67, 9.41]) {
    for (const [l, r] of [[0, 0.42], [1.435, 1.75], [6.055, 6.36], [7.23, length]]) {
      box(l, y, z - 0.013, r, y + 0.012, z + 0.006, y < 3.54 ? cool : 0xd1c6ae)
    }
  }
  box(0.44, -0.09, 0.85, 1.42, 0.19, 1.46, gray)
  box(0.45, 0.19, 0.85, 1.41, 0.36, 1.236, cool)
  box(0.49, 0.36, 0.85, 1.37, 2.19, 0.956, 0x342420)
  box(0.39, 2.24, 1.41, 1.47, 2.325, 1.604, trim)
  lettering(f, '229', 0.93, 1.98, 0.964, 0.29, 0.12, brass, 1, 0)
  box(0.605, 2.43, 1.454, 1.246, 3.29, 1.526, cool)
  box(0.641, 2.47, 1.515, 1.21, 3.25, 1.537, 0x927856)
  for (const [l, y, r, h] of holes.slice(1, 4)) {
    box(l - 0.051, y - 0.081, 1.05, r + 0.051, y, 1.537, trim)
    box(l, y, 1.05, r, h, 1.12, 0x3c3c48, 9.375)
    const n = r - l > 0.6 ? 6 : 2
    for (let i = 1; i < n; i++) {
      const x = l + (r - l) * i / n
      box(x - 0.017, y, 1.33, x + 0.017, h, 1.369, metal)
    }
    if (n === 6) for (const t of [0.61, 1.24, 2.1]) box(l, t, 1.33, r, t + 0.04, 1.39, metal)
  }
}

// Concentric raised mouldings, roundels and the colored leaded light.
function ring({ face }, x, y, w, h, z, width, tint, half = false, segments = 16) {
  const at = (i, s) => {
    const a = (half ? Math.PI : 2 * Math.PI) * i / segments
    return [x + (w - s) * Math.cos(a), y + (h - s) * Math.sin(a), z + s * 0.22]
  }
  for (let i = 0; i < segments; i++) face([at(i, 0), at(i + 1, 0), at(i + 1, width), at(i, width)], tint)
}

function portal(f) {
  const { face, box } = f, spring = 4.665
  const arc = (i, r, z) => [center + r * Math.cos(i * Math.PI / 28), spring + r * Math.sin(i * Math.PI / 28), z]
  for (let i = 0; i < 28; i++) {
    const p = arc(i, 1.225, 1.46), q = arc(i + 1, 1.225, 1.46)
    const span = [p, q]
    if (i !== 13) span.push([q[0], 5.89, 1.46])
    if (i !== 14) span.push([p[0], 5.89, 1.46])
    face(span, chalk)
    face([arc(i, 1.225, 0.85), arc(i + 1, 1.225, 0.85), arc(i + 1, 1.225, 1.74), arc(i, 1.225, 1.74)], cool)
    face([arc(i, 1.48, 1.44), arc(i + 1, 1.48, 1.44), arc(i + 1, 1.48, 1.74), arc(i, 1.48, 1.74)], gray)
  }
  for (const [r, w, z, color] of [[1.48, 0.255, 1.735, chalk], [1.48, 0.052, 1.774, trim],
    [1.399, 0.04, 1.775, cool], [1.31, 0.085, 1.791, trim]]) ring(f, center, spring, r, r, z, w, color, true, 28)
  for (const x of [2.515, 5.225]) {
    box(x - 0.128, -0.06, 1.402, x + 0.128, spring, 1.727, gray)
    for (const y of [4.38, 4.48, 4.58]) box(x - 0.176, y, 1.437, x + 0.176, y + 0.071, 1.799, trim)
  }
  box(2.644, -0.16, 0.844, 5.096, 0.08, 1.623, cool)
  for (let i = 0; i < 4; i++) {
    const x = 3.087 + 0.522 * i
    box(x - 0.254, 0.08, 0.85, x + 0.254, 2.385, 1.017, 0x573a2b)
    for (const y of [0.17, 0.593, 1.016, 1.439]) {
      box(x - 0.183, y, 1.011, x + 0.183, y + 0.353, 1.043, y > 1.4 ? 0xb7b4a3 : 0x301f1a)
    }
  }
  for (let i = 0; i < 24; i++) {
    const x = 2.7 + i * 2.34 / 23
    const t = i % 11 === 1 ? 0.037 : 0.013
    box(x - t, 0.084, 1.396, x + t, 4.733, 1.466, metal)
    face([[x - 0.044, 4.705, 1.472], [x + 0.044, 4.705, 1.472], [x, 4.85, 1.472]], metal)
  }
  for (const y of [0.181, 2.08, 2.19, 2.439, 3.521, 4.139, 4.314, 4.504, 4.611]) {
    box(2.653, y, 1.4, 5.087, y + (y === 2.439 ? 0.115 : 0.043), 1.499, metal)
  }
}

function pilaster(f, x) {
  const { box } = f
  const course = (y, h, w, z, tint) => box(x - w, y, 1.445, x + w, h, z, tint)
  course(-0.12, 0.13, 0.462, 2, cool)
  course(0.13, 0.26, 0.422, 1.98, trim)
  course(0.26, 1.62, 0.361, 1.883, gray)
  course(1.62, 1.73, 0.416, 1.96, chalk)
  course(1.73, 1.81, 0.464, 2.022, cool)
  course(1.81, 1.96, 0.401, 1.98, trim)
  box(x - 0.279, 0.396, 1.88, x + 0.279, 1.41, 1.926, shadow)
  box(x - 0.246, 0.434, 1.915, x + 0.246, 1.378, 1.946, 0xf6f1e9)
  box(x - 0.178, 1.282, 1.932, x + 0.178, 1.303, 1.953, cool)
  course(1.96, 2.09, 0.327, 1.925, gray)
  course(2.09, 3.19, 0.284, 1.875, cool)
  for (const dx of [-0.105, 0.105]) for (const y of [2.29, 2.628, 2.96]) {
    ring(f, x + dx, y, 0.098, 0.149, 1.888, 0.035, chalk, false, 10)
  }
  course(3.19, 5.73, 0.281, 1.893, gray)
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 0.084
    box(u - 0.022, 3.22, 1.856, u + 0.022, 5.71, 1.944, trim)
  }
  course(5.73, 5.825, 0.307, 1.957, cool)
  course(5.825, 6.133, 0.292, 1.886, gray)
  for (const side of [-1, 1]) {
    ring(f, x + side * 0.222, 6.029, 0.14, 0.134, 1.921, 0.058, trim)
    ring(f, x + side * 0.118, 5.966, 0.101, 0.124, 1.966, 0.038, chalk)
  }
  course(6.133, 6.21, 0.352, 1.989, trim)
  course(6.21, 6.286, 0.422, 2.011, gray)
}

function upperLight(f) {
  const { box, face } = f
  for (const [y, h, w, z, tint] of [[6.285, 6.413, 2.14, 1.798, chalk], [6.413, 6.5, 2.229, 1.971, gray],
    [6.5, 6.847, 2.096, 1.774, chalk], [6.847, 6.95, 2.198, 1.914, gray],
    [6.95, 7.094, 2.24, 1.966, cool], [7.094, 7.187, 2.31, 2.019, chalk], [7.187, 7.272, 2.38, 2.107, trim]]) {
    box(center - w, y, 1.434, center + w, h, z, tint)
  }
  lettering(f, 'NRA SRA DE', 3.064, 6.565, 1.791, 1.271, 0.198, brass, 1, 0)
  lettering(f, 'GVADALVPE', 4.682, 6.565, 1.791, 1.289, 0.198, brass, 1, 0)
  for (const dx of [-0.1, 0, 0.1]) box(center + dx - 0.04, 6.4, 1.74, center + dx + 0.04, 6.98, 1.989, gray)
  for (const s of [-1, 1]) {
    const x = center + 1.827 * s, u = center + 1.072 * s
    box(x - 0.276, 6.524, 1.735, x + 0.276, 6.826, 1.927, cool)
    ring(f, x, 6.677, 0.183, 0.129, 1.936, 0.054, chalk)
    box(u - 0.161, 7.272, 1.45, u + 0.161, 10.44, 1.771, chalk)
    box(u - 0.244, 9.922, 1.446, u + 0.244, 10.077, 1.901, trim)
    box(u - 0.098, 7.31, 1.751, u + 0.098, 9.881, 1.836, trim)
    box(x - 0.29, 7.273, 1.42, x + 0.29, 7.44, 1.68, gray)
    for (const r of [0.371, 0.234, 0.127]) ring(f, x, 7.909, r, r * 1.27, 1.645, 0.069, trim)
    const point = (t, d) => [u + s * (0.126 + t * t * 0.642), 9.431 - 1.06 * t, d]
    for (let j = 0; j < 12; j++) {
      const p = point(j / 12, 1.612), q = point((j + 1) / 12, 1.612)
      face([[u, p[1], 1.612], p, q, [u, q[1], 1.612]], chalk)
      face([p, q, point((j + 1) / 12, 1.448), point(j / 12, 1.448)], cool)
    }
  }
  box(3.3, 7.445, 0.88, 4.45, 9.94, 1.237, 0x766988, 9.375)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) {
    const x = 3.42 + i * 0.228, y = 7.575 + j * 0.245
    ring(f, x, y, 0.108, 0.115, 1.25, 0.019, i === 2 ? 0xf2be7c : 0xc9bdad, false, 8)
  }
  ring(f, 3.875, 8.766, 0.34, 0.521, 1.301, 0.055, metal, false, 24)
  ring(f, 3.875, 8.766, 0.25, 0.421, 1.319, 0.04, brass, false, 24)
  for (const x of [3.224, 4.526]) box(x - 0.076, 7.272, 1.42, x + 0.076, 9.989, 1.68, trim)
  box(2.991, 7.271, 1.437, 4.761, 7.438, 2.103, chalk)
  for (const t of [7.48, 8.129]) box(3, t, 2.041, 4.75, t + 0.047, 2.102, metal)
  for (let i = 0; i <= 14; i++) {
    const x = 3.015 + i * 1.72 / 14
    box(x - 0.014, 7.417, 2.056, x + 0.014, 8.142, 2.089, metal)
  }
  for (const x of [3.016, 4.73]) {
    box(x - 0.022, 8.129, 1.462, x + 0.022, 8.176, 2.079, metal)
    for (const z of [1.744, 1.902]) box(x - 0.016, 7.421, z, x + 0.016, 8.138, z + 0.033, metal)
  }
}

function crown(f) {
  const { length, face, box } = f
  box(0, 9.963, 1.397, length, 10.043, 1.705, shadow)
  // Pan and roll terracotta sections run down each return of the tabernacle.
  for (const [l, r] of [[0, 2.598], [5.142, length]]) {
    const tile = (x, t, lift) => [x, 10.04 + 1.053 * t + lift, 1.688 - t * 1.701]
    for (let j = 0; j < 13; j++) {
      const a = l + (r - l) * j / 13, b = l + (r - l) * (j + 1) / 13
      for (let i = 0; i < 7; i++) {
        const p = i / 7, q = (i + 1) / 7, m = (a + b) / 2
        const rise = j === 0 || j === 12 ? 0.127 : 0.074
        const tint = j === 0 || j === 12 ? chalk : i % 2 ? 0xa64639 : 0xb75141
        face([tile(a, p, 0.02), tile(m, p, rise), tile(m, q, rise - 0.02), tile(a, q, 0)], tint)
        face([tile(m, p, rise), tile(b, p, 0.02), tile(b, q, 0), tile(m, q, rise - 0.02)], tint, 0, 0.74)
        face([tile(a, p, 0), tile(b, p, 0), tile(m, p, rise)], shadow)
      }
    }
    for (const x of [l, r]) face([tile(x, 0, 0), tile(x, 1, 0), [x, 10.04, -0.013]], gray)
    face([tile(l, 0, 0), tile(r, 0, 0), tile(r, 1, 0), tile(l, 1, 0)], 0x893435)
  }
  box(2.593, 10.038, -0.01, 5.147, 10.634, 1.868, chalk)
  const edge = (i, s, z) => {
    const a = Math.PI * (0.183 + 0.634 * i / 32)
    return [center + (1.703 - s) * Math.cos(a), 9.727 + (1.703 - s) * Math.sin(a), z]
  }
  for (let i = 0; i < 32; i++) {
    const a = edge(i, 0, 1.87), b = edge(i + 1, 0, 1.87)
    face([[a[0], 10.61, 1.87], [b[0], 10.61, 1.87], b, a], gray)
    face([a, b, edge(i + 1, 0, 0), edge(i, 0, 0)], 0x98614f)
    for (const [s, t, z, tint] of [[0, 0.095, 2.077, trim], [0.095, 0.17, 2.01, cool], [0.17, 0.271, 1.96, chalk]]) {
      face([edge(i, s, z), edge(i + 1, s, z), edge(i + 1, t, z), edge(i, t, z)], tint)
      face([edge(i, s, z), edge(i + 1, s, z), edge(i + 1, s, 1.863), edge(i, s, 1.863)], gray)
    }
  }
  for (const x of [2.749, 4.991]) box(x - 0.351, 10.487, 1.455, x + 0.351, 10.671, 2.088, trim)
  ring(f, center, 10.722, 0.334, 0.402, 1.959, 0.097, trim, false, 20)
  ring(f, center, 10.722, 0.192, 0.245, 1.95, 0.054, chalk)
  ring(f, center, 9.992, 0.586, 0.306, 1.917, 0.069, trim, true)
  for (const s of [-1, 1]) ring(f, center + s * 0.498, 10.695, 0.165, 0.17, 1.949, 0.062, trim)
}

function lantern(f, x) {
  const { face, box } = f
  box(x - 0.036, 6.019, 1.449, x + 0.036, 6.447, 1.539, metal)
  box(x - 0.03, 6.274, 1.483, x + 0.03, 6.336, 1.867, metal)
  box(x - 0.068, 5.923, 1.764, x + 0.068, 6.216, 1.882, 0xeed6a1)
  box(x - 0.092, 5.894, 1.741, x + 0.092, 5.939, 1.909, metal)
  for (const u of [x - 0.071, x + 0.071]) box(u - 0.015, 5.899, 1.741, u + 0.015, 6.194, 1.904, metal)
  const rim = [[x - 0.134, 6.191, 1.697], [x + 0.134, 6.191, 1.697], [x + 0.134, 6.191, 1.963], [x - 0.134, 6.191, 1.963]]
  for (let i = 0; i < 4; i++) face([rim[i], rim[(i + 1) % 4], [x, 6.342, 1.83]], metal)
}

export function draw(m, spec) {
  const f = shell(m, spec)
  screen(f, spec.fit)
  portal(f)
  for (const x of [2.062, 5.678]) pilaster(f, x)
  for (const x of [0.956, 6.788]) lantern(f, x)
  upperLight(f)
  crown(f)
}
