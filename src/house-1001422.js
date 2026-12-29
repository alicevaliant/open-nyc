import { rowFrame } from './row-frame.js'

const ivory = 0xe0d8c7, light = 0xeee7d8, warm = 0xc9bfae, bevel = 0x9e9483
const shadow = 0x625a52, dark = 0x25282c, glass = 0x283545, roof = 0x696664

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Arc bands seen from below and their darker inner soffit, or a filled fan.
function arc({ face }, x, y, r, z, color, trim = 0, depth = 0, kind = 0, full = false) {
  const n = full ? 14 : r > 0.5 ? 12 : 8
  const point = (i, a, d) => {
    const angle = Math.PI * i / n * (full ? 2 : 1)
    return [x + a * Math.cos(angle), y + a * Math.sin(angle), d]
  }
  for (let j = 0; j < n; j++) {
    const a = point(j, r, z), b = point(j + 1, r, z)
    if (trim) {
      face([a, b, point(j + 1, r + trim, z), point(j, r + trim, z)], color)
      if (depth) face([a, b, point(j + 1, r, z - depth), point(j, r, z - depth)], shadow)
    } else face([a, b, [x, y, z]], color, kind)
  }
}

function shaft(f, x, y, h, z, r, fluted = false) {
  const n = fluted ? 24 : 8
  function point(i, t) {
    const a = (i * Math.PI) / n
    return [x + r * Math.cos(a), t, z + r * Math.sin(a)]
  }
  for (let j = 0; j < n; j++) {
    const shade = fluted && j % 2 ? 0.82 : 1
    f.face([point(j, y), point(j + 1, y), point(j + 1, h), point(j, h)], ivory, 0, shade * (0.87 + 0.17 * Math.sin((j + 1) * Math.PI / n)))
  }
  f.box(x - r - 0.06, y - 0.13, -0.01, x + r + 0.06, y, z + r + 0.06, light)
  f.box(x - r - 0.045, h, -0.01, x + r + 0.045, h + 0.1, z + r + 0.05, warm)
}

function bifora(f, x, sill, spring, cross) {
  // The little central roundel sits above the point where the two heads meet.
  arc(f, x, spring, 0.78, 0.04, shadow)
  panel(f, x - 0.77, sill, x + 0.77, spring, 0.04, shadow)
  for (const s of [-1, 1]) {
    const a = x + s * 0.332
    panel(f, a - 0.286, sill, a + 0.286, spring, 0.069, glass, 9.25)
    arc(f, a, spring, 0.286, 0.069, glass, 0, 0, 9.25)
    arc(f, a, spring, 0.286, 0.164, light, 0.068, 0.1)
    panel(f, a - 0.294, cross, a + 0.294, cross + 0.063, 0.144, light)
    shaft(f, x + s * 0.79, sill + 0.52, spring - 0.13, 0.21, 0.125)
    const u = x + s * 0.79
    f.box(u - 0.19, sill, -0.03, u + 0.19, sill + 0.42, 0.33, warm)
    panel(f, u - 0.115, sill + 0.07, u + 0.115, sill + 0.28, 0.345, ivory)
  }
  f.box(x - 0.046, sill, 0.06, x + 0.046, spring + 0.12, 0.173, light)
  arc(f, x, spring + 0.414, 0.164, 0.13, dark, 0, 0, 0, true)
  arc(f, x, spring + 0.414, 0.164, 0.2, warm, 0.058, 0.055, 0, true)
  arc(f, x, spring, 0.72, 0.27, ivory, 0.103, 0.21)
  arc(f, x, spring, 0.823, 0.315, bevel, 0.064, 0.04)
  arc(f, x, spring, 0.887, 0.384, light, 0.081, 0.065)
  f.box(x - 0.104, spring + 0.868, 0.05, x + 0.104, spring + 1.068, 0.45, warm)
}

function cornice(f, y, top = false) {
  const w = f.length, z = top ? 0.86 : 0.56
  f.box(0, y - 0.43, -0.06, w, y - 0.19, z - 0.2, warm)
  f.box(0, y - 0.19, -0.06, w, y - 0.071, z, ivory)
  f.box(0, y - 0.071, -0.06, w, y, z + 0.057, light)
  for (let j = 0; j < 20; j++) {
    const x = (j + 0.5) * w / 20
    f.box(x - 0.088, y - 0.32, z - 0.24, x + 0.088, y - 0.19, z - 0.049, ivory)
  }
}

function ground(f) {
  // Two glazed pairs on three shallow black steps, a lower right-hand
  // entrance behind the scaffold in the photograph.
  for (let j = 0; j < 3; j++) f.box(0.16, -0.16, -0.045, 5.91, 0.15 * (j + 1), 1.14 - j * 0.27, dark)
  for (const x of [1.79, 4.32]) {
    arc(f, x, 3.54, 1.023, 0.061, glass, 0, 0, 9.25)
    arc(f, x, 3.54, 1.023, 0.21, warm, 0.093, 0.158)
    panel(f, x - 1.09, 0.45, x + 1.09, 3.54, 0.087, light)
    for (const s of [-1, 1]) {
      const c = x + s * 0.531
      panel(f, c - 0.405, 1.4, c + 0.405, 3.21, 0.125, glass, 9.25)
      f.box(c - 0.425, 0.67, 0.065, c + 0.425, 1.19, 0.147, warm)
      f.box(c - 0.356, 0.74, 0.14, c + 0.356, 1.12, 0.193, light)
    }
    panel(f, x - 0.018, 0.45, x + 0.018, 3.5, 0.105, bevel)
  }
  f.box(6.07, 0, -0.03, 7.69, 2.44, 0.141, light)
  for (let row = 0; row < 4; row++) {
    const h = 2.51 + row * 0.521
    for (let col = 0; col < 3; col++) {
      const l = 6.09 + col * 0.532
      panel(f, l, h, l + 0.45, h + 0.452, 0.128, glass, 9.25)
    }
  }
  for (const x of [0.555, 3.064, 5.59, 8.025]) shaft(f, x, x > 7 ? 0.13 : 0.58, 4.57, 0.245, 0.215, true)
  f.box(0, 4.67, -0.04, f.length, 5.28, 0.34, warm)
}

function shell(f, { ring, fit }) {
  const a = [0, 0], b = [f.length, 0]
  // The rear edge occupies exactly the same span and shifts west by 0.72 m.
  const [l, r, rear] = ring
  const dx = r[0] - l[0], dz = r[1] - l[1], scale = f.length / (dx * dx + dz * dz)
  const x = rear[0] - r[0], z = rear[1] - r[1]
  const shift = (x * dx + z * dz) * scale, back = (z * dx - x * dz) * scale
  const c = [f.length + shift, back], d = [shift, back]
  const mix = ([u, v], [q, t]) => [u + (q - u) * 21 / -back, v + (t - v) * 21 / -back]
  const left = mix(a, d), right = mix(b, c)
  const at = ([u, v], h) => [u, h, v]
  const wall = (p, q, h, color, y = -1.36) => f.face([at(p, y), at(q, y), at(q, h), at(p, h)], color)
  wall(a, b, 21.77, ivory)
  for (const [p, q, h] of [[b, right, 21.77], [left, a, 21.77], [right, c, 21.44], [c, d, 21.44], [d, left, 21.44]])
    wall(p, q, h, 0x937661)
  wall(right, left, 21.77, 0x937661, 21.44)
  f.face([a, b, right, left].map(p => at(p, 21.77)), roof)
  f.face([left, right, c, d].map(p => at(p, 21.44)), roof)
  f.box(0, 21.77, -0.43, f.length - 0.02, 22.98, 0, warm)
  for (const [l, r, front, rear, top] of fit.tiers) {
    f.box(l, 21.71, -rear, r, top - 0.14, -front, 0x90877d)
    f.box(l - 0.046, top - 0.14, -rear - 0.046, r + 0.046, top, -front + 0.046, roof)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const f = rowFrame(batch, ring[0], ring[1], fit.grade)
  shell(f, spec)
  ground(f)
  for (const l of [0, f.length - 0.38]) {
    for (let i = 1; i < 60; i++) panel(f, l, i * 0.375, l + 0.38, i * 0.375 + 0.022, 0.024, bevel)
  }
  for (const [j, [sill, spring, cross]] of fit.courses.entries()) {
    cornice(f, sill)
    for (const x of [1.55, 4.065, 6.58]) bifora(f, x, sill, spring, cross)
    const h = fit.courses[j + 1]?.[0] ?? 22.98
    for (const x of [0.2925, 2.8075, 5.3225, 7.8375]) {
      shaft(f, x, sill + 0.32, h - 0.53, 0.065, 0.165)
      if (j === 3) {
        f.box(x - 0.175, 21.46, 0.01, x + 0.175, 22.55, 0.58, warm)
        f.box(x - 0.22, 22.24, 0.28, x + 0.22, 22.55, 0.72, ivory)
      }
    }
  }
  cornice(f, 22.98, true)
}
