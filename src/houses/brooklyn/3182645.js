import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

// The mapped west edge includes a full-depth porch. The wall is behind it.
const white = 0xece8df, cream = 0xdedbd0, shade = 0xb3ada3
const sash = 0xf7f1e4, pane = 0x475563, green = 0x132e29, iron = 0x242321
const slate = 0x86878b, ridge = 0x646467, brick = 0x984f43

// Extrude a gable section; front to rear in paired [depth, elevation] marks.
function section(f, l, r, marks) {
  for (let i = 1; i < marks.length; i++) {
    const [d, y] = marks[i - 1], [e, h] = marks[i]
    for (const x of [l, r]) f.face([[x, -1.4, -d], [x, -1.4, -e], [x, h, -e], [x, y, -d]], cream)
    f.face([[l, y, -d], [r, y, -d], [r, h, -e], [l, h, -e]], slate, 5)
    for (const x of [l, r]) f.face([[x, y - 0.14, -d], [x, h - 0.14, -e], [x, h, -e], [x, y, -d]], white)
  }
  const [d, h] = marks.at(-1)
  panel(f, l, -1.4, r, h, -d, cream)
}

function light(f, x, y, top, w, z, large = false) {
  const l = x - w / 2, r = x + w / 2, mid = (y + top) / 2
  const back = z - (large ? 0.105 : 0.085)
  sashFrame(f, l - 0.077, y, r + 0.077, top, { stiles: [0.077, back, z + 0.04, white] })
  trimBands(f, l, r, [
    [y - 0.073, y, 0.13, z - 0.085, z + 0.098, sash],
    [top, top + 0.075, 0.095, back, z + 0.046, white],
  ])
  if (!large) {
    panel(f, l, y, r, top, z - 0.066, pane, 9.375)
    panel(f, l, mid - 0.025, r, mid + 0.026, z - 0.01, sash)
    return
  }
  // Twelve lights in each sash. The upper one passes behind the meeting rail.
  for (const [bottom, head, glass, color] of [
    [y, mid, z - 0.066, pane], [mid, top, z - 0.1, 0x34404c],
  ]) {
    dividedLight(f, l, bottom, r, head, glass, color, {
      trim: sash, edges: false,
      bars: [{ columns: 4, z: glass + 0.025, half: 0.016 }, { rows: 3, z: glass + 0.033, half: 0.016 }],
    })
  }
  f.box(l, mid - 0.036, z - 0.103, r, mid + 0.036, z - 0.008, sash)
}

function dormer(f, x, peak, pair = false) {
  const w = pair ? 0.94 : 0.62, z = -1.8, end = -5.12, spring = 5.95
  const l = x - w, r = x + w
  for (const [a, sign] of [[l, -1], [r, 1]]) {
    f.face([[a, 4.6, z], [a, 4.6, end], [a, spring, end], [a, spring, z]], cream)
    const eave = a + sign * 0.15
    f.face([[eave, spring, z + 0.15], [eave, spring, end], [x, peak, end], [x, peak, z + 0.15]], slate, 5)
    f.face([[eave, spring, z + 0.15], [eave, spring - 0.083, z + 0.15], [x, peak - 0.083, z + 0.15], [x, peak, z + 0.15]], white)
    f.face([[eave, spring, z + 0.15], [eave, spring, end], [eave, spring - 0.083, end], [eave, spring - 0.083, z + 0.15]], white)
  }
  f.face([[l - 0.15, spring, z], [r + 0.15, spring, z], [x, peak, z]], white)
  for (let y = spring + 0.12; y < peak - 0.09; y += 0.145) {
    const a = (w + 0.14) * (peak - y) / (peak - spring)
    panel(f, x - a, y, x + a, y + 0.022, z + 0.012, shade)
  }
  panel(f, l, 4.55, r, 4.87, z, white)
  panel(f, l, 5.79, r, spring, z, white)
  let left = l
  for (const center of pair ? [x - 0.411, x + 0.411] : [x]) {
    panel(f, left, 4.87, center - 0.325, 5.79, z, white)
    light(f, center, 4.87, 5.79, 0.65, z)
    left = center + 0.325
  }
  panel(f, left, 4.87, r, 5.79, z, white)
}

function roof(f) {
  section(f, 5.32, 18.6, [[1.57, 4.69], [5.92, 7.98], [12.5, 3.9]])
  // Shallow kick over the veranda.
  for (const [d, y, e, h] of [[-0.33, 4.18, 0.4, 4.22], [0.4, 4.22, 1.57, 4.69]]) {
    const strip = [[5.13, y, -d], [18.77, y, -d], [18.77, h, -e], [5.13, h, -e]]
    f.face(strip, slate, 5)
    f.face(strip.map(([x, y, z]) => [x, y - 0.11, z]), cream)
    for (const x of [5.13, 18.77]) f.face([[x, y, -d], [x, h, -e], [x, h - 0.11, -e], [x, y - 0.11, -d]], white)
  }
  trimBands(f, 5.13, 18.77, [
    [3.96, 4.16, 0, -0.21, 0.331, white],
    [4.14, 4.23, 0.04, 0.21, 0.39, ridge],
  ])
  f.box(5.24, 7.916, -6.01, 18.69, 8.003, -5.83, ridge)
  for (const [x, d, h] of [[6, 5.6, 9.09], [17.97, 6.1, 9.22]]) {
    f.box(x - 0.29, 6.66, -d - 0.39, x + 0.29, h, -d + 0.39, brick)
    f.box(x - 0.33, h - 0.31, -d - 0.43, x + 0.33, h - 0.24, -d + 0.43, 0x824237)
    f.box(x - 0.31, h - 0.08, -d - 0.41, x + 0.31, h + 0.02, -d + 0.41, brick)
  }
  dormer(f, 7.11, 6.69)
  dormer(f, 11.88, 7.09, true)
  dormer(f, 16.82, 6.78)
}

// The sunlit end shutter shows inset fields rather than applied plaques.
function shutter(f, l, r, bottom, top, z, rails) {
  const stile = 0.085, rail = 0.12, face = z + 0.106, field = z + 0.064
  const at = [bottom, ...rails, top - rail], frame = 0x214435
  rectReveal(f, l, bottom, r, top, { from: z, to: face, color: green })
  panel(f, l, bottom, r, top, field, green)
  sashFrame(f, l, bottom, r, top, {
    stiles: [stile, face, frame], rails: [rail, face, frame], inset: stile, at,
  })
  for (let i = 1; i < at.length; i++) {
    const y = at[i - 1] + rail
    rectReveal(f, l + stile, y, r - stile, at[i], {
      from: face, to: field, color: frame, light: [1, 0.8, 0.52, 0.69],
    })
  }
}

function wing(f) {
  section(f, 0, 5.32, [[0.03, 3.35], [4.26, 6.02], [10.53, 2.7], [11.45, 2.66]])
  panel(f, 0, -1.4, 5.32, 3.35, -0.03, cream)
  // The glimpse of glass at the left edge is behind the first post. The
  // wing front projects left of that glass; fit the door on its return.
  f.box(5.32, 0.74, -1.24, 5.39, 1.78, -0.2, white)
  f.box(5.32, 2.63, -1.24, 5.39, 2.8, -0.2, white)
  for (const z of [-1.24, -0.3]) f.box(5.32, 1.78, z, 5.39, 2.63, z + 0.1, white)
  f.face([[5.34, 1.78, -0.3], [5.34, 1.78, -1.14], [5.34, 2.63, -1.14], [5.34, 2.63, -0.3]], pane, 9.375)
  f.box(5.34, 1.78, -0.74, 5.37, 2.63, -0.7, shade)
  f.box(5.39, 1.57, -0.47, 5.435, 1.68, -0.36, iron)
  f.box(5.32, 0.72, -1.27, 5.45, 0.775, -0.17, shade)
  // Paired dark panels between the return and the first shuttered sash.
  for (const x of [5.33, 5.72]) shutter(f, x, x + 0.38, 0.76, 2.82, -1.57, [1.51])
  f.box(-2.8, -1.4, -9.86, 0.04, 2.59, -2.71, cream)
  f.face([[-2.88, 2.59, -2.62], [-2.88, 2.59, -9.9], [0, 3.51, -9.9], [0, 3.51, -2.62]], slate, 5)
  for (const d of [2.71, 9.86]) f.face([[-2.8, 2.59, -d], [0, 2.59, -d], [0, 3.51, -d]], cream)
  f.box(7.83, -1.4, -14.14, 14.92, 3.58, -12.45, cream)
  f.face([[7.8, 3.95, -12.4], [14.96, 3.95, -12.4], [14.96, 3.58, -14.26], [7.8, 3.58, -14.26]], slate, 5)
  for (const x of [7.83, 14.92]) f.face([[x, 3.58, -12.45], [x, 3.94, -12.45], [x, 3.58, -14.14]], cream)
}

function front(f) {
  const z = -1.57
  function boards(l, a, r, b) {
    panel(f, l, a, r, b, z, 0xd3cec2)
    for (let y = 0.96; y < b - 0.012; y += 0.224) {
      if (y > a) panel(f, l, y, r, y + 0.012, z + 0.008, 0xbdb7ac)
    }
  }
  panel(f, 5.32, -1.4, 18.6, 0.72, z, shade)
  let start = 5.32
  for (const x of [7.05, 9.07, 11.88, 14.72, 16.83]) {
    const entry = x === 11.88, w = entry ? 0.57 : 0.386, low = entry ? 0.9 : 1.69
    const l = x - w, r = x + w
    boards(start, 0.72, l, 3.25)
    boards(l, 0.72, r, low)
    start = r
    for (const side of [-1, 1]) {
      const a = side < 0 ? l - 0.12 - w : r + 0.12
      shutter(f, a, a + w, low - 0.055, 3.29, z, entry ? [1.47, 2.54] : [2.19, 2.7])
      const hinge = side < 0 ? a + w : a
      for (const y of [low, 3.2]) f.box(hinge - 0.07, y, z + 0.025, hinge + 0.07, y + 0.035, z + 0.126, iron)
    }
    if (!entry) {
      light(f, x, low, 3.25, 2 * w, z, true)
      continue
    }
    panel(f, l, 0.9, r, 3.25, z - 0.07, cream)
    for (const a of [l - 0.086, r]) f.box(a, 0.89, z - 0.1, a + 0.086, 3.25, z + 0.04, white)
    for (const a of [l + 0.073, x + 0.037]) {
      for (const [y, h] of [[1, 1.47], [1.54, 1.83], [2.01, 2.62], [2.68, 3.12]]) {
        f.box(a, y, z - 0.07, a + 0.455, h, z - 0.023, white)
      }
      f.box(a + 0.18, 2.85, z - 0.03, a + 0.27, 2.94, z + 0.022, iron)
    }
    f.box(x - 0.02, 2.43, z - 0.03, x + 0.02, 2.65, z + 0.04, iron)
    f.box(l - 0.15, 0.72, z - 0.1, r + 0.15, 0.91, z + 0.32, white)
    f.box(l - 0.16, 3.25, z - 0.1, r + 0.16, 3.39, z + 0.098, white)
  }
  boards(start, 0.72, 18.6, 3.25)
  boards(5.32, 3.25, 18.6, 3.79)
  start = 5.32
  for (const x of [7.05, 11.47, 12.29, 16.83]) {
    boards(start, 3.79, x - 0.328, 4.37)
    panel(f, x - 0.328, 3.79, x + 0.328, 4.37, z - 0.03, pane, 9.375)
    sashFrame(f, x - 0.39, 3.79, x + 0.39, 4.37, {
      stiles: [0.062, z - 0.04, z + 0.04, white],
    })
    f.box(x - 0.39, 4.37, z - 0.04, x + 0.39, 4.43, z + 0.04, white)
    f.box(x - 0.39, 3.72, z - 0.04, x + 0.39, 3.79, z + 0.065, sash)
    start = x + 0.328
  }
  boards(start, 3.79, 18.6, 4.37)
  boards(5.32, 4.37, 18.6, 4.69)
}

function porch(f) {
  f.box(5.21, 0.51, -1.6, 18.72, 0.72, 0.29, white)
  f.box(5.21, 0.69, -1.58, 18.72, 0.731, 0.32, shade)
  f.box(5.29, -1.4, -1.58, 18.66, 0.51, 0.01, green)
  for (let x = 5.39; x < 18.6; x += 0.085) panel(f, x, 0.06, x + 0.026, 0.48, 0.021, 0x35483e)
  for (let y = 0.08; y < 0.49; y += 0.087) panel(f, 5.31, y, 18.65, y + 0.021, 0.03, 0x35483e)
  for (const x of [5.32, 7.86, 10.5, 13.26, 16.02, 18.62]) {
    f.box(x - 0.141, -1.4, -0.19, x + 0.141, 0.51, 0.147, brick)
    f.box(x - 0.136, 0.72, -0.136, x + 0.136, 0.826, 0.136, white)
    const point = (i, y, r) => [x + Math.sin(i * Math.PI / 6) * r, y, Math.cos(i * Math.PI / 6) * r]
    for (const [a, r, b, s] of [[0.826, 0.112, 0.878, 0.097], [0.878, 0.097, 3.8, 0.084], [3.8, 0.084, 3.92, 0.13]]) {
      for (let i = 0; i < 12; i++) f.face([point(i, a, r), point(i+1, a, r), point(i+1, b, s), point(i, b, s)], sash)
    }
    f.box(x - 0.14, 3.915, -0.14, x + 0.14, 3.97, 0.14, sash)
  }
  lettering(f, '1669', 11.88, 0.526, 0.301, 0.57, 0.143, iron)
  for (let i = 0; i < 3; i++) {
    const d = 0.625 + 0.319 * i
    f.box(10.53, -1.4, 0.174, 13.23, 0.51 - 0.17 * i, d, cream)
    f.box(10.51, 0.481 - 0.17 * i, d - 0.3, 13.25, 0.515 - 0.17 * i, d + 0.016, shade)
  }
  f.box(11.864, 3.38, -1, 11.896, 4.45, -0.97, iron)
  f.box(11.784, 3.23, -1.08, 11.976, 3.44, -0.89, iron)
  panel(f, 11.815, 3.257, 11.945, 3.415, -0.88, 0xb2a483)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -2)
  roof(f)
  wing(f)
  front(f)
  porch(f)
}
