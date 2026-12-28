import earcut from 'earcut'
import { rad, TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import earth from './unisphere.json' with { type: 'json' }

// 1 Central Park West. The shell shows through as the glass spandrels.
// Heights in the reading are above pavement; the viewer uses absolute y.
const pavement = -0.68,
  roof = 173.4 + pavement,
  lobby = 5.25,
  brass = 0xd3ac67,
  granite = 0x918880,
  mirror = 0xbac6cd
export const shells = { 170: { top: roof, color: 0x7791a2, kind: 0 } }

function pane({ face }, l, b, r, t, z, color, kind = 0) {
  face(
    [
      [l, b, z],
      [r, b, z],
      [r, t, z],
      [l, t, z],
    ],
    color,
    kind,
  )
}

// Project the two angled cheeks of each bay as continuous folds. The broad
// mirror between bays is quite distinct from the fine seams within a pane.
function curtain(f, bays) {
  const w = f.length / bays,
    levels = 43,
    pitch = (roof - lobby) / levels
  for (let i = 0; i < bays; i++) {
    const l = w * (i + 0.12),
      r = w * (i + 0.88)
    for (const [x, dx] of [
      [l, -0.16],
      [r, 0.16],
    ]) {
      f.face(
        [
          [x, lobby, 0.18],
          [x + dx, lobby, 0.02],
          [x + dx, roof, 0.02],
          [x, roof, 0.18],
        ],
        0x384557,
      )
      pane(f, x, lobby, x + dx * 0.38, roof, 0.19, 0xd9c298)
    }
    // Pane colours progress from reflected trees to open sky.
    for (let j = 0; j < levels; j++) {
      const y = lobby + j * pitch,
        tint = j < 3 ? 0x2d4249 : j < 12 ? 0x405670 : j < 27 ? 0x516981 : 0x627d97
      const lamp = j > 1 && (i * 19 + j * 7) % 23 === 0
      pane(f, l, y, r, y + 0.66 * pitch, 0.18, lamp ? 0xa79b80 : tint, lamp ? 9.25 : 9.375)
      // Close the ledge over the narrower gap back to the shell.
      if (j < 5) {
        const h = y + 0.66 * pitch
        f.face(
          [
            [l, h, 0],
            [r, h, 0],
            [r, h, 0.18],
            [l, h, 0.18],
          ],
          mirror,
        )
      }
    }
    for (const x of [l + 0.2 * (r - l), r - 0.2 * (r - l)])
      pane(f, x, lobby, x + 0.046, roof, 0.195, 0x465063)
    pane(f, w * i, lobby, l - 0.15, roof, 0.02, mirror)
    pane(f, r + 0.15, lobby, w * (i + 1), roof, 0.02, 0x675f57)
    pane(f, w * i, pavement, w * (i + 1), lobby, 0.03, 0x253033, 9.375)
    pane(f, w * i, pavement, w * i + 0.1, lobby, 0.08, brass)
  }
  pane(f, 0, roof - 0.21, f.length, roof, 0.22, brass)
}

function entrance(f, doors) {
  const w = f.length / doors,
    floor = pavement + 0.96
  for (let i = 0; i < doors; i++) {
    const c = (i + 0.5) * w
    f.box(c - w / 2, pavement, 0.09, c - w / 2 + 0.8, lobby, 0.51, 0x292c2d)
    for (const dx of [-1.22, 0, 1.22]) pane(f, c + dx, floor, c + dx + 0.07, 4.85, 0.13, brass)
    pane(f, c - w / 2, 2.88, c + w / 2, 2.98, 0.14, brass)
    for (let j = 0; j < 6; j++) {
      const h = floor - j * 0.16,
        d = 2.4 + 0.32 * j
      f.box(c - 2.3, pavement, j ? d - 0.32 : 0, c + 2.3, h, d, 0xb1a79b)
      pane(f, c - 2.3, h - 0.04, c + 2.3, h, d + 0.02, 0xe0d6c3)
    }
    for (const side of [-1, 1]) {
      const x = c + side * 1.76
      f.box(x, pavement, 3.9, x + 0.06, 0.44, 3.96, brass)
      f.face(
        [
          [x, 1.36, 2.2],
          [x, 0.43, 3.96],
          [x, 0.51, 3.96],
          [x, 1.44, 2.2],
        ],
        brass,
      )
    }
    f.box(c - w / 2, pavement, 0, c - 2.3, 1.26, 4, granite)
    f.box(c + 2.3, pavement, 0, c + w / 2, 1.26, 4, granite)
  }
  f.box(0, 4.79, 0, f.length, 5.7, 5.1, brass, 0.25)
  // Recessed gold light boxes, without the lettering on the street edge.
  const cell = f.length / (doors * 6)
  for (let i = 0; i < doors * 6; i++) {
    for (let j = 1; j <= 3; j++) {
      const x = i * cell,
        z = j * 1.24
      f.face(
        [
          [x, 4.75, z],
          [x + cell - 0.1, 4.75, z],
          [x + cell - 0.1, 4.75, z + 1.14],
          [x, 4.75, z + 1.14],
        ],
        0xffcb70,
        9,
      )
    }
  }
}

// Keep the existing coast outlines, but split long chords before they cut
// through the open ribs of this smaller globe. No relief plates or fountains.
function sculpture(m, x, z) {
  const { cos, sin } = Math,
    radius = 4.57,
    hub = pavement + 8.8,
    axis = 19 * rad,
    azimuth = 60 * rad
  const vertex = ([a, b, c], color = 0xd9e2e7) =>
    m.vertex(
      x + a,
      hub + b,
      z + c,
      color,
      b < -4.78 && Math.hypot(a, c) < 0.6 ? 0.83 + 0.31 * cos(8 * a) : 1 + b * 0.035 - a * 0.026,
      0.25,
    )
  function point(lon, lat, r) {
    const a = (lon + 99) * rad,
      b = lat * rad,
      u = r * cos(b) * sin(a),
      v = r * sin(b),
      w = r * cos(b) * cos(a),
      t = u * cos(axis) - v * sin(axis)
    return [
      t * cos(azimuth) + w * sin(azimuth),
      u * sin(axis) + v * cos(axis),
      w * cos(azimuth) - t * sin(azimuth),
    ]
  }
  function band(steps, pair, color) {
    let last
    for (let j = 0; j <= steps; j++) {
      const next = pair(j / steps).map((p) => vertex(p, color))
      if (last) m.quad(last[0], last[1], next[1], next[0])
      last = next
    }
  }
  for (let a = 0; a < 360; a += 15)
    band(16, (t) => [a, a + 1].map((lon) => point(lon, t * 176 - 88, radius)), 0x687983)
  for (let b = -75; b <= 75; b += 15)
    band(32, (t) => [b, b + 0.92].map((lat) => point(t * 360, lat, radius + 0.02)), 0x95a3ab)
  for (const [i, angle] of [24, 63, 142].entries()) {
    const q = angle * rad,
      r = radius + 0.84 + i * 0.085,
      roll = (i - 1) * 0.69
    function orbit(t, d, depth = 0) {
      const a = t * 2 * Math.PI,
        v = d * sin(a)
      const u = d * cos(a),
        h = v * cos(q) - depth * sin(q)
      return [u * cos(roll) - h * sin(roll), u * sin(roll) + h * cos(roll), v * sin(q) + depth * cos(q)]
    }
    band(48, (t) => [orbit(t, r), orbit(t, r + 0.1)], 0xe5ebef)
    band(48, (t) => [orbit(t, r), orbit(t, r, 0.07)], 0x727e83)
    for (let j = 0; j < 8; j++) {
      const brace = (d, offset) => vertex(orbit(j / 8, d, offset), 0x8b9da7)
      m.quad(brace(radius, 0), brace(r, 0), brace(r, 0.06), brace(radius, 0.06))
    }
  }
  band(14, (t) =>
    [-9, -3.84].map((y) => {
      const a = t * 2 * Math.PI
      return [0.56 * cos(a), y, 0.56 * sin(a)]
    }),
  )
  function plate(a, b, c) {
    const length = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
    const ab = length(a, b),
      bc = length(b, c),
      ca = length(c, a)
    if (Math.max(ab, bc, ca) < 1.74) {
      m.indices.push(vertex(a), vertex(b), vertex(c))
      return
    }
    if (bc > ab && bc >= ca) return plate(b, c, a)
    if (ca > ab) return plate(c, a, b)
    const mid = a.map((v, i) => v + b[i]),
      scale = (radius + 0.17) / Math.hypot(...mid)
    const p = mid.map((v) => v * scale)
    plate(a, p, c)
    plate(p, b, c)
  }
  for (const [name, coords] of Object.entries(earth.coasts)) {
    const at = (i) => point(coords[2 * i], coords[2 * i + 1], radius + 0.17)
    if (name === 'Antarctica') {
      const pole = point(0, -90, radius + 0.17)
      for (let j = 0; j < 36; j++) plate(at(j), at(j + 1), pole)
    } else {
      const ids = earcut(coords)
      for (let j = 0; j < ids.length; j += 3) plate(at(ids[j]), at(ids[j + 1]), at(ids[j + 2]))
    }
  }
}

export function globe(m, { r }) {
  // Group counts follow the closed exterior; short returns stay plain.
  const bays = [2, 4, 2, 1, 2, 0, 6, 0, 2, 6, 2, 0, 6, 0, 2, 1]
  for (const [i, n] of bays.entries()) {
    if (!n) continue
    const frame = rowFrame(m, r[i + 1], r[i])
    curtain(frame, n)
    if (i === 12) {
      entrance(frame, 3)
      frame.box(0, roof - 0.1, -22, frame.length, pavement + 177.8, -8, 0x657481)
    }
  }
  // OpenFreeMap artwork 72141779771, tile 4825/6156, point (38, 2894).
  sculpture(m, (4134 * TILE) / 4096, (-13490 * TILE) / 4096)
}
