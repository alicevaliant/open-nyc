import { rowFrame } from './row-frame.js'

const block = 0xbcb5a5, pale = 0xe7d2ac, sand = 0xccac83, stone = 0xb49270
const granite = 0x868485, shadow = 0x5d4c42, iron = 0x272630, glass = 0x385370
const timber = 0x8d5e44, dark = 0x533327

function panel({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

// Thin planar strips for leadwork and the shallow incised stone patterns.
function line({ face }, x, y, u, v, z, width, color) {
  const scale = width / (2 * Math.hypot(u - x, v - y)), a = (v - y) * scale, b = (x - u) * scale
  face([[x + a, y + b, z], [u + a, v + b, z], [u - a, v - b, z], [x - a, y - b, z]], color)
}

function lattice(f, l, y, r, t, z, nx, ny, width, color) {
  const dx = (r - l) / nx, dy = (t - y) / ny
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = l + (i + 0.5) * dx, v = y + (j + 0.5) * dy
    for (const s of [-1, 1]) for (const a of [-1, 1]) line(f, x + s * dx / 2, v, x, v + a * dy / 2, z, width, color)
  }
}

function star(f, x, y, radius, z) {
  const point = i => [x + radius * Math.sin(i * Math.PI / 3), y + radius * Math.cos(i * Math.PI / 3)]
  for (let i = 0; i < 6; i++) {
    line(f, ...point(i), ...point(i + 2), z, radius * 0.19, shadow)
    line(f, ...point(i), ...point(i + 2), z + 0.013, radius * 0.104, pale)
  }
}

function rose(f, x, y, r, z, big) {
  const { face } = f
  const point = (a, k, t) => [x + r * k * Math.sin(a), y + r * k * Math.cos(a), z + t]
  const n = big ? 48 : 16
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n
    const band = (p, q, s, t, col) => face([point(a, p, s), point(b, p, s), point(b, q, t), point(a, q, t)], col)
    face([[x, y, z], point(a, 1, 0), point(b, 1, 0)], big ? shadow : glass, big ? 0 : 9.375)
    band(1, 1, 0, 0.12, shadow)
    band(1, 1.095, 0.12, 0.126, pale)
    band(1.095, 1.15, 0.126, -0.012, stone)
    if (big) {
      band(0.4, 0.45, 0.146, 0.145, sand)
      band(0.44, 0.46, 0.145, 0.014, stone)
    }
  }
  if (big) {
    // Sixteen scallops between the central star and the outer moulding.
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8
      const petal = (j, k, t) => {
        const u = k * Math.cos(j * Math.PI / 6), v = 0.78 + k * Math.sin(j * Math.PI / 6)
        return [x + r * (u * Math.cos(a) + v * Math.sin(a)), y + r * (v * Math.cos(a) - u * Math.sin(a)), z + t]
      }
      for (let j = 0; j < 6; j++) {
        face([point(a, 0.43, 0.026), petal(j, 0.13, 0.026), petal(j + 1, 0.13, 0.026)], glass, 9.375)
        face([petal(j, 0.13, 0.12), petal(j + 1, 0.13, 0.12), petal(j + 1, 0.174, 0.12), petal(j, 0.174, 0.12)], sand)
      }
      const q = point(a + Math.PI / 16, 0.415, 0.11), p = point(a + Math.PI / 16, 0.92, 0.11)
      line(f, q[0], q[1], p[0], p[1], z + 0.11, 0.085, sand)
    }
  }
  star(f, x, y, r * (big ? 0.41 : 0.89), z + 0.155)
}

function frieze(f, l, r, y, z, count) {
  const dx = (r - l) / count
  f.box(l, y, z - 0.15, r, y + 0.72, z, stone)
  for (const v of [y, y + 0.64]) f.box(l, v, z - 0.05, r, v + 0.08, z + 0.072, pale)
  for (let i = 0; i < count; i++) {
    const x = l + (i + 0.5) * dx, cy = y + 0.36
    for (const s of [-1, 1]) for (const u of [-1, 1]) {
      line(f, x, cy + s * 0.24, x + u * dx * 0.48, cy, z + 0.015, 0.077, shadow)
      line(f, x, cy + s * 0.19, x + u * dx * 0.37, cy, z + 0.027, 0.037, pale)
    }
    panel(f, x - 0.053, cy - 0.057, x + 0.053, cy + 0.057, z + 0.018, shadow)
  }
}

function flank(f, l, r, x) {
  const { box, face } = f
  panel(f, l, -0.5, r, 18.48, -0.26, shadow)
  // Leave the doors and the high narrow sashes open between blocks.
  const ashlar = (a, b, y, h, n) => {
    const pitch = (h - y) / n
    for (let i = 0; i < n; i++) {
      const s = y + i * pitch, top = s + pitch
      const color = [0xbbb3a4, 0xbab2a4, 0xc2bcae, block][i % 4]
      box(a, s, -0.27, b, top, -0.028, color)
      for (let p = a + (i % 2 ? 0.45 : 0.88); p < b - 0.043; p += 1.18) panel(f, p, s, p + 0.017, top, -0.019, granite)
      panel(f, a, s, b, s + 0.019, -0.018, granite)
    }
  }
  for (const [a, b] of [[l, x - 0.7], [x + 0.7, r]]) box(a, -0.48, -0.27, b, 1.68, 0.09, granite)
  for (const [a, b] of [[l, x - 0.7], [x + 0.7, r]]) ashlar(a, b, 1.68, 2.63, 2)
  ashlar(l, r, 2.63, 5.43, 6)
  ashlar(l, x - 0.222, 6.15, 18.48, 19)
  ashlar(x + 0.222, r, 6.15, 18.48, 19)
  ashlar(x - 0.222, x + 0.222, 6.15, 7.15, 2)
  ashlar(x - 0.222, x + 0.222, 13.62, 18.48, 8)
  frieze(f, l, r, 5.43, 0.057, 6)
  panel(f, x - 0.7, -0.1, x + 0.7, 2.49, -0.175, dark)
  for (let i = -3; i < 4; i++) panel(f, x + i * 0.19 - 0.086, 0.04, x + i * 0.19 + 0.086, 2.38, -0.164, 0x69412c)
  box(x - 0.04, 1.02, -0.205, x + 0.04, 1.26, -0.106, iron)
  for (const side of [-1, 1]) {
    const u = x + 0.824 * side
    box(u - 0.135, -0.2, -0.19, u + 0.135, 2.6, 0.145, granite)
    const v = x + 0.96 * side
    face([[x, 2.43, 0.16], [v, 2.43, 0.16], [v, 2.71, 0.16], [x, 2.9, 0.16]], granite)
  }
  rose(f, x, 4.32, 0.379, 0.002, false)
  panel(f, x - 0.222, 7.15, x + 0.222, 13.62, -0.202, glass, 9.375)
  lattice(f, x - 0.222, 7.15, x + 0.222, 13.62, -0.149, 2, 15, 0.021, iron)
  for (let i = 0; i <= 3; i++) {
    const y = 7.15 + 2.14 * i
    box(x - 0.222, y, -0.24, x + 0.222, y + 0.055, -0.071, iron)
  }
}

// The five screened panels are recessed behind the concentric portal.
function screen(f, x, spring) {
  const { box, face } = f
  panel(f, x - 2.13, 5, x + 2.13, spring + 2.72, -0.603, stone)
  for (let i = -2; i <= 2; i++) {
    const p = x + 0.74 * i
    for (const [b, h, rows] of [[5.85, 6.56, 3], [7.72, 10.96, 10]]) {
      panel(f, p - 0.34, b, p + 0.34, h, -0.56, 0x876c51)
      lattice(f, p - 0.34, b, p + 0.34, h, -0.495, 2, rows, 0.038, sand)
    }
    for (const s of [-1, 1]) box(p + s * 0.264 - 0.092, 6.54, -0.62, p + s * 0.264 + 0.092, 7.74, -0.48, sand)
    panel(f, p - 0.18, 6.56, p + 0.18, 7.72, -0.59, glass, 9.375)
    lattice(f, p - 0.18, 6.56, p + 0.18, 7.72, -0.535, 2, 3, 0.023, iron)
    for (const t of [6.55, 7.72]) box(p - 0.21, t - 0.037, -0.59, p + 0.21, t + 0.037, -0.43, pale)
  }
  for (let i = 0; i <= 5; i++) {
    const u = x + (i - 2.5) * 0.74
    box(u - 0.04, 5.69, -0.61, u + 0.04, 10.21 + 0.26 * Math.abs(i - 2.5), -0.402, pale)
  }
  frieze(f, x - 2.01, x + 2.01, 5.088, -0.221, 6)
  rose(f, x, spring, 1.635, -0.321, true)
  // Profiles from the glass outwards. The joints between fillets form the shadow lines.
  const profile = [[1.77, -0.41], [1.93, -0.368], [2.02, -0.42], [2.09, -0.25], [2.2, -0.19], [2.32, -0.23], [2.7, -0.2], [2.77, -0.09], [2.89, -0.06], [3, -0.15], [3.07, 0.083], [3.18, 0.12], [3.27, 0.03], [3.36, 0.17], [3.53, 0.19], [3.61, -0.04]]
  const arc = (i, [r, z]) => [x + r * Math.cos(i * Math.PI / 30), spring + r * 1.31 * Math.sin(i * Math.PI / 30), z]
  for (let i = 0; i < 30; i++) {
    for (let j = 1; j < profile.length; j++) {
      const p = profile[j - 1], q = profile[j]
      face([arc(i, p), arc(i + 1, p), arc(i + 1, q), arc(i, q)], [stone, pale, sand, shadow][j % 4])
    }
    const a = arc(i, profile.at(-1)), b = arc(i + 1, profile.at(-1))
    face([a, b, [b[0], 18.48, -0.04], [a[0], 18.48, -0.04]], block)
  }
  for (const s of [-1, 1]) {
    const p = x + 2.34 * s
    box(p - 0.42, 1.6, -0.64, p + 0.42, spring, -0.24, stone)
    lattice(f, p - 0.375, 2.37, p + 0.375, spring, -0.219, 2, 26, 0.064, sand)
    box(p - 0.087, 4.34, -0.25, p + 0.087, 5.05, -0.076, iron)
    const center = x + s * 3.145
    box(center - 0.54, -0.44, -0.67, center + 0.54, 2.36, 0.21, granite)
    box(center - 0.61, 1.68, -0.47, center + 0.61, 1.79, 0.325, block)
    box(center - 0.57, 2.3, -0.51, center + 0.57, 2.4, 0.29, block)
    for (let i = 0; i < 3; i++) {
      const u = x + s * (2.89 + i * 0.287), depth = 0.015 + 0.095 * i
      box(u - 0.154, 2.39, -0.51, u + 0.154, spring, depth, sand)
      for (let k = 0; k < 38; k++) {
        const h = 2.44 + k * 0.244
        for (const side of [-1, 1]) line(f, u, h, u + side * 0.143, h + 0.1, depth + 0.014, 0.047, shadow)
      }
    }
  }
}

function entrance(f, x) {
  const { box, face } = f
  panel(f, x - 2.64, 0, x + 2.64, 5.18, -0.7, shadow)
  for (const s of [-1, 1]) {
    const p = x + s * 0.86
    box(p - 0.84, 1.58, -0.72, p + 0.84, 3.8, -0.546, timber)
    for (const side of [-1, 1]) {
      const u = p + side * 0.39
      box(u - 0.352, 1.7, -0.59, u + 0.352, 2.48, -0.51, 0xac8965)
      box(u - 0.352, 2.56, -0.59, u + 0.352, 3.71, -0.51, 0xb19677)
      panel(f, u - 0.133, 2.9, u + 0.133, 3.31, -0.489, dark)
      const arc = i => [u + 0.133 * Math.cos(i * Math.PI / 8), 3.31 + 0.157 * Math.sin(i * Math.PI / 8), -0.489]
      for (let i = 0; i < 8; i++) face([[u, 3.31, -0.489], arc(i), arc(i + 1)], dark)
      box(p + side * 0.084 - 0.023, 2.28, -0.55, p + side * 0.084 + 0.023, 2.54, -0.411, iron)
    }
    box(p - 0.854, 3.78, -0.64, p + 0.854, 4.36, -0.53, stone)
    for (const a of [-2, -1, 0, 1, 2]) panel(f, p + a * 0.3 - 0.11, 3.85, p + a * 0.3 + 0.11, 4.26, -0.509, iron)
    box(p - 0.831, 4.35, -0.65, p + 0.831, 4.53, -0.225, sand)
  }
  for (const u of [x - 1.84, x, x + 1.84]) {
    box(u - 0.13, 1.6, -0.614, u + 0.13, 4.95, -0.141, block)
    box(u - 0.19, 4.68, -0.61, u + 0.19, 4.91, -0.105, pale)
  }
  box(x - 2.1, 4.87, -0.73, x + 2.1, 5.098, -0.128, block)
  box(x - 2.69, -0.13, -0.75, x + 2.69, 1.6, 0.28, granite)
  for (let i = 1; i <= 7; i++) {
    const z = 0.28 + 0.241 * i, y = 1.6 - 0.2 * i
    box(x - 2.69, -0.11, z - 0.241, x + 2.69, y, z, granite)
    box(x - 2.7, y - 0.042, z - 0.17, x + 2.7, y + 0.006, z + 0.022, block)
  }
  for (const u of [x - 2.21, x, x + 2.21]) {
    for (let i = 0; i <= 7; i++) {
      const z = 0.26 + i * 0.241, y = 1.6 - 0.2 * i
      box(u - 0.022, y - 0.05, z - 0.02, u + 0.022, y + 0.78, z + 0.02, iron)
    }
    const rail = dz => [[u - 0.034, 2.37 + dz, 0.25], [u + 0.034, 2.37 + dz, 0.25], [u + 0.034, 0.97 + dz, 1.96], [u - 0.034, 0.97 + dz, 1.96]]
    const a = rail(0), b = rail(0.059)
    face(a, iron)
    face(b, iron)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], iron)
    }
  }
}

function roof(f, { cone, axis }) {
  const { face, length: w } = f
  const offset = d => -0.406893 * d / 27.34059
  function volume(l, r, start, end, bottom, height, tint) {
    const ring = h => [[l + offset(start), h, -start], [r + offset(start), h, -start], [r + offset(end), h, -end], [l + offset(end), h, -end]]
    const a = ring(bottom), b = ring(height)
    face(b, 0x8c8781, 5)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], tint, 0, [1, 0.82, 0.78, 0.86][i])
    }
  }
  volume(0, w, 0.73, 27.34059, -0.5, 16.38, 0x977968)
  volume(0, w, 0.73, 8.11, 16.38, 19.3, block)
  volume(5.1, 6.98, 1.81, 11.16, 19.3, 21.77, 0x95857a)
  volume(5.1, 6.98, 8.11, 11.16, 16.38, 19.3, 0x95857a)
  volume(6.98, 10.91, 1.53, 6.06, 19.3, 22.08, 0xa59080)
  volume(8.87, 13.59, 8.11, 12.7, 16.38, 18.89, 0x9e8271)
  volume(13.59, w, 8.11, 23.62, 16.38, 18.32, 0x92766a)
  volume(0, 11.61, 23.62, 27.34059, 16.38, 18.26, 0x967a68)
  volume(11.61, w, 23.62, 27.34059, 16.38, 20.35, 0x967a68)
  const [x, d, h, fall] = cone, radius = 5.22
  const circle = (i, y) => [x + radius * Math.sin(i * Math.PI / 20), y, -d + radius * Math.cos(i * Math.PI / 20)]
  for (let i = 0; i < 40; i++) {
    const a = circle(i, h - fall * radius), b = circle(i + 1, h - fall * radius)
    face([a, b, [x, h, -d]], 0x81746a, 5)
    face([a, b, circle(i + 1, 16.38), circle(i, 16.38)], 0x9e8874)
  }
  // The outer shoulders sit below the front roof. Run the return back to that roof.
  for (const u of [0, w]) {
    const v = u + offset(0.73)
    face([[u, -0.5, -0.03], [v, -0.5, -0.73], [v, 19.3, -0.73], [u, 18.48, -0.03]], block)
  }
  const crown = (i, y, z) => {
    const p = w * i / 30
    return [p, 18.52 + 1.98 * Math.max(0, 1 - ((p - axis) / 5.85) ** 2) + y, z]
  }
  for (let i = 0; i < 30; i++) {
    const a = crown(i, 0, -0.03), b = crown(i + 1, 0, -0.03)
    const c = crown(i, 0.12, 0.049), d = crown(i + 1, 0.12, 0.049)
    const e = crown(i, 0.12, -0.73), g = crown(i + 1, 0.12, -0.73)
    face([a, b, [b[0], 18.48, -0.03], [a[0], 18.48, -0.03]], block)
    face([a, b, d, c], pale)
    face([c, d, g, e], block)
    face([e, g, [g[0], 18.48, -0.73], [e[0], 18.48, -0.73]], block)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  flank(f, 0, fit.axis - 3.61, fit.flanks[0])
  flank(f, fit.axis + 3.61, f.length, fit.flanks[1])
  screen(f, fit.axis, fit.spring)
  entrance(f, fit.axis)
  roof(f, fit)
}
