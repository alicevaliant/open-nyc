import { sweptRail } from '../../kit/profiles.js'
import { rowFrame } from '../../row-frame.js'

const wash = 0xd9d9ce, trim = 0xf2efe5, shadow = 0x8d8a80
const shingles = [0x51483f, 0x554d44, 0x584f46, 0x534b42]
// Depth (before the small plan skew), height above the rear lawn.
const gambrel = [[-0.2, 2.8], [0.87, 3.46], [4.22, 6.79], [4.64, 7.14],
  [6.314, 8.014], [8.1, 7.07], [11.48, 3.74], [12.6, 2.89]]
const wing = [[3.96, 4.04], [7.41, 6.05], [10.69, 4.1]]

// Coursed shingle slopes, fascia at both ends, pale strip at the change of pitch.
function roof({ face }, section, l, r, skew) {
  for (let i = 1; i < section.length; i++) {
    const [a, h] = section[i - 1], [b, k] = section[i]
    const p = (x, u, dy = 0) => [x, h + u * (k - h) + dy, -a - u * (b - a) - skew * x]
    const n = Math.ceil(Math.hypot(k - h, b - a) / 0.165)
    for (let j = 0; j < n; j++) {
      const u = j / n, v = (j + 1) / n
      face([p(l, u), p(r, u), p(r, v), p(l, v)], shingles[(i + j) % 4], 0, k > h ? 1 : 0.85)
    }
    if (a === 4.22 || a === 8.1) {
      face([p(l, 0), p(r, 0), p(r, 0, 0.03), p(l, 0, 0.03)], trim)
      face([p(l, 0, 0.03), p(r, 0, 0.03), p(r, 0.6 / n, 0.03), p(l, 0.6 / n, 0.03)], trim)
    }
    face([p(l, 0, -0.13), p(r, 0, -0.13), p(r, 1, -0.13), p(l, 1, -0.13)], shadow)
    for (const x of [l, r]) face([p(x, 0), p(x, 1), p(x, 1, -0.13), p(x, 0, -0.13)], trim)
    for (const u of [0, 1]) {
      if (u ? i === section.length - 1 : i === 1)
        face([p(l, u), p(r, u), p(r, u, -0.13), p(l, u, -0.13)], trim)
    }
  }
}

function stack({ box, face }, x, d, y, h) {
  box(x - 0.36, y - 0.86, -d - 0.3, x + 0.36, h, -d + 0.3, 0x955d4c)
  box(x - 0.39, y - 0.64, -d - 0.33, x + 0.39, y, -d + 0.33, 0xb3aca2)
  box(x - 0.38, h - 0.06, -d - 0.32, x + 0.38, h + 0.015, -d + 0.32, 0x754739)
  box(x - 0.27, h, -d - 0.21, x + 0.27, h + 0.022, -d + 0.21, 0x382d2a)
  for (let j = y + 0.075; j < h - 0.07; j += 0.078) {
    for (const side of [-1, 1]) {
      const l = x + side * 0.369, t = -d + side * 0.309
      face([[x - 0.36, j, t], [x + 0.36, j, t], [x + 0.36, j + 0.011, t], [x - 0.36, j + 0.011, t]], 0xb7917b)
      face([[l, j, -d - 0.3], [l, j, -d + 0.3], [l, j + 0.011, -d + 0.3], [l, j + 0.011, -d - 0.3]], 0x865d50)
    }
  }
}

// Horizontal cuts through the gambrel, at the siding laps and each sash.
// The lower lip projects above a narrow, shaded bevel. No laps on the unseen end.
function endWall({ face, box }, outline, cuts) {
  const levels = outline.map(([, y]) => y)
  for (const [[, y], , [, h]] of cuts) levels.push(y, h)
  const pitch = 0.365, bevel = 0.03, start = 3.27
  const lapped = cuts.length > 0
  if (lapped) for (let i = 1; i <= 12; i++) {
    const y = start + i * pitch
    levels.push(y, y + bevel)
  }
  function span(y) {
    const xs = []
    for (let i = 0; i < outline.length; i++) {
      const [l, a] = outline[i], [r, b] = outline[(i + 1) % outline.length]
      if (a !== b && y >= Math.min(a, b) && y <= Math.max(a, b))
        xs.push(l + (r - l) * (y - a) / (b - a))
    }
    const t = (y - start) % pitch
    const z = lapped ? 0.004 + 0.032 * Math.min(t / bevel, (pitch - t) / (pitch - bevel)) : 0
    return [Math.min(...xs), Math.max(...xs), z]
  }
  const rows = [...new Set(levels)].sort((a, b) => a - b)
  for (let i = 1; i < rows.length; i++) {
    const y = rows[i - 1], h = rows[i]
    let [l, r, z] = span(y), [a, b, t] = span(h)
    // Return the exposed vertical ends; the sloping edges meet the roof.
    if (lapped && l === a) face([[l, y, 0], [l, y, z], [a, h, t], [a, h, 0]], wash)
    if (lapped && r === b) face([[r, y, z], [r, y, 0], [b, h, 0], [b, h, t]], wash)
    function strip(right, topRight) {
      const pts = [[l, y, z], [right, y, z], [topRight, h, t]]
      if (topRight - a > 0.001) pts.push([a, h, t])
      face(pts, t > z ? 0xb6b5ab : wash)
    }
    for (const [[left, sill], [right], [, head]] of cuts) {
      if (y < sill || h > head) continue
      strip(left, left)
      l = a = right
    }
    strip(r, b)
  }
  for (const [[l, y], [r], [, h]] of cuts) {
    const small = h - y < 1
    for (const x of [l, r]) box(x - 0.036, y, -0.145, x + 0.036, h, 0.04, trim)
    box(l - 0.07, y - 0.068, -0.15, r + 0.07, y + 0.025, 0.09, trim)
    box(l - 0.05, h - 0.027, -0.15, r + 0.05, h + 0.048, 0.057, trim)
    face([[l, y, -0.125], [r, y, -0.125], [r, h, -0.125], [l, h, -0.125]], 0x465561, 9.375)
    for (let i = 1; i < (small ? 2 : 3); i++) {
      const x = l + (r - l) * i / (small ? 2 : 3)
      box(x - 0.012, y, -0.125, x + 0.012, h, -0.07, wash)
    }
    const n = small ? 2 : 4
    for (let i = 1; i < n; i++) {
      const j = y + i * (h - y) / n, w = i === n / 2 ? 0.029 : 0.011
      box(l, j - w, -0.124, r, j + w, -0.058, trim)
    }
  }
}

function stones({ face }, l, r, top) {
  const colors = [0xd3d2c7, 0xe1dfd3, 0xd5d4ca, 0xdeddd3]
  for (let i = 0; i < top; i++) {
    const y = 0.03 + i * 0.238
    let x = l + 0.02
    for (let j = 0; x < r - 0.18; j++) {
      const right = Math.min(r - 0.015, x + 0.31 + (3 * j + 4 * i) % 7 * 0.056)
      const d = 0.012 + 0.005 * ((i + j) % 4)
      face([[x + 0.02, y + 0.02, d], [right, y, d], [right - 0.04, y + 0.19, d], [x, y + 0.22, d]], colors[(j + i * 3) % 4])
      x = right + 0.02
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -1.56)
  const { face, box } = f
  const gable = {
    face: (pts, ...args) => face(pts.map(([d, h, z]) => [13.22 + z, h, -d]), ...args),
    box: (l, y, z, r, h, t, ...args) => box(13.22 + z, y, -r, 13.22 + t, h, -l, ...args),
  }
  // The wall returns well inside the low eave. Roof plan includes the overhang.
  box(0, -0.56, -11.56, 13.22, 3.31, -1.53, wash)
  stones(gable, 1.53, 11.56, 13)
  const rect = (l, y, r, h) => [[l, y], [r, y], [r, h], [l, h]]
  // End the wall within the roof thickness, not through the shingles.
  const rearHead = 4.04
  for (const x of [0, 13.22]) {
    const shift = x * 0.025
    const outline = [[1.53, 3.31], [11.56, 3.31], [11.56, 3.59 + shift],
      ...gambrel.slice(2, 6).reverse().map(([d, h]) => [d + shift, h - 0.075]), [1.53, rearHead - shift]]
    if (x) {
      endWall(gable, outline, [rect(3.69, 3.74, 4.54, 5.17), rect(6.41, 3.75, 7.2, 5.22), rect(6.56, 6.52, 7.16, 7.13)])
      gable.box(1.48, 3.28, -0.05, 11.61, 3.37, 0.064, trim)
    } else endWall({ face: pts => face(pts.map(([d, y]) => [0, y, -d]), wash) }, outline, [])
  }
  for (const [d, h] of [[1.53, rearHead], [11.56, 3.59]])
    face([[0, 3.31, -d], [13.22, 3.31, -d], [13.22, h + (d < 2 ? -0.33 : 0.32), -d], [0, h, -d]], wash)
  // Dark opening and pale jambs partly visible through the shrubs.
  box(4.01, 0.08, -1.54, 5.44, 2.14, -1.5, 0x3f433e)
  for (const x of [3.99, 5.46]) box(x - 0.071, 0, -1.55, x + 0.071, 2.19, -1.36, trim)
  box(3.88, 2.12, -1.54, 5.57, 2.25, -1.32, trim)
  box(3.91, -0.43, -1.54, 5.53, 0.1, -1.18, shadow)
  for (const x of [0, 13.07]) box(x, 0.02, -1.54, x + 0.15, 3.49, -1.42, trim)
  // One pale diagonal returns from the rear eave to a vertical at the corner.
  sweptRail(f, 13.25, {
    path: [[-1.49, 2.18], [-0.13, 2.66]],
    section: [[-0.035, -0.035, shadow], [0.035, -0.035, trim],
      [0.035, 0.035, wash], [-0.035, 0.035, wash]],
  })
  box(13.215, 0.02, -1.525, 13.285, 2.215, -1.455, trim)
  roof(f, gambrel, -0.15, 13.4, 0.025)
  for (const args of [[1, 5.03, 7.6, 8.7], [0.95, 7.47, 7.66, 8.75], [12.55, 5.27, 7.64, 8.8]]) stack(f, ...args)

  box(-8.96, -0.54, -10.14, 0, 4.12, -4.03, wash)
  for (let i = 0; i < 23; i++) {
    const y = 0.1 + 0.174 * i
    box(-8.96, y, -4.045, -0.02, y + 0.028, -4.003, 0xb5b4aa)
  }
  face([[-8.96, 4.12, -4.03], [-8.96, 6, -7.25], [-8.96, 4.25, -10.14], [-8.96, 4.12, -10.14]], wash)
  box(-8.96, 4.11, -10.14, 0, 4.25, -9.98, wash)
  roof(f, wing, -9.1, 0.04, 0.018)
  stack(f, -8.3, 7.38, 6.06, 7.55)
}
