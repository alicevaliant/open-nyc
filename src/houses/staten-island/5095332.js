import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

// Heights referenced to the garage. Preserve street-side clearances as
// Lighthouse Avenue rises past the long wing toward the square hall.
const grade = x => Math.max(0, 1.28 - 0.045 * x)
const mortar = 0x827b6e, coping = 0xbdb6a6, shadow = 0x403b36, oxide = 0x813e40
const rubble = [0x8c8275, 0x78726c, 0x9c896c, 0xb2a285, 0x756052, 0x938e84, 0x665d58, 0x7d7b77]
const metal = 0xbfc3be
function panel({ face }, l, y, r, h, z, color) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color)
}

// Uneven clipped stones in a continuous mortar bed. Use the deeper
// bevels only at the two doors resolved in the view from the west.
function masonry({ face }, left, right, base, top, z, close = true) {
  const pt = (x, y, d = 0) => [x, y - grade(x), z + d]
  face([pt(left, base), pt(right, base), pt(right, top), pt(left, top)], mortar)
  const rows = Math.max(1, Math.round((top - base) / (close ? 0.236 : 0.32)))
  let seed = Math.round(left * 1973 + base * 683 + 9973)
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < rows; i++) {
    const a = base + (top - base) * i / rows, b = base + (top - base) * (i + 1) / rows
    if (b < grade(right) - 0.3) continue
    for (let x = left; x < right;) {
      const next = x + (close ? 0.23 : 0.42) + random() * 0.28
      const end = next > right - 0.18 ? right : next
      const l = x + 0.008, r = end - 0.008, y = a + 0.007, h = b - 0.007
      const d = 0.019 + 0.036 * random(), tint = rubble[Math.floor(random() * rubble.length)]
      if (close) {
        const p = pt(l, y + 0.09 * random(), d), q = pt(r, y + 0.04 * random(), d)
        const s = pt(r - random() * 0.08, h, d), t = pt(l + 0.075 * random(), h, d)
        face([p, q, s, t], tint)
        face([q, s, pt(r, h), pt(r, y)], tint, 0, 0.69)
        face([p, t, pt(l, h), pt(l, y)], tint, 0, 0.78)
        face([s, t, pt(l, h), pt(r, h)], tint, 0, 1.13)
        face([p, q, pt(r, y), pt(l, y)], tint, 0, 0.58)
      } else {
        face([pt(l, y, d), pt(r, y + 0.04 * random(), d), pt(r - 0.04, h, d), pt(l, h, d)], tint)
      }
      x = end
    }
  }
}

function portal(f) {
  const { box, face } = f
  // Splayed springers rise from the two jambs. Each stone has an
  // intrados surface returning to the recessed red closure.
  const center = 31.685, spring = 2.32, count = 19
  const arc = (t, r, z) => [center - (1.325 + 0.39 * r) * Math.cos(t * Math.PI),
    spring + (0.53 + 0.57 * r) * Math.sin(t * Math.PI), z]
  masonry(f, 29.8, 30.36, -0.49, spring, 0.62)
  masonry(f, 33.01, 33.57, -0.49, spring, 0.62)
  for (const x of [30.36, 33.01]) {
    face([[x, 0.12, 0.4], [x, 0.12, 0.64], [x, spring, 0.64], [x, spring, 0.4]], shadow)
  }
  for (let i = 0; i < count; i++) {
    const a = i / count, b = (i + 1) / count
    const l = arc(a, 0, 0.61), r = arc(b, 0, 0.61)
    face([l, r, [r[0], 3.59, 0.61], [l[0], 3.59, 0.61]], mortar)
    const color = rubble[(i * 5 + 3) % rubble.length], z = i === 9 ? 0.748 : 0.686 + (i % 4) * 0.008
    const A = a + 0.002, B = b - 0.002
    const p = arc(A, 0, z), q = arc(B, 0, z), s = arc(B, 1, z), t = arc(A, 1, z)
    face([p, q, s, t], color)
    face([p, t, arc(A, 1, 0.605), arc(A, 0, 0.605)], color, 0, 0.62)
    face([q, s, arc(B, 1, 0.605), arc(B, 0, 0.605)], color, 0, 0.71)
    face([arc(a, 0, z), arc(b, 0, z), arc(b, 0, 0.4), arc(a, 0, 0.4)], color, 0, 0.59)
    face([arc(a, 0, 0.4), arc(b, 0, 0.4), [r[0], 2.26, 0.4], [l[0], 2.26, 0.4]], 0x683437)
  }
  for (const [l, r] of [[29.8, 30.36], [33.01, 33.57]]) masonry(f, l, r, spring, 3.59, 0.62)
  box(29.75, 3.57, 0.15, 33.61, 3.67, 0.716, coping)
  let last = [31.04, 3.67, 0.625]
  for (let i = 1; i <= 12; i++) {
    const t = i * Math.PI / 12
    const p = [31.72 - 0.68 * Math.cos(t), 3.67 + 0.23 * Math.sin(t) ** 4, 0.625]
    const back = ([x, y]) => [x, y, 0.28]
    face([last, p, back(p), back(last)], coping)
    face([last, p, [31.72, 3.62, 0.625]], coping)
    face([back(last), back(p), [31.72, 3.62, 0.28]], mortar)
    last = p
  }
  panel(f, 30.36, 0.13, 33.01, 2.26, 0.4, oxide)
  for (const x of [30.82, 31.74, 32.64]) box(x, 0.14, 0.394, x + 0.017, 2.26, 0.42, 0x4a2928)
  box(30.36, 2.237, 0.396, 33.01, 2.28, 0.452, 0x9c5650)
  box(30.34, -0.48, 0.29, 33.03, 0.145, 0.69, coping)
  box(31.66, 2.5, 0.394, 31.78, 2.61, 0.54, metal)
  box(31.69, 2.52, 0.537, 31.75, 2.585, 0.55, shadow)
  box(31.68, 2.62, 0.4, 31.76, 2.69, 0.485, 0xaf4027)
}

function notice(f) {
  const { face, box } = f, x = 31.19
  const ink = 0x96372b
  box(x - 0.43, 1.17, 0.405, x + 0.43, 2.2, 0.466, 0xf1b83d)
  lettering(f, 'JACQUES MARCHAIS', x, 2.054, 0.478, 0.735, 0.053, ink)
  lettering(f, 'MUSEUM OF TIBETAN ART', x, 1.969, 0.478, 0.75, 0.05, ink)
  lettering(f, '338 LIGHTHOUSE AVE', x, 1.305, 0.478, 0.69, 0.042, ink)
  // The small red interlace is reduced to four open diamonds.
  for (const [u, v] of [[0, 0.095], [0.095, 0], [0, -0.095], [-0.095, 0]]) {
    const point = (i, r) => [x + u + Math.cos(i * Math.PI / 2) * r,
      1.677 + v + Math.sin(i * Math.PI / 2) * r, 0.479]
    for (let i = 0; i < 4; i++) face([point(i, 0.11), point(i + 1, 0.11), point(i + 1, 0.081), point(i, 0.081)], ink)
  }
}

function smallerDoor(f) {
  const { box, face } = f
  masonry(f, 28.57, 29.44, -0.48, 0.78, 0.1)
  masonry(f, 28.57, 29.44, 2.73, 3.37, 0.1)
  masonry(f, 29.44, 29.8, -0.48, 3.37, 0.1)
  panel(f, 28.57, 0.78, 29.44, 2.73, -0.13, oxide)
  for (const x of [28.57, 29.44]) {
    face([[x, 0.76, -0.14], [x, 0.76, 0.12], [x, 2.735, 0.12], [x, 2.735, -0.14]], shadow)
  }
  box(28.73, 1.66, -0.13, 28.775, 1.71, -0.06, 0x8c7651)
  for (let i = 0; i < 5; i++) {
    const x = 28.29 + i * 0.275
    box(x, 2.71, -0.15, x + 0.268, 3.09 + 0.043 * (i % 3), 0.18, rubble[(i + 3) % rubble.length])
  }
  for (let i = 0; i < 4; i++) {
    const z = 1.31 - i * 0.32, y = (i + 1) * 0.195
    box(28.35, -0.45, -0.15, 29.68, y, z, mortar)
    box(28.33, y - 0.038, z - 0.26, 29.7, y, z + 0.03, 0x705247)
  }
  box(29.94, 1.89, 0.655, 30.23, 2.33, 0.819, metal)
  box(29.96, 1.99, 0.815, 30.09, 2.16, 0.897, 0x8e9291)
  box(30.05, 2.32, 0.667, 30.092, 5.39, 0.724, metal)
  box(29.997, 5.36, 0.665, 30.183, 5.424, 0.758, shadow)
  for (const x of [27.6, 27.93]) {
    box(x, 0.16, 0.207, x + 0.037, 1.3, 0.25, metal)
    box(x - 0.058, 0.66, 0.165, x + 0.114, 0.82, 0.301, 0x7c9487)
    box(x - 0.022, 1.28, 0.12, x + 0.077, 1.331, 0.25, metal)
  }
  box(27.59, 0.88, 0.147, 28.58, 0.923, 0.19, metal)
}

function sections({ face, box }) {
  // Bottom may rise above the flattened viewer ground at parapets.
  function slab(l, r, front, back, low, high, color, top) {
    const seam = 1.28 / 0.045
    if (l < seam && r > seam) {
      slab(l, seam, front, back, low, high, color, top)
      slab(seam, r, front, back, low, high, color, top)
      return
    }
    const end = (x, z) => [x, high(x, z) - grade(x), z]
    const bottom = (x, z) => [x, low === null ? -0.48 : low(x, z) - grade(x), z]
    const plan = [[l, front], [r, front], [r, back], [l, back]]
    face(plan.map(p => end(...p)), top, 5)
    for (let i = 0; i < 4; i++) {
      const a = plan[i], b = plan[(i + 1) % 4]
      face([bottom(...a), bottom(...b), end(...b), end(...a)], color, 0, i === 0 ? 1 : 0.91)
    }
  }
  const roof = (_, z) => 1.94 - 0.012 * z
  slab(0, 10.65, -0.43, -13.59, null, roof, 0x847d73, 0x8a8379)
  slab(0, 10.65, -12.99, -13.59, roof, () => 2.96, mortar, coping)
  for (const l of [0, 10.04]) slab(l, l + 0.61, -0.43, -12.99, roof, () => 2.96, mortar, coping)
  // The rear extension falls below street datum, behind the main parapet.
  box(3.46, -0.48, -15.95, 10.41, 0.037, -13.59, 0x777368)
  slab(3.86, 6.97, -5.14, -8.27, roof, () => 3.61, 0x90816b, coping)
  const apex = [5.415, 4.41 - grade(5.415), -6.705]
  const perimeter = [[3.65, -4.93], [7.18, -4.93], [7.18, -8.48], [3.65, -8.48]]
  const lip = ([x, z]) => [x, 3.61 - grade(x), z]
  for (let i = 0; i < 4; i++) {
    face([lip(perimeter[i]), lip(perimeter[(i + 1) % 4]), apex], 0x69675f, 5, 1 - i * 0.056)
  }
  const pitch = (x, z) => 3.718 - 0.0112 * x + 0.207 * z
  slab(10.65, 29.8, -0.43, -2.59, null, pitch, mortar, 0x73726c)
  const deck = x => Math.max(grade(x) + 0.045, 0.89)
  slab(10.65, 29.8, -2.59, -5.31, null, deck, mortar, 0xa59d8a)
  slab(10.65, 11.81, -2.59, -5.31, deck, () => 3, mortar, coping)
  slab(10.65, 29.8, -5.31, -5.71, null, () => 1.81, mortar, coping)
  const cap = () => 3.51
  slab(0, 28.55, 0.074, -0.43, null, () => 3.36, mortar, mortar)
  slab(28.55, 29.8, -0.158, -0.43, null, () => 3.36, mortar, mortar)
  slab(-0.05, 29.83, 0.198, -0.59, () => 3.36, cap, coping, coping)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box } = f
  sections(f)
  masonry(f, 0, 19, -0.45, 3.365, 0.1, false)
  masonry(f, 19, 28.57, -0.45, 3.365, 0.1)
  smallerDoor(f)
  portal(f)
  notice(f)
  const roof = (x, z) => [x, 3.43 - 0.015 * z, z]
  const plan = [[29.8, 0.31], [33.57, 0.31], [33.66, -5.08], [29.8, -5.24]]
  face(plan.map(p => roof(...p)), 0x8d8981, 5)
  for (let i = 1; i < 4; i++) {
    const a = plan[i], b = plan[(i + 1) % 4]
    face([[a[0], -0.48, a[1]], [b[0], -0.48, b[1]], roof(...b), roof(...a)], mortar)
  }
  for (const x of [29.8, 33.57]) {
    face([[x, -0.48, 0.31], [x, -0.48, 0.62], [x, 3.6, 0.62], [x, 3.6, 0.31]], mortar)
  }
  box(29.8, 3.41, 0.25, 33.57, 3.58, 0.613, mortar)
  // Narrow alley beside the arch. The right wall tapers toward the rear.
  const alley = {
    face(points, ...material) {
      face(points.map(([x, y, d]) => [33.576 + 0.0167 * (x - 34) + d, y, 0.62 - (x - 34)]), ...material)
    },
  }
  masonry(alley, 34, 37.14, -0.43, 3.402, 0, false)
}
