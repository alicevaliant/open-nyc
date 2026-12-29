import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Williamsbridge Reservoir Keeper’s House. Local x follows Reservoir Oval,
// z projects toward the park and y starts at pavement. Each wall faces out.
const mortar = 0x867c6c, blocks = [0xaea596, 0xb1aa9b, 0xbfb8aa, 0xb2a99f, 0xb6af9f, 0xb6aea0]
const trim = 0xe1d8c6, stone = 0xd4cbb9, shadow = 0x554c44, wood = 0xa7896f
const putty = 0xc9b698, coal = 0x383636, red = 0x984f39, slate = 0x696a71, copper = 0x779485

function pane({ face }, a, y, b, h, z, color, kind = 0, light = 1) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind, light)
}

// Cut the joints at jambs, keeping bed heights aligned across openings.
function ashlar(f, a, y, b, h) {
  pane(f, a, y, b, h, -0.014, mortar)
  for (let i = Math.floor(y / 0.283); i * 0.283 < h; i++) {
    const lo = Math.max(y, i * 0.283 + 0.009), hi = Math.min(h, (i + 1) * 0.283 - 0.007)
    if (hi - lo < 0.012) continue
    let x = -0.38 * (i % 2)
    for (let j = 0; x < b; j++) {
      const k = i * 11 + j * 19 + (i * j) % 7
      const r = x + 0.57 + (k % 8) * 0.079
      const left = Math.max(a, x), right = Math.min(b, r - 0.014)
      if (right - left > 0.025) pane(f, left, lo, right, hi, -0.006 + (k % 5) * 0.003, blocks[k % 6])
      x = r
    }
  }
}

function opening(f, x, y, h, door = false) {
  const { face, box } = f
  const width = door ? 0.591 : 0.473, a = x - width, b = x + width
  for (const s of [-1, 1]) {
    const u = x + s * width
    face([[u, y, -0.18], [u, y, 0.039], [u, h, 0.039], [u, h, -0.18]], stone, 0, 0.63)
    box(u - (s < 0 ? 0.159 : 0), y, -0.029, u + (s > 0 ? 0.159 : 0), h, 0.046, stone)
  }
  box(a - 0.236, h, -0.187, b + 0.236, h + 0.206, 0.078, trim)
  box(a - 0.196, y - 0.097, -0.192, b + 0.196, y, 0.128, trim)
  pane(f, a, y, b, h, -0.176, shadow)
  const low = y + (door ? 0.271 : 0.071), high = h - 0.067
  pane(f, a + 0.058, low, b - 0.058, high, -0.151, 0x38434f, door || y > 4 ? 9.375 : 9.25)
  const mid = (high + low) / 2
  pane(f, x - (door ? 0.043 : 0.012), low, x + (door ? 0.043 : 0.012), high, -0.12, wood)
  if (door) {
    pane(f, a, y, b, low, -0.12, 0x86533b)
    pane(f, a, high - 0.37, b, high - 0.294, -0.112, wood)
  } else {
    box(a, mid - 0.036, -0.148, b, mid + 0.036, -0.094, coal)
    if (y < 4) {
      for (let j = 0; j < 13; j++) {
        const u = high - (j + 1) * 0.051
        pane(f, a + 0.063, u, b - 0.063, u + 0.051, -0.109, j % 2 ? 0xaf9176 : 0xb5997e)
      }
    }
  }
}

function course(f, y, h, sill, head, centers, door = false) {
  if (sill > y) ashlar(f, 0, y, f.length, sill)
  let left = 0
  for (const x of centers) {
    const r = door ? 0.591 : 0.473
    ashlar(f, left, sill, x - r, head)
    opening(f, x, sill, head, door)
    left = x + r
  }
  ashlar(f, left, sill, f.length, head)
  ashlar(f, 0, head, f.length, h)
}

function wall(f, lower, upper = lower, doors = false) {
  const { box, length } = f
  box(0, -1.42, -0.29, length, 0.276, -0.012, 0x96816c)
  box(0, 0.265, -0.23, length, 0.937, 0.048, stone)
  course(f, 0.936, 4.172, doors ? 0.986 : 1.973, doors ? 3.446 : 3.634, lower, doors)
  course(f, 4.172, 7.08, 4.91, 6.564, upper)
  box(-0.03, 7.047, -0.252, length + 0.03, 7.281, 0.071, trim)
  box(0, 7.276, -0.27, length, 7.568, 0.01, blocks[1])
}

function gable(f, x, span) {
  const { face, box } = f
  const peak = 11.259, base = 7.53, sill = 8.016, spring = 8.931, radius = 0.305
  const edge = (y) => ((peak - y) * span) / (peak - base)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const a = base + i * 0.281, b = Math.min(a + 0.281, peak)
      const u = x + sign * edge(a), v = x + sign * edge(b)
      const end = x + sign * (i >= 1 && i < 7 ? radius : 0)
      const points = [[end, a, 0], [u, a, 0], [v, b, 0]]
      if (b !== peak) points.push([end, b, 0])
      face(points, blocks[(i * 5 + (sign + 1)) % 6])
    }
    const jamb = x + sign * 0.391
    box(jamb - 0.096, sill, -0.087, jamb + 0.096, spring, 0.075, stone)
    const at = (t, y, z) => [x + sign * t, peak - (t * (peak - base)) / span - y, z]
    for (const [a, b, z, tint] of [[0, 0.21, 0.35, coal], [0.21, 0.293, 0.31, shadow], [0.293, 0.361, 0.256, coal]]) {
      face([at(0, a, z), at(span, a, z), at(span, b, z), at(0, b, z)], tint)
      face([at(0, b, z), at(span, b, z), at(span, b, -0.03), at(0, b, -0.03)], tint, 0, 0.71)
    }
    box(x + sign * span - 0.282, 7.31, -0.124, x + sign * span + 0.282, 7.538, 0.388, coal)
  }
  pane(f, x - 0.367, 7.781, x + 0.367, sill, -0.07, stone)
  pane(f, x - 0.367, spring, x + 0.367, 9.518, -0.09, stone)
  const arc = (i, r, z) => [x + r * Math.cos(i * Math.PI / 14), spring + r * Math.sin(i * Math.PI / 14), z]
  const glass = 0x3d4754
  pane(f, x - radius, sill, x + radius, spring, -0.061, glass, 9.375)
  for (let i = 0; i < 14; i++) {
    face([[x, spring, -0.061], arc(i, radius, -0.061), arc(i + 1, radius, -0.061)], glass, 9.375)
    face([arc(i, radius, -0.062), arc(i, radius, 0.076), arc(i + 1, radius, 0.076), arc(i + 1, radius, -0.062)], shadow)
    face([arc(i, radius, 0.076), arc(i, 0.49, 0.076), arc(i + 1, 0.49, 0.076), arc(i + 1, radius, 0.076)], i % 2 ? trim : stone)
  }
  pane(f, x - 0.016, sill, x + 0.016, spring, -0.028, putty)
  pane(f, x - radius, spring - 0.026, x + radius, spring + 0.016, -0.026, putty)
  box(x - 0.561, sill - 0.108, -0.139, x + 0.561, sill, 0.135, trim)
  box(x - 0.078, 11.159, 0.134, x + 0.078, 11.52, 0.267, red)
}

function roof(f) {
  const { face, box } = f
  // The left and rear planes meet in a hip. The other pair meet
  // above the porch in a valley, not a second full-width roof.
  const nose = [3.69, 11.26, 0.26], joint = [3.94, 11.21, -6.068], end = [14.77, 11.21, -5.914]
  const a = [-0.18, 7.516, 0.26], b = [7.545, 7.516, 0.26], c = [7.612, 7.516, -2.008]
  const d = [14.77, 7.516, -1.992], e = [14.77, 7.516, -9.852], g = [0.122, 7.516, -10.107]
  // Horizontal laps share vertices along each valley. Two rails stand
  // above the eaves on the main slopes in the winter side views.
  function pitch(left, right, topLeft, topRight) {
    const along = (p, q, t) => p.map((n, i) => n + (q[i] - n) * t)
    const l = (i) => along(left, topLeft, i / 25)
    const r = (i) => along(right, topRight, i / 25)
    for (let i = 0; i < 25; i++) {
      face([l(i), r(i), r(i + 1), l(i + 1)], slate, 6, 1.02 - (i % 3) * 0.049)
    }
    for (const i of [0.92, 1.42]) {
      const at = (t, h) => {
        const [x, y, z] = along(l(i), r(i), t)
        return [x, y + h, z]
      }
      face([at(0.04, 0.075), at(0.96, 0.075), at(0.96, 0.104), at(0.04, 0.104)], copper)
      for (let j = 1; j < 14; j++) {
        const t = j / 14
        face([at(t, 0), at(t + 0.005, 0), at(t + 0.005, 0.156), at(t, 0.156)], coal)
      }
    }
  }
  pitch(a, g, nose, joint)
  pitch(b, c, nose, joint)
  pitch(c, d, joint, end)
  pitch(g, e, joint, end)
  for (const [u, v, tint] of [[joint, c, copper], [nose, joint, red], [joint, end, red]]) {
    const [x, y, z] = u, [i, j, k] = v
    const dx = (i - x) / 98, dz = (k - z) / 98
    const tile = (u, offset) => [x + (i - x) * u - dz * offset, y + (j - y) * u + (tint === red ? 0.078 - Math.abs(offset) * 0.183 : 0.018 + Math.abs(offset) * 0.079), z + (k - z) * u + dx * offset]
    for (const side of [-1, 1]) face([tile(0, 0), tile(0, side), tile(1, side), tile(1, 0)], tint)
  }
  for (const [u, v] of [[a, g], [b, c], [c, d], [e, g]]) {
    const low = ([x, y, z], h) => [x, y - h, z]
    face([u, v, low(v, 0.094), low(u, 0.094)], copper)
    face([low(u, 0.094), low(v, 0.094), low(v, 0.193), low(u, 0.193)], coal)
  }
  box(11.217, 10.278, -6.41, 12.237, 12.608, -5.348, 0x784e40)
  for (let i = 0; i < 17; i++) {
    const y = 11.074 + i * 0.09
    pane(f, 11.215, y, 12.238, y + 0.018, -5.342, 0x896555)
  }
  box(11.156, 12.437, -6.469, 12.298, 12.668, -5.291, red)
}

function porch(f) {
  const { box, face } = f
  const left = 7.28, right = 14.464
  const a = [left, 3.694, 0.231], b = [right, 3.694, 0.231]
  const c = [right, 3.694, -2.158], h = [12.676, 4.526, -2.158], g = [left, 4.526, -2.158]
  face([a, b, h, g], coal, 5)
  face([b, c, h], slate, 5)
  face([a, b, c, [left, 3.694, -2.158]], shadow)
  box(left, 3.562, 0.065, right, 3.706, 0.203, coal)
  box(right - 0.132, 3.562, -2.15, right, 3.706, 0.162, coal)
  box(left, 3.471, -0.063, right, 3.579, 0.147, wood)
  box(left, 3.178, -0.032, right, 3.221, 0.123, wood)
  for (let i = 0; i < 46; i++) {
    const x = left + 0.078 + i * 0.153
    box(x - 0.014, 3.216, 0.053, x + 0.014, 3.483, 0.102, putty)
  }
  box(left, 0.747, -2.319, right, 0.985, 0.21, wood)
  for (const x of [7.42, 8.812, 10.58, 12.334, 14.219]) {
    box(x - 0.054, 1.98, -0.044, x + 0.054, 3.42, 0.069, putty)
    box(x - 0.091, 0.975, -0.08, x + 0.091, 2.022, 0.096, wood)
    box(x - 0.087, 3.14, -0.074, x + 0.087, 3.5, 0.114, wood)
  }
  box(8.812, 1.911, -0.002, right - 0.216, 1.979, 0.094, putty)
  box(14.182, 1.911, -2.248, 14.282, 1.979, 0.058, putty)
  for (let i = 0; i < 32; i++) {
    const x = 8.964 + i * 0.162
    box(x, 0.977, 0.027, x + 0.032, 1.927, 0.067, wood)
  }
  for (let i = 1; i < 14; i++) {
    const z = -0.156 * i
    box(14.208, 0.977, z, 14.253, 1.927, z + 0.032, wood)
  }
  // Clip both families of slats against the rectangular skirt.
  for (const sign of [-1, 1]) {
    for (let i = -4; i <= 36; i++) {
      const x = 8.983 + i * 0.161
      const y = Math.max(0.046, 8.979 - x), t = Math.min(0.763, 14.084 - x)
      if (t - y < 0.05) continue
      const at = (u, dx) => [x + u + dx, sign > 0 ? u : 0.809 - u, 0.046 + sign * 0.012]
      face([at(y, 0), at(y, 0.043), at(t, 0.043), at(t, 0)], trim)
    }
  }
  // Short laths across the open end; no solid panel behind the lattice.
  for (const sign of [-1, 1]) {
    for (let i = -4; i < 14; i++) {
      const z = -1.994 + i * 0.161
      const y = Math.max(0.046, -2.114 - z), t = Math.min(0.763, -0.219 - z)
      if (t - y < 0.05) continue
      const at = (u, dz) => [14.298 + sign * 0.012, sign > 0 ? u : 0.809 - u, z + u + dz]
      face([at(y, 0), at(y, 0.043), at(t, 0.043), at(t, 0)], trim)
    }
  }
  for (const x of [8.84, 14.24]) box(x - 0.169, -1.04, -0.342, x + 0.169, 0.792, 0.127, stone)
  for (let i = 0; i < 6; i++) {
    const z = 0.191 + 0.296 * i, y = 0.981 - i * 0.162
    box(7.331, -0.592, z, 8.942, y, z + 0.296, wood)
    box(7.331, y - 0.043, z + 0.266, 8.942, y + 0.012, z + 0.327, shadow)
    for (const x of [7.429, 8.814]) {
      const r = i === 5 ? 0.059 : 0.022
      box(x - r, y - 0.023, z + 0.056 - r, x + r, y + 0.945, z + 0.056 + r, wood)
    }
  }
  for (const x of [7.429, 8.814]) {
    const at = (w, t, delta) => [x + w, 1.965 - t * 0.914 + delta, 0.042 + t * 1.74]
    face([at(-0.053, 0, 0), at(0.053, 0, 0), at(0.053, 1, 0), at(-0.053, 1, 0)], putty)
    for (const dx of [-0.053, 0.053]) face([at(dx, 0, 0), at(dx, 1, 0), at(dx, 1, -0.074), at(dx, 0, -0.074)], wood)
  }
}

export function draw(m, { ring }) {
  const [a, b] = [ring[2], ring[3]]
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = 4096 / TILE / Math.hypot(dx, dz)
  const at = (x, d) => [a[0] + (x * dx + d * dz) * scale, a[1] + (x * dz - d * dx) * scale]
  const frame = (x, d, u, v) => rowFrame(m, at(x, d), at(u, v), -0.68)
  const f = frame(0, 0, 1, 0), front = frame(0.09, 0.09, 7.301, 0.09)
  const side = frame(14.469, 2.139, 14.625, 9.732)
  wall(front, [2.002, 5.082])
  wall(frame(7.301, 0.09, 7.301, 2.139), [], [1.064])
  wall(frame(7.301, 2.139, 14.469, 2.139), [1.214, 4.773], [1.214, 4.773], true)
  wall(side, [], [1.855])
  wall(frame(14.625, 9.732, 0.167, 9.929), [])
  wall(frame(0.167, 9.929, 0.09, 0.09), [2.447, 7.196])
  gable(front, 3.594, 3.859)
  gable(side, 3.779, 3.98)
  roof(f)
  porch(f)
}
