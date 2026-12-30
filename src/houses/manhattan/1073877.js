import { rowFrame } from '../../row-frame.js'

const stone = 0xd7cbbb, pale = 0xefe3cc, shade = 0xab9886, dark = 0x66584d
const slate = 0x506364, glass = 0x374053, lead = 0x23272e, copper = 0x65a59a
const pi = Math.PI

// A stepped stone ring, including the intrados so it reads from the west.
function band({ face }, x, y, r, w, z, c, full = false, n = 20) {
  const p = (i, a, depth) => {
    const t = pi * (full ? 2 : 1) * i / n
    return [x + a * Math.cos(t), y + a * Math.sin(t), depth]
  }
  for (let i = 0; i < n; i++) {
    const a = p(i, r, z), b = p(i + 1, r, z)
    face([a, p(i, r + w, z), p(i + 1, r + w, z), b], c)
    face([a, b, p(i + 1, r, z - 0.11), p(i, r, z - 0.11)], shade, 0, 0.76)
  }
}

function head({ face }, x, y, r, z, color, kind = 0, n = 14) {
  const p = t => [x + r * Math.cos(pi * t / n), y + r * Math.sin(pi * t / n), z]
  for (let i = 0; i < n; i++) face([[x, y, z], p(i), p(i + 1)], color, kind)
}

function corbel(f, x, y, z) {
  head(f, x, y, 0.29, z + 0.025, pale, 0, 6)
  head(f, x, y, 0.205, z + 0.045, shade, 0, 6)
  f.box(x - 0.33, y - 0.28, z - 0.08, x - 0.2, y, z + 0.09, stone)
}

function portal(f, x, main) {
  const { box } = f, y = 4.12, r = main ? 1.48 : 0.99
  const rings = main ? [0.18, 0.27, 0.23, 0.44, 0.15, 0.31, 0.19] : [0.16, 0.18, 0.27, 0.17, 0.1]
  head(f, x, y, r, 0.045, main ? shade : stone)
  let radius = r
  for (const [i, w] of rings.entries()) {
    const z = 0.13 + 0.065 * i, c = [dark, pale, shade, stone, dark, pale, shade][i]
    band(f, x, y, radius, w, z, c)
    for (const sign of [-1, 1]) {
      const u = x + sign * (radius + w / 2)
      box(u - w / 2, 0.01, 0, u + w / 2, y, z, c)
      box(u - w / 2 - 0.02, y - 0.24, z, u + w / 2 + 0.02, y - 0.08, z + 0.085, pale)
    }
    radius += w
  }
  box(x - r, 0.04, 0, x + r, y, 0.04, dark)
  for (const s of [-1, 1]) {
    const u = x + s * r / 2, w = r / 2 - 0.03
    box(u - w, 1.02, 0.04, u + w, 3.63, 0.075, 0x67282b)
    for (const [a, b] of [[1.19, 2.58], [2.8, 3.47]]) {
      box(u - w * 0.71, a, 0.075, u + w * 0.71, b, 0.1, 0x371e24)
      box(u - w * 0.59, a + 0.08, 0.1, u + w * 0.59, b - 0.08, 0.115, 0x562429)
    }
    const handle = x + s * 0.135
    box(handle - 0.027, 1.91, 0.08, handle + 0.027, 2.25, 0.158, 0xd2ac65)
  }
  box(x - r, 3.63, 0.04, x + r, 3.77, 0.11, stone)
  for (let i = 0; i < 7; i++) {
    const w = r + 0.1 + i * 0.05
    box(x - w, -0.2, 0.01, x + w, 1.12 - i * 0.16, 0.41 + i * 0.264, shade)
  }
}

function rose(f, [x, y, radius]) {
  const p = (r, t, z) => [x + r * Math.cos(t), y + r * Math.sin(t), z]
  for (let i = 0; i < 48; i++) {
    const t = i * pi / 24
    f.face([[x, y, 0.05], p(3.2, t, 0.05), p(3.2, t + pi / 24, 0.05)], glass, 9.375)
  }
  for (const [r, w, z, c] of [[0.23, 0.19, 0.24, pale], [1.85, 0.23, 0.2, pale],
    [2.08, 0.1, 0.22, shade], [3, 0.18, 0.19, pale], [3.18, 0.09, 0.27, dark],
    [3.27, radius - 3.27, 0.33, pale], [radius, 0.09, 0.24, shade]]) band(f, x, y, r, w, z, c, true, 48)
  for (const [count, a, b] of [[12, 0.39, 1.91], [16, 2.15, 3.08]]) {
    for (let i = 0; i < count; i++) {
      const t = i * 2 * pi / count, s = t + pi / count
      f.face([p(a, t - 0.064, 0.16), p(a, t + 0.064, 0.16), p(b, t + 0.037, 0.16), p(b, t - 0.037, 0.16)], pale)
      const petal = (j, r) => {
        const angle = j * pi / 8, u = b - 0.31 + r * Math.sin(angle), v = r * Math.cos(angle)
        return [x + u * Math.cos(s) - v * Math.sin(s), y + u * Math.sin(s) + v * Math.cos(s), 0.18]
      }
      for (let j = 0; j < 8; j++) f.face([petal(j, 0.31), petal(j, 0.43), petal(j + 1, 0.43), petal(j + 1, 0.31)], stone)
    }
  }
}

function tower(f) {
  const { box, face } = f
  box(0, -0.42, -7.65, 7.04, 25.92, -0.58, stone)
  for (const y of [12.7, 17.42, 22.24, 25.85]) {
    box(-0.15, y - 0.26, -7.78, 7.19, y, -0.41, shade)
    box(-0.22, y, -7.85, 7.26, y + 0.16, -0.31, pale)
    for (let i = 0; i < 11; i++) corbel(f, 0.48 + 0.61 * i, y - 0.56, -0.53)
  }
  for (const y of [13.12, 17.84]) for (const x of [1.91, 5.13]) {
    box(x - 0.68, y, -0.59, x + 0.68, y + 2.39, -0.53, lead)
    head(f, x, y + 2.39, 0.68, -0.53, lead)
    band(f, x, y + 2.39, 0.68, 0.16, -0.4, pale)
    box(x - 0.055, y, -0.53, x + 0.055, y + 2.95, -0.45, shade)
  }
  // Open octagonal stages: piers carry the cornice; the dark core is set back.
  const at = (r, y, t) => [3.43 + r * Math.cos(t), y, -4.17 + r * Math.sin(t)]
  for (const [r, y, R, Y, c] of [[3.61, 26, 3.24, 28.71, stone], [3.49, 28.71, 3.62, 29.2, pale],
    [2.48, 29.2, 2.48, 35, lead], [3.35, 34.58, 3.64, 35.34, pale], [3.64, 35.34, 3.5, 36, copper],
    [3.5, 36, 3.06, 37.74, copper], [3.06, 37.74, 2.2, 38.94, copper], [2.2, 38.94, 0.77, 39.95, copper],
    [0.49, 39.95, 0.49, 41.9, dark], [0.91, 41.9, 0.33, 42.68, copper], [0.33, 42.68, 0.05, 43.48, copper]]) {
    for (let i = 0; i < 16; i++) {
      const a = i * pi / 8, b = (i + 1) * pi / 8
      face([at(r, y, a), at(r, y, b), at(R, Y, b), at(R, Y, a)], c, 0, 0.88 + 0.16 * Math.cos(a))
    }
  }
  for (const [r, w, y, h] of [[3.06, 0.35, 29.11, 34.94], [0.63, 0.087, 39.8, 42]]) {
    for (let i = 0; i < 8; i++) {
      const [x, , z] = at(r, y, (i + 0.5) * pi / 4)
      box(x - w, y, z - w, x + w, h, z + w, stone)
      box(x - w * 1.3, h - w * 2, z - w * 1.3, x + w * 1.3, h, z + w * 1.3, pale)
    }
  }
}

function body(f) {
  const { face, box } = f
  // Between the tower and the rear shoulder the east aisle steps into a light court.
  for (const [l, a, r, b, c] of [[5.04, 9.28, 10, 12.5, 0.94], [10, 18.06, 16.78, 23.94, 1],
    [16.78, 23.94, 23.44, 17.89, 0.81], [23.44, 12.32, 28.18, 9.5, 0.89]]) {
    const top = [[l, a, 0], [r, b, 0], [r, b, -30.14], [l, a, -30.14]]
    const low = top.map(([x, , z]) => [x, -0.42, z])
    face(top, slate, 5, c)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      if (i === 0 || i === 2 || (l === 5.04 && i === 3) || (l === 10 && i === 3) ||
          (r === 23.44 && i === 1) || (r === 28.18 && i === 1)) {
        face([low[i], low[j], top[j], top[i]], stone, 0, i === 0 ? 1 : 0.87)
      }
    }
  }
  box(0.4, -0.42, -33.06, 11.85, 9.9, -24.82, shade)
  box(11.85, -0.42, -33.3, 21.56, 16.9, -30.12, stone)
  box(21.56, -0.42, -33.54, 29.78, 6.26, -20, shade)
  // Three-part clerestory motif seen along the west return.
  for (let i = 0; i < 5; i++) {
    const z = -3.35 - i * 5.85
    for (const u of [z - 0.78, z + 0.78]) {
      box(23.43, 12.54, u - 0.64, 23.49, 14.98, u + 0.64, glass, 9.375)
      box(23.49, 12.54, u - 0.045, 23.52, 15.58, u + 0.045, lead)
      for (const y of [13.66, 14.6]) box(23.49, y, u - 0.64, 23.53, y + 0.06, u + 0.64, lead)
    }
    for (const [u, y, r, n, c] of [[z, 14.7, 1.74, 16, pale], [z, 15.8, 0.37, 20, glass],
      [z - 0.78, 14.98, 0.64, 12, glass], [z + 0.78, 14.98, 0.64, 12, glass]]) {
      const p = (j, R) => [23.52, y + R * Math.sin(pi * j / n), u + R * Math.cos(pi * j / n)]
      for (let j = 0; j < (n === 20 ? 2 * n : n); j++) {
        if (c === glass) face([p(j, 0), p(j, r), p(j + 1, r)], glass, 9.375)
        face([p(j, r), p(j, r + 0.11), p(j + 1, r + 0.11), p(j + 1, r)], pale)
      }
    }
  }
  box(23.44, 17.55, -30.16, 23.66, 17.85, 0, copper)
}

export function draw(batch, { ring: [a, b], fit }) {
  const f = rowFrame(batch, a, b, -0.68), { box, face } = f
  body(f)
  tower(f)
  box(10, 9.41, -0.6, 23.44, 19.74, 0.012, stone)
  // The front screens stand above the four actual roof slopes.
  for (const [l, y, r, h] of [[5.04, 9.5, 10, 13.03], [10, 19.74, 16.75, 25.25],
    [16.75, 25.25, 23.44, 19.74], [23.44, 13.03, 28.18, 9.5]]) {
    const gable = z => [[l, Math.min(y, h) - 0.35, z], [r, Math.min(y, h) - 0.35, z], [r, h, z], [l, y, z]]
    const front = gable(0.027), back = gable(-0.51)
    face(front, stone)
    face(back, stone)
    face([front[3], front[2], back[2], back[3]], pale)
    face([[l, y - 0.27, 0.092], [r, h - 0.27, 0.092], [r, h, 0.092], [l, y, 0.092]], shade)
    for (let x = l + 0.49; x < r - 0.18; x += 0.655) corbel(f, x, y + (h - y) * (x - l) / (r - l) - 0.84, 0.073)
  }
  for (const [l, r, y] of [[5.04, 28.18, 9.43], [10, 23.44, 19.65]]) {
    box(l - 0.06, y - 0.19, -0.04, r + 0.06, y, 0.27, shade)
    box(l - 0.12, y, -0.07, r + 0.12, y + 0.1, 0.34, pale)
    for (let x = l + 0.42; x < r - 0.06; x += 0.632) corbel(f, x, y - 0.71, 0.055)
  }
  for (const x of [5.28, 10.97, 22.47, 27.94]) {
    const h = x > 6 && x < 27 ? 19.24 : 9.16
    box(x - 0.31, -0.42, -0.04, x + 0.31, h, 0.15, stone)
    box(x - 0.38, -0.42, -0.04, x + 0.38, 1.11, 0.24, shade)
  }
  for (const [l, r] of [[5.04, 6.37], [10.12, 13.5], [20.03, 23.37], [27.13, 28.18]]) {
    box(l, 3.91, 0, r, 4.1, 0.22, shade)
    box(l, 4.1, 0, r, 4.19, 0.27, pale)
  }
  for (const x of fit.axes) portal(f, x, x === fit.axes[1])
  rose(f, fit.rose)
  // Relief blocks around the wheel; no attempt to recover the carved figures.
  for (const [x, y] of [[12.32, 14], [21.18, 14], [16.75, 9.96], [16.75, 18.18]]) {
    box(x - 0.44, y - 0.4, 0.016, x + 0.44, y + 0.4, 0.091, shade)
    face([[x, y - 0.36, 0.11], [x + 0.58, y, 0.11], [x, y + 0.42, 0.11], [x - 0.58, y, 0.11]], pale)
    band(f, x, y, 0.12, 0.11, 0.155, stone, true, 10)
  }
  for (let i = 0; i < 29; i++) {
    const y = 0.49 + i * 0.63, l = y < 9.23 ? 5.04 : 10, r = y < 9.23 ? 28.18 : 23.44
    face([[l, y, 0.024], [r, y, 0.024], [r, y + 0.016, 0.024], [l, y + 0.016, 0.024]], 0xc5b6a5)
  }
  for (const x of [14.3, 15.51, 16.75, 17.99, 19.2]) {
    const h = 22.62 - Math.abs(x - 16.75) * 0.67
    box(x - 0.097, 20.23, 0.03, x + 0.097, h, 0.066, dark)
  }
  box(16.61, 25.13, -0.34, 16.89, 27.24, -0.04, dark)
  box(16.14, 26.52, -0.34, 17.36, 26.78, -0.04, dark)
}
