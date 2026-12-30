import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const brick = 0xbe6958, clay = 0xd58470, rust = 0x934735, terra = 0xb95943,
  pale = 0xdfb39a, ledge = 0x998478, metal = 0x382d39, plum = 0x624353,
  deep = 0x241e25, canopy = 0x427368, copper = 0x86aaa0

// The two roof fields and the raised back follow the mapped shear.
function shell({ face, box, length: w }, { depth, shear, hip, rear, raises }) {
  const [start, tip, mid, h] = hip, [step, level] = rear, join = 2 * mid
  const pt = (x, d, y = 17.9) => [x - shear * d / depth, y, -d]
  const surface = (...points) => face(points, 0x817778, 5)
  const wall = (a, b) => face([a, b, [b[0], -0.65, b[2]], [a[0], -0.65, a[2]]], rust)
  const l = pt(0, start), r = pt(join, start), a = pt(mid, tip, h), b = pt(mid, step, h)
  const u = pt(0, step), v = pt(join, step)
  surface(pt(0, 0), pt(join, 0), r, l)
  surface(l, r, a)
  surface(l, a, b, u)
  surface(a, r, v, b)
  wall(pt(0, 0), u)
  face([u, b, pt(mid, step, level), pt(0, step, level)], rust)
  face([b, v, pt(join, step, level), pt(mid, step, level)], rust)
  for (const i of [0, join]) wall(pt(i, step, level), pt(i, depth, level))
  const back = pt(join, depth, level)
  surface(pt(0, step, level), pt(join, step, level), back, pt(0, depth, level))
  wall(pt(0, depth, level), back)
  const low = d => 16.2 - 0.037 * d
  const wing = (x, d) => pt(x, d, low(d))
  face([pt(join, 0), v, wing(join, step), wing(join, 0)], rust)
  surface(wing(join, 0), wing(w, 0), wing(w, depth), wing(join, depth))
  wall(wing(w, 0), wing(w, depth))
  wall(wing(join, depth), wing(w, depth))
  for (const [x, end, d, far, y] of raises) {
    box(x, low(far) - 0.05, -far, end, y - 0.09, -d, ledge)
    box(x - 0.05, y - 0.09, -far - 0.05, end + 0.05, y, -d + 0.05, 0x98918a, 5)
  }
}

const quad = (x, y, r, h) => [[x, y], [r, y], [r, h], [x, h]]
function panel({ face }, x, y, r, h, z, color) {
  face(quad(x, y, r, h).map(p => [...p, z]), color)
}

function facade(f) {
  const { box, face, length: w } = f
  const wall = quad(0, -0.65, w, 18.36), holes = []
  function cut(points, z, color) {
    holes.push(wall.length)
    wall.push(...points)
    let a = points.at(-1)
    for (const b of points) {
      face([[...a, 0], [...b, 0], [...b, z], [...a, z]], rust)
      a = b
    }
    for (let i = 2; i < points.length; i++)
      face([points[0], points[i - 1], points[i]].map(p => [...p, z]), color)
  }
  function shutters(x, r, y, h, count) {
    cut(quad(x, y, r, h), -0.26, plum)
    for (let i = 1; i < count; i++) {
      const t = x + i * (r - x) / count
      box(t - 0.03, y, -0.27, t + 0.03, h, -0.13, metal)
    }
    for (let i = 1; i <= 3; i++) {
      const t = y + i * (h - y) / 4
      panel(f, x, t, r, t + 0.03, -0.21, metal)
    }
  }
  function arch(x, r, y, h) {
    const c = (x + r) / 2, radius = (r - x) / 2, foot = h - radius
    const at = (i, offset = 0) => [c + (radius + offset) * Math.cos(Math.PI * i / 20),
      foot + (radius + offset) * Math.sin(Math.PI * i / 20)]
    const hole = [[x, y], [r, y]]
    for (let i = 0; i <= 20; i++) hole.push(at(i))
    cut(hole, -0.27, plum)
    for (let i = 0; i < 20; i++) {
      const v = i + 0.96
      face([[...at(i), 0.1], [...at(v), 0.1], [...at(v, 0.24), 0.1], [...at(i, 0.24), 0.1]],
        i % 2 ? clay : terra)
      face([[...at(i), 0.1], [...at(v), 0.1], [...at(v), -0.01], [...at(i), -0.01]], rust)
    }
    box(c - 0.39, y, -0.26, c + 0.39, h, 0.025, clay)
    box(c - 0.17, h - 0.04, -0.01, c + 0.17, h + 0.33, 0.158, terra)
    for (const t of [x - 0.2, r]) box(t, y, 0, t + 0.2, foot, 0.1, terra)
    for (const i of [-1, 1]) {
      const q = c + i * radius * 0.62
      panel(f, q, y, q + 0.035, foot + 0.98, -0.216, metal)
    }
    for (let i = 1; i < 5; i++) panel(f, x, y + i * 0.6, r, y + i * 0.6 + 0.035, -0.232, metal)
    box(x - 0.42, y - 0.1, -0.17, r + 0.42, y, 0.18, ledge)
  }
  for (const [x, a, b, r, y, h] of [
    [1.59, 2.53, 3.43, 4.39, 6.61, 8.66], [8.28, 9.35, 10.31, 11.35, 6.61, 8.65],
    [14.98, 16.11, 17.09, 18.15, 6.39, 8.47],
  ]) {
    shutters(x, a, y, h, 2)
    shutters(b, r, y, h, 2)
    box(x - 0.45, y - 0.11, -0.06, r + 0.45, y, 0.17, ledge)
    box(x - 0.46, h, -0.04, r + 0.46, h + 0.36, 0.09, ledge)
  }
  for (const [x, r] of [[21.56, 22.14], [22.79, 24.13], [24.56, 24.98]])
    shutters(x, r, 6.38, 8.69, x === 22.79 ? 3 : 1)
  for (const y of [6.26, 8.69]) box(20.72, y, 0, 26, y + 0.12, 0.12, ledge)
  for (const [x, r, y, h] of [[1.15, 4.94, 10.26, 13.38], [14.73, 18.49, 10.04, 13.47]]) {
    shutters(x, r, y, h, 5)
    box(x, h, 0, r, h + 0.36, 0.09, ledge)
    box(x - 0.04, y - 0.1, 0, r + 0.04, y, 0.115, ledge)
    for (let i = 0; i < 4; i++) {
      const q = x + (r - x) * (i + 0.5) / 4
      box(q - 0.39, h - 0.03, -0.09, q + 0.39, h + 0.112, 0.15, metal)
      rosette(f, q, y - 0.63)
    }
  }
  arch(8.08, 11.35, 10.23, 13.725)
  arch(21.25, 25.23, 10.32, 13.74)
  box(3.76, 11.46, -0.25, 4.81, 13.05, 0.79, 0x524557)
  box(3.74, 12.22, 0.78, 4.83, 12.28, 0.86, metal)
  for (const [l, r, y, h] of [[1.31, 4.96, 0.43, 4.12], [17.72, 19.85, 0.24, 3.59],
    [21.39, 22.55, 1.01, 4.63], [23.53, 24.68, 1.01, 4.63], [25.5, 26.64, 1.01, 4.63]]) {
    cut(quad(l, y, r, h), -0.49, deep)
    for (const x of [l, r - 0.08]) box(x, y, -0.48, x + 0.08, h, -0.07, metal)
    box(l - 0.17, h, 0, r + 0.17, h + 0.22, 0.2, ledge)
  }
  const indices = earcut(wall.flat(), holes)
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(j => [...wall[j], 0]), brick)
}

function rosette(f, x, y) {
  const { box, face } = f
  box(x - 0.33, y - 0.33, -0.01, x + 0.33, y + 0.33, 0.068, clay)
  panel(f, x - 0.28, y - 0.28, x + 0.28, y + 0.28, 0.084, rust)
  const p = (i, r) => [x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4), 0.109]
  for (let i = 0; i < 8; i++) face([[x, y, 0.18], p(i - 0.37, 0.19), p(i, 0.27), p(i + 0.37, 0.19)],
    i % 2 ? terra : clay)
}

function bands(f) {
  const { length: w, face, box } = f
  box(0, 16.55, -0.39, w, 18.35, 0.014, 0xddc4aa)
  box(0, 18.35, -0.42, w, 18.43, 0.075, ledge)
  for (const [l, r] of [[0.1, 1.13], [5.08, 6.92], [12.75, 14.65], [18.69, 20.44], [26.2, 27.22]]) {
    const x = (l + r) / 2
    box(l, 6.03, -0.012, r, 14.64, 0.077, clay)
    box(l, 14.65, -0.035, r, 16.3, 0.127, terra)
    box(x - 0.4, 16.36, -0.48, x + 0.4, 18.69, 0.153, 0xddc4aa)
    box(x - 0.45, 18.67, -0.5, x + 0.45, 18.79, 0.19, ledge)
    for (const s of [-1, 1]) {
      face([[x, 10.19, 0.12], [x + s * 0.33, 10.66, 0.11], [x + s * 0.11, 10.16, 0.15]], pale)
      face([[x, 10.24, 0.12], [x + s * 0.29, 9.9, 0.16], [x, 9.46, 0.23]], pale)
    }
  }
  // Recessed frieze with repeated terracotta bosses and diagonal facets.
  for (const [l, r, y] of [[1.14, 4.96, 13.83], [7.19, 12.59, 13.86], [14.7, 18.53, 13.83],
    [20.65, 25.92, 9.1], [1.14, 12.7, 5.27], [14.74, 20.5, 5.27], [20.84, 27.2, 5.27]]) {
    box(l, y, 0, r, y + 0.44, 0.07, rust)
    for (const h of [y, y + 0.38]) box(l, h, 0.06, r, h + 0.06, 0.145, clay)
    for (let x = l + 0.17; x < r - 0.15; x += 0.32) {
      for (const s of [-1, 1]) face([[x, y + 0.065, 0.09], [x + s * 0.15, y + 0.22, 0.1],
        [x, y + 0.38, 0.09], [x, y + 0.22, 0.196]], s > 0 ? clay : terra)
    }
  }
  for (const [h, end, reach, color] of [[5.77, 6.03, 0.35, ledge], [6.03, 6.1, 0.41, pale],
    [14.72, 14.86, 0.24, metal], [14.92, 15.87, 0.21, 0x4a3542], [15.84, 16.06, 0.52, metal],
    [16.06, 16.22, 0.41, 0x604457], [16.22, 16.51, 0.59, metal]])
    box(0, h, -0.02, w, end, reach, color)
  for (let x = 0.13; x < w - 0.18; x += 0.61) {
    box(x, 15.04, 0.19, x + 0.17, 15.85, 0.32, metal)
    box(x - 0.025, 15.55, 0.305, x + 0.195, 15.88, 0.51, 0x503e49)
    for (const t of [x, x + 0.17]) face([[t, 15.16, 0.32], [t, 15.55, 0.32], [t, 15.55, 0.49]], metal)
  }
}

function entrances(f) {
  const { face, box } = f
  // Projecting marquee with a raised lip and two ties. No event boards.
  box(0.94, 3.37, -0.055, 5.32, 4.03, 3.51, metal)
  box(0.91, 3.29, -0.04, 5.35, 3.41, 3.56, deep)
  box(0.89, 3.96, -0.03, 5.37, 4.09, 3.56, 0x544350)
  box(1.15, 3.44, 3.5, 5.11, 3.94, 3.57, 0xbaa58b)
  for (const x of [1, 5.23]) {
    face([[x, 6.63, 0], [x, 6.68, 0], [x, 4.09, 3.45], [x, 4.04, 3.45]], metal)
    for (let j = 0; j < 9; j++) box(x, 3.24, 0.42 + j * 0.34, x + 0.086, 3.29, 0.5 + j * 0.34, pale)
  }
  for (let i = 0; i < 3; i++) box(1.28, -0.18, -0.48, 5, 0.43 - 0.14 * i, 0.3 + i * 0.29, ledge)
  for (const x of [1.51, 2.61, 3.71, 4.81]) box(x, 0.43, -0.47, x + 0.055, 3.3, -0.36, metal)
  for (const x of [6.72, 8.56, 10.49, 12.32, 15.55]) {
    rosette(f, x, 1.44)
    panel(f, x - 0.46, 1.98, x + 0.46, 4.76, 0.065, terra)
    for (let i = 0; i < 7; i++) panel(f, x - 0.46, 3.31 + 0.05 * i, x + 0.46, 3.33 + 0.05 * i, 0.09, rust)
    box(x - 0.54, 1.83, 0, x + 0.54, 2.12, 0.36, metal)
    box(x - 0.55, 4.68, 0, x + 0.55, 4.89, 0.25, ledge)
    for (let i = -1; i <= 1; i++) {
      const t = x + i * 0.29
      box(t - 0.156, 2.1, 0.12, t + 0.156, 2.4 - 0.09 * Math.abs(i), 0.33, 0x58633c)
    }
  }
  for (const x of [0.19, 13.12]) {
    for (let j = 0; j < 12; j++) box(x, 0.96 + j * 0.35, 0, x + 0.86, 1.04 + j * 0.35, 0.088, clay)
    panel(f, x + 0.2, 3.38, x + 0.67, 4.13, 0.115, metal)
    for (let i = 0; i < 12; i++) {
      const p = (j, r) => [x + 0.435 + r * Math.cos(Math.PI * j / 12), 4.13 + r * Math.sin(Math.PI * j / 12), 0.12]
      face([[x + 0.435, 4.13, 0.12], p(i, 0.235), p(i + 1, 0.235)], metal)
      face([p(i, 0.235), p(i + 1, 0.235), p(i + 1, 0.39), p(i, 0.39)], ledge)
    }
    box(x, 3.26, 0, x + 0.86, 3.39, 0.18, ledge)
  }
  box(17.68, -0.13, -0.47, 19.9, 0.24, 0.38, ledge)
  box(17.27, 2.8, -0.08, 20.3, 3.01, 1.68, canopy)
  for (let i = 0; i < 16; i++) {
    const point = (k, j, r) => {
      const theta = k * Math.PI / 16, phi = j * Math.PI / 12
      return [18.785 + 1.515 * r * Math.cos(theta) * Math.cos(phi), 3 + 1.16 * r * Math.sin(phi),
        1.68 * r * Math.sin(theta) * Math.cos(phi)]
    }
    for (let j = 0; j < 6; j++) {
      const patch = (step, r) => [point(i, j, r), point(i + step, j, r), point(i + step, j + 1, r), point(i, j + 1, r)]
      face(patch(1, 1).slice(0, j === 5 ? 3 : 4), i % 2 ? 0x578d80 : canopy)
      if (j < 5) face(patch(0.084, 1.018), copper)
    }
  }
  for (const x of [17.54, 20.04]) {
    box(x - 0.03, 2.54, 1.31, x + 0.03, 2.84, 1.37, metal)
    for (let j = 0; j < 12; j++) {
      const p = i => [x + 0.19 * Math.cos(i * Math.PI / 6), 2.43 + 0.19 * Math.sin(i * Math.PI / 6), 1.36]
      face([p(j), p(j + 1), [x, 2.43, 1.51]], 0xf2b5b7)
    }
  }
  box(21.24, -0.13, -0.45, 26.78, 1.01, 1.04, metal)
  for (let i = 0; i < 5; i++) box(25.54, -0.12, 1.04, 26.78, 0.842 - i * 0.168, 1.31 + i * 0.27, metal)
  for (let i = 0; i < 9; i++) box(21.3 + i * 0.52, 1, 0.95, 21.34 + i * 0.52, 2.01, 1, metal)
  for (const y of [1.54, 1.97]) box(21.3, y, 0.94, 25.51, y + 0.06, 1.01, metal)
}

export function draw(batch, { ring, fit }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(frame, fit)
  facade(frame)
  bands(frame)
  entrances(frame)
}
