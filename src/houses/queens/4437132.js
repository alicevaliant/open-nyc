import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { depthPlan } from '../../kit/plan.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'

const brick = 0xca9178, block = 0xb9b0a6, trim = 0xe2dcd0, course = 0x9f8a80
const glass = 0x4b6471, metal = 0xa4afb1, roof = 0x878480, shadow = 0x574945

function slab({ face }, polygon, y, h, color) {
  const ids = earcut(polygon.flat())
  const point = (i, level) => [polygon[i][0], level, -polygon[i][1]]
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(k => point(k, h)), roof, 5)
  for (let i = 0; i < polygon.length; i++) {
    const j = (i + 1) % polygon.length
    face([point(i, y), point(j, y), point(j, h), point(i, h)], color)
  }
}

function wings(f, ring, levels) {
  const [base, low, , , , , spine, , west, east, court, far, branch, rear] = levels
  // Keep the many shallow Broadway notches rather than squaring off the campus.
  const outline = depthPlan(ring)
  slab(f, outline, -1, base, block)
  const { box } = f
  box(-67.86, base, -27.56, -54, west, -14.62, brick)
  box(26, base, -29.2, 40.25, east, -16.28, brick)
  box(-28.1, base, -36, -0.9, 40.38, -28.1, brick)
  box(-25.68, base, -55.5, -2.5, spine, -22.8, brick)
  box(-22.4, spine, -50, -6, 49.27, -45, metal)
  box(-1.9, base, -63.1, 39.25, low, -29.2, block)
  box(12, low, -62, 39.2, court, -34.1, block)
  slab(f, [[-59.6, 75.9], [-73.4, 65.4], [-77.17, 70], [-91.3, 59.3], [-99.1, 68.3],
    [-29, 120.9], [-17.9, 107.1]], base, rear, brick)
  slab(f, [[-45, 89], [-25, 72], [15, 89], [32, 95],
    [27, 105.8], [50.82, 124.15], [46.6, 129.5], [50.8, 132.45], [30.66, 158.3],
    [-24.8, 116], [-31, 112]], base, far, block)
  slab(f, [[-57, 76.8], [-40, 49.8], [-27, 51], [-45, 82]], base, 8.48, block)
  slab(f, [[-56, 93], [-47, 81], [-30, 93], [-39, 103]], base, 29.09, brick)
  slab(f, [[-52.6, 85.8], [-26.3, 51], [-2.5, 51], [7.4, 59], [-0.8, 72.1],
    [-13.4, 66.8], [-36, 96.3]], base, 40.41, brick)
  slab(f, [[-41.5, 79.7], [-24, 53.4], [-10, 57.3], [-32.1, 85.7]], 40.41, 45.06, metal)
  slab(f, [[-32.6, 71.2], [-24.6, 54], [-12.9, 55], [-25.1, 76.1]], 40.41, 48.05, brick)
  slab(f, [[-3, 70.1], [5.55, 59.8], [39.1, 85.4], [32.1, 96]], base, branch, brick)
  slab(f, [[12, 81.1], [18, 74.1], [36.1, 87], [31.8, 96.6]], base, 29.97, block)
}

function plant({ box }, y, h, l, r, d, back) {
  box(l, y, -back, r, h, -d, metal)
  box(l - 0.1, h - 0.16, -back - 0.1, r + 0.1, h, -d + 0.1, roof)
  for (let x = l + 0.36; x < r - 0.1; x += 0.58) box(x, y, -d, x + 0.09, h - 0.16, -d + 0.064, 0x8e989d)
  box(r - 6.2, h - 1.88, -d, r - 1.95, h - 0.72, -d + 0.14, shadow)
  for (let i = 1; i < 5; i++) {
    const v = h - 1.88 + 0.22 * i
    box(r - 6.2, v, -d + 0.14, r - 1.95, v + 0.088, -d + 0.19, metal)
  }
}

function sash({ face }, x, y, d, width, h, n) {
  const l = x - width / 2, r = x + width / 2, b = y - h / 2, t = y + h / 2
  const panel = (a, u, c, v, z, color = trim, kind = 0) =>
    face([[a, u, z], [c, u, z], [c, v, z], [a, v, z]], color, kind)
  const z = 0.02 - d
  panel(l, b, r, t, z, glass, 9.375)
  for (const a of [l, r]) face([[a, b, z], [a, t, z], [a, t, z + 0.21], [a, b, z + 0.21]], shadow)
  for (const v of [b, t]) {
    face([[l, v, z], [r, v, z], [r, v, z + 0.29], [l, v, z + 0.29]], v === b ? trim : shadow)
    panel(l, v - 0.05, r, v + 0.05, z + 0.29)
  }
  for (let i = 0; i <= n; i++) {
    const u = l + width * i / n
    panel(u - 0.074, b, u + 0.074, t, z + 0.077)
  }
  for (const v of [y - h * 0.17, y + h * 0.17]) panel(l, v - 0.065, r, v + 0.065, z + 0.1)
}

function broadway(f, fit, levels) {
  const { box } = f
  const [base, , , , height, left, , right] = levels
  box(-54.7, base, -28.95, 27, height, -12.32, brick)
  for (const x of [-54.7, 26.62]) box(x, height, -28.95, x + 0.38, 41.4, -12.32, brick)
  box(-54.32, height, -28.95, 26.62, 41.4, -28.6, brick)
  box(-54.77, 41.4, -12.58, 27.08, 41.58, -11.82, trim)
  plant(f, height, left, -50, -31.1, 14.7, 25.64)
  plant(f, height, right, -2.4, 15.35, 18.2, 23.65)

  // Two rows of singles give way to four-light ribbons on double centres.
  let top = 41.4
  for (const [i, y] of fit.floors.entries()) {
    const single = i < 2, count = single ? 24 : 12
    const w = single ? 1.36 : 5.26
    let last = -54.7
    box(last, y + 1, -12.32, 27, top, -12.1, brick)
    if (!single) {
      // The projecting lips cross the brick piers between four-light groups.
      box(-53.9, y + 1.04, -12.1, 26.2, y + 1.19, -11.8, course)
      box(-53.9, y - 1.19, -12.1, 26.2, y - 1.04, -11.8, course)
    }
    for (let k = 0; k < count; k++) {
      const x = fit.first + fit.pitch * (single ? k : 2 * k + 0.5)
      box(last, y - 1, -12.32, x - w / 2, y + 1, -12.1, brick)
      sash(f, x, y, 12.32, w, 2, single ? 1 : 4)
      last = x + w / 2
    }
    box(last, y - 1, -12.32, 27, y + 1, -12.1, brick)
    top = y - 1
  }
  box(-54.7, base, -12.32, 27, top, -12.1, brick)
}

// Four close stripes beside each sash, then a plain spandrel. Split the
// masonry at the colour changes so no lines can show across the glass.
function wardSkin(f, l, r, front, y, h, tiers) {
  const z = 0.23 - front
  rectReveal(f, l, y, r, h, { from: -front, to: z, color: block })
  let bottom = y
  for (const [i, xs] of tiers.entries()) {
    const centre = 9.77 + i * 3.45
    const b = centre - 0.91, t = centre + 0.91
    panel(f, l, bottom, r, b, z, block)
    function pier(left, right) {
      for (let j = 0; j < 4; j++) {
        const v = b + 0.56 * j
        panel(f, left, v, right, v + 0.14, z, course)
        if (j < 3) panel(f, left, v + 0.14, right, v + 0.56, z, block)
      }
    }
    let edge = l
    for (const x of xs) {
      pier(edge, x - 0.455)
      sash(f, x, centre, front, 0.91, 1.82, 1)
      edge = x + 0.455
    }
    pier(edge, r)
    bottom = t
  }
  panel(f, l, bottom, r, h, z, block)
}

function striped(f, l, r, front, back, y, h, parapet, tiers) {
  const { box } = f
  box(l, y, -back, r, h, -front, block)
  if (tiers) {
    wardSkin(f, l, r, front, y, h, tiers)
  } else {
    for (let v = y + 0.55; v < h; v += 0.86) {
      panel(f, l, v, r, v + 0.125, -front + 0.012, course)
    }
  }
  box(l, h, -front - 0.46, r, parapet, -front, block)
  box(l - 0.08, parapet - 0.12, -front - 0.53, r + 0.08, parapet, -front + 0.12, trim)
}


// The playground fence screens the bottoms of these lights. Model the dark
// recess in the first setback as glazing, without inferring a public door.
function apron({ box }) {
  for (const [l, r, z] of [[-81.8, -62.7, 10.96], [-55.9, -25.2, 10.77], [-19.8, -7, 10.87]]) {
    box(l, -0.3, z - 0.18, r, 3.6, z + 0.02, 0x91827e)
    box(l, 3.6, z - 0.18, r, 4.36, z + 0.03, brick)
    box(l, 4.36, z - 0.18, r, 4.62, z + 0.11, course)
  }
  for (const x of [-41.2, -39.32, -37.55, -35.65, -33.9, -32.13]) {
    box(x - 0.47, 2.52, 10.72, x + 0.47, 4.13, 10.88, trim)
    box(x - 0.37, 2.63, 10.88, x + 0.37, 4.02, 10.94, glass, 9.375)
  }
  box(-24.5, 0.24, 4.12, -20.1, 4.43, 4.51, shadow)
  for (let i = 0; i < 5; i++) {
    const x = -24.38 + i * 0.844
    box(x, 0.46, 4.51, x + 0.74, 4.27, 4.57, glass, 9.375)
  }
  for (const h of [2.21, 3.43]) box(-24.42, h, 4.54, -20.17, h + 0.1, 4.6, shadow)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const levels = fit.levels.map(row => row[5])
  const [base, low, west, east] = levels
  wings(f, ring, levels)
  apron(f)
  broadway(f, fit, levels)
  striped(f, -72, -65.55, 8.3, 13.7, base, levels[14], 33.07)
  for (const y of [30.45, 27.02, 23.55, 20.11, 16.66]) sash(f, -66.4, y, 8.3, 0.73, 1.45, 1)
  striped(f, 38.4, 40.3, 12.71, 17.5, base, levels[14], 33)
  f.box(-58.5, base, -11.55, -27, low, -0.1, block)
  f.box(0.1, base, -11.95, 31.1, low, -0.1, block)
  sash(f, 1.2, 6.68, 0.1, 1.79, 1.72, 2)
  const westUpper = [-49, ...fit.west], westLower = westUpper.slice(0, 3)
  const eastUpper = [6.35, 7.97], eastLower = [...eastUpper, 11.35]
  striped(f, -56.25, -27.3, 3, 12, low, west, 22.65, [westLower, westLower, westUpper, westUpper])
  striped(f, 0.1, 29, 3, 12, low, east, 22.71, [eastLower, eastLower, eastUpper, eastUpper])
}
