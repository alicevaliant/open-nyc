import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'

// King Manor, Jamaica. South wall in x; negative z follows the long rear wing.
const board = 0xe1d4bc, seam = 0xc7bba7, trim = 0xf5eddc, shade = 0xbcae9b
const glass = 0x3c4147, shutter = 0x262328, ink = 0x1f1e22, roof = 0x463f40
const bays = [2.6, 5.71, 9.89, 14, 17.79]

// Clip the laps at each opening, keeping the same course line through all bays.
function siding(f, l, y, r, h, porch = false) {
  const pitch = 0.304
  for (let i = Math.floor(y / pitch); i * pitch < h; i++) {
    const bottom = i * pitch, top = (i + 1) * pitch
    const a = Math.max(y, bottom), b = Math.min(h, top)
    const edge = (x, v) => [x, v, 0.015 * (top - v) / pitch]
    // Less light reaches the wall under the deep porch, especially at the head.
    const light = porch ? 0.88 - 0.09 * a : 1
    const line = Math.min(b, Math.max(a, top - 0.046))
    if (a < line) f.face([edge(l, a), edge(r, a), edge(r, line), edge(l, line)], board, 0, light)
    if (line < b) f.face([edge(l, line), edge(r, line), edge(r, b), edge(l, b)], 0xd4c8b2, 0, light)
    if (a === bottom) {
      f.face([[l, a, 0], [r, a, 0], edge(r, a), edge(l, a)], seam, 0, light)
    }
  }
}

function windowBay(f, x, y, h) {
  const { box } = f, l = x - 0.54, r = x + 0.54
  panel(f, l, y, r, h, -0.116, glass, 9.375)
  for (const edge of [l, r]) {
    box(edge - 0.04, y, -0.125, edge + 0.04, h, 0.062, trim)
    const a = edge < x ? l - 0.556 : r + 0.056
    box(a, y, 0.016, a + 0.5, h, 0.093, shutter)
    for (const s of [y, (y + h) / 2]) {
      const t = (h - y) / 2
      panel(f, a + 0.046, s + 0.053, a + 0.454, s + t - 0.053, 0.099, ink)
      for (let i = 1; i < 12; i++) {
        const v = s + i * t / 12
        panel(f, a + 0.052, v, a + 0.448, v + 0.028, 0.11, 0x343034)
      }
    }
  }
  // The narrower muntins sit behind the more prominent meeting rail.
  for (const dx of [-0.166, 0.166]) box(x + dx - 0.03, y, -0.117, x + dx + 0.03, h, -0.082, shade)
  for (let i = 1; i < 4; i++) {
    const v = y + (h - y) * i / 4, bar = i === 2 ? 0.04 : 0.03
    box(l, v - bar, -0.117, r, v + bar, -0.065, i === 2 ? board : shade)
  }
  box(l - 0.081, y - 0.062, -0.129, r + 0.081, y + 0.046, 0.139, trim)
  box(l - 0.081, h - 0.039, -0.129, r + 0.081, h + 0.049, 0.106, trim)
}

function crown(f) {
  // A low segmental pediment springs from the span of the open shutters.
  f.box(8.51, 6.77, 0, 11.27, 6.88, 0.176, trim)
  // Two bright lips with a shadowed bed between them. Keep the profile
  // inside the ledge at the springing.
  const profile = [
    [6.80, 7.29, 0.084, board], [6.82, 7.35, 0.135, shade], [6.84, 7.41, 0.135, trim],
    [6.86, 7.47, 0.17, 0x9e907e], [6.88, 7.54, 0.17, trim], [6.88, 7.54, 0, board],
  ]
  const point = (i, [y, peak, z]) => {
    const u = i / 10 - 1
    return [9.89 + 1.141 * u, y + (peak - y) * (1 - u * u), z]
  }
  for (let i = 0; i < 20; i++) {
    f.face([point(i, profile[0]), point(i + 1, profile[0]), [9.89, 6.80, 0.084]], board)
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      const strip = [point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)]
      f.face(strip, b[3])
    }
  }
  f.box(9.35, 4.57, 0.02, 10.43, 4.85, 0.055, shade)
  panel(f, 9.41, 4.63, 10.37, 4.79, 0.065, trim)
}

function door(f) {
  const { box } = f
  // The transom sits above the door alone, not across both sidelights.
  const frame = 0xc5b79f, recess = -0.18
  sashFrame(f, 8.77, 0.4, 11.01, 3.02, { stiles: [0.125, recess, 0.063, frame] })
  sashFrame(f, 9.135, 0.4, 10.645, 3.02, { stiles: [0.175, recess, 0.063, frame] })
  box(8.77, 3.02, recess, 11.01, 3.12, 0.073, frame)
  box(8.77, 3.39, recess, 11.01, 3.51, 0.094, shade)
  sashFrame(f, 8.77, 3.12, 11.01, 3.39, { stiles: [0.59, recess, 0.063, shade] })
  panel(f, 9.31, 0.54, 10.47, 3.02, recess, ink)
  for (const x of [9.41, 9.93]) {
    for (const y of [0.71, 1.5, 2.29]) {
      box(x, y, recess, x + 0.44, y + 0.64, -0.15, 0x363036)
      panel(f, x + 0.05, y + 0.054, x + 0.39, y + 0.586, -0.138, shutter)
    }
  }
  box(10.32, 1.59, -0.138, 10.39, 1.67, -0.08, 0xb99363)
  panel(f, 9.36, 3.12, 10.42, 3.39, recess, glass, 9.375)
  for (let i = 1; i < 4; i++) {
    const x = 9.36 + 1.06 * i / 4
    panel(f, x - 0.012, 3.12, x + 0.012, 3.39, -0.16, shade)
  }
  for (const x of [8.895, 10.645]) {
    box(x, 0.4, recess, x + 0.24, 1.43, 0.042, frame)
    panel(f, x, 1.43, x + 0.24, 3.02, recess, glass, 9.375)
    for (let i = 1; i < 5; i++) {
      const y = 1.43 + i * 1.59 / 5
      panel(f, x, y - 0.016, x + 0.24, y + 0.016, -0.16, shade)
    }
  }
}

function elevation(f) {
  const w = 21.61
  // Reserve the entire centre opening between the two inner ground-floor sashes.
  const left = bays[1] + 0.54, right = bays[3] - 0.54
  for (const [l, r] of [[0, left], [right, w]]) {
    siding(f, l, 0.16, r, 1.39)
    siding(f, l, 3.25, r, 3.51)
  }
  siding(f, left, 0.16, 8.77, 3.51, true)
  siding(f, 11.01, 0.16, right, 3.51, true)
  siding(f, 8.77, 0.16, 11.01, 0.4, true)
  siding(f, 0, 3.51, w, 4.89)
  siding(f, 0, 6.74, w, 7.9)
  for (const [y, h] of [[1.39, 3.25], [4.89, 6.74]]) {
    let last = 0
    for (const x of bays) {
      if (x === bays[2] && y < 2) {
        last = right
        continue
      }
      if (last < x - 0.54) siding(f, last, y, x - 0.54, h)
      windowBay(f, x, y, h)
      last = x + 0.54
    }
    siding(f, last, y, w, h)
  }
  f.box(-0.05, -0.45, -12.09, w + 0.05, 0.162, 0.044, 0x948a7e)
  for (const x of [0, w - 0.087]) f.box(x, 0.14, 0, x + 0.087, 7.79, 0.05, trim)
  crown(f)
  door(f)
}

function column(f, x) {
  for (const y of [0.39, 3.42]) f.box(x - 0.231, y, 2.089, x + 0.231, y + 0.095, 2.551, trim)
  const levels = [[0.45, 0.21], [0.53, 0.214], [0.58, 0.176], [3.27, 0.152], [3.3, 0.171], [3.34, 0.166], [3.43, 0.217]]
  const point = (i, [y, r]) => [x + r * Math.cos(i * Math.PI / 7), y, 2.32 + r * Math.sin(i * Math.PI / 7)]
  for (let i = 0; i < 14; i++) {
    const light = 0.82 + 0.16 * Math.sin((i + 2.5) * Math.PI / 7)
    for (let j = 1; j < levels.length; j++) {
      const a = levels[j - 1], b = levels[j]
      f.face([point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)], trim, 0, light)
    }
  }
}

function portico(f) {
  const { box, face } = f
  for (let i = 0; i < 3; i++) {
    const z = 3.29 - i * 0.317, y = (i + 1) * 0.133
    box(6.23, -0.21, -0.025, 13.55, y, z, 0x75685e)
    box(6.224, y - 0.03, z - 0.09, 13.556, y + 0.006, z + 0.02, 0x908279)
  }
  box(9.19, 0.395, -0.18, 10.58, 0.54, 0.46, 0x998572)
  for (const x of [6.52, 8.52, 11.42, 13.31]) column(f, x)
  box(6.23, 3.51, -0.03, 13.55, 4.12, 2.592, board)
  box(6.18, 3.54, -0.03, 13.6, 3.63, 2.635, trim)
  for (let i = 0; i < 68; i++) {
    const x = 6.243 + i * 0.108
    box(x, 3.62, 2.588, x + 0.058, 3.706, 2.665, trim)
  }
  box(6.18, 3.708, -0.03, 13.6, 3.754, 2.685, trim)
  box(6.12, 4.02, -0.03, 13.66, 4.155, 2.741, trim)
  box(6.08, 4.152, -0.03, 13.7, 4.204, 2.8, roof)
  const a = [6.08, 4.204, 2.8], b = [13.7, 4.204, 2.8], l = [8.2, 4.47, 0], r = [11.58, 4.47, 0]
  face([a, b, r, l], 0x65605c)
  face([a, l, [6.08, 4.204, 0]], 0x555054)
  face([b, [13.7, 4.204, 0], r], roof)
}

function stack(f, x) {
  const l = x - 0.86, r = x + 0.86
  f.box(l, 12.11, -6.51, r, 14.57, -5.37, 0x9a695a)
  for (let row = 0; row < 23; row++) {
    const y = 12.52 + 0.088 * row
    panel(f, l, y, r, y + 0.011, -5.36, 0xb99b84)
    for (let i = 0; i < 8; i++) {
      const a = l + i * 0.214 + (row % 2) * 0.107
      panel(f, a, y + 0.011, a + 0.011, y + 0.088, -5.36, 0xb99b84)
      if ((row + i * 3) % 5 === 1) panel(f, a + 0.011, y + 0.011, Math.min(r, a + 0.214), y + 0.088, -5.36, 0x805144)
    }
  }
  f.box(l - 0.03, 14.51, -6.54, r + 0.03, 14.59, -5.34, 0x7a5750)
  f.box(l - 0.058, 12.19, -6.562, r + 0.058, 12.762, -5.318, 0x544a48)
}

function gambrel(f) {
  const { face, box } = f
  const profile = [[-0.35, 7.96], [3.743, 11.844], [5.855, 12.702], [7.952, 11.829], [12.03, 7.94]]
  for (let i = 1; i < profile.length; i++) {
    const [d, y] = profile[i - 1], [e, t] = profile[i]
    const n = Math.round(Math.hypot(t - y, e - d) / 0.157)
    const point = (u, s) => [u, y + (t - y) * s, -d - (e - d) * s]
    for (let j = 0; j < n; j++) {
      const a = j / n, b = (j + 0.82) / n, c = (j + 1) / n
      const tint = i === 2 || i === 3 ? 0x453f3e : [0x484142, 0x4a4342, 0x494241, 0x4c4544][j % 4]
      face([point(-0.16, a), point(21.73, a), point(21.73, b), point(-0.16, b)], tint)
      face([point(-0.16, b), point(21.73, b), point(21.73, c), point(-0.16, c)], roof)
    }
    for (const x of [0, 21.61]) {
      face([point(x, 0), point(x, 1), [x, 7.8, -e], [x, 7.8, -d]], board)
    }
  }
  for (const x of [0, 21.61]) {
    face([[x, 0.15, 0], [x, 0.15, -12.03], [x, 7.8, -12.03], [x, 7.8, 0]], board)
  }
  panel(f, 0, 0.15, 21.61, 7.8, -12.03, board)
  box(-0.18, 7.72, -0.05, 21.79, 7.85, 0.327, trim)
  box(-0.219, 7.85, -0.06, 21.829, 7.96, 0.425, trim)
  for (let j = 0; j < 51; j++) {
    const x = 0.072 + 0.427 * j
    box(x, 7.634, -0.016, x + 0.114, 7.729, 0.25, shade)
  }
  for (const d of [3.743, 7.952]) box(-0.16, 11.727, -d - 0.072, 21.73, 11.895, -d + 0.099, 0x302c2d)
  for (const x of [3.7, 15.72]) stack(f, x)
}

// The scan breaks twice along the wing: a shed beside the near gable,
// then a lower, offset gable at the rear with a narrower termination.
function crossRoof(f, d, end, section) {
  for (let j = 1; j < section.length; j++) {
    const [x, y] = section[j - 1], [u, h] = section[j]
    f.face([[x, y, -d], [u, h, -d], [u, h, -end], [x, y, -end]], x < 17 ? 0x625855 : roof)
    for (const dep of [d, end]) {
      panelSlant(f, x, y, u, h, -dep)
    }
  }
  for (const [x, y] of [section[0], section.at(-1)]) {
    f.face([[x, -0.28, -d], [x, -0.28, -end], [x, y, -end], [x, y, -d]], board)
  }
}

function panelSlant(f, x, y, u, h, z) {
  f.face([[x, -0.28, z], [u, -0.28, z], [u, h, z], [x, y, z]], board)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -1.78)
  elevation(f)
  portico(f)
  gambrel(f)
  crossRoof(f, 12, 24.39, [[13.03, 4.64], [16.35, 6.97], [19.9, 4.58]])
  crossRoof(f, 12, 24.39, [[19.87, 3.4], [21.86, 2.8]])
  crossRoof(f, 24.36, 29.72, [[13.25, 2.47], [16.52, 3.12]])
  crossRoof(f, 24.36, 33.81, [[16.5, 2.86], [17.24, 3.45], [19.17, 4.83], [21.97, 2.7]])
  f.box(19.14, 4.09, -32.8, 19.98, 7.8, -31.88, 0x945c4e)
}
