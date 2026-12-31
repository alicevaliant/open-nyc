import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'

const stone = 0xc8b59b, cap = 0xecd9be, joint = 0x948577, trim = 0x30373a
const bronze = 0x524d42, glass = 0x617782, muntin = 0x42525a, shadow = 0x28292b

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
    // Carry the cap round the sides without two buried faces at the joint.
    const rim = y => [[x, y, -near], [r, y, -near], [r, y, -far], [x, y, -far]]
    const bottom = rim(45.29), seam = rim(h - 0.12), top = rim(h)
    face(bottom, joint, 0, 0.56)
    face([top[1], top[0], top[3], top[2]], 0x7f7a75, 5, 1.06)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, light = [1, 0.83, 0.82, 0.74][i]
      face([bottom[i], bottom[j], seam[j], seam[i]], joint, 0, light)
      face([seam[i], seam[j], top[j], top[i]], 0x7f7a75, 5, light)
    }
  }
}

// Each flank has a broad stile one third in from the stone pier, not
// two equal bars. The lower rail runs across all four central lights.
function lights(f, l, r, y, h, columns, stile, tint) {
  panel(f, l, y, r, h, -0.115, tint, 9.375)
  for (let i = 1; i < columns; i++) {
    const x = l + i * (r - l) / columns
    if (i === stile) f.box(x - 0.06, y, -0.13, x + 0.06, h, -0.012, trim)
    else panel(f, x - 0.021, y, x + 0.021, h, -0.084, muntin)
  }
  for (const t of [0.25, 0.5, 0.75]) {
    const a = y + t * (h - y)
    if (t === 0.25) f.box(l, a - 0.058, -0.126, r, a + 0.058, -0.034, trim)
    else panel(f, l, a - 0.022, r, a + 0.022, -0.078, muntin)
  }
}

function pair(f, y, h) {
  const { box, length: w } = f, x = w / 2, m = (h + y) / 2
  for (const [l, r, columns, stile] of [[1.37, 2.56, 3, 1], [2.95, w - 2.95, 4, 2], [w - 2.56, w - 1.37, 3, 2]]) {
    const centre = columns === 4
    lights(f, l, r, y + 0.29, m - 0.24, columns, stile, centre ? 0x415360 : glass)
    lights(f, l, r, m + 0.14, h - 0.29, columns, stile, centre ? 0x576d78 : glass)
    if (!centre) box(l, m - 0.24, -0.16, r, m + 0.14, -0.04, 0x37444d)
  }
  for (const l of [2.67, w - 2.93]) box(l, y, -0.14, l + 0.26, m, 0.044, stone)
  trimBands(f, 2.65, w - 2.65, [
    [m - 0.32, m - 0.21, 0, -0.15, 0.081, joint],
    [m - 0.21, m + 0.08, 0.03, -0.16, 0.14, stone],
    [m + 0.06, m + 0.13, 0.06, -0.16, 0.19, cap],
  ])
  box(0, y - 0.23, -0.16, w, y - 0.13, 0.049, joint)
  box(0, y - 0.13, -0.2, w, y + 0.25, 0.09, stone)
  box(0, y + 0.24, -0.2, w, y + 0.29, 0.135, cap)
  // Shallow projecting stone plate with a slim handrail, pickets and returns.
  box(x - 1.29, y - 0.06, 0.06, x + 1.29, y + 0.17, 0.58, stone)
  box(x - 1.24, y + 1.08, 0.39, x + 1.24, y + 1.17, 0.51, bronze)
  for (const l of [x - 1.22, x + 1.14]) box(l, y + 1.08, 0, l + 0.08, y + 1.17, 0.45, bronze)
  bars(f, { x, first: -6, pitch: 0.197, count: 13 }, i => {
    const post = i === 0 || i === 12
    return [[post ? 0.055 : 0.041, y + 0.17, y + 1.08, 0.419, 0.483, post ? bronze : stone]]
  })
}

function entry(f) {
  const { box, face, length: w } = f
  box(0, -0.52, -0.48, 2.22, 3.65, 0, stone)
  box(6.57, -0.52, -0.48, w, 3.65, 0, stone)
  box(2.22, -0.52, -0.58, 6.57, 0.06, 0.11, joint)
  box(2.22, 3, -0.58, 6.57, 3.65, 0, stone)
  panel(f, 2.22, 0, 6.57, 3.1, -0.47, bronze)
  for (const x of [2.33, 3.36, 4.39, 5.42]) {
    panel(f, x, 0.17, x + 0.94, 2.56, -0.405, 0xd1a865, 9.25)
    panel(f, x, 2.65, x + 0.94, 3, -0.405, 0xffdfa2, 9.25)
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
      panel(f, l, y, l + 1.3, y + 0.018, 0.009, 0xb3a18b)
    }
  }
  panel(f, 1.27, bands[0], w - 1.27, 44.62, -0.16, shadow)
  for (const [a, b] of [[1.25, 1.37], [2.56, 2.95], [w - 2.95, w - 2.56], [w - 1.37, w - 1.25]])
    box(a, bands[0], -0.17, b, 44.62, -0.045, trim)
  bands.forEach((y, i) => pair(f, y, bands[i + 1] ?? 44.62))
  box(0, 44.4, -0.25, w, 45.34, 0, stone)
  box(0, 45.78, 0, w, 45.89, 0.08, cap)
}
