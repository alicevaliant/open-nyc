import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const stone = 0xd6c7b5, ash = 0xb8a690, light = 0xeadfce, shadow = 0x766a61
const glass = 0x31353b, iron = 0x474749, deck = 86.65

function panel({ face }, l, r, b, h, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

// Arch soffits have depth. Leave the lower, viaduct-obscured opening dark.
function arcade(f, x, b, spring, radius, depth, trim) {
  const { box, face } = f
  const point = (i, r, z) => [x - r * Math.cos(Math.PI * i / 16), spring + r * Math.sin(Math.PI * i / 16), z]
  for (const p of [x - radius, x + radius]) {
    face([[p, b, -depth], [p, spring, -depth], [p, spring, 0], [p, b, 0]], shadow)
    const a = p < x ? p - trim : p
    box(a, b, 0, a + trim, spring, 0.16, light)
    box(a - 0.05, spring - 0.12, 0, a + trim + 0.05, spring + 0.05, 0.26, ash)
  }
  const h = spring + radius + trim + 0.05
  for (let i = 0; i < 16; i++) {
    const a = point(i, radius, 0), c = point(i + 1, radius, 0)
    face([a, c, [c[0], h, 0], [a[0], h, 0]], stone)
    face([a, c, point(i + 1, radius, -depth), point(i, radius, -depth)], shadow)
    face([point(i, radius, 0.13), point(i + 1, radius, 0.13),
      point(i + 1, radius + trim, 0.16), point(i, radius + trim, 0.16)], i % 2 ? light : ash)
  }
  box(x - 0.16, h - trim - 0.09, 0, x + 0.16, h + 0.09, 0.32, light)
  panel(f, x - radius, x + radius, b, h, -depth, glass, 9.375)
  box(x - radius, b - 0.13, -depth, x + radius, b, 0.08, ash)
  if (b > 0) {
    box(x - 0.05, b, -depth, x + 0.05, h - trim, 0, iron)
    box(x - radius, b + 2, -depth, x + radius, b + 2.19, 0.07, iron)
    box(x - radius, spring - 0.11, -depth, x + radius, spring, 0, iron)
  }
}

function sash(f, x, y, w, z) {
  const l = x - w / 2, r = x + w / 2, b = y - 1.13, h = y + 1.13
  panel(f, l, r, b, h, z, glass, 9.375)
  panel(f, l, r, h - 0.19, h, z + 0.02, iron)
  panel(f, l, r, y + 0.16, y + 0.28, z + 0.04, shadow)
  panel(f, x - 0.038, x + 0.038, b, h, z + 0.03, iron)
  f.box(l - 0.07, b - 0.16, z - 0.04, r + 0.07, b, z + 0.21, light)
  for (const a of [l, r]) f.face([[a, b, z], [a, h, z], [a, h, z + 0.12], [a, b, z + 0.12]], shadow)
}

function southPavilion(f) {
  const { box, length: w, face } = f, mid = w / 2
  // Three distinct openings punched through the Park wall.
  const lower = [mid - 2.43, mid + 2.43]
  panel(f, 0, w, -1.4, 0, 0, ash)
  panel(f, 0, lower[0], 0, 12.58, 0, stone)
  panel(f, lower[1], w, 0, 12.58, 0, stone)
  arcade(f, mid, 0, 9.72, 2.43, 0.92, 0.38)
  panel(f, 0, w, 12.58, 20.12, 0, stone)
  for (const x of [3.74, w - 3.74]) sash(f, x, 9.9, 1.66, 0.04)
  for (const y of [14.74, 18.1]) {
    for (const x of [3.74, mid - 1.5, mid + 1.5, w - 3.74]) sash(f, x, y, 1.57, 0.04)
  }

  // A deep central strip between the two sets of narrow paired lights.
  const l = mid - 2.63, r = mid + 2.63
  panel(f, 0, l, 20.12, 71.88, 0, stone)
  panel(f, r, w, 20.12, 71.88, 0, stone)
  panel(f, l, r, 20.12, 71.88, -0.33, ash)
  for (const x of [l, r]) face([[x, 20.12, 0], [x, 20.12, -0.33], [x, 71.88, -0.33], [x, 71.88, 0]], shadow)
  for (let row = 0; row < 14; row++) {
    const y = 22.25 + row * 3.6
    for (const x of [2.97, 4.56, w - 4.56, w - 2.97]) sash(f, x, y, 1.18, 0.035)
    for (const x of [mid - 1.15, mid + 1.15]) sash(f, x, y, 1.9, -0.29)
    if (row < 13) {
      box(l, y + 1.27, -0.34, r, y + 1.92, -0.13, stone)
      for (const x of [3.76, w - 3.76]) panel(f, x - 1.39, x + 1.39, y + 1.5, y + 1.67, 0.03, ash)
    }
  }
  for (const x of [0.52, 6.26, w - 6.26, w - 0.52]) {
    box(x - 0.39, -0.1, -0.04, x + 0.39, 85.42, 0.18, light)
    for (const h of [16.1, 19.35, 70.72, 74.42, 81.99]) {
      box(x - 0.58, h, 0.17, x + 0.58, h + 0.59, 0.36, ash)
      box(x - 0.65, h + 0.45, 0.17, x + 0.65, h + 0.64, 0.45, light)
    }
  }
  for (const h of [53.2, 64.03, 71.09]) {
    box(l, h, -0.35, r, h + 0.19, 0.41, ash)
    for (let i = -4; i <= 4; i++) {
      const p = mid + i * 0.56
      box(p - 0.115, h - 0.46, -0.19, p + 0.115, h, 0.29, light)
    }
  }
  // Upper arcade and attic.
  panel(f, 0, w, 71.88, 75.35, 0, stone)
  panel(f, 0, mid - 2.66, 75.35, 81.77, 0, stone)
  panel(f, mid + 2.66, w, 75.35, 81.77, 0, stone)
  panel(f, mid - 0.28, mid + 0.28, 75.35, 81.77, 0, stone)
  for (const x of [mid - 1.47, mid + 1.47]) arcade(f, x, 75.35, 80.31, 1.19, 0.48, 0.22)
  panel(f, 0, w, 81.77, deck, 0, stone)
  for (const x of [3.72, w - 3.72]) for (const y of [77.08, 80.18]) sash(f, x, y, 1.57, 0.04)
  for (const y of [73.55, 83.86]) {
    for (const x of [3.72, mid - 1.46, mid + 1.46, w - 3.72]) sash(f, x, y, 1.61, 0.04)
  }
  for (const [b, h, d] of [[16.19, 16.53, 0.47], [19.68, 20.12, 0.62], [71.52, 71.88, 0.62],
    [75.01, 75.35, 0.51], [82.01, 82.31, 0.36], [85.61, 86.13, 0.72], [86.13, deck, 0.96]]) {
    box(0, b, -0.36, w, h, d, shadow)
    box(0, h - 0.15, d - 0.01, w, h, d + 0.09, light)
  }
  for (let i = 0; i < 20; i++) box(i + 0.37, 85.24, 0, i + 0.68, 85.61, 0.51, ash)
}

export function draw(batch, { ring }) {
  const points = ring.map(p => p.map(v => v * TILE / 4096))
  const roof = points.map(([x, z]) => batch.vertex(x, deck - 0.68, z, 0x9f968a, 1, 5))
  const tris = earcut(points.flat())
  for (let i = 0; i < tris.length; i += 3) batch.indices.push(roof[tris[i + 2]], roof[tris[i + 1]], roof[tris[i]])
  southPavilion(rowFrame(batch, ring[0], ring[1], -0.68))
  // Keep the rest of the U-shaped perimeter procedural. No cap on the distinct setback parts.
  for (let i = 1; i < ring.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length]
    const length = Math.hypot(a[0] - b[0], a[1] - b[1])
    const { left, bays, code } = wallPlan(length, deck - 0.68, 1, i === 1 || i === 3 || i === 4 ? 15 : 0, 22)
    const point = ([x, z], y, u) => batch.vertex(x, y, z, 0xb8a897, 0.89, code, u)
    batch.quad(point(a, -2, left), point(b, -2, left + bays), point(b, deck - 0.68, left + bays), point(a, deck - 0.68, left))
  }
}
