import { rowFrame } from '../../row-frame.js'

// From the inland end towards the channel; positive z faces the basin path.
const concrete = 0xb8ab95, light = 0xd3c7b3, shade = 0x857b70, dark = 0x302f33
const steel = 0x665f5a, frame = 0x93887c, brick = 0x875f4f, roof = 0x545155
const pitch = 3.662, middle = 0.94, last = middle + 34 * pitch
const radius = 3.21, near = -3.2, far = near - 4 * pitch

// The two repeating rhythms are different: 3.66 m flutes, 5.49 m gallery lights.
// Draw the exposed portions of the cylinder skins; the interior is not surveyed.
function silos({ face }) {
  const half = Math.asin(pitch / (2 * radius))
  const cap = 33.28
  function strip(x, z, a, b, steps, bay) {
    const p = (i, y) => {
      const angle = a + (b - a) * i / steps
      return [x + radius * Math.sin(angle), y, z + radius * Math.cos(angle)]
    }
    for (let i = 0; i < steps; i++) {
      const patch = (y, h, color, light) => face([p(i, y), p(i + 1, y), p(i + 1, h), p(i, h)], color, 0, light)
      const t = a + (b - a) * (i + 0.5) / steps
      const sun = 0.8 + 0.21 * Math.sin(t + 0.49)
      const tint = [concrete, 0xb3a796, 0xbfb5a6, 0xbcb09d][bay % 4]
      // Broad weathered top and bottom zones and alternating tones on the flanks.
      patch(-1.6, 3.1, shade, sun)
      const worn = 0.91 + ((i * 7 + bay * 5) % 13) * 0.011
      const fade = j => {
        const [u, , v] = p(j, 0)
        return 22.5 + 2.5 * Math.sin(1.37 * u + 2.53 * v) + Math.cos(5.1 * u)
      }
      const edgeL = p(i, fade(i)), edgeR = p(i + 1, fade(i + 1))
      face([p(i, 3.1), p(i + 1, 3.1), edgeR, edgeL], tint, 0, sun * worn)
      face([edgeL, edgeR, p(i + 1, cap), p(i, cap)], 0xa79b8c, 0, sun * worn)
      if (t > -1.65 && t < 1) {
        for (const y of [23.9, 25.46, 27.24, 29.15]) {
          const band = (j, h) => {
            const [u, , v] = p(j, h)
            return [u + 0.008 * (u - x), h, v + 0.008 * (v - z)]
          }
          face([band(i, y), band(i + 1, y), band(i + 1, y + 0.055), band(i, y + 0.055)], concrete, 0, sun)
        }
      }
      face([p(i, cap), p(i + 1, cap), [x, cap, z]], shade, 5)
    }
  }
  for (let i = 0; i < 35; i++) {
    const x = middle + i * pitch
    for (const side of [0, 1]) {
      const mid = side * Math.PI
      const left = (side ? i === 34 : i === 0) ? Math.PI / 2 + half : half
      const right = (side ? i === 0 : i === 34) ? Math.PI / 2 + half : half
      strip(x, side ? far : near, mid - left, mid + right, !i || i === 34 ? 10 : 7, i)
    }
  }
  for (let j = 1; j < 4; j++) {
    strip(middle, near - j * pitch, -Math.PI / 2 - half, -Math.PI / 2 + half, 7, j)
    strip(last, near - j * pitch, Math.PI / 2 - half, Math.PI / 2 + half, 7, j)
  }
}

// North end elevations use the same window details as the long west face.
function endAt(f, x) {
  return {
    face: (points, ...args) => f.face(points.map(([t, y, z]) => [x - z, y, t]), ...args),
    box: (l, y, z, r, h, d, c) => f.box(x - d, y, l, x - z, h, r, c),
  }
}

function panel({ face }, l, y, r, h, z, color) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color)
}

function opening(f, x, y, z, w, h, bars = 3) {
  const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2
  f.box(l - 0.09, b - 0.1, z - 0.05, r + 0.09, t + 0.09, z + 0.1, frame)
  panel(f, l, b, r, t, z + 0.12, 0x21242a)
  for (let i = 1; i < bars; i++) {
    const a = l + i * w / bars, q = b + i * h / bars
    panel(f, a - 0.027, b, a + 0.027, t, z + 0.15, steel)
    panel(f, l, q - 0.025, r, q + 0.025, z + 0.16, steel)
  }
  f.box(l - 0.1, b - 0.12, z, r + 0.1, b, z + 0.21, shade)
}

function gallery(f) {
  const { box, face } = f
  box(-2.41, 33.22, -18.03, 128.58, 37.24, near, 0x544d49)
  box(0.88, 33.22, -21.18, 125.56, 37.25, -0.15, steel)
  box(0.72, 37.03, -21.35, 125.68, 37.27, 0.13, light)
  box(-2.6, 37.04, -18.12, 128.79, 37.26, -3.02, shade)
  box(0.79, 33.2, -21.26, 125.56, 33.46, 0.04, shade)
  for (const x of [middle, last]) {
    for (const z of [near, far]) {
      const open = x === middle && z === near
      const point = (i, y) => {
        const angle = Math.PI * i / 12
        return [x + (x === middle ? -1 : 1) * 3.35 * Math.sin(angle), y,
          z + (z === near ? 1 : -1) * 3.2 * Math.cos(angle)]
      }
      for (let i = 0; i < 6; i++) {
        for (const [y, h, color] of [[33.25, 33.46, shade], [37, 37.27, light]]) {
          face([point(i, y), point(i+1, y), point(i+1, h), point(i, h)], color)
          face([point(i, h), point(i+1, h), [x, h, z]], roof, 5)
        }
        if (open) {
          const [a, , b] = point(i, 0)
          box(a - 0.06, 33.36, b - 0.06, a + 0.06, 37, b + 0.06, frame)
        } else face([point(i, 33.46), point(i+1, 33.46), point(i+1, 37), point(i, 37)], steel)
      }
    }
  }
  for (let i = 0; i < 23; i++) {
    const x = 1.88 + 5.49 * i
    opening(f, x, 35.25, -0.15, 1.69, 2.19, 4)
    if (i % 3 === 1) box(x + 2.54, 33.24, -0.18, x + 2.66, 37.08, 0.14, dark)
  }
  for (const x of [10.08, 35.73]) {
    box(x - 0.09, 0, -0.63, x + 0.09, 33.28, -0.21, dark)
    box(x - 0.24, 33.09, -0.42, x + 0.24, 33.44, 0.14, dark)
  }
  for (const z of [-15.01, -10.61, -6.17]) opening(endAt(f, -2.41), z, 35.04, 0, 1.81, 2.3, 4)
}

function towers(f) {
  const { box } = f
  // Near headhouse, long workhouse, then free-standing-looking shaft on the low return.
  box(0.42, 37.15, -14.74, 8.93, 51.1, -6.47, 0x685f59)
  box(0.2, 50.85, -14.95, 9.2, 51.36, -6.3, shade)
  box(0.35, 49.97, -14.81, 9, 50.2, -6.4, dark)
  for (const y of [43.45, 49.53]) {
    opening(f, 4.43, y, -6.47, 1.76, y < 45 ? 2.53 : 1.25, 4)
    opening(endAt(f, 0.42), -10.69, y, 0, 1.77, y < 45 ? 2.6 : 1.28)
  }
  box(84.85, 37.14, -15, 126.04, 57.75, -6.39, 0x706965)
  box(84.2, 57.46, -15.3, 126.58, 57.92, -6.1, shade)
  box(84.51, 56.98, -15.12, 126.18, 57.42, -6.32, dark)
  for (let i = 0; i < 6; i++) {
    const x = 86.91 + 7.42 * i
    for (const y of [43.72, 50.08, 56.44]) opening(f, x, y, -6.39, 1.53, y > 55 ? 1.12 : 2.44, 2)
  }
  box(145.79, -1.65, 4.68, 155.93, 31.91, 9.91, concrete)
  box(145.68, 31.86, 4.6, 156.15, 32.18, 10.08, steel)
  opening(endAt(f, 145.79), 7.41, 25.85, 0, 1.65, 2.22, 2)
  opening(f, 151.33, 30.52, 9.91, 2.82, 1.15, 2)
  opening(f, 151.33, 17.07, 9.91, 1.59, 2.34, 2)
}

function wings(f) {
  const { box } = f
  // Basin-side annex. Only the two top rows at its near end are clear in the photograph.
  box(73.96, -1.64, -1.15, 145.88, 15.24, 4.81, brick)
  box(73.84, 15.13, -1.18, 146, 15.4, 4.97, roof)
  for (const y of [10.76, 13.73]) {
    opening(endAt(f, 73.96), 2.66, y, 0, 1.95, 1.65, 2)
    opening(f, 77.15, y, 4.81, 2.46, 1.62, 2)
  }
  box(145.64, -1.63, -5.07, 156.03, 12.92, 4.76, concrete)
  box(128.32, -1.6, -16.52, 135.22, 20.22, -5.01, shade)
  box(135.22, -1.6, -16.55, 138.8, 14.41, -1.12, concrete)
  box(138.8, -1.6, -16.67, 145.71, 6.11, -5.18, brick)
  box(125.12, 37.11, -10.18, 128.82, 41.13, -3.2, steel)
  // Waterside projections read chiefly from the scan; no inferred rear windows.
  for (const [x, r] of [[-0.54, 7.33], [57.29, 66.91], [115.56, 125.13]]) {
    box(x, -1.62, -29.15, r, 33.61, -19.84, shade)
    box(r, -1.62, -26.04, r + 3.89, 39.76, -20.35, steel)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.9)
  silos(f)
  gallery(f)
  towers(f)
  wings(f)
}
