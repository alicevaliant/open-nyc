import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const brick = 0x948278, sandstone = 0xd9ccba, white = 0xf3eadb, shadow = 0x685b52
const glass = 0x363740, bronze = 0x282528, copper = 0x51706a

function roof({ box, face, length }, ring) {
  const [a, b] = ring
  const unit = (TILE / 4096) ** 2 / length
  const u = (b[0] - a[0]) * unit, v = (b[1] - a[1]) * unit
  const outline = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (z - a[1]) * u - (x - a[0]) * v])
  // Lower patches in the deck, simplified to rectangles wholly within the footprint.
  const holes = []
  for (const [l, r, near, far, h] of [[3, 14, 5, 17, 45.92], [19, 30, 13, 20, 46.45], [16, 33, 24, 42, 45.99]]) {
    holes.push(outline.length)
    const rim = [[l, -near], [r, -near], [r, -far], [l, -far]]
    outline.push(...rim)
    face(rim.map(([x, z]) => [x, h, z]), 0x7c7973, 5)
    for (let i = 0; i < 4; i++) {
      const [x, z] = rim[i], [X, Z] = rim[(i + 1) % 4]
      face([[x, h, z], [X, h, Z], [X, 49.2, Z], [x, 49.2, z]], shadow)
    }
  }
  const indices = earcut(outline.flat(), holes)
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).reverse().map(j => [outline[j][0], 49.2, outline[j][1]]), 0xa59d91, 5)
  }
  for (const [l, r, near, far, h] of [
    [20, 32, 48, 68, 52.6], [32, 41, 60, 65, 53.52], [3, 17, 71, 80, 60.5],
    [17, 32, 73, 80, 56.8], [32, 51, 71, 80, 60.35],
  ]) box(l, 49.18, -far, r, h, -near, 0x8b8077, 5)
}

function panel({ face }, l, r, b, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Arch cut through the wall, with a dark soffit over recessed doors.
function portal(f, x) {
  const radius = 2.98, spring = 7.22, rear = -1.36
  const point = (i, r, z) => [x - Math.cos(i * Math.PI / 20) * r, spring + Math.sin(i * Math.PI / 20) * r, z]
  for (let i = 0; i < 20; i++) {
    const a = point(i, radius, 0), b = point(i + 1, radius, 0)
    f.face([a, b, [b[0], 12, 0], [a[0], 12, 0]], sandstone)
    f.face([a, b, point(i + 1, radius, rear), point(i, radius, rear)], shadow)
    f.face([point(i, radius, 0.03), point(i + 1, radius, 0.03),
      point(i + 1, radius + 0.24, 0.09), point(i, radius + 0.24, 0.09)], i % 2 ? white : 0xe4d9ca)
  }
  for (const p of [x - radius, x + radius]) {
    f.face([[p, 0, 0], [p, 0, rear], [p, spring, rear], [p, spring, 0]], shadow)
  }
  panel(f, x - radius, x + radius, 0, 10.21, rear, 0x302b29)
  panel(f, x - radius, x + radius, 0.1, 5.55, rear + 0.04, glass, 9.375)
  for (let j = -3; j <= 3; j++) {
    const a = x + j * 0.94
    f.box(a - 0.045, 0, rear, a + 0.045, 5.6, rear + 0.19, 0x735547)
  }
  f.box(x - radius, 3.71, rear, x + radius, 3.97, -0.77, bronze)
  f.box(x - radius, -0.1, rear, x + radius, 0.06, 0.07, sandstone)
}

function base(f, avenue, bevel) {
  const { length: w, box } = f, mid = w / 2
  panel(f, 0, w, -0.8, 0, 0, shadow)
  if (avenue) {
    panel(f, 0, mid - 2.98, 0, 12, 0, sandstone)
    panel(f, mid + 2.98, w, 0, 12, 0, sandstone)
    portal(f, mid)
    for (const x of [mid - 5.1, mid + 5.1]) {
      panel(f, x - 0.98, x + 0.98, 0, 3.67, 0.04, bronze)
      box(x - 1.11, 3.55, 0, x + 1.11, 3.77, 0.24, shadow)
      panel(f, x - 0.51, x + 0.51, 4.12, 5.03, 0.04, shadow)
    }
  } else panel(f, 0, w, 0, 12, 0, sandstone)
  const openings = avenue ? [4.15, 11.65, w - 11.65, w - 4.15] : bevel ? [mid] : [w - 4.12, w - 11.64]
  for (const x of openings) {
    const r = bevel ? 1.48 : 2.85, top = bevel ? 3.63 : 5.53
    panel(f, x - r, x + r, 0.18, top, 0.04, bronze)
    panel(f, x - r + 0.16, x + r - 0.16, 0.34, 3.38, 0.09, glass, 9.375)
    box(x - r - 0.13, 3.38, 0, x + r + 0.13, 3.69, 0.42, bronze)
    if (!bevel) {
      panel(f, x - r, x + r, 4.6, 4.71, 0.08, shadow)
      for (let j = -2; j <= 2; j++) panel(f, x + j - 0.05, x + j + 0.05, 3.7, top, 0.1, shadow)
    }
    const a = bevel ? 1.13 : r
    panel(f, x - a, x + a, 7.38, 10.95, 0.04, shadow)
    panel(f, x - a + 0.1, x + a - 0.1, 7.5, 10.83, 0.09, avenue ? 0xb5b1a9 : glass)
    box(x - a, 7.23, 0, x + a, 7.38, 0.18, white)
  }
  if (!avenue && !bevel) {
    for (let x = w - 17; x > 1.2; x -= 3.35) {
      panel(f, x - 0.97, x + 0.97, 7.32, 10.69, 0.05, glass, 9.375)
      panel(f, x - 0.83, x + 0.83, 3.99, 5.24, 0.05, bronze)
    }
  }
}

function elevation(f, avenue, bevel) {
  const { length: w, box, face } = f, n = avenue ? 13 : bevel ? 1 : 23
  const pitch = avenue ? 3.35 : w / n
  base(f, avenue, bevel)
  panel(f, 0, w, 12, 40.5, 0, brick)
  panel(f, 0, w, 40.5, 49.2, 0, sandstone)
  for (const [y, h, d, color] of [
    [11.68, 12.47, 0.39, shadow], [12.4, 12.68, 0.59, white], [12.7, 12.91, 0.23, sandstone],
    [17.02, 17.35, 0.26, shadow], [17.35, 17.54, 0.41, white], [36.67, 36.85, 0.2, sandstone],
    [40.04, 40.42, 0.38, shadow], [40.42, 40.68, 0.54, white], [47.32, 47.66, 0.46, white],
    [47.66, 48.36, 0.74, shadow], [48.36, 48.91, 1.38, bronze], [48.91, 49.2, 1.57, copper],
  ]) box(0, y, -0.02, w, h, d, color)
  if (avenue) box(15.65, 27.57, 0, 29.94, 27.9, 1.19, sandstone)
  for (let i = 0; i < n; i++) {
    const x = w / 2 + (i - (n - 1) / 2) * pitch
    const narrow = avenue && Math.abs(i - 6) === 2
    for (const [b, h] of [[13, 16.47], [18.42, 21.79], [23.56, 26.95], [28.2, 31.55], [32.67, 35.28], [37.32, 39.56]]) {
      const r = narrow ? 0.65 : b === 13 ? 0.84 : 0.99
      panel(f, x - r, x + r, b, h, 0.05, glass, 9.375)
      for (const a of [x - r, x + r]) face([[a, b, 0.05], [a, b, 0.2], [a, h, 0.2], [a, h, 0.05]], shadow)
      panel(f, x - r, x + r, h - 0.14, h, 0.11, bronze)
      panel(f, x - r, x + r, h - 1.08, h - 1, 0.095, 0x6b6661)
      if (!narrow) for (const a of [x - 0.32, x + 0.32]) panel(f, a - 0.026, a + 0.026, b, h - 0.1, 0.08, bronze)
      panel(f, x - r - 0.07, x + r + 0.07, b - 0.11, b, 0.17, shadow)
    }
    panel(f, x - 1, x + 1, 40.74, 46.01, 0.06, glass, 9.375)
    box(x - 1.01, 42.18, 0, x + 1.01, 42.41, 0.21, shadow)
    for (const a of [x - 0.34, x + 0.34]) panel(f, a - 0.035, a + 0.035, 42.42, 46, 0.1, bronze)
    for (const h of [43.43, 44.57]) panel(f, x - 1, x + 1, h, h + 0.07, 0.12, bronze)
  }
  for (let i = 0; i <= n; i++) {
    const x = w / 2 + (i - n / 2) * pitch
    const c = Math.max(0.5, Math.min(w - 0.5, x))
    box(c - 0.35, 40.68, 0, c + 0.35, 46.61, 0.55, white)
    box(c - 0.49, 46.6, 0, c + 0.49, 47.29, 0.75, sandstone)
  }
  const count = Math.round(w / 1.25)
  for (let i = 0; i < count; i++) {
    const x = w * (i + 0.5) / count
    box(x - 0.18, 48, 0.72, x + 0.18, 48.45, 1.18, copper)
  }
}

export function draw(batch, { ring }) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const f = rowFrame(batch, a, b, -0.68)
    if (i === 0) roof(f, ring)
    if (i === 0 || i >= 7) elevation(f, i === 0, i === 8)
    else if (i === 5) {
      // Keep a generated wall treatment on the unobserved cross street.
      const { left, bays, code } = wallPlan(f.length, 48.52, 1, 0, 10)
      const point = ([x, z], y, u) => batch.vertex(x * TILE / 4096, y, z * TILE / 4096, brick, 0.88, code, u)
      batch.quad(point(a, -1.48, left), point(b, -1.48, left + bays), point(b, 48.52, left + bays), point(a, 48.52, left))
    } else panel(f, 0, f.length, -0.8, 49.2, 0, brick)
  }
}
