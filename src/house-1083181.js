import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

const wall = 0xc7b6a1, flank = 0xb5a38f, pale = 0xe2d4bb, shadow = 0x877463
const iron = 0x3f3731, glass = 0x3a494f, metal = 0x887452

function shell(batch, ring, roof) {
  const top = ring.map(([x, z]) => batch.vertex(
    x * TILE / 4096, roof - 0.68, z * TILE / 4096, 0xb5a89c, 1, 5,
  ))
  for (const j of earcut(ring.flat())) batch.indices.push(top[j])
  for (let i = 1; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    panel(f, 0, -1.32, f.length, roof, 0, flank)
  }
}

function radial(x, y, r, a, z) {
  return [x + r * Math.cos(a), y + r * Math.sin(a), z]
}

// Small arched apertures and their stone rims.
function arch(f, x, y, spring, r, z, color, rim, trim) {
  panel(f, x - r, y, x + r, spring, z, color)
  const point = (i, radius) => radial(x, spring, radius, i * Math.PI / 12, z)
  for (let i = 0; i < 12; i++) {
    f.face([[x, spring, z], point(i, r), point(i + 1, r)], color)
    f.face([point(i, r), point(i + 1, r), point(i + 1, r + rim), point(i, r + rim)], trim)
  }
}

function rose({ face }, x) {
  for (let i = 0; i < 36; i++) {
    const p = (r, j, z) => radial(x, 16.85, r, j * Math.PI / 18, z)
    face([[x, 16.85, 0.031], p(1.12, i, 0.031), p(1.12, i + 1, 0.031)], iron)
    for (const [r, t, z, d, color] of [
      [1.12, 1.21, 0.031, 0.19, shadow], [1.21, 1.32, 0.19, 0.22, pale],
      [1.32, 1.43, 0.22, 0, shadow], [0.18, 0.31, 0.13, 0.16, wall],
    ]) face([p(r, i, z), p(r, i + 1, z), p(t, i + 1, d), p(t, i, d)], color)
    if (i % 3 === 0)
      face([p(0.29, i - 0.5, 0.14), p(0.29, i + 0.5, 0.14), p(1.15, i + 0.26, 0.11), p(1.15, i - 0.26, 0.11)], wall)
    const radius = j => j % 3 ? 1.08 : 0.86
    face([p(radius(i), i, 0.12), p(radius(i + 1), i + 1, 0.12),
      p(radius(i + 1) + 0.07, i + 1, 0.12), p(radius(i) + 0.07, i, 0.12)], wall)
  }
}

function entrance(f, [x, y, r]) {
  const { box, face } = f
  const point = (i, radius, z) => radial(x, y, radius, i * Math.PI / 36, z)
  const profile = [[r, 0], [5.6, -0.2], [5.43, -0.12], [5.22, -0.47],
    [5.05, -0.39], [4.9, -0.77], [4.68, -0.63], [4.43, -1], [4.43, -3.35]]
  for (let i = 0; i < 36; i++) {
    const a = point(i, r, 0), b = point(i + 1, r, 0)
    face([a, b, [b[0], 20, 0], [a[0], 20, 0]], wall)
    for (let j = 1; j < profile.length; j++) {
      const p = k => point(k, ...profile[j - 1]), q = k => point(k, ...profile[j])
      face([p(i), q(i), q(i + 1), p(i + 1)], j % 2 ? shadow : (j === 8 ? flank : pale))
    }
    if (i % 2 === 0) {
      const mark = (u, t) => point(i + u, r + t, 0.085)
      face([mark(0.4, 0.08), mark(1.6, 0.08), mark(1.6, 0.68), mark(0.4, 0.68)], flank)
      face([mark(1, 0.12), mark(1.45, 0.37), mark(1, 0.61), mark(0.55, 0.37)], shadow)
    }
    face([[x, y, -3.35], point(i, 4.43, -3.35), point(i + 1, 4.43, -3.35)], glass, 9.375)
  }
  for (const sign of [-1, 1]) {
    for (let j = 1; j < profile.length; j++) {
      const at = (k, h) => [x + sign * profile[k][0], h, profile[k][1]]
      face([at(j - 1, 0), at(j, 0), at(j, y), at(j - 1, y)], j % 2 ? shadow : flank)
      if (j < 8) {
        const u = x + sign * profile[j][0], z = profile[j][1]
        box(u - 0.095, 0.44, z - 0.12, u + 0.095, y, z + 0.15, pale)
        box(u - 0.15, y - 0.51, z - 0.17, u + 0.15, y, z + 0.19, shadow)
      }
    }
  }
  panel(f, x - 4.43, 0, x + 4.43, y, -3.35, glass, 9.375)
  for (let i = -4; i <= 4; i++) {
    const u = x + i * 0.99
    box(u - 0.045, 0.35, -3.39, u + 0.045, y + Math.sqrt(4.43 ** 2 - (u - x) ** 2) - 0.1, -3.21, iron)
  }
  for (const h of [3.77, 4.07, 7.8, 10.32]) box(x - 4.43, h, -3.41, x + 4.43, h + 0.19, -3.18, iron)
  for (let i = 0; i < 3; i++) box(x - 5.7, -0.64, -3.42, x + 5.7, 0.15 * (i + 1), 1.06 - 0.34 * i, flank)
}

function east42(f, fit) {
  const { box, length: w } = f
  const [x, y, r] = fit.portal
  for (const [l, t] of [[0, x - r], [x + r, w]]) {
    panel(f, l, -1.32, t, 20, 0, wall)
    // Broken courses either side of the arch. Stone changes are illustrative.
    for (let row = 0; row < 34; row++) {
      const h = 0.69 + row * 0.56
      for (let u = l + 0.27 + (row % 3) * 0.73; u < t - 1.06; u += 2.4) {
        panel(f, u, h, u + 1.03, h + 0.54, 0.022, row % 2 ? 0xc1ae9a : 0xcdbca9)
      }
    }
    box(l, y - 0.54, -0.06, t, y, 0.18, shadow)
    box(l, y - 0.1, -0.08, t, y + 0.07, 0.23, pale)
    for (let a = l; a < t - 0.2; a += 0.31) panel(f, a, y - 0.43, a + 0.17, y - 0.21, 0.2, flank)
  }
  entrance(f, fit.portal)
  for (const v of fit.roses) {
    rose(f, v)
    arch(f, v, 1, 2.7, 0.78, 0.13, metal, 0.21, shadow)
    panel(f, v - 0.6, 1.14, v + 0.6, 2.49, 0.16, 0x90af9f)
  }
  for (const [l, t] of [[0, x - r], [x + r, 25.5]]) box(l, -0.3, -0.12, t, 0.65, 0.17, flank)
  // Right-hand secondary opening and perforated fan.
  arch(f, 28.7, 0, 5.18, 1.68, 0.09, shadow, 0.59, flank)
  panel(f, 27.02, 0, 30.38, 4.04, 0.13, iron)
  for (let i = -5; i <= 5; i++) {
    const u = 28.7 + i * 0.28
    box(u - 0.04, 4.76, 0.05, u + 0.04, 5.18 + Math.sqrt(1.68 ** 2 - (u - 28.7) ** 2), 0.17, wall)
  }
  for (const u of [27.75, 30.02]) {
    arch(f, u, 15.32, 17.87, 0.77, 0.1, iron, 0.35, flank)
    panel(f, u - 0.71, 11.12, u + 0.71, 13.6, 0.08, glass, 9.375)
    for (let j = 1; j <= 3; j++) panel(f, u - 0.71, 11.1 + j * 0.61, u + 0.71, 11.16 + j * 0.61, 0.12, pale)
    for (let j = -3; j <= 3; j++) panel(f, u + j * 0.2, 15.33, u + j * 0.2 + 0.035, 17.91, 0.14, shadow)
  }
  panel(f, 0, 20, w, fit.roof, 0, wall)
  const [start, step, n] = fit.arcade
  for (let i = 0; i < n; i++) arch(f, start + step * i, 20.29, 22.38, 0.5, 0.06, iron, 0.15, pale)
  for (const u of [0.81, 24.45]) arch(f, u, 20.29, 22.38, 0.51, 0.06, flank, 0.15, pale)
  for (const u of [27.33, 28.75, 30.13]) arch(f, u, 20.29, 22.38, 0.51, 0.06, glass, 0.15, shadow)
  for (let i = 0; i <= n; i++) {
    const u = start + step * (i - 0.5)
    box(u - 0.13, 20.22, -0.08, u + 0.13, 22.36, 0.34, pale)
    box(u - 0.24, 22.19, -0.07, u + 0.24, 22.43, 0.4, shadow)
  }
  for (const h of [20, 23.54, 69, 72.44]) {
    box(0, h - 0.19, -0.11, w, h + 0.05, 0.36, shadow)
    box(0, h + 0.05, -0.14, w, h + 0.27, 0.49, pale)
  }
  for (let i = 0; i < 25.2; i += 0.66) box(i, 19.53, -0.12, i + 0.19, 19.84, 0.29, flank)
  // Only the first pairs above the arcade are photographed.
  for (const u of [5, 10.24, 15.46, 20.78, 28.68]) {
    for (const v of [u - 1, u + 1]) {
      panel(f, v - 0.71, 24.02, v + 0.71, 68.7, 0.04, flank)
      for (let j = 0; j < 13; j++) {
        const h = 24.07 + j * 3.47
        panel(f, v - 0.61, h, v + 0.61, h + 2.19, 0.085, glass, 9.375)
        for (const t of [0.86, 1.73]) panel(f, v - 0.61, h + t, v + 0.61, h + t + 0.08, 0.13, pale)
      }
    }
  }
}

export function draw(batch, { ring, fit }) {
  shell(batch, ring, fit.roof)
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  east42(f, fit)
  f.box(25.6, fit.roof - 0.12, -46, 30.78, 79.33, -12, flank)
}
