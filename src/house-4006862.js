import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const brick = 0x914537, darkBrick = 0x713c32, mortar = 0xb47a65
const stone = 0xd9cbb5, trim = 0xebe1cb, grey = 0xab9c91, base = 0x91847e
const iron = 0x302f2d, glass = 0x746e58, wood = 0x874522, blue = 0x244752

function panel({ face }, a, y, b, h, z, color, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
}

function roof({ box, face, length: w }) {
  function slope(l, r, a, b, y, h, floor, color) {
    const p = [l, y, -a], q = [r, y, -a], s = [r, h, -b], t = [l, h, -b]
    face([p, q, s, t], color)
    for (const [u, v] of [[p, q], [q, s], [s, t], [t, p]]) {
      face([u, v, [v[0], floor, v[2]], [u[0], floor, u[2]]], darkBrick)
    }
  }
  box(0, -0.54, -27.34, w, 8.26, -0.75, darkBrick)
  slope(0, w, 0.28, 13.57, 8.828, 8.516, 8.24, 0x897e74)
  slope(0, w, 13.57, 27.34, 8.88, 9.14, 8.23, 0x988e80)
  for (const x of [0, w - 0.31]) {
    box(x, 8.22, -27.34, x + 0.31, 9.82, -0.28, darkBrick)
    box(x, 9.82, -27.34, x + 0.31, 9.88, -0.28, grey)
    box(x, 9.81, -4.72, x + 0.31, 11.34, -0.19, stone)
  }
  // The central rear strip falls much faster than the two main decks.
  box(0, -0.54, -30.512, w, 6.16, -27.34, darkBrick)
  slope(3.95, 16.32, 27.34, 29.97, 8.834, 7.584, 6.14, 0x817669)
  box(3.95, 6.15, -30.43, 16.32, 8.23, -29.97, darkBrick)
  box(0, 8.27, -27.41, w, 9.74, -27.09, darkBrick)
  box(0, 9.74, -27.41, w, 9.82, -27.09, grey)
  slope(13, 16.13, 6.71, 9.25, 9.51, 11.38, 8.45, grey)
  slope(13, 16.13, 9.25, 11.63, 11.38, 11.28, 8.45, grey)
  box(5.44, 8.54, -9.12, 6.62, 9.65, -8.02, base)
}

// A strip of voussoirs with a real curved reveal; each slice carries
// the wall above it to the unbroken sill band below the upper windows.
function head({ face }, x, y, radius, inner, z, door) {
  const n = 24, outer = radius + (door ? 0.235 : 0.22)
  const arc = (i, r, d) => [x + r * Math.cos(i * Math.PI / n), y + r * Math.sin(i * Math.PI / n), d]
  for (let i = 0; i < n; i++) {
    const a = arc(i, radius, z), b = arc(i + 1, radius, z)
    const p = arc(i, outer, z), q = arc(i + 1, outer, z)
    face([[p[0], p[1], 0.273], [q[0], q[1], 0.273], [q[0], 5.37, 0.273], [p[0], 5.37, 0.273]], brick)
    if (door) face([p, q, [q[0], q[1], 0.273], [p[0], p[1], 0.273]], grey)
    face([a, b, q, p], door ? stone : mortar)
    if (!door) face([arc(i + 0.06, radius, z + 0.011), arc(i + 0.94, radius, z + 0.011),
      arc(i + 0.94, outer, z + 0.011), arc(i + 0.06, outer, z + 0.011)], darkBrick)
    face([a, b, arc(i + 1, radius, inner), arc(i, radius, inner)], door ? grey : darkBrick)
    face([arc(i, radius, inner), arc(i + 1, radius, inner), [x, y, inner]], door ? wood : glass)
    const r = radius - 0.071
    face([arc(i, radius, inner + 0.025), arc(i + 1, radius, inner + 0.025),
      arc(i + 1, r, inner + 0.025), arc(i, r, inner + 0.025)], door ? iron : blue)
  }
}

function disc({ face }, x, y, z, r, color) {
  const p = (i) => [x + r * Math.cos(i * Math.PI / 8), y + r * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) face([p(i), p(i + 1), [x, y, z]], color)
}

function star(f, x, y, z, r) {
  disc(f, x, y, z, r, blue)
  disc(f, x, y, z + 0.012, 0.85 * r, 0xa3b6a3)
  const point = (i, radius) => [x + radius * Math.sin(i * Math.PI / 3), y + radius * Math.cos(i * Math.PI / 3), z + 0.022]
  for (let i = 0; i < 6; i++) f.face([point(i, 0.85 * r), point(i + 2, 0.85 * r), point(i + 2, 0.6 * r), point(i, 0.6 * r)], blue)
}

function lower(f, x, door) {
  const { box } = f, r = door ? 0.97 : 0.657, s = door ? 3.34 : 3.43
  const z = door ? 0.521 : 0.273, inner = door ? -0.65 : 0.017
  const outer = r + (door ? 0.235 : 0.22)
  for (const sign of [-1, 1]) {
    const a = sign === 1 ? x + outer : x - 1.94, b = sign === 1 ? x + 1.94 : x - outer
    box(a, 1.163, -0.782, b, 5.37, 0.273, brick)
    const l = sign === 1 ? x + r : x - outer, h = l + outer - r
    box(l, door ? 0.586 : 1.163, -0.78, h, s, z, door ? stone : brick)
    for (let i = 0; i < 47; i++) {
      const t = 1.219 + i * 0.089
      const gap = t > s ? Math.sqrt(Math.max(0, outer * outer - (t - s) ** 2)) : door ? outer : r
      panel(f, sign > 0 ? x + gap : a, t, sign > 0 ? b : x - gap, t + 0.009, 0.286, mortar)
    }
  }
  head(f, x, s, r, inner, z, door)
  if (door) return
  panel(f, x - r, 1.16, x + r, s, inner, glass, 9.25)
  for (let i = -3; i <= 3; i++) {
    const t = x + i * 0.195
    panel(f, t - 0.009, 1.17, t + 0.009, s + Math.sqrt(r * r - (t - x) ** 2) - 0.06, 0.034, blue)
  }
  for (const y of [1.45, 1.9, 2.32, 2.76, 3.2, 3.45]) panel(f, x - r, y, x + r, y + 0.018, 0.046, blue)
  star(f, x, 3.02, 0.065, 0.222)
  box(x - r, 2.464, 0.012, x + r, 2.537, 0.115, grey)
  for (let i = -4; i <= 4; i++) {
    const t = x + 0.146 * i
    box(t - 0.017, 1.17, 0.253, t + 0.017, 1.98, 0.301, iron)
  }
  for (const y of [1.226, 1.84]) box(x - r, y, 0.241, x + r, y + 0.041, 0.325, iron)
}

function entry(f, x) {
  const { box, face } = f
  box(x - 0.97, 0.59, -0.82, x + 0.97, 3.34, -0.65, wood)
  star(f, x, 3.629, -0.62, 0.146)
  box(x - 0.98, 3.09, -0.68, x + 0.98, 3.214, -0.56, iron)
  box(x - 0.037, 0.6, -0.69, x + 0.037, 3.17, -0.596, darkBrick)
  // Four risers to the landing inside the portal.
  box(x - 1.04, -0.484, -0.813, x + 1.04, 0.596, 0.47, grey)
  for (let i = 0; i < 4; i++) box(x - 1.042, -0.45, 0.47 + i * 0.282, x + 1.042, 0.596 - i * 0.149, 0.752 + i * 0.282, base)
  for (const sign of [-1, 1]) {
    const c = x + sign * 0.48, l = x + sign * 1.377, a = x + sign * 0.946
    for (let i = 0; i < 4; i++) {
      const y = 0.782 + i * 0.573
      box(c - 0.316, y, -0.669, c + 0.316, y + 0.461, -0.573, darkBrick)
      panel(f, c - 0.229, y + 0.054, c + 0.229, y + 0.407, -0.551, i < 2 ? wood : 0x504134)
    }
    box(c - 0.36 * sign - 0.027, 1.61, -0.663, c - 0.36 * sign + 0.027, 1.97, -0.466, iron)
    box(l - 0.324, -0.54, 0.36, l + 0.324, 0.705, 1.829, base)
    box(l - 0.351, 0.69, 0.33, l + 0.351, 0.803, 1.855, grey)
    for (let i = 0; i <= 4; i++) {
      const z = 0.531 + 0.299 * i
      box(a - 0.019, -0.168, z, a + 0.019, 1.45 - i * 0.154, z + 0.041, iron)
    }
    for (const d of [-0.026, 0.026]) {
      face([[a + d, 1.391, 0.517], [a + d, 1.458, 0.517], [a + d, 0.833, 1.774], [a + d, 0.766, 1.774]], iron)
    }
    face([[a - 0.026, 1.458, 0.517], [a + 0.026, 1.458, 0.517], [a + 0.026, 0.833, 1.774], [a - 0.026, 0.833, 1.774]], iron)
    box(l - 0.141, 2.804, 0.262, l + 0.141, 3.312, 0.68, iron)
    for (const dx of [-0.049, 0.049]) panel(f, l + dx - 0.028, 2.892, l + dx + 0.028, 3.215, 0.7, stone)
    box(l - 0.041, 3.29, 0.478, l + 0.041, 3.406, 0.575, iron)
    const end = x + sign * 1.329
    box(Math.min(x, end), 4.829, 0.27, Math.max(x, end), 5.064, 0.605, stone)
    disc(f, end, 4.827, 0.621, 0.141, grey)
  }
  box(x - 0.27, 4.461, 0.273, x + 0.27, 5.337, 0.638, stone)
  disc(f, x, 4.936, 0.669, 0.253, grey)
  disc(f, x, 4.936, 0.691, 0.172, stone)
}

function upper(f, x, bay) {
  const { box } = f
  box(x - 1.94, 5.37, -0.81, x + 1.94, 5.661, 0.342, stone)
  for (let i = -4; i <= 4; i++) disc(f, x + i * 0.337, 5.491, 0.36, 0.067, grey)
  box(x - 1.94, 5.661, -0.804, x + 1.94, 5.79, 0.468, trim)
  box(x - 1.94, 8.027, -0.8, x + 1.94, 8.412, 0.273, brick)
  for (const dx of [-1.601, 1.601]) box(x + dx - 0.15, 5.77, -0.78, x + dx + 0.15, 8.031, 0.278, brick)
  // Wider middle sash, narrower sidelights. Vary lowered shades by bay.
  const seams = [-1.456, -0.616, 0.616, 1.456]
  for (let i = 0; i < 3; i++) {
    const a = x + seams[i], b = x + seams[i + 1]
    panel(f, a, 5.79, b, 8.029, 0.075, 0x677278, 9.375)
    panel(f, a, 7.421, b, 8.029, 0.094, 0xb1a788)
    if ((bay === 2 && i < 2) || (bay === 4 && i > 0) || (bay === 1 && i === 2)) {
      panel(f, a, 5.798, b, i === 1 ? 6.895 : 6.611, 0.096, 0xa69e84)
    }
    for (const y of [5.825, 6.616, 7.431, 7.985]) box(a, y - 0.035, 0.051, b, y + 0.035, 0.164, trim)
  }
  for (const dx of seams) box(x + dx - 0.099, 5.787, -0.26, x + dx + 0.099, 8.052, 0.234, trim)
  if (bay === 2) {
    box(x - 0.314, 5.796, 0.078, x + 0.314, 6.187, 0.747, grey)
    for (let i = 0; i < 5; i++) panel(f, x - 0.258, 5.849 + 0.053 * i, x + 0.258, 5.887 + 0.053 * i, 0.762, iron)
  }
}

function pilaster(f, x) {
  const { box } = f
  box(x - 0.359, 1.191, -0.8, x + 0.359, 8.243, 0.493, stone)
  for (const y of [2.593, 4.114, 5.642, 7.081]) panel(f, x - 0.357, y, x + 0.357, y + 0.014, 0.502, grey)
  for (const y of [1.169, 1.405, 8.241]) box(x - 0.428, y, 0.24, x + 0.428, y + 0.097, 0.605, trim)
  for (const dx of [-0.393, 0.393]) {
    disc(f, x + dx, 8.223, 0.638, 0.149, trim)
    disc(f, x + dx, 8.223, 0.649, 0.09, grey)
    disc(f, x + dx, 8.223, 0.662, 0.05, stone)
  }
}

export function draw(m, { ring: [a, b] }) {
  const f = rowFrame(m, a, b, -0.68)
  const { box, length: w } = f, x = w / 2, spacing = 3.88
  roof(f)
  for (const [l, r] of [[0, x - 1.035], [x + 1.035, w]]) {
    box(l, -0.57, -0.8, r, 1.012, 0.411, base)
    box(l, 1.012, -0.8, r, 1.197, 0.47, stone)
  }
  for (const l of [0, w - 0.242]) box(l, 1.177, -0.769, l + 0.242, 8.361, 0.364, stone)
  for (let i = 0; i < 5; i++) {
    const center = x + (i - 2) * spacing
    lower(f, center, i === 2)
    upper(f, center, i)
  }
  for (let i = 0; i <= 5; i++) pilaster(f, x + (i - 2.5) * spacing)
  entry(f, x)
  box(x + 5.476, 1.468, 0.448, x + 6.164, 2.77, 0.638, iron)
  panel(f, x + 5.537, 1.588, x + 6.109, 2.342, 0.657, 0xb8c0b5)
  box(0, 8.35, -0.853, w, 9.764, 0.498, stone)
  box(0, 9.764, -0.415, w, 11.317, 0.434, trim)
  box(0, 11.317, -0.453, w, 11.38, 0.463, stone)
  for (const y of [8.389, 8.551, 9.311, 9.746, 9.983, 10.273]) box(0, y, 0.395, w, y + 0.1, y === 9.746 ? 0.903 : 0.654, trim)
  for (let i = 0; i < 149; i++) {
    const a = 0.021 + 0.136 * i
    panel(f, a, 9.467, a + 0.084, 9.746, 0.715, trim)
    f.face([[a, 9.467, 0.715], [a + 0.084, 9.467, 0.715], [a + 0.084, 9.467, 0.494], [a, 9.467, 0.494]], grey)
  }
  lettering(f, 'ASTORIA-CENTER-OF-ISRAEL', x, 8.821, 0.516, 10.417, 0.296, 0x988570, 0.61, 0)
}
