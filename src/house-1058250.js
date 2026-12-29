import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 180 West 135th. Only the upper street elevation is photographed.
const brick = 0x9d4d39, red = 0xb05b40, dark = 0x763c31, terra = 0xba7759
const stone = 0xbfa68d, shade = 0x56433d, coping = 0x795f51, roof = 0x736966
const glass = 0x536975, pale = 0xa8bbc0, iron = 0x2d2929
const front = -5.24, east = 6.8, west = 43.65, a = 15.45, b = 35.38

function flat({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

function shell(f, { ring, fit: { heights: h } }) {
  const { face, box } = f
  const [[x, y], [u, v]] = ring, scale = TILE / 4096 / Math.hypot(u - x, v - y)
  const outline = ring.map(([i, j]) => [scale * ((i - x) * (u - x) + (j - y) * (v - y)),
    scale * ((j - y) * (u - x) - (i - x) * (v - y))])
  // Keep the mapped low forepart, not the entire strip of low returns on the sidewalk.
  function base(loop, bottom, top) {
    const at = (i, t) => [loop[i][0], t, loop[i][1]]
    for (let i = 0; i < loop.length; i++) {
      const j = (i + 1) % loop.length
      face([at(i, bottom), at(j, bottom), at(j, top), at(i, top)], brick)
    }
    const ids = earcut(loop.flat())
    for (let i = 0; i < ids.length; i += 3) {
      face([at(ids[i], top), at(ids[i + 1], top), at(ids[i + 2], top)], roof, 5)
    }
  }
  base(outline, -1.2, 2.8)
  base([outline[0], outline[1], outline[2], outline[7]], 2.8, h.base)
  function tier(l, near, r, far, low, high) {
    box(l, low, -far, r, high - 0.09, -near, brick)
    box(l, high - 0.09, -far, r, high, -near, roof, 5)
  }
  tier(2.27, 5.39, east, 11.75, 2.8, 9.37)
  tier(east, 22.69, 21.8, 31.75, 2.8, h.rear)
  tier(21.8, 22.69, 34.85, 31.75, 2.8, h.notch)
  tier(34.85, 22.69, west, 31.75, 2.8, h.rear)
  tier(36.4, 26.45, 42.77, 30.75, h.rear, 15.36)
  tier(a, 5.48, b, 13.86, 2.8, h.forecourt)
  tier(a, 13.86, b, 22.69, 2.8, h.main)
  for (const [l, r] of [[east, a], [b, west]]) {
    tier(l, 5.48, r, 6.57, 2.8, h.wing)
    tier(l, 6.57, r, 22.69, 2.8, h.main)
  }
  tier(10, 18.31, 19.82, 22.19, h.main, 39.8)
  tier(41.52, 12.55, 43.56, 21.54, h.main, 39.44)
}

function sash(f, x, y, radius, top, z, hue) {
  const { face, box } = f, l = x - radius, r = x + radius, d = z - 0.176
  for (const p of [l, r]) face([[p, y, d], [p, top, d], [p, top, z], [p, y, z]], dark)
  face([[l, top, d], [r, top, d], [r, top, z], [l, top, z]], shade)
  flat(f, l, y, r, top, d, iron)
  flat(f, l + 0.052, y + 0.05, r - 0.052, top - 0.06, d + 0.015, hue, 9.375)
  flat(f, l, (top + y) / 2, r, (top + y) / 2 + 0.066, d + 0.042, iron)
  box(l - 0.081, y - 0.09, d, r + 0.081, y, z + 0.09, shade)
  box(l - 0.063, top, z - 0.04, r + 0.063, top + 0.13, z + 0.041, terra)
}

function bank(f, l, r, bottom, end, z, columns, rows, radius, tint) {
  let base = bottom
  for (const [y, t] of rows) {
    flat(f, l, base, r, y, z, tint)
    let edge = l
    for (const x of columns) {
      flat(f, edge, y, x - radius, t, z, tint)
      sash(f, x, y, radius, t, z, y < 10 ? 0x354147 : glass)
      edge = x + radius
      if (base !== bottom) {
        const left = x - radius - 0.07, right = x + radius + 0.07
        flat(f, left, base + 0.15, right, y - 0.1, z + 0.018, dark)
        for (let i = 0; i < 5; i++) {
          const u = left + (right - left) * i / 5
          flat(f, u, base + 0.16, u + 0.146, y - 0.11, z + 0.029, brick)
        }
      }
    }
    flat(f, edge, y, r, t, z, tint)
    base = t
  }
  flat(f, l, base, r, end, z, tint)
}

function glassBlock(f, x) {
  const { box, face } = f, l = x - 0.83, r = x + 0.83, z = front - 0.149
  for (const p of [l, r]) face([[p, 10.93, z], [p, 15.62, z], [p, 15.62, front], [p, 10.93, front]], dark)
  box(l - 0.16, 15.62, z, r + 0.16, 15.91, front + 0.08, terra)
  box(l - 0.2, 15.91, front, r + 0.2, 15.98, front + 0.13, shade)
  flat(f, l, 10.93, r, 15.62, z, shade)
  flat(f, l + 0.042, 11.95, r - 0.042, 15.58, z + 0.016, pale, 9.375)
  for (let j = 1; j < 5; j++) {
    const u = l + j * 1.66 / 5
    flat(f, u, 11.97, u + 0.024, 15.58, z + 0.028, coping)
  }
  for (let j = 1; j < 7; j++) {
    const v = 11.95 + j * 3.65 / 7
    flat(f, l, v, r, v + 0.024, z + 0.031, coping)
  }
  for (const y of [12.5, 14.31]) {
    box(x - 0.48, y, z, x + 0.48, y + 0.64, z + 0.104, iron)
    flat(f, x - 0.36, y + 0.1, x + 0.36, y + 0.55, z + 0.12, glass, 9.375)
  }
  box(l, 10.93, z, r, 11.95, z + 0.066, dark)
  for (let i = 0; i <= 8; i++) {
    const p = l + i * 0.2
    box(p, 11, z, p + 0.038, 11.9, front + 0.063, iron)
  }
  for (const y of [10.94, 11.61, 11.86]) box(l, y, z, r, y + 0.057, front + 0.089, iron)
}

function ledge({ box }, l, r, z, y) {
  box(l, y, z - 0.15, r, y + 0.16, z + 0.94, iron)
  const n = Math.ceil((r - l) / 1.1)
  for (let i = 0; i <= n; i++) {
    const x = l + i * (r - l) / n
    box(x, y - 0.19, z, x + 0.055, y, z + 0.72, shade)
    box(x, y + 0.16, z + 0.81, x + 0.052, y + 1.11, z + 0.865, iron)
  }
  for (const t of [0.53, 1.1]) box(l, y + t, z + 0.79, r, y + t + 0.051, z + 0.89, iron)
}

function facade(f, fit) {
  const { box, face } = f
  // No doorway recovered in this upward view. Keep the plinth plain.
  box(east, 2.8, -5.5, west, 6.47, front, stone)
  for (const [l, r, cols] of [[east, a, fit.east], [b, west, fit.west]]) {
    bank(f, l, r, 6.47, 30.56, front, cols, fit.rows, 0.48, brick)
    box(l, 30.56, -5.62, r, 31.6, front, brick)
    box(l, 31.6, -5.67, r, 31.65, front + 0.065, coping)
    bank(f, l, r, 30.84, 36.44, -6.33, cols, [[32.33, 34.06]], 0.5, brick)
    box(l, 36.44, -6.75, r, 37.44, -6.32, brick)
    box(l, 37.44, -6.75, r, 37.58, -6.28, coping)
    for (const h of [13.39, 16.59, 19.44, 22.31, 25.19, 27.96, 30.4]) {
      for (const x of [l, r - 1.15]) flat(f, x, h, x + 1.15, h + 0.081, front + 0.018, terra)
    }
    for (const x of [l, r]) {
      face([[x, 6.47, front], [x, 6.47, -5.48], [x, 30.56, -5.48], [x, 30.56, front]], dark)
      face([[x, 30.84, -6.33], [x, 30.84, -6.57], [x, 36.44, -6.57], [x, 36.44, -6.33]], dark)
    }
  }
  bank(f, a, b, 6.47, 10.93, front, fit.lower, fit.rows.slice(0, 1), 0.48, red)
  let edge = a
  for (const x of fit.panels) {
    flat(f, edge, 10.93, x - 0.83, 15.62, front, brick)
    glassBlock(f, x)
    edge = x + 0.83
  }
  flat(f, edge, 10.93, b, 15.62, front, brick)
  box(a, 15.62, -5.63, b, 17.1, front, red)
  box(a, 17.1, -5.67, b, 17.2, front + 0.057, coping)
  for (const x of [22.26, 28.93]) {
    face([[x - 0.36, 16.21, front + 0.05], [x + 0.36, 16.21, front + 0.05], [x, 15.68, front + 0.05]], dark)
  }
  box(east, 10.61, front - 0.18, west, 10.75, front + 0.25, shade)
  box(east, 10.75, front - 0.18, west, 10.94, front + 0.16, dark)
  box(east, 6.39, -5.42, west, 6.49, front + 0.06, terra)
  bank(f, a, b, 16.49, 36.3, -13.62, fit.recess, fit.recessRows, 0.59, brick)
  box(a, 36.3, -14.14, b, 37.49, -13.62, brick)
  box(a, 37.49, -14.19, b, 37.6, -13.57, coping)
  ledge(f, b - 0.21, west + 0.17, -6.35, 34.52)
  ledge(f, a, 24.58, -13.63, 35.24)
  // The east return shows paired narrow openings where the wing projects forward.
  for (const [y, t] of fit.rows.slice(3)) {
    for (const d of [7.31, 10.21]) {
      const panel = (x, low, high, r, tint, kind = 0) => face([
        [x, low, -d - r], [x, low, -d + r], [x, high, -d + r], [x, high, -d - r],
      ], tint, kind)
      panel(a + 0.028, y, t, 0.57, iron)
      panel(a + 0.05, y + 0.065, t - 0.072, 0.51, glass, 9.375)
      const mid = (y + t) / 2
      panel(a + 0.073, mid, mid + 0.081, 0.57, iron)
      box(a, y - 0.08, -d - 0.65, a + 0.14, y, -d + 0.65, coping)
    }
  }
}

function tower(f, cap) {
  const { box, face } = f
  const buff = 0xc38a69, trim = 0xcfaa88
  // The upper roof returns vary; steps approximate the silhouette, not a surveyed cupola.
  box(6.88, 36.72, -18.31, 15.41, 45.32, -10.31, terra)
  box(6.81, 45.13, -18.37, 15.47, 45.36, -10.25, coping)
  box(7.48, 45.36, -17.89, 14.87, 49.53, -10.83, buff)
  box(7.38, 49.53, -17.96, 14.95, 49.83, -10.76, trim)
  box(8.39, 49.83, -17.12, 13.76, 51, -11.72, roof, 5)
  box(9.3, 51, -16.39, 12.9, 52.37, -12.25, roof, 5)
  box(9.92, 36.72, -12.54, 12.39, cap, -10.08, buff)
  for (const x of [9.93, 12.11]) box(x, 38.31, -10.23, x + 0.27, cap - 0.08, -9.88, trim)
  for (let i = 0; i < 4; i++) {
    const l = 10.27 + 0.42 * i
    flat(f, l, cap - 1.17, l + 0.19, cap - 0.41, -10.046, shade)
  }
  box(9.88, cap - 0.22, -12.59, 12.44, cap, -9.84, trim)
  for (const x of [8.13, 13.99]) {
    flat(f, x - 0.46, 37.91, x + 0.46, 41.79, -10.25, iron)
    flat(f, x - 0.32, 38.03, x + 0.32, 41.66, -10.22, glass, 9.375)
    for (let h = 38.54; h < 41.64; h += 0.57) box(x - 0.37, h, -10.32, x + 0.37, h + 0.091, -10.16, trim)
  }
  for (const d of [12.34, 16.15]) {
    box(15.39, 37.91, -d - 0.51, 15.51, 41.77, -d + 0.51, dark)
    box(15.5, 38, -d - 0.38, 15.55, 41.65, -d + 0.38, glass, 9.375)
    for (let h = 38.54; h < 41.64; h += 0.57) box(15.49, h, -d - 0.37, 15.61, h + 0.091, -d + 0.37, trim)
  }
  for (const x of [8.62, 13.67]) {
    const arc = (i, r) => [x + r * Math.cos(i * Math.PI / 10), 46.98 + r * Math.sin(i * Math.PI / 10), -10.77]
    for (let i = 0; i < 20; i++) {
      face([arc(i, 0), arc(i, 0.52), arc(i + 1, 0.52)], shade)
      face([arc(i, 0.52), arc(i, 0.66), arc(i + 1, 0.66), arc(i + 1, 0.52)], trim)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  facade(f, spec.fit)
  tower(f, spec.fit.heights.tower)
}
