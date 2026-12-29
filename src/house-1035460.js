import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 18–20 East 50th Street, looking south. Keep the paired lights behind
// the continuous mullions and the broader terracotta shafts in front.
const gray = 0xbebbb4, trim = 0xdad7cf, joint = 0x8b8881, shadow = 0x696865
const metal = 0x373838, pane = 0x35434e, roof = 0x797875

function mass({ box, face, length: w }, ring, fit) {
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const plan = ring.map(([x, z]) => {
    x = (x - a[0]) * scale
    z = (z - a[1]) * scale
    return [u * x + v * z, u * z - v * x]
  })
  const { deck, strip, crown, high, inner, outer } = fit
  const rim = (i, h) => [plan[i][0], h, plan[i][1]]
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    face([rim(i, -1.36), rim(j, -1.36), rim(j, deck), rim(i, deck)], joint)
  }
  face(plan.map((_, i) => rim(i, deck)), roof, 5)
  // The scan misses much of the rear. Only lift the sampled upstands.
  box(6.04, deck - 0.1, -13.6, 11.9, high, -4.8, joint)
  box(12.86, deck - 0.1, -13.36, 14.75, inner, -6.31, joint)
  box(14.75, deck - 0.1, -18.1, 16.48, outer, -6.81, shadow)
  box(0, deck - 0.08, -3.22, w, strip, -0.34, joint)
  const ridge = [[0, crown], [5.4, crown], [w / 2, 51.9], [w - 5.4, crown], [w, crown]]
  for (let i = 1; i < ridge.length; i++) {
    const [l, y] = ridge[i - 1], [r, h] = ridge[i]
    for (const z of [-0.58, 0])
      face([[l, strip - 0.03, z], [r, strip - 0.03, z], [r, h, z], [l, y, z]], gray)
    face([[l, y, 0], [r, h, 0], [r, h, -0.58], [l, y, -0.58]], trim)
    face([[l, y - 0.24, 0.06], [r, h - 0.24, 0.06], [r, h, 0.06], [l, y, 0.06]], trim)
  }
  for (const x of [0, w])
    face([[x, strip, 0], [x, strip, -0.58], [x, crown, -0.58], [x, crown, 0]], gray)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, face, length: w } = f
  mass(f, ring, fit)
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  // A pointed two-centred profile, repeated at three scales. Narrow
  // hood moulds turn forward of the dark openings and the masonry ribs.
  function point(x, y, spring, r, rise, z, color, edging) {
    panel(x - r, y, x + r, spring, z, color)
    for (const s of [-1, 1]) {
      const edge = (t) => [x + s * r * t, spring + rise * (1 - 0.54 * t - 0.46 * t * t)]
      const steps = r < 0.3 ? 2 : 6
      for (let n = 0; n < steps; n++) {
        const [a, b] = edge(n / steps), [c, d] = edge((n + 1) / steps)
        const pts = [[a, spring, z], [a, b, z], [c, d, z]]
        if (n < steps - 1) pts.push([c, spring, z])
        face(pts, color)
        face([[a, b, z], [c, d, z], [c, d + edging, z + edging], [a, b + edging, z + edging]], trim)
      }
    }
  }
  panel(0, -1.36, w, fit.strip, -0.32, shadow)
  for (const x of [1.5, w - 1.5]) {
    box(x - 1.5, -1.36, -0.35, x + 1.5, fit.strip, -0.02, gray)
    for (let y = 0.55; y < 48; y += 0.57) panel(x - 1.48, y, x + 1.48, y + 0.022, -0.012, 0xaba9a4)
    for (const y of [8.6, 11.61, 12.85, 41.92]) box(x - 1.5, y, -0.09, x + 1.5, y + 0.14, 0.16, trim)
    for (const y of [12.95, 27.6, 39.8]) point(x, y, y + 1.26, 0.11, 0.13, 0.01, shadow, 0.05)
    point(x, 30.23, 30.52, 1.16, 1.1, 0.09, gray, 0.19)
    box(x - 1.14, 30.04, -0.04, x + 1.14, 30.24, 0.26, trim)
    point(x, 0, 3.15, 1.05, 0.61, 0.015, metal, 0.12)
    panel(x - 0.46, 5.14, x + 0.46, 6.98, 0.01, metal)
    for (let i = 0; i < 11; i++) panel(x - 0.45, 5.2 + i * 0.16, x + 0.45, 5.24 + i * 0.16, 0.03, shadow)
    box(x - 0.56, 7, -0.03, x + 0.56, 7.13, 0.13, trim)
  }
  for (const x of [w / 2 - 2.03, w / 2 + 2.03]) {
    box(x - 0.56, -1.36, -0.35, x + 0.56, fit.strip, 0.03, gray)
    box(x - 0.42, 8.15, -0.01, x + 0.42, 29, 0.39, trim)
    box(x - 0.51, 28.88, 0, x + 0.51, 29.1, 0.55, joint)
    for (const y of [7.83, 11.76, 29.1, 42.26]) {
      const t = y === 29.1 ? 2.66 : 1.06
      box(x - 0.25, y, 0.02, x + 0.25, y + t, 0.53, trim)
      point(x, y + 0.04, y + t - 0.16, 0.17, 0.48, 0.55, shadow, 0.11)
    }
    box(x - 0.19, 31.51, -0.01, x + 0.19, 50.77, 0.24, trim)
    point(x, 50.48, 50.87, 0.29, 0.58, 0.26, gray, 0.12)
  }
  for (const x of [w / 2 - 4.06, w / 2, w / 2 + 4.06]) {
    box(x - 1.47, -1.36, -0.34, x + 1.47, 8.62, -0.09, joint)
    point(x, -0.06, 6.06, 1.26, 0.89, -0.05, metal, 0.14)
    for (let i = -2; i <= 2; i++) {
      point(x + i * 0.51, 7.23 - Math.abs(i) * 0.27, 7.88, 0.19, 0.26, -0.03, shadow, 0.09)
      panel(x + i * 0.49 - 0.21, 0.37, x + i * 0.49 + 0.21, 3.08, -0.016, pane, 9.375)
    }
    for (let i = 0; i < 7; i++) panel(x - 1.14, 3.32 + i * 0.23, x + 1.14, 3.4 + i * 0.23, -0.01, shadow)
    box(x - 1.47, 8.38, -0.33, x + 1.47, 8.62, 0.13, trim)
    for (const s of [-1, 1]) {
      const c = x + s * 1.36
      box(c - 0.11, 8.62, -0.35, c + 0.11, 48.56, 0.18, gray)
    }
    box(x - 0.12, 8.62, -0.31, x + 0.12, 42.13, 0.14, trim)
    for (let i = 0; i < 9; i++) {
      const y = 8.68 + 3.73 * i, h = y + (i === 5 ? 2.19 : 2.5)
      for (const s of [-1, 1]) {
        const c = x + s * 0.685
        panel(c - 0.445, y, c + 0.445, h, -0.246, pane, 9.375)
        panel(c - 0.56, y + 1.4, c + 0.56, y + 1.46, -0.207, metal)
        for (let j = -1; j <= 1; j++)
          point(c + 0.34 * j, h + 0.25, h + 0.81, 0.1, 0.14, -0.095, shadow, 0.05)
      }
      box(x - 1.25, h, -0.33, x + 1.25, y + 3.73, -0.12, joint)
      box(x - 1.25, y - 0.12, -0.21, x + 1.25, y, 0.02, trim)
    }
    // One wider, higher opening over each pair.
    box(x - 1.25, 42.25, -0.33, x + 1.25, fit.strip, -0.16, gray)
    point(x, 42.59, 46.13, 1.24, 0.99, -0.11, metal, 0.23)
    for (let i = -1; i <= 1; i++) {
      const c = x + i * 0.78
      panel(c - 0.35, 42.78, c + 0.35, 46.12, -0.07, pane, 9.375)
    }
    for (const y of [42.34, 43.76, 45.05]) box(x - 1.25, y, -0.19, x + 1.25, y + 0.1, 0.05, joint)
  }
}
