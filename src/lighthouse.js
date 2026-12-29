import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Educational Resource Center. Local +z points out from the stepped gable.
const brick = 0x854835, joint = 0xad8271, reds = [0x723729, 0x904a39, 0x7e4034, 0x8a4534]
const iron = 0x272931, steel = 0x525458, cream = 0xe1c891, stone = 0x948674
const reveal = 0x462d28, glass = 0x29313a, center = 6.54, depth = 18.39

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arch({ face }, x, spring, radius, rise, fill) {
  const n = 29, offset = (radius ** 2 - rise ** 2) / (2 * rise)
  const angle = Math.atan2(radius, offset)
  const at = (i, extra, z) => {
    const a = angle * (2 * i / n - 1), r = offset + rise + extra
    return [x + r * Math.sin(a), spring - offset + r * Math.cos(a), z]
  }
  for (let i = 0; i < n; i++) {
    const band = (l, r, a, b, z, color) =>
      face([at(l, a, z), at(r, a, z), at(r, b, z), at(l, b, z)], color)
    face([[x, spring, 0.037], at(i, 0, 0.037), at(i + 1, 0, 0.037)], fill)
    face([at(i, 0, 0.037), at(i + 1, 0, 0.037), at(i + 1, 0, 0.105), at(i, 0, 0.105)], reveal)
    band(i, i + 1, 0, 0.294, 0.105, joint)
    band(i + 0.06, i + 0.94, 0.006, 0.143, 0.111, reds[i % 4])
    band(i + 0.06, i + 0.94, 0.154, 0.288, 0.111, reds[(i + 2) % 4])
  }
}

function windowBay(f, x, high = false) {
  const y = high ? 7.16 : 0.96, h = high ? 8.62 : 3.04, r = high ? 0.57 : 0.93
  const l = x - r, end = x + r, { box } = f
  arch(f, x, h, r, high ? 0.247 : 0.481, cream)
  box(l - 0.064, y - 0.123, -0.032, end + 0.064, y, 0.174, stone)
  box(l - 0.031, y, -0.032, end + 0.031, h, 0.029, reveal)
  panel(f, l, y, end, h, 0.043, glass, high ? 9.37 : 9.26)
  const cols = high ? 4 : 6
  for (let i = 0; i <= cols; i++) {
    const a = l + i * 2 * r / cols, full = i === 0 || i === cols || (!high && i === 3)
    const w = full ? 0.043 : 0.011
    box(a - w, y, 0.038, a + w, h, full ? 0.095 : 0.061, cream)
  }
  for (let j = 0; j <= 4; j++) {
    const a = y + j * (h - y) / 4, full = j === 0 || j === 4 || (!high && j === 2)
    const w = full ? 0.046 : 0.012
    box(l, a - w, 0.039, end, a + w, full ? 0.098 : 0.064, cream)
  }
}

function entry(f) {
  const { box } = f
  arch(f, center, 3.08, 1.17, 0.412, glass)
  panel(f, 5.37, 0.012, 7.71, 3.08, 0.031, glass, 9.355)
  for (const x of [5.37, 6.54, 7.71]) box(x - 0.071, 0, 0.017, x + 0.071, 2.84, 0.128, cream)
  for (const y of [0.15, 1.03, 2.77]) box(5.36, y - 0.071, 0.03, 7.72, y + 0.071, 0.119, cream)
  for (const x of [5.955, 7.125]) {
    box(x - 0.518, 0, 0.067, x + 0.518, 0.268, 0.115, stone)
    const t = x < center ? x + 0.45 : x - 0.45
    box(t - 0.017, 0.929, 0.026, t + 0.017, 1.358, 0.213, stone)
  }
  for (const x of [4.951, 8.129]) {
    box(x - 0.024, 2.073, 0.091, x + 0.024, 2.67, 0.347, iron)
    box(x - 0.127, 2.078, 0.158, x + 0.127, 2.421, 0.377, steel)
    panel(f, x - 0.103, 2.124, x + 0.103, 2.388, 0.382, cream, 9.2)
  }
}

function canopy({ face, box }) {
  const n = 32
  function point(i, h, z) {
    const t = i / 16 - 1
    return [center + 1.856 * t, 4.32 + h - 0.562 * t * t, z]
  }
  for (let i = 0; i < n; i++) {
    const edge = (j, y) => point(j, y, 2.449)
    face([point(i, 0, 0.014), point(i + 1, 0, 0.014), edge(i + 1, 0), edge(i, 0)], steel)
    face([edge(i, -0.051), edge(i + 1, -0.051), edge(i + 1, 0), edge(i, 0)], stone)
    for (const z of [0.531, 1.491, 2.438]) {
      face([point(i, -0.341, z), point(i + 1, -0.341, z), point(i + 1, -0.291, z), point(i, -0.291, z)], iron)
    }
    const a = i % 2 ? -0.322 : -0.046, b = -0.368 - a
    face([edge(i, a), edge(i + 1, b), edge(i + 1, b + 0.04), edge(i, a + 0.04)], iron)
  }
  // A short run of pennants under the hood, as in the 2019 view.
  const colors = [0x315879, 0xc29732, 0xc8bdac, 0xa53731]
  for (let i = 0; i < 12; i++) {
    const [x, y] = point(5 + i * 2, -0.324, 1.49)
    face([[x - 0.087, y, 1.49], [x + 0.087, y, 1.49], [x + 0.043, y - 0.237, 1.537]], colors[i % 4])
  }
  for (const i of [0, 8, 24, 32]) {
    const [x, y] = point(i, 0, 0)
    box(x - 0.026, y - 0.337, 0.021, x + 0.026, y, 2.429, iron)
    if (i === 8 || i === 24) {
      box(x - 0.136, 4.815, 0.019, x + 0.136, 5.103, 0.171, steel)
      for (const dx of [-0.023, 0.023]) {
        const a = x + dx
        face([[a, y, 2.392], [a, y, 2.272], [a, 4.917, 0.071], [a, 4.971, 0.071]], steel)
      }
      face([[x - 0.023, y, 2.392], [x + 0.023, y, 2.392], [x + 0.023, 4.971, 0.071], [x - 0.023, 4.971, 0.071]], steel)
    }
  }
}

// Pick out headers and small groups of stretchers around the openings. Use
// longer runs above the sign so the mortar stays quiet at street distance.
function courses(f, l, r, base, h) {
  const colors = [0x854132, 0x864434, 0x773a2e, 0x824136, 0x904737]
  for (let j = 0; base + 0.081 * j < h - 0.019; j++) {
    const y = base + 0.081 * j
    let x = l
    for (let i = 0; x < r - 0.021; i++) {
      const seed = (i * 733 + j * 283 + i * j * 23) % 173
      const count = y > 4 ? 6 : 2 + seed % 3
      const end = Math.min(x + (i ? count : 1 + (j % 2) * 0.5) * 0.212, r)
      if (!(y > 0.99 && y < 3 && ((x > 1.92 && end < 3.8) || (x > 9.28 && end < 11.16))) &&
          !(y < 3.06 && x > 5.38 && end < 7.7)) {
        panel(f, x + 0.006, y, end - 0.006, Math.min(y + 0.071, h), 0.012, colors[seed % 5])
      }
      x = end
    }
  }
}

function gable(f) {
  const { box } = f
  const steps = [[0.3, 6], [1.39, 6.61], [2.47, 7.21], [3.54, 7.82], [4.62, 9.94], [5.7, 10.55]]
  let y = 4.713
  for (const [x, h] of steps) {
    const r = center * 2 - x
    box(x, y, -0.352, r, h - 0.063, 0, 0xa26954)
    courses(f, x, r, y, h - 0.094)
    box(x - 0.04, h - 0.093, -0.389, r + 0.04, h, 0.062, steel)
    y = h - 0.065
  }
  windowBay(f, center, true)
  // High sign in the April 2019 view, not the older banner on the fence.
  box(3.416, 5.254, -0.016, 9.664, 6.604, 0.126, 0xf6f0de)
  panel(f, 3.581, 5.412, 4.577, 6.441, 0.139, 0x972f31)
  panel(f, 3.639, 5.474, 4.519, 6.379, 0.147, 0xf6f0de)
  f.face([[3.79, 5.5, 0.153], [4.37, 5.5, 0.153], [4.23, 6.13, 0.153], [3.93, 6.13, 0.153]], iron)
  panel(f, 3.889, 6.149, 4.271, 6.268, 0.155, iron)
  panel(f, 4.013, 6.165, 4.147, 6.231, 0.161, cream)
  panel(f, 4.712, 5.893, 9.471, 5.929, 0.139, 0x972f31)
  lettering(f, 'NATIONAL LIGHTHOUSE', 7.074, 6.03, 0.147, 4.674, 0.343, iron, 1, 0)
  lettering(f, 'MUSEUM', 5.901, 5.379, 0.147, 2.327, 0.405, iron, 1, 0)
  lettering(f, 'EDUCATIONAL RESOURCE CENTER', 8.283, 5.407, 0.147, 2.245, 0.119, iron, 1, 0)
}

function roof({ face, box }) {
  // Two low pitches stop at a long, narrow glazed monitor, not a single high gable.
  for (const sign of [-1, 1]) {
    const wall = center + sign * 1.747, edge = center + sign * 6.435
    for (const [l, y, r, h] of [[edge, 4.857, wall, 7.658], [wall + sign * 0.101, 9.056, center, 10.066]]) {
      const at = (x, h, d) => [x, h, -d]
      face([at(l, y, 0.184), at(r, h, 0.184), at(r, h, depth), at(l, y, depth)], steel, 5)
      const back = y > 8 ? depth - 0.011 : depth
      face([at(l, y, back), at(r, h, back), at(r, 4.715, back), at(l, 4.715, back)], brick)
      box(l - 0.044, y - 0.122, -depth, l + 0.044, y, -0.211, iron)
      for (let j = 1; j < 21; j++) {
        const d = depth * j / 21
        face([at(l, y + 0.018, d), at(r, h + 0.018, d), at(r, h + 0.018, d + 0.064), at(l, y + 0.018, d + 0.064)], 0x414248, 5)
      }
    }
    box(wall - 0.047, 7.561, -depth, wall + 0.047, 9.084, -0.278, cream)
    for (let j = 0; j < 15; j++) {
      const l = 0.444 + j * 1.191, r = l + 1.093, x = wall + sign * 0.061
      face([[x, 7.82, -l], [x, 7.82, -r], [x, 8.909, -r], [x, 8.909, -l]], glass, 9.37)
      box(x - 0.018, 7.81, -l - 0.56, x + 0.018, 8.92, -l - 0.53, cream)
    }
  }
}

// The fence is open opposite the doors. Leave the view into the vestibule clear.
function court(f) {
  const { box } = f
  for (const [l, r] of [[0.25, 5.027], [7.99, 12.83]]) {
    for (const x of [l, (l + r) / 2, r]) {
      box(x - 0.045, 0.012, 3.762, x + 0.045, 2.422, 3.852, iron)
      box(x - 0.062, 2.391, 3.745, x + 0.062, 2.468, 3.869, steel)
    }
    for (const y of [0.138, 2.286]) box(l, y, 3.777, r, y + 0.034, 3.839, iron)
    for (let i = 1; i < 32; i++) {
      if (i === 16) continue
      const x = l + i * (r - l) / 42
      panel(f, x - 0.013, 0.012, x + 0.013, 2.332, 3.807, iron)
    }
  }
  for (const x of [4.254, 8.898]) {
    const at = (i, r, y) => [x + r * Math.cos(i * Math.PI / 8), y, 0.923 + r * Math.sin(i * Math.PI / 8)]
    for (let j = 0; j < 16; j++) {
      const k = j + 1
      f.face([at(j, 0.243, 0.013), at(k, 0.243, 0.013), at(k, 0.363, 0.43), at(j, 0.363, 0.43)], stone)
      f.face([at(j, 0.358, 0.43), at(k, 0.358, 0.43), at(k, 0.401, 0.76), at(j, 0.401, 0.76)], 0xb52f21)
      f.face([at(j, 0.401, 0.76), at(k, 0.401, 0.76), [x, 0.916, 0.923]], 0xc6412f)
    }
  }
}

export function draw(m, { ring }) {
  // The small jog on the north outline is the hood. Use the uninterrupted
  // south edge as the baseline and bring the front up to the laser break.
  const a = ring[0], b = ring.at(-1), dx = b[0] - a[0], dz = b[1] - a[1]
  const scale = 4096 / TILE / Math.hypot(dx, dz)
  const point = (x, d) => [a[0] + (dx * x + dz * (d - depth)) * scale, a[1] + (dz * x - dx * (d - depth)) * scale]
  const front = rowFrame(m, point(0, 0), point(1, 0), -1.54)
  const east = rowFrame(m, point(0.3, 1), point(0.3, 0), -1.54)
  front.box(0.3, -0.552, -depth, 12.78, 4.717, 0, brick)
  panel(front, 0.3, 0, 12.78, 4.715, 0.005, 0xa26954)
  courses(front, 0.3, 12.78, 0.02, 4.713)
  front.box(0.193, 4.624, -depth, 12.887, 4.853, -0.126, stone)
  front.box(0.163, -0.551, -1.101, 12.917, 0.013, 4.817, 0xb4ada0, -2)
  windowBay(front, 2.86)
  windowBay(front, 10.22)
  entry(front)
  gable(front)
  canopy(front)
  court(front)
  // The harbor side is visible behind the fence. Bay spacing there is estimated.
  for (const d of [2.21, 5.68, 9.15, 12.62, 16.09]) windowBay(east, 1 - d)
  for (let i = 0; i <= 5; i++) {
    const d = 0.456 + 3.492 * i
    east.box(0.837 - d, 0, -0.046, 1.163 - d, 4.62, 0.093, brick)
  }
  roof(front)
}
