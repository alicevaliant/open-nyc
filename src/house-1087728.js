import { rowFrame } from './row-frame.js'

const stone = 0xc8b59b, cap = 0xecd9be, joint = 0x948577, trim = 0x3e403e
const bronze = 0x524d42, glass = 0x546572, shadow = 0x28292b

function plane({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function mass({ face, box, length: w }) {
  const roof = [[0, 45.34, 0], [w, 45.34, 0], [8.25, 45.34, -17.23], [0.35, 45.34, -17.62]]
  const base = ([x, , z]) => [x, -0.52, z]
  face(roof, 0x928980, 5)
  for (let j = 1; j < 4; j++) {
    const a = roof[j], b = roof[(j + 1) % 4]
    face([base(a), base(b), b, a], 0x908378)
  }
  box(0, 45.34, -0.32, w, 46.32, 0, stone)
  box(-0.035, 46.32, -0.35, w + 0.035, 46.5, 0.08, joint)
  // The laser section rises behind the parapet and again on the south and rear.
  for (const [x, near, r, far, h] of [[0.3, 2.8, 7.52, 12.1, 48.26], [5.16, 5, 7.55, 15.28, 50.96],
    [0.49, 12.1, 3.35, 15.28, 48.26], [0.5, 15.28, 7.6, 17.2, 52.09]]) {
    box(x, 45.29, -far, r, h - 0.12, -near, joint)
    box(x, h - 0.12, -far, r, h, -near, 0x7f7a75, 5)
  }
}

function lights(f, l, r, y, h, middle) {
  const z = -0.115
  plane(f, l, y, r, h, z, middle ? 0x485360 : glass, 9.375)
  const n = middle ? 4 : 3
  for (let i = 1; i < n; i++) {
    const x = l + i * (r - l) / n, d = i * 2 === n ? 0.048 : 0.019
    plane(f, x - d, y, x + d, h, -0.084, trim)
  }
  for (const t of [0.25, 0.5, 0.75]) {
    const a = y + t * (h - y)
    plane(f, l, a - 0.02, r, a + 0.02, -0.078, trim)
  }
}

function pair(f, y, h) {
  const { box, length: w } = f, x = w / 2, m = (h + y) / 2
  plane(f, 1.27, y, w - 1.27, h, -0.16, shadow)
  for (const [a, b] of [[1.25, 1.37], [2.56, 2.95], [w - 2.95, w - 2.56], [w - 1.37, w - 1.25]])
    box(a, y, -0.17, b, h, -0.045, trim)
  for (const [l, r] of [[1.37, 2.56], [2.95, w - 2.95], [w - 2.56, w - 1.37]]) {
    const centre = l === 2.95
    lights(f, l, r, y + 0.29, m - 0.24, centre)
    lights(f, l, r, m + (centre ? 0.12 : 0.38), h - 0.29, centre)
    if (!centre) box(l, m - 0.24, -0.16, r, m + 0.38, -0.07, 0x424e53)
  }
  for (const l of [2.67, w - 2.93]) box(l, y, -0.14, l + 0.26, m, 0.044, stone)
  box(2.62, m - 0.21, -0.16, w - 2.62, m + 0.08, 0.14, stone)
  box(2.59, m + 0.06, -0.16, w - 2.59, m + 0.13, 0.19, cap)
  box(0, y - 0.13, -0.2, w, y + 0.25, 0.09, stone)
  box(0, y + 0.24, -0.2, w, y + 0.29, 0.135, cap)
  // Shallow projecting stone plate with a slim handrail, pickets and returns.
  box(x - 1.29, y - 0.06, 0.06, x + 1.29, y + 0.17, 0.58, stone)
  box(x - 1.24, y + 1.08, 0.39, x + 1.24, y + 1.17, 0.51, bronze)
  for (const l of [x - 1.22, x + 1.14]) box(l, y + 1.08, 0, l + 0.08, y + 1.17, 0.45, bronze)
  for (let i = -6; i <= 6; i++) {
    const a = x + 0.197 * i
    box(a - 0.037, y + 0.17, 0.419, a + 0.037, y + 1.08, 0.483, i % 3 ? joint : stone)
  }
}

function entry(f) {
  const { box, face, length: w } = f
  box(0, -0.52, -0.48, 2.22, 3.65, 0, stone)
  box(6.57, -0.52, -0.48, w, 3.65, 0, stone)
  box(2.22, -0.52, -0.58, 6.57, 0.06, 0.11, joint)
  box(2.22, 3, -0.58, 6.57, 3.65, 0, stone)
  plane(f, 2.22, 0, 6.57, 3.1, -0.47, bronze)
  for (const x of [2.33, 3.36, 4.39, 5.42]) {
    plane(f, x, 0.17, x + 0.94, 2.56, -0.405, 0xd1a865, 9.25)
    plane(f, x, 2.65, x + 0.94, 3, -0.405, 0xffdfa2, 9.25)
  }
  for (const x of [4.21, 4.47]) box(x, 0.88, -0.42, x + 0.04, 1.41, -0.32, 0xc3a452)
  function curve(i, z) {
    const a = Math.PI * i / 16
    return [4.4 + 2.17 * Math.cos(a), 2.74 + 0.64 * Math.sin(a), z]
  }
  for (let i = 0; i < 16; i++) {
    const a = curve(i, 1.97), b = curve(i + 1, 1.97)
    face([a, b, curve(i + 1, -0.02), curve(i, -0.02)], 0x54504a)
    face([a, b, [b[0], b[1] - 0.1, b[2]], [a[0], a[1] - 0.1, a[2]]], bronze)
  }
}

export function draw(batch, { ring: [a, b], fit: { bands } }) {
  const f = rowFrame(batch, a, b, -0.68), { box, length: w } = f
  mass(f)
  entry(f)
  for (const l of [0, w - 1.3]) {
    box(l, 3.65, -0.25, l + 1.3, 44.45, 0, stone)
    for (let i = 1; i < 55; i++) {
      const y = 3.65 + i * 0.74
      plane(f, l, y, l + 1.3, y + 0.018, 0.009, 0xb3a18b)
    }
  }
  bands.forEach((y, i) => pair(f, y, bands[i + 1] ?? 44.62))
  box(0, 44.4, -0.25, w, 45.34, 0, stone)
  box(0, 45.78, 0, w, 45.89, 0.08, cap)
}
