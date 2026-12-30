import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const gold = 0xf0c836, honey = 0xcda028, glint = 0xf6d255, ochre = 0xbf932a
const dark = 0x3f4848, steel = 0x929a97, edge = 0xd3d3c6, concrete = 0x9a988d
const green = 0x24795d, deep = 0x155743, pale = 0x458e70
const sill = 3.36, inner = 12.6

// In plan x runs south on Brooklyn Avenue, d east on St Marks Avenue.
// The ridges crest at different distances from the shared corner.
function height(x, d) {
  const west = 8.7376 + x * (0.14525 - 0.0014106 * x - 0.0028592 * d) + d * (0.18127 - 0.0035243 * d)
  const north = 8.4109 + d * (0.17164 - 0.0018423 * d - 0.0041763 * x) + x * (0.20774 - 0.003559 * x)
  const weight = Math.max(0, Math.min(1, (x - d + 7) / 14))
  return west * weight + north * (1 - weight)
}

function roof({ face, box }, length) {
  const p = (x, d) => [x, height(x, d), -d]
  function tile(a, b, d, e) {
    face([p(a, d), p(b, d), p(b, e), p(a, e)], 0xb3ac93, 5)
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 2.1, b = a + 2.1
    for (let j = 0; j < 6; j++) tile(a, b, j * 2.1, (j + 1) * 2.1)
    for (let j = 0; j < 32; j++) {
      const s = inner + j * (length - inner) / 32, t = s + (length - inner) / 32
      const d = inner + j * (81.22 - inner) / 32, e = d + (81.22 - inner) / 32
      tile(s, t, a, b)
      tile(a, b, d, e)
      if (i === 5) {
        face([p(s, b), p(t, b), [t, 0, -b], [s, 0, -b]], honey)
        face([p(b, d), p(b, e), [b, 0, -e], [b, 0, -d]], ochre)
      }
    }
    face([p(length, a), p(length, b), [length, -1, -b], [length, -1, -a]], gold)
    face([p(a, 81.22), p(b, 81.22), [b, -1, -81.22], [a, -1, -81.22]], gold)
  }
  box(12.58, -1.1, -55.65, 56.98, 4.6, -12.58, concrete)
  // Low roof interruptions around the four high clusters in the scan.
  for (const [x, d, y] of [[27.5, 27, 6.46], [46.5, 27, 6.83], [27.5, 44, 6.55], [46.5, 44, 6.79]]) {
    box(x - 3.6, 4.5, -d - 2.55, x + 3.6, y, -d + 2.55, steel)
  }
  box(57, -1.08, -20.04, 61.52, 8.34, -12.57, concrete)
  box(61.49, -1.1, -16.49, 71.77, 8.34, -12.58, concrete)
  box(61.48, -1.12, -22.71, 76.38, 9.72, -16.46, steel)
  box(12.55, -1.1, -70.29, 16.57, 8.42, -55.63, concrete)
  box(16.55, -1.09, -73.8, 22.53, 9.66, -59.98, steel)
}

function band({ face }, length, west) {
  // Upper skin returns gently toward the roof edge; reveal under the overhang.
  const point = (s, y, z = 0) => west ? [s, y, z] : [-z, y, -s]
  const top = s => west ? height(s, 0) : height(0, s)
  const skin = (s, y, z = 0) => point(s, y, 0.38 * (top(s) - y) / (top(s) - sill) + z)
  for (let i = 0; i < 72; i++) {
    const a = i * length / 72, b = (i + 1) * length / 72
    face([skin(a, sill), skin(b, sill), skin(b, top(b)), skin(a, top(a))], i % 6 ? gold : glint)
    face([skin(a, sill), skin(b, sill), point(b, sill, -2.42), point(a, sill, -2.42)], ochre, 0, 0.62)
    if (i > 1) face([skin(a, sill, 0.014), skin(a + 0.022, sill, 0.014),
      skin(a - 1.43, top(a - 1.43), 0.014), skin(a - 1.452, top(a - 1.452), 0.014)], honey)
  }
  if (!west) {
    face([point(0, sill, 0.38), [0, sill, 0.38], point(0, top(0))], gold)
    return
  }
  // Silver rims around the small, widely spaced round lights.
  for (const [x, y] of [[21.585, 5.578], [30.401, 6.211], [33.362, 6.24], [43.812, 5.968]]) {
    const at = (i, r, depth) => skin(x + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12), depth)
    for (let i = 0; i < 24; i++) {
      face([at(i, 0.27, 0.042), at(i + 1, 0.27, 0.042), at(i + 1, 0.235, 0.09), at(i, 0.235, 0.09)], dark)
      face([at(i, 0.235, 0.09), at(i + 1, 0.235, 0.09), at(i + 1, 0.211, 0.031), at(i, 0.211, 0.031)], edge)
      face([at(i, 0.211, 0.031), at(i + 1, 0.211, 0.031), skin(x, y, 0.031)], 0x7e9189, 9.375)
    }
  }
}

function frontage({ box, face }, length) {
  function panel(l, y, r, h, d, c, kind = 0) {
    face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], c, kind)
  }
  // Keep the soffit open below the long yellow volume. Back the glass
  // with a continuous dark frame; the end returns close against the street.
  box(0, -1.22, -2.42, 2.36, sill, 0, concrete)
  box(2.31, -1.24, -81.22, 2.44, sill, -2.39, steel)
  box(2.35, -1.21, -2.48, length, sill, -2.4, dark)
  box(58.7, -1.19, -2.39, length, sill, 0.06, concrete)
  for (const [start, end, count] of [[2.38, 16, 12], [28.29, 58.7, 26]]) {
    const step = (end - start) / count
    for (let i = 0; i < count; i++) {
      const x = start + i * step
      panel(x, -0.36, x + step - 0.055, 3.29, -2.37, 0x52675f, 9.375)
      box(x - 0.057, -0.37, -2.41, x, 3.33, -2.32, steel)
    }
    box(start, 2.6, -2.42, end, 2.66, -2.31, steel)
  }
  box(28.35, -0.42, -2.32, 37.42, 0.56, -1.34, concrete)
  box(28.47, 0.55, -2.24, 37.31, 0.81, -1.46, 0x415f3c)
  box(16, -1.2, -2.45, 28.29, 0.13, 0.35, concrete)
  box(16, 0.13, -2.44, 28.29, sill, 0.36, green)
  for (let i = 0; i < 10; i++) {
    const y = 0.147 + i * 0.313
    panel(16, y, 28.29, y + 0.012, 0.385, deep)
    panel(16, y + 0.012, 28.29, y + 0.018, 0.385, pale)
  }
  for (const x of [16, 22.14, 28.21]) box(x, 0.13, 0.35, x + 0.08, sill, 0.42, deep)
  box(15.97, 3.27, 0.33, 28.32, sill, 0.44, pale)
  lettering({ face }, "BROOKLYN CHILDREN'S MUSEUM", 18.255, 2.34, 0.466, 3.03, 0.171, 0xd9d9cf, 1.12, 0)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f, f.length)
  band(f, f.length, true)
  band(f, 81.22, false)
  frontage(f, f.length)
}
