import { lettering } from './lettering.js'
import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function skin({ face }, outline, openings, color) {
  const vertices = outline.slice(), holes = []
  for (const loop of openings) {
    holes.push(vertices.length)
    vertices.push(...loop)
  }
  const index = earcut(vertices.flat(), holes)
  for (let i = 0; i < index.length; i += 3)
    face(index.slice(i, i + 3).map(k => [...vertices[k], 0]), color)
}

const stone = 0xe2d5bc, edge = 0xf2e8d5, muted = 0xb4a58d, recess = 0x927f6a,
  slate = 0x706960, iron = 0x4a4140, oak = 0xa0693b, glass = 0x635f5a

function shell(f, ring, fit) {
  const { face, length: w } = f
  const [[a, b], [c, d], , [e, g]] = ring
  const scale = (TILE / 4096) ** 2 / w
  const depth = ((e - a) * (d - b) - (g - b) * (c - a)) * scale
  const shear = ((e - a) * (c - a) + (g - b) * (d - b)) * scale / depth
  const point = (x, y, z) => [x + z * shear, y, -z]
  const { apron, parapet, high, rear, step, well, curb } = fit
  function wall(l, r, z, lo, hi, kind = 0) {
    face([point(l, lo, z), point(r, lo, z), point(r, hi, z), point(l, hi, z)], stone, kind)
  }
  function roof(l, r, a, b, h) {
    face([point(l, h, a), point(r, h, a), point(r, h, b), point(l, h, b)], slate, 5)
  }
  function side(x, a, b, lo, hi, kind = 0) {
    face([point(x, lo, a), point(x, lo, b), point(x, hi, b), point(x, hi, a)], muted, kind)
  }
  for (const [a, b, h] of [[0, 0.46, 19.08], [0.46, 1.48, apron], [1.48, 1.89, parapet],
    [1.89, step, high], [step, depth, rear]]) {
    for (const x of [0, w]) side(x, a, b, -0.65, h)
    if (a !== step) roof(0, w, a, b, h)
  }
  wall(0, w, 0.46, apron, 19.08)
  wall(0, w, 1.48, apron, parapet)
  wall(0, w, 1.89, high, parapet)
  wall(0, w, step, rear, high)
  wall(0, w, depth, -0.65, rear)
  // The laser reads low within the raised rim. Keep that change of
  // level without assuming transparent glazing or an open shaft.
  const l = 4.34, r = 7.68, front = 16.23, back = 19.37
  roof(0, w, step, front, rear)
  roof(0, w, back, depth, rear)
  roof(0, l, front, back, rear)
  roof(r, w, front, back, rear)
  roof(l, r, front, back, well)
  for (const x of [l, r]) side(x, front, back, well, rear, 5)
  for (const z of [front, back]) wall(l, r, z, well, rear, 5)
  for (const [a, b, c, d, h] of [[l - 0.65, l, front, back, curb], [r, r + 0.51, front, back, curb],
    [l - 0.65, r + 0.51, front - 0.98, front, curb], [l - 0.65, r + 0.51, back, back + 0.38, curb]]) {
    roof(a, b, c, d, h)
    for (const x of [a, b]) side(x, c, d, rear, h, 5)
    for (const z of [c, d]) wall(a, b, z, rear, h, 5)
  }
  f.box(2.86, high - 0.1, -7.18, 3.83, 22.96, -2.51, slate, 5)
  for (const x of [2.22, 9.21]) f.box(x - 0.43, apron - 0.1, -1.92, x + 0.43, 22.74, -1.31, stone, 5)
  for (const x of [0.99, 10.73]) {
    panel(f, x - 0.44, 19, x + 0.44, 20.77, -1.42, muted)
    panel(f, x - 0.38, 19, x + 0.38, 20.68, -1.4, glass, 9.375)
  }
}

function stroke({ face }, a, b, z, half, color) {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = half / Math.hypot(dx, dy)
  const p = ([x, y], s) => [x - s * dy * k, y + s * dx * k, z]
  face([p(a, 1), p(a, -1), p(b, -1), p(b, 1)], color)
}

function grid(f, l, b, r, t, z, nx, ny, light = 0x978a71) {
  panel(f, l, b, r, t, z, light, 9.375)
  for (let i = 1; i < nx; i++) {
    const x = l + (r - l) * i / nx
    panel(f, x - 0.011, b, x + 0.011, t, z + 0.024, iron)
  }
  for (let i = 1; i < ny; i++) {
    const y = b + (t - b) * i / ny
    panel(f, l, y - 0.011, r, y + 0.011, z + 0.025, iron)
  }
}

// Spring and crown radii differ slightly. Finish every cut with a reveal
// and a back plane, including the sill above each door.
function cut(f, holes, x, w, b, y, rise, z, bands, color) {
  const { face, box } = f
  const n = w > 1 ? 28 : 16
  const arc = (i, r, d) => [x + (w + r) * Math.cos(i * Math.PI / n),
    y + (rise + r) * Math.sin(i * Math.PI / n), d]
  const l = x - w, r = x + w
  const loop = [[l, b], [r, b]]
  if (rise) {
    for (let i = 0; i <= n; i++) loop.push(arc(i, 0, 0).slice(0, 2))
    for (let i = 0; i < n; i++) {
      face([[x, y, z], arc(i, 0, z), arc(i + 1, 0, z)], color, 9.375)
      if (w > 0.6 && i % 4 === 2)
        stroke(f, [x, y], arc(i, 0, z), z + 0.02, 0.018, iron)
    }
  } else loop.push([r, y], [l, y])
  holes.push(loop)
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length]
    face([[...a, 0], [...b, 0], [...b, z], [...a, z]], i === 0 ? edge : recess)
  }
  let offset = 0, depth = 0
  for (const [outer, out, tint] of bands) {
    for (let i = 0; i < n; i++) {
      face([arc(i, offset, out), arc(i + 1, offset, out), arc(i + 1, outer, out), arc(i, outer, out)], tint)
      face([arc(i, offset, depth), arc(i + 1, offset, depth), arc(i + 1, offset, out), arc(i, offset, out)], muted)
    }
    box(l - outer, b, -0.01, l - offset, y, out, tint)
    box(r + offset, b, -0.01, r + outer, y, out, tint)
    offset = outer
    depth = out
  }
  if (offset) for (let i = 0; i < n; i++)
    face([arc(i, offset, depth), arc(i + 1, offset, depth), arc(i + 1, offset, 0), arc(i, offset, 0)], recess)
}

function door(f, x, w, y, z, pairs) {
  const { box } = f
  panel(f, x - w, 0.04, x + w, y, z, iron)
  const width = pairs ? w : 2 * w
  for (const l of pairs ? [x - w, x] : [x - w]) {
    box(l + 0.036, 0.1, z, l + width - 0.036, y - 0.15, z + 0.044, oak)
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const a = l + 0.1 + j * (width / 2 - 0.028), h = 0.21 + i * (y - 0.39) / 6
      box(a, h, z + 0.03, a + width / 2 - 0.16, h + (y - 0.74) / 6, z + 0.075, 0xb57e45)
    }
    const jamb = l + (l < x ? width - 0.114 : 0.08)
    box(jamb, 0.89, z, jamb + 0.04, 1.25, z + 0.146, iron)
  }
}

function entries(f, holes) {
  for (const x of [4.5, 7.46]) {
    cut(f, holes, x, 0.85, 0.04, 2.69, 0.94, -0.34,
      [[0.11, 0.052, muted], [0.21, 0.15, edge], [0.33, 0.094, stone], [0.42, 0.19, edge]], glass)
    door(f, x, 0.85, 2.69, -0.34, true)
    for (const dx of [-1.06, 1.06]) {
      f.box(x + dx - 0.23, 2.61, -0.02, x + dx + 0.23, 2.7, 0.221, edge)
      for (let j = 0; j < 10; j++) {
        const y = 0.08 + j * 0.24
        stroke(f, [x + dx - 0.13, y], [x + dx + 0.13, y + 0.22], 0.195, 0.016, muted)
      }
    }
  }
  cut(f, holes, 10.545, 0.675, 0.04, 2.36, 0, -0.27, [])
  door(f, 10.545, 0.675, 2.36, -0.27, false)
  cut(f, holes, 1.56, 0.66, 1.32, 2.25, 0, -0.18, [])
  grid(f, 0.9, 1.32, 2.22, 2.25, -0.18, 2, 1, glass)
  for (const x of [2.71, 9.24]) {
    f.box(x - 0.36, 1.09, 0, x + 0.36, 2.26, 0.126, iron)
    panel(f, x - 0.32, 1.15, x + 0.32, 2.21, 0.137, edge)
    f.face([[x - 0.38, 2.26, 0.131], [x + 0.38, 2.26, 0.131], [x, 2.48, 0.131]], muted)
  }
  lettering(f, 'WEST SIDE JEWISH CENTER', 5.98, 4.89, 0.015, 6.84, 0.33, iron, 0.74, 0)
}

function screen(f, holes) {
  const { box, face } = f
  cut(f, holes, 5.98, 1.85, 6.77, 11.47, 1.9, -0.48,
    [[0.14, 0.072, muted], [0.24, 0.21, edge], [0.39, 0.14, stone],
      [0.51, 0.24, edge], [0.71, 0.096, muted]], 0x857864)
  panel(f, 4.13, 6.77, 7.83, 11.47, -0.48, iron)
  for (const [b, t] of [[6.77, 8.16], [8.78, 10.33]]) {
    grid(f, 5.22, b, 6.74, t, -0.418, 8, 7, 0xb8a887)
    box(5.94, b, -0.43, 6.02, t, -0.34, iron)
    for (const x of [4.96, 7]) {
      box(x - 0.22, b, -0.49, x + 0.22, t, -0.324, muted)
      for (const u of [x - 0.172, x + 0.053])
        box(u, b, -0.34, u + 0.119, t, -0.207, stone)
      for (const y of [b, t - 0.11]) box(x - 0.253, y, -0.43, x + 0.253, y + 0.11, -0.158, muted)
    }
    for (const x of [4.46, 7.5]) {
      grid(f, x - 0.26, b + 0.03, x + 0.26, t - 0.03, -0.426, 3, 4, 0x517067)
      for (const y of [b + 0.32, t - 0.32]) {
        face([[x - 0.17, y, -0.382], [x, y + 0.26, -0.382], [x + 0.17, y, -0.382],
          [x, y - 0.26, -0.382]], 0xeddca8, 9.375)
      }
    }
  }
  for (const [y, h] of [[8.16, 0.62], [10.33, 1.14]]) {
    box(4.13, y, -0.49, 7.83, y + h, -0.25, recess)
    for (const v of [y, y + h - 0.11]) box(4.13, v, -0.28, 7.83, v + 0.11, -0.144, muted)
  }
  for (const s of [-1, 1]) {
    const a = [5.98 + s * 1.62, 11.47], b = [5.98 + s * 0.13, 12.19]
    stroke(f, a, b, -0.17, 0.149, recess)
    stroke(f, a, b, -0.12, 0.083, edge)
    box(5.98 + s * 0.69 - 0.054, 11.47, -0.489, 5.98 + s * 0.69 + 0.054, 13.17, -0.29, muted)
  }
  box(5.88, 11.47, -0.48, 6.08, 12.29, -0.16, slate)
  box(2.86, 6.08, -0.024, 9.1, 6.73, 0.16, stone)
  box(2.78, 6.67, -0.015, 9.18, 6.77, 0.29, edge)
  for (const x of [1.52, 10.49]) for (const y of [6.02, 8.82, 11.62]) {
    cut(f, holes, x, 0.33, y, y + 1.25, 0, -0.162, [])
    grid(f, x - 0.33, y, x + 0.33, y + 1.25, -0.162, 4, 6, 0xa49a82)
  }
}

function arcade(f, holes) {
  const { box } = f
  for (const x of [1.46, 3.4, 4.69, 5.98, 7.27, 8.56, 10.49]) {
    const l = x - 0.438, r = x + 0.438
    cut(f, holes, x, 0.438, 15.72, 16.99, 0.47, -0.205, [[0.093, 0.063, stone]], glass)
    if (x === 1.46 || x === 5.98) {
      panel(f, l, 15.72, r, 16.99, -0.205, iron)
      for (let j = 0; j < 7; j++) {
        const y = 15.76 + 0.128 * j
        box(l, y, -0.21, r, y + 0.046, -0.074, muted)
      }
    } else grid(f, l, 15.72, r, 16.99, -0.205, 3, 2, glass)
  }
  for (const x of [2.755, 4.045, 5.335, 6.625, 7.915, 9.205]) {
    box(x - 0.132, 15.72, -0.025, x + 0.132, 16.97, 0.103, edge)
    for (const y of [15.72, 16.93]) box(x - 0.2, y, -0.042, x + 0.2, y + 0.108, 0.144, stone)
  }
}

function crown(f, w) {
  const { box, face } = f
  const profile = [[2.1, 19.08], [2.1, 20.05], [5.98, 21.39], [9.86, 20.05], [9.86, 19.08]]
  for (const z of [0, -0.407]) {
    panel(f, 2.1, 19.08, 9.86, 20.05, z, stone)
    face(profile.slice(1, 4).map(p => [...p, z]), stone)
  }
  for (let i = 0; i < 4; i++) {
    const a = profile[i], b = profile[i + 1]
    face([[...a, 0], [...b, 0], [...b, -0.407], [...a, -0.407]], muted, 5)
    if (i === 1 || i === 2) {
      stroke(f, a, b, 0.08, 0.093, muted)
      stroke(f, a, b, 0.092, 0.045, edge)
    }
  }
  // Small blind arches follow the rake, not the rear parapet.
  function niche(x, y) {
    panel(f, x - 0.14, y - 0.36, x + 0.14, y, 0.017, muted)
    const p = (i, r) => [x + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6), 0.021]
    for (let i = 0; i < 6; i++) {
      face([[x, y, 0.017], p(i, 0.14), p(i + 1, 0.14)], muted)
      face([p(i, 0.14), p(i + 1, 0.14), p(i + 1, 0.18), p(i, 0.18)], recess)
    }
  }
  for (let i = -7; i <= 7; i++) niche(5.98 + i * 0.494, 20.72 - Math.abs(i) * 0.171)
  for (const x of [0.48, 9.54]) for (let i = 0; i < 5; i++) niche(x + 0.49 * i, 18.44)
  for (const [l, r] of [[0, 2.92], [9.04, w]]) {
    box(l, 18.84, -0.041, r, 19, 0.14, muted)
    box(l, 19, -0.112, r, 19.08, 0.242, edge)
  }
  for (const [b, t, z, tint] of [[5.52, 5.76, 0.11, muted], [5.76, 5.9, 0.231, edge],
    [15.36, 15.56, 0.133, stone], [15.56, 15.72, 0.25, muted]]) box(0, b, -0.01, w, t, z, tint)
  // Paired tablets flanked by pale reliefs; the photograph does not
  // resolve individual characters or facial features.
  box(4.52, 18, 0, 7.44, 19.14, 0.062, stone)
  for (const s of [-1, 1]) {
    const x = 5.98 + 0.21 * s
    box(x - 0.194, 18.21, 0.055, x + 0.194, 19.07, 0.226, edge)
    const p = i => [x + 0.194 * Math.cos(i * Math.PI / 8), 19.07 + 0.19 * Math.sin(i * Math.PI / 8), 0.226]
    for (let i = 0; i < 8; i++) face([[x, 19.07, 0.226], p(i), p(i + 1)], edge)
    const body = [5.98 + s * 1.05, 18.39], head = [5.98 + s * 0.76, 19.01]
    stroke(f, body, head, 0.173, 0.159, edge)
    for (const y of [18.59, 18.85]) stroke(f, [head[0], y - 0.03], [5.98 + s * 0.41, y], 0.182, 0.046, edge)
    for (const dx of [-0.19, 0.23]) stroke(f, body, [body[0] + dx, 18.04], 0.171, 0.074, edge)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68), holes = [], w = f.length
  shell(f, ring, fit)
  entries(f, holes)
  screen(f, holes)
  arcade(f, holes)
  skin(f, [[0, -0.65], [w, -0.65], [w, 19.08], [0, 19.08]], holes, stone)
  crown(f, w)
}
