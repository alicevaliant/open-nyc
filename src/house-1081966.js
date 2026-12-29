import { rowFrame } from './row-frame.js'

// Henry Street, looking south. The ridge continues over a narrower
// projection beyond the main hall, then drops to two flat service roofs.
function nave({ length: w, face }, wall, roof) {
  const ridge = 10.32, eave = 9.84, peak = 14.87
  const slope = x => eave + (peak - eave) * Math.min(x / ridge, (w - x) / (w - ridge))
  const at = (x, y, d) => [x - 0.15 * d / 34.09, y, -d]
  function volume(l, r, a, b, low, high) {
    const front = d => [at(l, -1, d), at(r, -1, d), at(r, high, d), at(l, low, d)]
    const F = front(a), B = front(b)
    face(F, wall)
    face(B, wall, 0, 0.79)
    face([F[0], B[0], B[3], F[3]], wall, 0, 0.84)
    face([F[1], B[1], B[2], F[2]], wall, 0, 0.76)
    face([F[3], F[2], B[2], B[3]], roof, 0, low < high ? 0.8 : 1)
  }
  volume(0, ridge, 0, 27.35, eave, peak)
  volume(ridge, w, 0, 27.35, peak, eave)
  volume(6.7, ridge, 27.35, 31.25, slope(6.7), peak)
  volume(ridge, 14.9, 27.35, 31.25, peak, slope(14.9))
  volume(0, 6.7, 27.35, 34.09, 9.04, 9.04)
  volume(6.7, 14.9, 31.25, 34.09, 9.04, 9.04)
  volume(14.9, w, 27.35, 34.09, 5.53, 5.53)
}

const mortar = 0xa39887, stone = 0x5c554e, trim = 0xefe5cd, low = 0xbaa98c
const red = 0x844c46, wood = 0x562b2d, iron = 0x241e23, brass = 0xd1b381

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Irregular bed joints suggest the schist; the individual blocks aren't a survey.
function courses(f, a, b, top, z) {
  const tones = [0x584e48, 0x635951, 0x514b48, 0x514a42, 0x6e6459, 0x494648]
  for (let y = 0.6, i = 0; y < top - 0.03; i++) {
    const h = Math.min(top - y, [0.29, 0.21, 0.25, 0.32, 0.23][i % 5])
    const n = Math.ceil((b - a) / 0.61)
    let l = a
    for (let j = 0; j < n; j++) {
      const r = j === n - 1 ? b : a + (b - a) * (j + 1) / n + Math.sin(i * 18 + j * 4) * 0.17
      const t = tones[(i * 7 + j * 5 + i * j) % tones.length]
      f.face([[l, y, z], [r - 0.023, y, z], [r, y + h - 0.023, z], [l + 0.014, y + h - 0.018, z]], t)
      l = r
    }
    y += h
  }
}

// Half-pointed arch, from jamb to crown. The tower louvers use the same
// opening, rotated onto each visible side of the upper stage.
function lancet(f, x, y, top, r, z, louver = false) {
  const h = 1.48 * r, spring = top - h
  const frame = louver ? trim : iron, glass = louver ? iron : 0x415169
  const kind = louver ? 0 : 9.375
  panel(f, x - r, y, x + r, spring, z, glass, kind)
  panel(f, x - r - 0.16, y - 0.12, x + r + 0.16, y, z + 0.1, red)
  for (const sign of [-1, 1]) {
    const jamb = x + sign * r
    panel(f, jamb - 0.055, y, jamb + 0.055, spring, z + 0.07, frame)
    panel(f, jamb + sign * 0.055, y, jamb + sign * 0.21, spring, z + 0.06, red)
    panel(f, jamb - 0.12, spring - 0.07, jamb + 0.25, spring + 0.045, z + 0.09, low)
    function arch(i, a, dz) {
      const t = i / 10
      return [x + sign * (r + a) * (1 - t * t), spring + (h + a) * t, z + dz]
    }
    for (let i = 0; i < 10; i++) {
      f.face([[x, spring, z], arch(i, 0, 0), arch(i + 1, 0, 0)], glass, kind)
      for (const [a, b, dz, color] of [[-0.05, 0.055, 0.07, frame], [0.055, 0.21, 0.06, red]])
        f.face([arch(i, a, dz), arch(i, b, dz), arch(i + 1, b, dz), arch(i + 1, a, dz)], color)
    }
  }
  if (louver) {
    for (let t = y + 0.05; t < top - 0.07; t += 0.154) {
      const half = r * (1 - (Math.max(0, t - spring) / h) ** 2)
      panel(f, x - half, t, x + half, t + 0.067, z + 0.05, trim)
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      const u = x + i * r / 3
      panel(f, u - 0.014, y, u + 0.014, spring + h * Math.sqrt(1 - Math.abs(i / 3)), z + 0.022, low)
    }
    for (let j = 1; j <= 3; j++) {
      const t = y + (spring - y) * j / 3
      panel(f, x - r, t - 0.033, x + r, t + 0.033, z + 0.04, iron)
    }
  }
}

function portal(f, x, z) {
  f.box(x - 0.81, 0.6, z, x + 0.81, 3.71, z + 0.04, iron)
  for (const s of [-1, 1]) {
    const u = x + s * 0.377
    panel(f, u - 0.359, 0.62, u + 0.359, 3.28, z + 0.06, wood)
    for (let i = 0; i < 4; i++) {
      const y = 0.74 + i * 0.62
      panel(f, u - 0.243, y, u + 0.243, y + 0.494, z + 0.072, 0x3b1c22)
      panel(f, u - 0.21, y + 0.03, u + 0.21, y + 0.46, z + 0.085, 0x663233)
    }
    const p = x + s * 0.1
    f.box(p - 0.029, 1.45, z + 0.065, p + 0.029, 1.87, z + 0.14, brass)
  }
  f.box(x - 1.04, 3.71, z, x + 1.04, 4.05, z + 0.17, red)
  f.box(x - 0.26, 3.74, z + 0.17, x + 0.26, 4.12, z + 0.21, 0x74403c)
}

function rake({ face }, l, y, r, t, z) {
  const p = (u, h, off) => [l + (r - l) * u, y + (t - y) * u + h, z + off]
  for (const [a, b, d, color] of [[-0.35, 0, 0, trim], [-0.13, -0.04, 0.04, low], [0, 0.08, 0.06, stone]])
    face([p(0, a, d), p(1, a, d), p(1, b, d), p(0, b, d)], color)
  const n = Math.floor(Math.abs(r - l) / 0.34)
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 0.56) / n
    face([p(a, -0.48, -0.04), p(b, -0.48, -0.04), p(b, -0.35, -0.04), p(a, -0.35, -0.04)], low)
  }
}

function cornice({ box }, l, r, z, base) {
  box(l, base - 0.8, z, r, base - 0.21, z + 0.16, trim)
  box(l, base - 0.68, z + 0.16, r, base - 0.59, z + 0.22, low)
  box(l - 0.1, base - 0.21, z, r + 0.1, base, z + 0.34, trim)
  box(l - 0.13, base, z - 0.03, r + 0.13, base + 0.06, z + 0.38, stone)
  for (let x = l + 0.04; x < r - 0.16; x += 0.32)
    box(x, base - 0.335, z + 0.15, x + 0.155, base - 0.21, z + 0.245, low)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { length: w, box, face } = f
  nave(f, stone, 0x655f58)
  const l = 7.1, r = 13.47, c = (l + r) / 2
  box(l, -1, -5.86, r, 19.31, 0.52, mortar)
  box(l - 0.08, 19.11, -5.94, r + 0.08, 19.36, 0.6, trim)
  box(l - 0.12, 19.36, -5.98, r + 0.12, 19.43, 0.64, low)
  courses(f, l, r, 19.11, 0.539)
  for (const [a, b] of [[0, l], [r, w]]) {
    panel(f, a, 0, b, 9.3, 0.015, mortar)
    courses(f, a, b, 9.3, 0.034)
    cornice(f, a, b, 0, 9.99)
  }
  rake(f, -0.12, 10.04, l, 13.56, 0.35)
  rake(f, w + 0.12, 10.04, r, 13.48, 0.35)
  cornice(f, l, r, 0.52, 10.24)
  for (const x of [l, r]) rake(f, x, 10.27, c, 11.98, 0.81)
  // The side opening is seen on the west; repeat its dimensions to the east.
  for (const s of [-1, 1]) {
    const side = { face(points, ...args) {
      face(points.map(([x, y, z]) => [(s > 0 ? r : l) + s * z, y, x - 2.67]), ...args)
    } }
    panel(side, -3.19, 13.64, 3.19, 19.08, 0.02, stone)
    lancet(side, 0, 15.88, 18.42, 0.64, 0.046, true)
  }
  lancet(f, c, 15.87, 18.45, 0.64, 0.57, true)
  lancet(f, c, 12.56, 15.4, 0.6, 0.57)
  for (let i = 0; i < 4; i++)
    box(0, -0.28, 0, w, (4 - i) * 0.15, 1.08 + i * 0.31, i ? 0x976b60 : 0xb0a393)
  for (const [x, z, y, t] of [[3.41, 0.06, 4.61, 8.81], [10.2, 0.57, 4.75, 9.17], [17.01, 0.06, 4.56, 8.75]]) {
    lancet(f, x, y, t, 0.77, z)
    portal(f, x, z)
    for (const u of [x - 1.17, x + 1.17]) {
      for (let i = 0; i <= 4; i++) {
        const a = 0.86 + i * 0.275
        box(u - 0.023, 0, a, u + 0.023, 1.48 - i * 0.13, a + 0.045, iron)
      }
      face([[u, 1.42, 0.84], [u, 0.87, 2.04], [u, 0.96, 2.04], [u, 1.51, 0.84]], iron)
    }
  }
  for (const x of [8.85, 11.55]) {
    box(x - 0.145, 2.65, 0.52, x + 0.145, 3.18, 0.82, iron)
    panel(f, x - 0.1, 2.72, x + 0.1, 3.09, 0.84, 0xead6ac, 9.25)
  }
}
