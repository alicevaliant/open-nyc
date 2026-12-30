import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// 85 Leonard Street. Two double-height orders of cast iron carry the
// arcades, the upper one markedly shorter than the lower one.
const cream = 0xe0d6c8, light = 0xf0e9dc, relief = 0xb5a99a, recess = 0x867767
const roof = 0x777370, jamb = 0x493932, glass = 0x40505e, shadow = 0x322c29

function shell({ face, box, length: w }, ring, { deck, high, low }) {
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const [, , C, D] = ring.map(([x, z]) => {
    const i = (x - a[0]) * scale, j = (z - a[1]) * scale
    return [u * i + v * j, v * i - u * j]
  })
  const l = d => [D[0] * d / D[1], d], r = d => [w + (C[0] - w) * d / C[1], d]
  function wall([x, d], [a, b], h, y = -1.36) {
    face([[x, y, -d], [a, y, -b], [a, h, -b], [x, h, -d]], relief, 0, 0.83)
  }
  function cap(points, y) {
    face(points.map(([x, d]) => [x, y, -d]), roof, 5)
  }
  const p = l(31.3), q = r(31.3)
  wall(l(0), p, deck)
  wall(r(0), q, deck)
  wall(p, q, deck, low)
  wall(p, D, low)
  wall(q, C, low)
  wall(C, D, low)
  cap([l(0), r(0), q, p], deck)
  cap([p, q, C, D], low)
  // The higher level leaves the strip at street left and the front open.
  box(1.05, deck - 0.04, -29.83, 6.42, high, -8.28, relief)
  box(0, deck - 0.05, -0.54, w, 24.2, -0.08, cream)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, face, length: w } = f
  shell(f, ring, fit)
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  panel(0, -1.36, w, fit.deck, -0.39, shadow)

  // Concentric elliptic sections for the head, deep soffit and raised hood.
  function arch(x, y, r, rise, z) {
    const edge = (i, dr, depth) => {
      const t = i * Math.PI / 16
      return [x + (r + dr) * Math.cos(t), y + (rise + dr) * Math.sin(t), depth]
    }
    const profile = [[0, -0.34], [0, z], [0.055, z + 0.045], [0.11, z], [0.17, z + 0.11], [0.17, -0.15]]
    for (let i = 0; i < 16; i++) {
      for (let j = 1; j < profile.length; j++) {
        const a = profile[j - 1], b = profile[j]
        face([edge(i, ...a), edge(i + 1, ...a), edge(i + 1, ...b), edge(i, ...b)],
          [recess, light, relief, cream, relief][j - 1])
      }
      const [a, b] = [edge(i, 0.17, -0.15), edge(i + 1, 0.17, -0.15)]
      face([a, b, [b[0], y + rise + 0.46, -0.15], [a[0], y + rise + 0.46, -0.15]], cream)
    }
    const top = y + rise
    box(x - 0.086, top - 0.03, -0.17, x + 0.086, top + 0.29, z + 0.17, light)
    box(x - 0.115, top + 0.22, z, x + 0.115, top + 0.31, z + 0.2, relief)
  }

  function column(x, b, h, radius) {
    const l = x - 0.25, r = x + 0.25
    box(l, b, -0.32, r, b + 0.66, 0.24, cream)
    panel(l + 0.09, b + 0.1, r - 0.09, b + 0.51, 0.25, relief)
    panel(l + 0.12, b + 0.15, r - 0.12, b + 0.48, 0.27, light)
    for (const [y, t, z, color] of [[b, 0.08, 0.36, light], [b + 0.6, 0.09, 0.37, light],
      [b + 0.69, 0.14, 0.29, relief], [h - 0.24, 0.12, 0.3, relief], [h - 0.12, 0.12, 0.37, light]])
      box(l, y, -0.26, r, y + t, z, color)
    box(x - radius, b + 0.8, -0.35, x + radius, h - 0.23, 0.06, relief)
    const ridge = (i, y) => {
      const t = i * Math.PI / 18, rad = radius - (i % 2) * 0.018
      return [x + rad * Math.cos(t), y, 0.06 + rad * Math.sin(t)]
    }
    for (let i = 0; i < 18; i++)
      face([ridge(i, b + 0.83), ridge(i + 1, b + 0.83), ridge(i + 1, h - 0.24), ridge(i, h - 0.24)],
        i % 2 ? cream : light, 0, i % 2 ? 0.91 : 1)
  }

  function pair(x, b, h, cross, rise) {
    panel(x - 0.94, b, x + 0.94, h, -0.34, jamb)
    for (const s of [-1, 1]) {
      const c = x + s * (rise ? 0.44 : 0.47)
      panel(c - 0.36, b, c + 0.36, h, -0.29, glass, 9.375)
      if (!rise) continue
      const edge = (i, r, z) => {
        const t = i * Math.PI / 10
        return [c + r * Math.cos(t), h + (rise + r - 0.36) * Math.sin(t), z]
      }
      for (let i = 0; i < 10; i++) {
        const a = edge(i, 0.36, -0.29), d = edge(i + 1, 0.36, -0.29)
        face([[c, h, -0.29], a, d], glass, 9.375)
        face([a, d, edge(i + 1, 0.42, -0.24), edge(i, 0.42, -0.24)], jamb)
      }
    }
    box(x - 0.055, b, -0.36, x + 0.055, h, -0.17, jamb)
    box(x - 0.85, cross, -0.32, x + 0.85, cross + 0.075, -0.2, jamb)
  }

  function tablets(x, y, h) {
    box(x - 0.96, y, -0.35, x + 0.96, h, 0.04, cream)
    for (const b of [y, h - 0.09]) box(x - 0.95, b, -0.15, x + 0.95, b + 0.09, 0.21, relief)
    for (let i = -3; i <= 3; i++) {
      const c = x + i * 0.244
      panel(c - 0.1, y + 0.15, c + 0.1, h - 0.25, 0.05, recess)
      panel(c - 0.068, y + 0.16, c + 0.068, h - 0.26, 0.07, light)
      face([[c - 0.1, h - 0.25, 0.06], [c + 0.1, h - 0.25, 0.06], [c, h - 0.14, 0.09]], relief)
    }
  }
  function boss(x, y, r, z) {
    const point = (i, size, depth) => [x + size * Math.cos(i * Math.PI / 6), y + size * Math.sin(i * Math.PI / 6), depth]
    for (let i = 0; i < 12; i++) {
      face([point(i, r, z), point(i + 1, r, z), point(i + 1, r * 0.63, z + 0.07), point(i, r * 0.63, z + 0.07)], relief)
      face([point(i, r * 0.63, z + 0.07), point(i + 1, r * 0.63, z + 0.07), [x, y, z + 0.1]], light)
    }
  }

  for (let i = 0; i < 4; i++) {
    const x = w / 2 + (i - 1.5) * 2.24
    column(x, 0, 4.61, 0.16)
    column(x, 6.4, 13.91, 0.216)
    column(x, 15.44, 20.88, 0.189)
    for (const y of [4.61, 13.91, 20.88]) {
      box(x - 0.26, y, -0.31, x + 0.26, y + 1.21, -0.145, cream)
      boss(x, y + 0.64, 0.19, 0.08)
    }
    box(x - 0.14, 21.91, -0.18, x + 0.14, 24.42, 0.67, cream)
    for (const y of [22.34, 22.89, 23.83]) boss(x, y, 0.126, 0.682)
  }
  for (const x of [w / 2 - 2.24, w / 2, w / 2 + 2.24]) {
    // Transoms are visible but the crop stops above the doors.
    pair(x, 0.26, 4.57, 4.26, 0)
    arch(x, 4.61, 0.91, 0.67, 0.27)
    pair(x, 6.625, 10.06, 8.25, 0)
    tablets(x, 10.06, 11.17)
    pair(x, 11.17, 13.53, 12.36, 0.29)
    arch(x, 13.91, 0.94, 0.66, 0.29)
    pair(x, 15.45, 17.71, 16.47, 0)
    tablets(x, 17.71, 18.93)
    pair(x, 18.93, 20.46, 19.77, 0.33)
    arch(x, 20.88, 0.94, 0.63, 0.26)
    box(x - 0.93, 22.24, -0.17, x + 0.93, 22.68, 0.17, light)
    boss(x, 22.46, 0.198, 0.215)
    for (const s of [-1, 1]) panel(x + s * 0.55 - 0.29, 22.39, x + s * 0.55 + 0.29, 22.53, 0.21, relief)
  }
  for (const [y, h, z] of [[5.6, 6.4, 0.65], [14.98, 15.44, 0.73], [21.93, 22.95, 0.3], [22.95, 24.42, 1.04]]) {
    box(0, y, -0.37, w, h, 0.1, cream)
    box(0, h - 0.29, 0, w, h - 0.13, z - 0.11, relief)
    box(0, h - 0.13, 0, w, h, z, light)
    for (let i = 0; i < 17; i++) {
      const x = 0.21 + i * 0.43
      box(x - 0.07, h - 0.427, 0.06, x + 0.07, h - 0.28, z - 0.13, cream)
    }
  }
}
