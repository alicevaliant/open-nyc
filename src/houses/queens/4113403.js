import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'

// Bowne House. The nearly level ridge and eave run slightly askew to the map edge.
const shake = 0xc39e84, joint = 0x8d6b56, edge = 0x423633, dark = 0x2c292b
const glass = 0x43545a, sash = 0xf8eed6, zinc = 0x514f4e, stone = 0x7a7166

// Alternating edges of the wide shakes. The wall plane shows through at the laps.
function laps(f, ceiling, openings) {
  const shades = [0xc8a78c, shake, 0xc5a28e, 0xcba992, 0xc8a48e]
  for (let i = 0; ; i++) {
    const y = 0.13 + i * 0.257, h = y + 0.238
    const [l, r] = ceiling(h)
    if (l >= r) break
    const cuts = openings.filter(o => o.y < h && o.t > y)
    const z = v => 0.025 - 0.016 * (v - y) / (h - y)
    function board(a, b, s, t, color) {
      if (b - a < 0.006 || t - s < 0.004) return
      f.face([[a, s, z(s)], [b, s, z(s)], [b, t, z(t)], [a, t, z(t)]], color)
    }
    for (let x = l, j = i * 11; x < r; j++) {
      const end = Math.min(r, x + 0.19 + ((j * 7) % 11) * 0.011)
      const b = end - 0.006, color = shades[(i + j * 3) % shades.length]
      // Even the narrowest pier is wider than a shake.
      const cut = cuts.find(o => o.l < b && o.r > x)
      if (!cut) board(x, b, y, h, color)
      else {
        board(x, cut.l, y, h, color)
        board(cut.r, b, y, h, color)
        const left = Math.max(x, cut.l), right = Math.min(b, cut.r)
        board(left, right, y, cut.y, color)
        board(left, right, cut.t, h, color)
      }
      x = end
    }
  }
}

// The two elevations and the dormer fronts have real openings, including
// through the dark backing visible at the joints between shakes.
function elevation(f, outline, bays, ceiling) {
  const points = [...outline], holes = []
  const openings = bays.map(([x, y, t, width, pair]) => {
    const l = x - width / 2, r = x + width / 2
    holes.push(points.length)
    points.push([l, y], [l, t], [r, t], [r, y])
    windowBay(f, l, y, r, t, pair)
    return { l, y, r, t }
  })
  const tris = earcut(points.flat(), holes)
  for (let i = 0; i < tris.length; i += 3) {
    f.face(tris.slice(i, i + 3).map(j => [...points[j], 0]), ceiling ? joint : shake)
  }
  if (ceiling) laps(f, ceiling, openings)
}

function windowBay(f, l, y, r, t, pair) {
  const a = l + 0.062, b = r - 0.062, s = y + 0.026, h = t - 0.069
  sashFrame(f, l, y, r, t, { stiles: [0.062, -0.084, 0.056, dark] })
  f.box(l - 0.043, y - 0.046, -0.085, r + 0.043, s, 0.132, edge)
  f.box(l - 0.02, h, -0.085, r + 0.02, t + 0.021, 0.101, edge)

  function light(left, bottom, right, top, z, columns, foot) {
    panel(f, left, bottom, right, top, z - 0.009, sash)
    dividedLight(f, left + 0.036, bottom + foot, right - 0.036, top - 0.034, z, glass, {
      trim: sash, edges: false, bars: [
        { columns, z: z + 0.01, half: 0.011 },
        { rows: 2, z: z + 0.014, half: 0.011 },
      ],
    })
  }
  if (pair) {
    // Dormers: two four-light leaves, not the stacked sixes below.
    const x = (a + b) / 2
    light(a, s, x, h, -0.026, 2, 0.064)
    light(x, s, b, h, -0.026, 2, 0.064)
    f.box(x - 0.036, s, -0.034, x + 0.036, h, 0.012, sash)
  } else if (r - l < 0.7) {
    light(a, s, b, h, -0.047, 2, 0.047)
  } else {
    // Upper sash stands proud of the lower one at the meeting rail.
    const mid = (s + h) / 2
    light(a, s, b, mid, -0.065, 3, 0.092)
    light(a, mid, b, h, -0.022, 3, 0.025)
    f.box(a, mid - 0.024, -0.075, b, mid + 0.025, 0.006, sash)
  }
}

function porch(f) {
  const { box } = f
  box(5.12, 0.28, 0, 6.31, 2.69, 0.084, dark)
  for (const y of [0.47, 1.55]) {
    box(5.22, y, 0.08, 6.21, y + 0.94, 0.103, edge)
    panel(f, 5.29, y + 0.07, 6.14, y + 0.86, 0.114, dark)
  }
  box(6.1, 1.32, 0.09, 6.19, 1.42, 0.18, 0xbd9154)
  box(4.33, 0.05, 0.05, 7.1, 0.29, 2.03, stone)
  box(4.33, -1.11, -0.02, 7.1, 0.05, 2.32, 0x645b52)
  for (const x of [4.6, 6.83]) {
    box(x - 0.122, 0.26, 1.46, x + 0.122, 2.73, 1.704, edge)
    for (const y of [0.29, 2.54]) box(x - 0.163, y, 1.42, x + 0.163, y + 0.13, 1.744, edge)
  }
  box(4.33, 2.67, -0.03, 7.1, 2.92, 1.92, dark)
  box(4.24, 2.91, -0.03, 7.19, 2.98, 2.01, zinc)
  box(4.17, 2.98, -0.03, 7.26, 3.04, 2.08, dark)
  // Small hipped cap above the deep square portico.
  const a = [4.17, 3.04, 0], b = [4.17, 3.04, 2.08], c = [7.26, 3.04, 2.08]
  const p = [5.71, 3.37, 0], q = [5.71, 3.37, 0.56]
  f.face([a, b, q, p], zinc)
  f.face([b, c, q], 0x696560)
  f.face([c, [7.26, 3.04, 0], p, q], 0x433f3c)
  box(4.58, 1.15, 0.03, 5.03, 1.88, 0.136, edge)
  box(4.53, 1.12, 0.12, 5.08, 1.31, 0.285, 0xd6be90)
}

function dormer(f, x) {
  const a = x - 0.6, b = x + 0.6
  // The shallow shed meets the main roof at D=3.0.
  const head = d => 5.03 + 0.75 * d
  for (const u of [a, b]) {
    f.face([[u, 3.66, 0], [u, head(0.17), 0], [u, head(3), -2.83], [u, 6.91, -2.83]], shake)
  }
  elevation(f, [[a, 3.67], [b, 3.67], [b, head(0.17)], [a, head(0.17)]], [[x, 3.8, 5, 1.1, true]])
  f.box(a - 0.085, 5.02, 0, b + 0.085, 5.1, 0.135, dark)
  for (let i = 0; i < 18; i++) {
    const d = 0.035 + i * 0.165, t = d + 0.165
    f.face([[a - 0.09, head(d), 0.17 - d], [b + 0.09, head(d), 0.17 - d], [b + 0.09, head(t), 0.17 - t], [a - 0.09, head(t), 0.17 - t]], i % 2 ? zinc : 0x595754)
  }
}

function pitched(f, x, end, profile, tint, west, east, fitted = false) {
  const { face } = f
  const wall = (u, v, y, h, side) => {
    face([[side, -1.12, -u], [side, -1.12, -v], [side, h, -v], [side, y, -u]], side === x ? west : east)
  }
  for (let i = 1; i < profile.length; i++) {
    const [u, y] = profile[i - 1], [v, h] = profile[i]
    if (!fitted) wall(u, v, y, h, x)
    wall(u, v, y, h, end)
    const n = Math.ceil(Math.hypot(v - u, h - y) / 0.18)
    const at = (s, k, drop) => [s, y + (h - y) * k / n - drop, -u - (v - u) * k / n]
    for (let j = 0; j < n; j++) {
      const l = x - 0.087, r = end + 0.087
      face([at(l, j, 0), at(r, j, 0), at(r, j + 1, 0), at(l, j + 1, 0)], j % 3 === 1 ? 0x655f5c : tint)
      face([at(l, j, -0.004), at(r, j, -0.004), at(r, j + 0.14, -0.004), at(l, j + 0.14, -0.004)], 0x45413d)
    }
    for (const s of [x - 0.087, end + 0.087]) {
      face([at(s, 0, 0), at(s, n, 0), at(s, n, 0.106), at(s, 0, 0.106)], edge)
    }
  }
  for (const [d, h] of [profile[0], profile.at(-1)]) {
    if (!fitted || d !== profile[0][0]) panel(f, x, -1.12, end, h, -d, west)
    f.box(x - 0.095, h - 0.15, -d - 0.09, end + 0.095, h, -d + 0.09, dark)
  }
}

function chimney(f, x, d, width, base, height) {
  const l = x - width / 2, r = x + width / 2
  f.box(l, base, -d - 0.52, r, height, -d + 0.52, 0x95594b)
  for (let y = height - 0.12; y > base; y -= 0.11) {
    panel(f, l, y, r, y + 0.012, -d + 0.531, 0xc6a188)
    f.face([[l - 0.01, y, -d - 0.52], [l - 0.01, y, -d + 0.52], [l - 0.01, y + 0.012, -d + 0.52], [l - 0.01, y + 0.012, -d - 0.52]], 0xbc9b86)
  }
  f.box(l - 0.059, height - 0.14, -d - 0.58, r + 0.059, height, -d + 0.58, 0x814739)
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, grade = -0.9
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const u = dx + 0.028 * dz, v = dz - 0.028 * dx, span = Math.hypot(u, v)
  // Each subframe has its own origin in metres measured back from the eave.
  const frame = (d, west = false) => {
    const scale = d * 4096 / (span * TILE)
    const x = a[0] + v * scale, z = a[1] - u * scale
    return rowFrame(batch, [x, z], west ? [x + v, z - u] : [x + u, z + v], grade)
  }
  const roof = frame(0), front = frame(0.17)
  const profile = [[0.17, 3.66], [3.58, 8.02], [10.63, 5.34]]
  pitched(roof, 0, 15.87, profile, 0x5d5957, joint, shake, true)
  roof.box(-0.01, -1.13, -10.64, 15.88, 0.127, -0.156, stone)
  elevation(front, [[0, -1.12], [15.87, -1.12], [15.87, 3.66], [0, 3.66]], [
    [1.33, 0.73, 2.6, 0.98], [3.46, 0.73, 2.6, 0.98], [8.35, 0.73, 2.53, 0.98],
    [11.28, 0.73, 2.42, 0.98], [14, 0.73, 2.41, 0.98],
  ], h => [0, h < 3.51 ? 15.87 : 0])
  porch(front)
  for (const x of [2.68, 6.83, 11.27]) dormer(front, x)
  for (const x of [0.15, 15.72]) {
    front.box(x - 0.044, 0, 0.045, x + 0.044, 3.52, 0.145, dark)
    const q = x < 1 ? 0.44 : 15.43
    front.box(q - 0.065, 2.93, 0.026, q + 0.065, 3.06, 0.178, 0xffd383, 9.25)
  }
  // West frame: horizontal coordinates run front to back; mirror the relief.
  const side = frame(0, true)
  const west = {
    face: (points, ...args) => side.face(points.map(([x, y, z]) => [x, y, -z]), ...args),
    box: (l, y, z, r, h, t, ...args) => side.box(l, y, -t, r, h, -z, ...args),
  }
  elevation(west, [[0.17, -1.12], ...profile, [10.63, -1.12]], [
    [3.65, 0.64, 2.54, 1.11], [8.73, 0.64, 2.16, 1.11],
    [3.5, 3.21, 5.06, 1.12], [6.9, 3.21, 5.06, 1.12], [9.25, 3.21, 5.06, 1.12],
    [3.56, 6.15, 6.98, 0.58],
  ], h => [Math.max(0.17, (h - 3.44) / 1.28), Math.min(10.63, (9.38 - h) / 0.38)])
  west.box(1.22, 1.35, 0.016, 2.3, 2.15, 0.087, 0x393332)
  chimney(roof, 6.34, 4.14, 1.21, 7.13, 9.64)
  roof.box(5.63, 7.68, -4.73, 7.05, 8.05, -3.52, 0xa6a8a5)

  const wing = rowFrame(batch, a, b, grade)
  pitched(wing, 15.5, 22.4, [[1.29, 2.71], [6.58, 6.48], [11, 3.67]], zinc, shake, shake)
  chimney(wing, 22.05, 5.35, 0.85, 4.8, 7.59)
  wing.box(22.35, -1.1, -8.33, 26.35, 2, -1.74, shake)
  for (const d of [1.74, 8.33]) {
    wing.face([[22.35, 2, -d], [26.35, 2, -d], [26.35, 2.02, -d], [22.35, 3.47, -d]], shake)
  }
  wing.face([[22.35, 3.47, -1.74], [26.35, 2.02, -1.74], [26.35, 2.02, -8.33], [22.35, 3.47, -8.33]], zinc)
}
