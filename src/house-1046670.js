import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Heights relative to the Park Avenue walk. The two setbacks are independent
// of the small conical return at the far north-west corner.
function decks({ face, length: w }, ring) {
  const [a, b] = ring
  const k = (TILE / 4096) ** 2 / w
  const u = (b[0] - a[0]) * k, v = (b[1] - a[1]) * k
  const plan = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u])
  function tier(points, low, high) {
    const p = (i, y) => [points[i][0], y, -points[i][1]]
    const indices = earcut(points.flat())
    for (let i = 0; i < indices.length; i += 3) {
      face(indices.slice(i, i + 3).map(j => p(j, high)), roof, 5)
    }
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      face([p(i, low), p(j, low), p(j, high), p(i, high)], brick, 0, i ? 0.77 : 1)
    }
  }
  tier(plan, -1.32, 47.29)
  tier([[1.55, 3.24], [15.9, 3.24], [15.9, 19.2], [10.98, 19.2], [10.98, 20.98],
    [4.26, 20.98], [4.26, 9], [1.55, 9]], 47.29, 50.71)
  tier([[5.2, 11.55], [15.6, 11.55], [15.6, 18.26], [10.84, 18.26],
    [10.84, 20.84], [5.2, 20.84]], 50.71, 53.98)

  const rim = (i, y) => [14.15 + 1.7 * Math.cos(i * Math.PI / 8), y, -21.48 + 1.7 * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    const light = 0.81 + 0.17 * Math.sin(i * Math.PI / 8)
    face([rim(i, 47.29), rim(i + 1, 47.29), rim(i + 1, 60.03), rim(i, 60.03)], 0x776559, 0, light)
    face([rim(i, 60.03), rim(i + 1, 60.03), [14.15, 61.17, -21.48]], 0x706960, 5, light)
  }
}

const brick = 0xd1b58d, roof = 0x7a7371, pale = 0xe5d3b9, reveal = 0x84644e
const sash = 0x302c2e, glass = 0x576878, gold = 0xbd854d
const centers = [1.74, 3.52, 5.61, 7.19, 8.8, 10.87, 12.5, 14.16]
const levels = [4.46, 7.29, 10.19, 13.17, 16.15, 19.17, 22.18, 25.43, 28.6, 31.71, 34.76, 37.92, 41.02, 44.17]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function opening(f, l, y, r, h, depth) {
  const { face } = f
  for (const t of [l, r]) {
    face([[t, y, 0.13], [t, y, depth], [t, h, depth], [t, h, 0.13]], reveal, 0, t === l ? 0.84 : 0.72)
  }
  for (const t of [y, h]) {
    face([[l, t, depth], [r, t, depth], [r, t, 0.13], [l, t, 0.13]], t === y ? pale : reveal)
  }
  panel(f, l, y, r, h, 0.13, sash)
  const mid = (y + h) / 2
  panel(f, l + 0.06, y + 0.07, r - 0.06, mid - 0.036, 0.155, glass, 9.375)
  panel(f, l + 0.06, mid + 0.036, r - 0.06, h - 0.07, 0.155, glass, 9.375)
}

function avenue(f) {
  const { length: w, box } = f
  let last = 3.3
  for (const [i, c] of levels.entries()) {
    const y = c - 0.99, h = c + 0.99
    panel(f, 0, last, w, y, 0.30, brick)
    let left = 0
    for (const x of centers) {
      const l = x - 0.49, r = x + 0.49
      panel(f, left, y, l, h, 0.30, brick)
      opening(f, l, y, r, h, 0.30)
      box(l - 0.03, y - 0.09, 0.22, r + 0.03, y, 0.42, pale)
      if (i) {
        // Horizontally split shadows between the paired stacks of header bricks.
        for (let k = 1; k <= 3; k++) {
          const a = last + (y - last) * k / 4
          for (const left of [l, x + 0.08]) {
            panel(f, left, a - 0.07, left + 0.41, a + 0.035, 0.328, reveal)
          }
        }
      }
      left = r
    }
    panel(f, left, y, w, h, 0.30, brick)
    last = h
  }
  panel(f, 0, last, w, 47.29, 0.30, brick)
  box(0, 47.14, -0.15, w, 47.31, 0.4, pale)
  for (const x of [2.63, 6.4, 8, 11.69, 13.33]) {
    for (const dx of [-0.09, 0.09]) box(x + dx - 0.04, 3.36, 0.29, x + dx + 0.04, 46.45, 0.36, 0xc19b70)
  }
  for (const x of [0.63, 4.58, 9.84, 15.33]) {
    box(x - 0.45, 3.34, 0.26, x + 0.45, 14.77, 0.37, 0xc8a77d)
    for (const dx of [-0.33, -0.11, 0.11, 0.33]) {
      box(x + dx - 0.06, 3.34, 0.35, x + dx + 0.06, 14.77, 0.43, brick)
    }
    box(x - 0.49, 14.77, 0.27, x + 0.49, 14.98, 0.47, pale)
    // Abstract the four warm pointed reliefs above the fluting.
    for (const dx of [-0.26, 0, 0.26]) {
      const y = dx ? 16.19 : 16.88
      box(x + dx - 0.085, 15.14, 0.29, x + dx + 0.085, y, 0.39, gold)
      f.face([[x + dx - 0.12, y, 0.39], [x + dx + 0.12, y, 0.39], [x + dx, y + 0.3, 0.39]], gold)
    }
    box(x - 0.36, 45.39, 0.27, x + 0.36, 47.48, 0.47, 0xdabf98)
  }
}

function entrance(f) {
  const { length: w, face, box } = f
  let left = 0
  for (const [l, r] of [[2.48, 3.72], [5.2, 6.3], [7.2, 10.18], [12.58, 13.56]]) {
    box(left, -1.32, 0.01, l, 3.32, 0.39, pale)
    for (let y = 0.5; y < 3; y += 0.5) panel(f, left, y, l, y + 0.025, 0.41, reveal)
    const entry = l === 7.2, sill = entry ? 0 : 0.46
    box(l, -1.32, 0.01, r, sill, 0.39, pale)
    box(l, 2.48, 0.01, r, 3.32, 0.39, pale)
    opening(f, l, sill, r, 2.48, 0.39)
    if (entry) {
      for (const x of [7.75, 8.69, 9.63]) box(x - 0.04, 0, 0.15, x + 0.04, 2.48, 0.21, 0x664531)
    }
    left = r
  }
  box(left, -1.32, 0.01, w, 3.32, 0.39, pale)
  box(0, 3.01, 0.22, w, 3.3, 0.54, pale)
  box(0, 2.95, 0.25, w, 3.01, 0.47, reveal)
  const green = 0x144137
  const arc = (i, z) => [8.69 - 1.4 * Math.cos(i * Math.PI / 12), 2.31 + 0.47 * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < 12; i++) {
    face([arc(i, 0.39), arc(i + 1, 0.39), arc(i + 1, 3.8), arc(i, 3.8)], green, 0, 0.78 + 0.35 * Math.sin(i * Math.PI / 12))
    face([arc(i, 3.8), arc(i + 1, 3.8), [8.69, 2.23, 3.8]], green)
  }
  box(7.29, 2.19, 3.72, 10.09, 2.32, 3.81, green)
  for (const x of [7.29, 10.09]) {
    box(x - 0.04, 2.19, 0.39, x + 0.04, 2.32, 3.8, green)
    box(x - 0.035, -0.35, 3.55, x + 0.035, 2.31, 3.62, sash)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  decks(f, ring)
  avenue(f)
  entrance(f)
}
