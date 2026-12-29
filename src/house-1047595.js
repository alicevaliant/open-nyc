import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x765046, stone = 0xd3c4ae, pale = 0xe4d7c2, shadow = 0x553933
const metal = 0x373536, pane = 0x35465a, base = 0xc6b59f
const center = 11.848, pitch = 2.585, wing = 9.28

// The high return cluster falls away radially. The support below is inferred.
function cap({ face }, x, d, base, radius, apex, slope) {
  const rim = (i, y) => [x + radius * Math.cos(i * Math.PI / 9), y, -d + radius * Math.sin(i * Math.PI / 9)]
  const eave = apex - radius * slope
  for (let i = 0; i < 18; i++) {
    const a = rim(i, eave), b = rim(i + 1, eave)
    face([a, b, rim(i + 1, base), rim(i, base)], 0x776556, 0, 0.88 + 0.12 * Math.sin(i * Math.PI / 9))
    face([a, b, [x, apex, -d]], 0x767979, 5)
  }
}

function envelope(frame, ring) {
  const { face, length, box } = frame
  const [a, b] = ring, scale = (TILE / 4096) ** 2 / length
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const plan = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (z - a[1]) * u - (x - a[0]) * v])
  const top = plan.map(([x, z]) => [x, 43.83, z]), tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(j => top[j]), 0x827e78, 5)
  // Keep both open courts. The avenue wall is built around the lights below.
  for (let i = 1; i < top.length; i++) {
    const p = top[i], q = top[(i + 1) % top.length]
    face([p, q, [q[0], -0.7, q[2]], [p[0], -0.7, p[2]]], brick, 0, i % 2 ? 0.82 : 0.90)
  }
  box(9.46, 43.83, -15, 12.64, 49.84, -10.3, 0x918178)
  box(12.9, 43.83, -17.84, 18.47, 46.88, -15.04, 0x96877d)
  cap(frame, 12.65, 21.35, 43.83, 1.73, 53.07, 0.559)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function opening(f, x, y, h, tier, pair) {
  const { face, box } = f
  const half = pair ? 1.12 : tier === 13 ? 0.61 : 0.575
  const l = x - half, r = x + half, depth = -0.18
  for (const a of [l, r]) face([[a, y, 0], [a, h, 0], [a, h, depth], [a, y, depth]], shadow)
  face([[l, h, 0], [r, h, 0], [r, h, depth], [l, h, depth]], shadow)
  box(l - 0.115, y - 0.095, depth, r + 0.115, y, 0.135, stone)
  panel(f, l, y, r, h, depth, metal)
  panel(f, l + 0.08, y + 0.065, r - 0.08, h - 0.12, -0.165, pane, 9.375)
  const bar = y + (h - y) * (tier === 13 ? 0.34 : 0.48)
  panel(f, l, bar - 0.04, r, bar + 0.04, -0.13, metal)
  if (pair) box(x - 0.07, y, -0.16, x + 0.07, h, -0.055, metal)
  if (tier === 3) {
    for (const a of [l - 0.22, r]) box(a, y, -0.01, a + 0.22, h + 0.2, 0.11, stone)
    box(l, h, -0.02, r, h + 0.24, 0.1, stone)
    box(l - 0.31, h + 0.2, -0.01, r + 0.31, h + 0.34, 0.19, pale)
  } else if (tier === 13) box(l - 0.09, h, -0.04, r + 0.09, h + 0.12, 0.125, pale)
}

// Two small round heads under a single larger pale lunette at either end.
function attic(f, x) {
  const { face, box } = f
  function half(cx, cy, r, z, color, kind = 0) {
    const p = i => [cx + r * Math.cos(i * Math.PI / 12), cy + r * Math.sin(i * Math.PI / 12), z]
    for (let i = 0; i < 12; i++) face([[cx, cy, z], p(i), p(i + 1)], color, kind)
  }
  half(x, 42.84, 1.37, 0.045, shadow)
  half(x, 42.84, 1.28, 0.064, stone)
  for (const cx of [x - 0.56, x + 0.56]) {
    box(cx - 0.5, 41.64, 0, cx + 0.5, 42.84, 0.083, metal)
    half(cx, 42.84, 0.5, 0.085, metal)
    panel(f, cx - 0.4, 41.74, cx + 0.4, 42.84, 0.104, pane, 9.375)
    half(cx, 42.84, 0.4, 0.104, pane, 9.375)
    panel(f, cx - 0.4, 42.01, cx + 0.4, 42.09, 0.122, metal)
  }
}

function entry(f) {
  const { box, face } = f
  // A short iron balcony runs over the projecting canopy.
  const l = 10.33, r = 15.24
  box(l, 3.83, 0, r, 4.05, 0.84, stone)
  for (let i = 0; i <= 24; i++) {
    const x = l + i * (r - l) / 24
    box(x - 0.025, 4.05, 0.73, x + 0.025, 4.85, 0.79, metal)
  }
  for (const y of [4.14, 4.82]) box(l, y, 0.71, r, y + 0.06, 0.82, metal)
  box(10.62, 0.05, 0, 14.95, 3.46, 0.12, shadow)
  panel(f, 10.85, 0.13, 14.72, 3.24, 0.15, pane, 9.375)
  for (const x of [10.84, 11.65, 12.78, 13.91, 14.72]) box(x - 0.053, 0.12, 0.13, x + 0.053, 3.24, 0.21, metal)
  box(10.82, 2.39, 0.12, 14.75, 2.51, 0.22, metal)
  box(10.52, 0, 0, 15.14, 0.12, 0.72, stone)
  const a = 10.6, b = 15.04, z = 3.12
  face([[a, 3.74, 0], [b, 3.74, 0], [b, 3.25, z], [a, 3.25, z]], 0x8c9193)
  box(a, 2.94, z - 0.1, b, 3.26, z, metal)
  for (const x of [a, b]) {
    face([[x, 3.74, 0], [x, 3.25, z], [x, 2.94, z], [x, 3.34, 0]], metal)
    box(x - 0.042, 0, z - 0.2, x + 0.042, 3.15, z - 0.11, metal)
  }
}

function avenue(f) {
  const { face, box, length } = f
  const bays = [-wing, -2 * pitch, -pitch, 0, pitch, 2 * pitch, wing].map(s => center + s)
  const rows = [[0.28, 2.18], [3.52, 5.79], [7.05, 9.27]]
  for (let i = 0; i < 9; i++) rows.push([10.58 + i * 3.38, 12.69 + i * 3.38])
  rows[10] = [34.45, 36.54]
  rows.push([41.66, 43.24])
  let bottom = -0.7
  for (const [i, [y, h]] of rows.entries()) {
    const color = i < 2 ? base : brick
    panel(f, 0, bottom, length, y, 0, color)
    let last = 0
    for (const [j, x] of bays.entries()) {
      const pair = j === 0 || j === 6
      if ((i === 12 && pair) || (!i && (j === 3 || j === 4))) continue
      const half = pair ? 1.12 : i === 12 ? 0.61 : 0.575
      panel(f, last, y, x - half, h, 0, color)
      opening(f, x, y, h, i + 1, pair)
      last = x + half
    }
    panel(f, last, y, length, h, 0, color)
    bottom = h
  }
  panel(f, 0, bottom, length, 43.83, 0, brick)
  for (let i = 1; i < 16; i++) {
    const y = i * 0.42
    for (const [l, r] of [[0, 1.4], [3.73, 5.3], [18.38, 19.95], [22.3, length]]) {
      panel(f, l, y, r, y + 0.025, 0.013, 0x998a79)
    }
  }
  box(0, 6.35, 0, length, 6.76, 0.23, stone)
  box(0, 6.76, 0, length, 7.04, 0.39, pale)
  entry(f)
  // Lower cornice and the six pilasters embracing the top two full rows.
  for (const [y, h, z, color] of [[33.37, 33.55, 0.41, stone], [34.08, 34.23, 0.34, pale],
    [40.1, 40.46, 0.3, stone], [40.46, 41.37, 0.38, shadow], [41.37, 41.62, 0.58, brick]]) {
    box(0, y, -0.035, length, h, z, color)
  }
  for (let i = 0; i < 6; i++) {
    const x = center + (i - 2.5) * pitch
    box(x - 0.34, 34.23, 0, x + 0.34, 40.1, 0.17, stone)
    for (const y of [34.24, 39.86]) box(x - 0.44, y, 0, x + 0.44, y + 0.23, 0.23, pale)
    for (const dx of [-0.27, 0.27]) box(x + dx - 0.13, 33.09, 0, x + dx + 0.13, 33.37, 0.35, stone)
  }
  box(0, 43.83, -0.32, length, 45.51, 0, brick)
  box(0, 44.34, -0.06, length, 44.57, 0.12, stone)
  box(0, 45.51, -0.36, length, 45.63, 0.08, shadow)
  for (const x of [center - wing, center + wing]) {
    attic(f, x)
    box(x - 1.61, 33.56, 0, x + 1.61, 34.44, 0.52, stone)
    box(x - 1.75, 33.55, 0, x + 1.75, 33.76, 0.67, pale)
    for (const u of [x - 1.94, x + 1.94]) {
      box(u - 0.36, 43.96, -0.39, u + 0.36, 46.39, 0.225, stone)
      face([[u - 0.36, 46.39, 0.225], [u + 0.36, 46.39, 0.225], [u, 46.68, 0.225]], pale)
      panel(f, u - 0.22, 44.17, u + 0.22, 46.2, 0.245, pale)
    }
  }
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  envelope(frame, ring)
  avenue(frame)
}
