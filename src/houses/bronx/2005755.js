import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { dividedLight } from '../../kit/windows.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'

const brick = 0xab7166, joint = 0xc89785, shade = 0x734b43
const terra = 0x914939, ridge = 0xc17b63, dark = 0x502e2a
const cream = 0xead8bc, stone = 0xc9b499, metal = 0x383431, pane = 0x37404a
const pitch = 4.02

// Local roof outlines use positive depth measured into the site.
function mass({ face }, path, base, height, wall) {
  const at = (i, y) => [path[i][0], y, -path[i][1]]
  for (let i = 0; i < path.length; i++) {
    const j = (i + 1) % path.length
    face([at(i, base), at(j, base), at(j, height), at(i, height)], wall, 0, i % 2 ? 0.82 : 0.94)
  }
  const ids = earcut(path.flat())
  for (let i = 0; i < ids.length; i += 3)
    face(ids.slice(i, i + 3).map(k => at(k, height)), 0x776d65)
}

function roof(f, ring) {
  const [[a, b], [c, d]] = ring
  const u = (c - a) / Math.hypot(c - a, d - b), v = (d - b) / Math.hypot(c - a, d - b)
  const p = ring.map(([x, z]) => [
    ((x - a) * u + (z - b) * v) * TILE / 4096,
    ((x - a) * v - (z - b) * u) * TILE / 4096,
  ])
  const edge = (i, y) => [p[i][0] + (p[i][0] - p[i + 1][0]) * (y - p[i][1]) / (p[i][1] - p[i + 1][1]), y]
  const left = (depth) => [p[13][0] * depth / p[13][1], depth]
  // A continuous main block with two unequal lower returns. The first
  // sixty centimetres of the street wall belong to the arcade.
  const l = left(p[7][1]), r = edge(1, p[6][1])
  mass(f, [left(0.6), edge(1, 0.6), r, p[6], p[7], l], -1.32, 11.6, shade)
  mass(f, [p[6], r, ...p.slice(2, 6)], -1.32, 11.28, brick)
  mass(f, [l, ...p.slice(7)], -1.32, 9.74, brick)
  mass(f, [[7.5, 8.5], [12.1, 8.5], [12.1, 6.96], [18.4, 6.96], [18.4, 8.5],
    [22.5, 8.5], [22.5, 12.65], [17.1, 12.65], [17.1, 15.25], [6.8, 15.25], [6.8, 12.65], [7.5, 12.65]], 9.73, 15.14, 0x9a7161)
}

function arc(face, x, y, steps, visit) {
  for (let i = 0; i < steps; i++) {
    const at = (k, r, z) => [x + r * Math.cos(k * Math.PI / steps), y + r * Math.sin(k * Math.PI / steps), z]
    const strip = (r, s, z, d, color) => face([at(i, r, z), at(i, s, d), at(i + 1, s, d), at(i + 1, r, z)], color)
    visit(at, strip, i)
  }
}

const radius = 0.63, sill = 7.7, spring = 9.58, glass = -0.24

// One continuous section from the inset sash, round the hood and back to brick.
function surround(band) {
  band(0, glass, 0, 0.025, metal)
  band(0, 0.025, 0.065, 0.055, dark)
  band(0.065, 0.055, 0.265, 0.055, joint)
  band(0.265, 0.055, 0.335, 0.14, terra)
  band(0.335, 0.14, 0.43, 0, ridge)
}

function upperLight(f, x, rail) {
  const { box, face } = f
  const l = x - radius, r = x + radius
  dividedLight(f, l, sill, r, rail, glass, pane, {
    edges: false, trim: 0x736d63, bars: [{ columns: 4, z: glass + 0.025, half: 0.012 }],
  })
  panel(f, l, rail, r, spring, glass, pane, 9.375)
  box(l, rail - 0.045, glass - 0.01, r, rail + 0.045, glass + 0.085, metal)
  archHead(f, { x, spring, radius, segments: 16 }, ({ fan, band, spandrel }) => {
    fan(glass, pane, 9.375)
    surround(band)
    spandrel(10.8, brick)
  })
  for (const side of [-1, 1]) {
    const at = (offset, y, z) => [x + side * (radius + offset), y, z]
    surround((a, z, b, d, color) => {
      face([at(a, sill, z), at(b, sill, d), at(b, spring, d), at(a, spring, z)], color)
    })
    const foot = x + side * (radius + 0.165)
    box(foot - 0.1, sill, 0.025, foot + 0.1, sill + 0.17, 0.095, cream)
  }
  const crown = spring + radius
  const key = [[x - 0.075, crown + 0.02, 0.2], [x + 0.075, crown + 0.02, 0.2],
    [x + 0.14, crown + 0.53, 0.18], [x - 0.14, crown + 0.53, 0.18]]
  face(key, cream)
  for (let i = 0; i < 4; i++) {
    const a = key[i], b = key[(i + 1) % 4]
    face([a, b, [b[0], b[1], 0], [a[0], a[1], 0]], stone)
  }
}

function lowerLight(f, x, entry) {
  const { box, face } = f
  const z = -0.574, y = 3.84, r = 0.86, sill = entry ? 0.45 : 1.15
  panel(f, x - r, sill, x + r, y, z, entry ? 0x231e1e : pane, entry ? 0 : 9.375)
  arc(face, x, y, 16, (at, strip, i) => {
    face([[x, y, z], at(i, r, z), at(i + 1, r, z)], entry ? 0x463735 : pane, entry ? 0 : 9.375)
    strip(r - 0.04, r + 0.05, z + 0.02, z + 0.078, dark)
    strip(r + 0.05, r + 0.19, z + 0.078, z + 0.145, terra)
    strip(r + 0.19, r + 0.34, z + 0.145, z + 0.125, i % 2 ? ridge : brick)
    strip(r + 0.34, r + 0.39, z + 0.125, z + 0.06, joint)
  })
  for (const s of [-1, 1]) {
    const a = x + s * (r + 0.072)
    box(a - 0.103, sill, z - 0.035, a + 0.103, y, z + 0.137, entry ? stone : terra)
    panel(f, a - 0.034, sill, a + 0.034, y, z + 0.148, ridge)
  }
  if (entry) {
    for (const s of [-1, 1]) {
      const cx = x + s * 0.4
      box(cx - 0.39, sill, -0.6, cx + 0.39, 2.75, -0.49, 0x825e43)
      panel(f, cx - 0.27, 1.42, cx + 0.27, 2.59, -0.47, 0x191c20, 9.25)
      for (const a of [-0.12, 0.12]) panel(f, cx + a - 0.016, 1.42, cx + a + 0.016, 2.59, -0.45, metal)
      box(cx - 0.06, 1, -0.5, cx + 0.06, 1.29, -0.398, 0xccab61)
    }
    box(x - 0.86, 2.75, -0.62, x + 0.86, 2.86, -0.38, metal)
    box(x - 0.93, 3.49, -0.62, x + 0.93, 3.85, -0.35, cream)
    box(x - 0.03, 4.51, -0.61, x + 0.03, 4.58, -0.02, metal)
    box(x - 0.12, 4.08, -0.22, x + 0.12, 4.42, -0.01, 0xffdb9c, 9.25)
    for (const t of [-0.125, 0, 0.125]) box(x + t - 0.018, 4.04, -0.035, x + t + 0.018, 4.45, 0.012, metal)
    box(x - 0.155, 4.03, -0.23, x + 0.155, 4.08, 0.015, metal)
    box(x - 0.2, 4.42, -0.28, x + 0.2, 4.52, 0.03, metal)
    for (let i = 0; i < 3; i++) box(x - 1.19, -0.18, -0.65, x + 1.19, 0.45 - 0.15 * i, 0.15 + 0.3 * i, stone)
    return
  }
  box(x - r - 0.23, sill - 0.11, z - 0.027, x + r + 0.23, sill, z + 0.26, cream)
  panel(f, x - 0.019, sill, x + 0.019, y + r, z + 0.039, stone)
  for (const h of [2.46, 3.78]) panel(f, x - r, h - 0.032, x + r, h + 0.032, z + 0.05, stone)
}

function pier(f, x) {
  const { box, face } = f
  box(x - 0.33, -0.63, -0.53, x + 0.33, 0.51, 0.19, stone)
  box(x - 0.31, 0.51, -0.51, x + 0.31, 0.64, 0.16, cream)
  for (let i = 0; i < 12; i++) {
    const p = (k, y, r) => [x + r * Math.sin(k * Math.PI / 6), y, r * Math.cos(k * Math.PI / 6) - 0.16]
    face([p(i, 0.64, 0.258), p(i + 1, 0.64, 0.258), p(i + 1, 3.73, 0.22), p(i, 3.73, 0.22)], cream, 0, 0.87 + Math.cos(i * Math.PI / 6) * 0.13)
    face([p(i, 3.73, 0.22), p(i + 1, 3.73, 0.22), p(i + 1, 4.25, 0.394), p(i, 4.25, 0.394)], i % 2 ? terra : dark)
  }
  box(x - 0.385, 4.22, -0.54, x + 0.385, 4.38, 0.21, ridge)
  for (let i = 0; i < 24; i++) {
    const p = (j, r, z) => [x + r * Math.sin(j * Math.PI / 12), 6.81 + r * Math.cos(j * Math.PI / 12), z]
    face([[x, 6.81, 0.04], p(i, 0.235, 0.04), p(i + 1, 0.235, 0.04)], stone)
    face([p(i, 0.235, 0.04), p(i + 1, 0.235, 0.04), p(i + 1, 0.31, 0.11), p(i, 0.31, 0.11)], cream)
  }
}

function arcade(f, x) {
  const { face } = f
  const y = 4.38
  arc(face, x, y, 20, (at, strip, i) => {
    const crown = at(i, 1.78, 0), next = at(i + 1, 1.78, 0)
    face([crown, next, [next[0], 6.45, 0], [crown[0], 6.45, 0]], brick)
    strip(1.78, 1.78, -0.62, 0.05, dark)
    strip(1.77, 1.83, 0.05, 0.115, ridge)
    strip(1.83, 1.975, 0.115, 0.066, terra)
    strip(1.975, 2.042, 0.066, 0.15, ridge)
  })
  for (const s of [-1, 1]) {
    const a = x + s * 1.895
    panel(f, a - 0.115, y, a + 0.115, 6.45, 0, brick)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, face, length: w } = f
  roof(f, ring)
  const side = w / 2 - 3 * pitch - 1.78
  for (const x of [0, w - side]) {
    box(x, -1.32, -0.61, x + side, 4.38, 0, brick)
    box(x - 0.04, 4.21, -0.61, x + side + 0.04, 4.38, 0.21, terra)
    const a = x === 0 ? 0 : w - side + 0.23
    box(a, 4.38, -0.61, a + side - 0.23, 6.45, 0, brick)
  }
  box(0, 6.45, -0.61, w, 7.62, 0, brick)
  box(0, 10.8, -0.61, w, 12.65, 0, brick)
  for (const x of [0, w]) {
    face([[x, sill, 0], [x, sill, -0.61], [x, 10.8, -0.61], [x, 10.8, 0]], shade)
  }
  box(0, -1, -0.63, w, 0.45, -0.485, stone)
  for (let i = 0; i < 7; i++) {
    const x = w / 2 + (i - 3) * pitch
    arcade(f, x)
    lowerLight(f, x, i === 3)
    panel(f, i === 0 ? 0 : x - pitch + radius, sill, x - radius, 10.8, 0, brick)
    upperLight(f, x, i === 0 ? 8.4 : 8.86)
    if (i === 6) panel(f, x + radius, sill, w, 10.8, 0, brick)
    if (i < 6) pier(f, x + pitch / 2)
    if (!(i % 2)) box(x - 0.185, 7.31, -0.02, x + 0.185, 7.47, 0.28, stone)
  }
  box(-0.04, 7.49, -0.61, w + 0.04, 7.62, 0.19, dark)
  box(-0.09, 7.62, -0.62, w + 0.09, 7.7, 0.29, cream)
  box(-0.04, 11.84, -0.62, w + 0.04, 12.49, 0.18, terra)
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) {
    const x = w / 2 + s * (4.21 + i * 0.63)
    box(x - 0.068, 11.63, -0.02, x + 0.068, 12.5, 0.35, dark)
    for (const d of [-1, 1]) face([[x, 11.8, 0.36], [x + 0.08 * d, 11.98, 0.36], [x + 0.233 * d, 12.32, 0.47], [x + 0.07 * d, 12.24, 0.47]], ridge)
    box(x - 0.165, 12.36, 0.17, x + 0.165, 12.5, 0.51, terra)
  }
  box(-0.12, 12.49, -0.61, w + 0.12, 12.69, 0.55, terra)
  box(-0.13, 12.69, -0.66, w + 0.13, 12.76, 0.59, stone)
}
