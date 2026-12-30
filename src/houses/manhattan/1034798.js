import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Philip and Carrie Lehman House. +x east along West 54th; +z out.
const stone = 0xe4d9c9, ivory = 0xf6ead7, ash = 0xc2ae99, seam = 0x716358
const iron = 0x292833, slate = 0x657387, copper = 0x628678

function roof({ face, box, length }, ring, fit) {
  const [a, b] = ring, k = TILE / 4096
  const u = (b[0] - a[0]) * k / length, v = (b[1] - a[1]) * k / length
  const [A, B, C, D, E, F, G, H] = ring.map(([x, z]) => {
    const i = (x - a[0]) * k, j = (z - a[1]) * k
    return [i * u + j * v, i * v - j * u]
  })
  const at = ([x, d], y) => [x, y, -d]
  const along = (p, q, d) => [p[0] + (q[0] - p[0]) * (d - p[1]) / (q[1] - p[1]), d]
  const wall = (l, r, y, base = -1.4) =>
    face([at(l, base), at(r, base), at(r, y), at(l, y)], 0x9d887a, 0, 0.86)
  let l = A, r = B, h = 14.87
  function plate(p, q, height, pitch = false) {
    if (h !== height && !pitch) wall(l, r, height, h)
    const low = pitch ? h : height
    face([at(l, low), at(r, low), at(q, height), at(p, height)], pitch ? slate : 0x938b89, 5)
    for (const [a, b] of [[l, p], [r, q]]) {
      face([at(a, -1.4), at(b, -1.4), at(b, height), at(a, low)], 0x9d887a, 0, 0.78)
    }
    l = p
    r = q
    h = height
  }
  for (const [d, y] of [[1.2, 20.435], [1.55, fit.front], [7.32, fit.front], [12, fit.rise], [19.4, fit.west]]) {
    plate(along(A, H, d), along(B, C, d), y, d === 1.2)
  }
  // The scan separates the east shoulder and a high narrow transverse cap.
  box(4.34, fit.west - 0.03, -19.35, 7.4, fit.east, -12.05, 0x908483, 5)
  box(1.16, fit.west - 0.03, -17.54, 6.43, fit.peak, -15.1, 0x807b78, 5)
  plate(H, along(B, C, G[1]), fit.step)
  wall(H, G, fit.step)
  face([at(H, h), at(G, h), at(r, h)], 0x938b89, 5)
  l = G
  plate(along(G, F, 22.63), along(B, C, 22.63), fit.step)
  plate(F, along(B, C, E[1]), fit.tail)
  wall(F, E, fit.tail)
  face([at(F, h), at(E, h), at(r, h)], 0x938b89, 5)
  l = E
  plate(D, C, fit.tail)
  wall(D, C, fit.tail)
}

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  face([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], color, kind)
}

// [axis, radius, bottom, spring, rise]
const gate = [3.86, 1.185, 0.6, 3.58, 0.384]
const grilles = [[1.385, 0.568, 1.72, 3.49, 0], [6.324, 0.538, 1.72, 3.49, 0]]
const hall = [[2.15, 0.78, 5.16, 8.65, 0.53], [5.544, 0.78, 5.16, 8.65, 0.53]]
const upper = [[2.15, 0.66, 10.89, 13.37, 0], [5.544, 0.66, 10.89, 13.37, 0]]

function front(f) {
  const { box, face, length: w } = f
  const holes = [gate, ...grilles, ...hall, ...upper]
  // Keep the joints continuous across each course but open every reveal.
  const levels = new Set([-1.4, 0.6, 1.04, 1.39, 4.89, 5.16, 13.82, 14.87])
  for (const [, , b, h, rise] of holes) {
    levels.add(b)
    levels.add(h + rise)
  }
  for (const [b, t, n] of [[1.72, 3.49, 5], [3.49, 4.89, 4], [5.16, 8.65, 11],
    [9.18, 10.89, 6], [10.89, 13.37, 9]]) {
    for (let i = 1; i < n; i++) levels.add(b + i * (t - b) / n)
  }
  const ys = [...levels].sort((a, b) => a - b)
  for (let j = 1; j < ys.length; j++) {
    const b = ys[j - 1], t = ys[j], cuts = [0, w]
    for (const [x, r, y, h, rise] of holes) {
      if (b >= y && t <= h + rise) cuts.push(x - r, x + r)
    }
    cuts.sort((a, b) => a - b)
    for (let i = 0; i < cuts.length; i += 2) {
      const l = cuts[i], r = cuts[i + 1]
      panel(f, l, b, r - l, t - b, -0.065, seam)
      box(l, b, -0.061, r, t - 0.026, 0, b < 1.72 ? ash : stone)
    }
  }
  for (const hole of holes) {
    const [x, r, b, spring, rise] = hole, l = x - r, t = x + r
    const door = hole === gate, tall = hall.includes(hole), z = door ? -0.48 : -0.26
    const glass = tall ? 0x704534 : 0x4a5867
    panel(f, l, b, 2 * r, spring - b, z, door ? 0x201b20 : glass, door ? 0 : 9.375)
    for (const i of [l, t]) {
      face([[i, b, z], [i, b, 0], [i, spring, 0], [i, spring, z]], ash, 0, 0.76)
      const a = i === l ? i - 0.14 : i
      box(a, b, -0.014, a + 0.14, spring, 0.062, ivory)
      box(i - 0.043, b, z, i + 0.043, spring, z + 0.09, door || b === 1.72 ? iron : stone)
    }
    face([[l, b, 0], [l, b, z], [t, b, z], [t, b, 0]], stone)
    if (!rise) {
      face([[l, spring, 0], [l, spring, z], [t, spring, z], [t, spring, 0]], ash, 0, 0.72)
    } else {
      const edge = (i, add, d) => {
        const u = (i - 8) / 8
        return [x + u * (r + add), spring + (rise + add) * (1 - u * u), d]
      }
      for (let i = 0; i < 16; i++) {
        const a = edge(i, 0, 0), c = edge(i + 1, 0, 0), p = edge(i, 0, z), q = edge(i + 1, 0, z)
        const cap = [a, c]
        if (i !== 7) cap.push([c[0], spring + rise, 0])
        if (i !== 8) cap.push([a[0], spring + rise, 0])
        face(cap, stone)
        face([a, c, q, p], ash, 0, 0.64)
        face([p, q, [x, spring, z]], door ? 0x231e22 : 0xcb894c, door ? 0 : 9.375)
        for (const [l, h, d] of [[0, 0.14, 0.062], [0.14, 0.235, 0.125]]) {
          const s = edge(i, l, d), e = edge(i + 1, l, d)
          face([s, e, edge(i + 1, h, d), edge(i, h, d)], l ? stone : ivory)
          face([s, e, edge(i + 1, l, 0), edge(i, l, 0)], ash)
        }
      }
    }
    if (tall || b > 10) {
      const y = tall ? 8.09 : 12.08
      box(l, y, z, t, y + 0.084, z + 0.137, ivory)
      if (tall) {
        box(x - 0.063, b, z, x + 0.063, y, z + 0.115, stone)
        panel(f, l, y + 0.084, 2 * r, spring - y - 0.084, z + 0.013, 0xcb894c, 9.375)
      }
    }
  }
}

function oval({ face }, x, y, z, rx, ry, t, color, n = 16) {
  const at = (i, d) => [x + (rx - d) * Math.cos(i * 2 * Math.PI / n), y + (ry - d) * Math.sin(i * 2 * Math.PI / n), z]
  for (let i = 0; i < n; i++) {
    face([at(i, 0), at(i + 1, 0), at(i + 1, t), at(i, t)], color, 0, i < n / 2 ? 1 : 0.81)
  }
}

function approach(f) {
  const { box, face } = f
  for (let i = 0; i < 4; i++) {
    box(2.42, -0.32, i ? 0.43 + (i - 1) * 0.295 : -0.48, 5.3, 0.6 - i * 0.15, 0.43 + i * 0.295, ash)
  }
  for (const [x, r] of grilles) {
    const s = x < 3 ? 1 : -1, end = s > 0 ? 2.42 : 5.3
    box(x - 0.97, -0.46, 0, x + 0.97, 0.63, 1.28, stone)
    box(x - 0.9, 0.63, 0.03, x + 0.9, 0.738, 1.18, iron)
    for (let i = 0; i < 6; i++) {
      box(end - s * 0.061 - 0.016, 0.63, 0.1 + i * 0.22, end - s * 0.061 + 0.016, 0.99, 0.135 + i * 0.22, iron)
    }
    box(end - s * 0.061 - 0.033, 0.99, 0.08, end - s * 0.061 + 0.033, 1.034, 1.24, iron)
    for (const i of [-r, -0.39, 0.39, r]) box(x + i - 0.023, 1.72, -0.067, x + i + 0.023, 3.49, 0.011, iron)
    for (const y of [1.76, 1.88, 2.96, 3.43]) box(x - r, y, -0.044, x + r, y + 0.031, 0.024, iron)
    for (const s of [-1, 1]) {
      oval(f, x + s * 0.202, 2.055, 0.027, 0.177, 0.174, 0.039, iron)
      oval(f, x + s * 0.187, 2.804, 0.027, 0.172, 0.161, 0.034, iron)
      box(x + s * 0.206 - 0.015, 2.202, -0.03, x + s * 0.206 + 0.015, 2.67, 0.03, iron)
    }
    oval(f, x, 3.322, -0.001, 0.275, 0.206, 0.032, iron)
  }
  box(2.69, 3.093, -0.48, 5.034, 3.23, -0.389, 0x151319)
  box(3.825, 0.61, -0.48, 3.895, 3.108, -0.417, 0x161518)
  // White numeral over the recessed entry.
  panel(f, 3.778, 3.571, 0.162, 0.027, -0.449, ivory)
  face([[3.91, 3.571, -0.448], [3.94, 3.571, -0.448], [3.813, 3.36, -0.448], [3.783, 3.36, -0.448]], ivory)
}

function consoleBlock({ box }, x, y, z) {
  box(x - 0.167, y - 0.766, -0.017, x + 0.167, y, z * 0.32, ash)
  for (const i of [-1, 0, 1]) box(x + 0.109 * i - 0.039, y - 0.734, 0, x + 0.109 * i + 0.039, y - 0.31, z * 0.41, ivory)
  box(x - 0.24, y - 0.41, 0, x + 0.24, y - 0.302, z * 0.66, stone)
  for (const i of [-1, 0, 1]) box(x + i * 0.156 - 0.062, y - 0.302, 0, x + i * 0.156 + 0.062, y, z, ivory)
}

function balcony(f) {
  const { box, face, length: w } = f
  for (const x of [1.385, 3.86, 6.344]) consoleBlock(f, x, 4.53, 0.563)
  for (let i = -4; i <= 4; i++) {
    const x = 3.86 + i * 0.155, y = 4.184 - 0.007 * i * i
    oval(f, x, y, 0.163, 0.101, 0.105, 0.056, ash, 12)
  }
  box(0, 4.52, -0.02, w, 4.637, 0.187, ash)
  box(0, 4.637, -0.02, w, 4.872, 0.33, stone)
  const bow = x => 0.91 - 0.052 * (x - w / 2) ** 2
  for (const [a, b] of [[0.93, 1.496], [6.198, 6.765]]) box(a, 4.89, 0, b, 5.926, 0.704, stone)
  for (const x of [1.496, 6.2]) {
    face([[x, 4.53, 0], [x, 4.53, bow(x)], [x, 5.08, bow(x)], [x, 5.08, 0]], ash)
  }
  for (let i = 0; i < 12; i++) {
    const l = 1.496 + i * 0.392, r = l + 0.392, x = (l + r) / 2
    for (const [b, t] of [[4.53, 5.08], [5.876, 6]]) {
      const p = (x, y, z = bow(x)) => [x, y, z]
      face([p(l, b), p(r, b), p(r, t), p(l, t)], ivory)
      for (const y of [b, t]) face([p(l, y), p(r, y), p(r, y, y < 5.1 ? 0 : bow(r) - 0.22),
        p(l, y, y < 5.1 ? 0 : bow(l) - 0.22)], y === b ? ash : ivory)
      if (b > 5) face([p(l, b, bow(l) - 0.22), p(r, b, bow(r) - 0.22), p(r, t, bow(r) - 0.22), p(l, t, bow(l) - 0.22)], ash)
    }
    // Piers between elongated pierced loops. Follow the same curve as the handrail.
    const loop = (i, s, inset) => {
      const a = i * Math.PI / 8, u = x + (0.188 - s) * Math.cos(a)
      return [u, 5.478 + (0.415 - s) * Math.sin(a), bow(u) - inset]
    }
    for (let j = 0; j < 16; j++) {
      face([loop(j, 0, 0), loop(j + 1, 0, 0), loop(j + 1, 0.06, 0), loop(j, 0.06, 0)], ivory)
      for (const s of [0, 0.06]) face([loop(j, s, 0), loop(j + 1, s, 0), loop(j + 1, s, 0.12), loop(j, s, 0.12)], ash)
    }
    box(l - 0.032, 5.08, bow(l) - 0.15, l + 0.032, 5.876, bow(l) + 0.016, stone)
  }
  for (const [x] of hall) {
    // Shallow reliefs with a blank oval centre and a raised crest.
    box(x - 0.118, 9.235, -0.009, x + 0.118, 9.628, 0.204, ivory)
    box(x - 0.088, 10.354, -0.009, x + 0.088, 10.73, 0.173, ivory)
    for (let i = 0; i < 24; i++) {
      const p = a => [x + 0.299 * Math.cos(a), 9.988 + 0.322 * Math.sin(a), 0.114]
      face([p(i * Math.PI / 12), p((i + 1) * Math.PI / 12), [x, 9.988, 0.114]], stone)
    }
    oval(f, x, 9.988, 0.138, 0.402, 0.429, 0.109, ash, 24)
    oval(f, x, 9.988, 0.181, 0.39, 0.413, 0.036, ivory, 24)
    for (const s of [-1, 1]) {
      for (const [dx, y, r] of [[0.317, 10.41, 0.18], [0.565, 10.13, 0.145], [0.517, 9.74, 0.144], [0.46, 9.413, 0.233]]) {
        oval(f, x + s * dx, y, 0.143, r, r * 0.91, 0.085, ash)
        oval(f, x + s * dx, y, 0.176, r, r * 0.91, 0.032, ivory)
      }
    }
    box(x - 0.94, 10.724, -0.021, x + 0.94, 10.813, 0.246, ash)
    box(x - 1.02, 10.813, -0.021, x + 1.02, 10.893, 0.295, ivory)
    for (const i of [-1, 1]) box(x + i * 0.58 - 0.021, 10.89, 0, x + i * 0.58 + 0.021, 11.506, 0.176, iron)
    for (const y of [11.022, 11.425, 11.5]) box(x - 0.621, y, 0.13, x + 0.621, y + 0.038, 0.2, iron)
    for (const i of [-1, 0, 1]) oval(f, x + i * 0.373, 11.235, 0.165, 0.181, 0.193, 0.039, iron)
  }
}

function mansard(f) {
  const { box, face, length: w } = f
  for (const x of [0.28, 2.15, w / 2, 5.544, w - 0.28]) consoleBlock(f, x, 14.45, 0.495)
  for (const [y, h, z, tint] of [[13.76, 13.91, 0.181, ash], [14.45, 14.61, 0.59, ash],
    [14.61, 14.77, 0.738, ivory], [14.77, 14.87, 0.77, copper]]) box(0, y, -0.019, w, h, z, tint)
  for (let i = 1; i < 25; i++) {
    const y = 14.87 + i * 0.22, z = -1.2 * (y - 14.87) / (20.435 - 14.87)
    panel(f, 0.03, y, w - 0.072, 0.023, z + 0.024, 0x434959)
  }
  box(0.04, 20.24, -1.25, w - 0.05, 20.435, -0.786, copper)
  for (const x of [2.054, 5.62]) {
    for (const i of [-1, 1]) {
      const a = x + i * 0.72
      box(a - 0.117, 14.87, -0.7, a + 0.117, 17.34, 0.089, stone)
      box(a - 0.064, 14.87, 0.08, a + 0.064, 17.34, 0.146, ivory)
    }
    panel(f, x - 0.61, 14.87, 1.22, 2.027, -0.001, 0x7e8b97, 9.375)
    box(x - 0.64, 15.632, -0.192, x + 0.64, 15.704, 0.048, stone)
    box(x - 0.71, 16.894, -0.629, x + 0.71, 17.359, 0.087, ivory)
    box(x - 0.935, 17.35, -0.793, x + 0.935, 17.53, 0.241, ash)
    box(x - 0.978, 17.53, -0.755, x + 0.978, 17.72, 0.318, stone)
    oval(f, x, 17.919, 0.238, 0.358, 0.36, 0.096, ash)
    oval(f, x, 17.919, 0.259, 0.29, 0.317, 0.28, stone)
  }
  for (const x of [1.301, 3.816, 6.274]) {
    const point = (i, r, z) => [x + r * Math.cos(i * Math.PI / 12), 18.797 + r * Math.sin(i * Math.PI / 12), z]
    for (let i = 0; i < 24; i++) {
      face([point(i, 0.473, -0.434), point(i + 1, 0.473, -0.434), [x, 18.797, -0.434]], 0x4c515b, 9.375)
      for (const [r, z] of [[0.473, -0.434], [0.688, -1.217]]) {
        face([point(i, r, z), point(i + 1, r, z), point(i + 1, r, -0.109), point(i, r, -0.109)], 0x384842)
      }
    }
    oval(f, x, 18.797, -0.109, 0.688, 0.688, 0.215, copper, 24)
    oval(f, x, 18.797, -0.097, 0.562, 0.562, 0.052, 0x9ab198, 24)
    box(x - 0.203, 19.36, -1.04, x + 0.203, 19.68, -0.068, copper)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f, ring, fit)
  front(f)
  approach(f)
  balcony(f)
  mansard(f)
}
