import { rowFrame } from '../../row-frame.js'

const cream = 0xe0d6bf, trim = 0xf5efdd, joint = 0x9e9e91, steel = 0x727d80
const pane = 0x25394a, mullion = 0x939898, rail = 0xd6d8cc, graphite = 0x354047
const seam = 0xc2baa8
const blue = 0x5192a8, teal = 0x1d6666, yellow = 0xadab3a

// Thin square sections, shared by the two inclined masts and the cable fans.
function strut({ face }, a, b, radius, color, capped = true) {
  const ring = ([x, y, z]) => [[x - radius, y, z - radius], [x + radius, y, z - radius],
    [x + radius, y, z + radius], [x - radius, y, z + radius]]
  const p = ring(a), q = ring(b)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([p[i], p[j], q[j], q[i]], color, 0, [0.73, 0.91, 1, 0.8][i])
  }
  // All eleven cables end inside the same mast collar.
  if (capped) face(q, color)
}

function suspension(f, height) {
  for (const z of [-14.5, -33]) {
    const peak = [-42.63, 39.54, z]
    strut(f, [-36.65, 15, z], peak, 0.49, trim)
    for (const x of [-101, -77, -68, -60, -53, -25, -17, -9, -1, 10, 20]) {
      strut(f, [x, height(x) - 0.05, z], [-42.48, 38.64, z], 0.052, graphite, false)
      f.box(x - 0.3, height(x) - 0.1, z - 0.3, x + 0.3, height(x) + 0.2, z + 0.3, steel)
    }
    f.box(-43.54, 38.14, z - 0.68, -41.4, 38.86, z + 0.68, steel)
  }
}

function shell(f, height) {
  const { face, box } = f
  // The folded end and soffit extend beyond the glazed plane.
  const section = x => {
    const y = height(x)
    return [[x, y, -3.1], [x, y - 0.53, -3.1], [x, y - 0.53, -5.4],
      [x, y - 0.53, -44.7], [x, y - 0.53, -46], [x, y, -46]]
  }
  let previous = section(-105.6)
  face([previous[0], previous[1], previous[4], previous[5]], steel)
  for (let i = 0; i <= 25; i++) {
    const x = i === 25 ? 42.85 : -104 + i * 6, current = section(x)
    for (const j of [0, 1, 3, 4, 5]) {
      const next = (j + 1) % 6
      face([previous[j], previous[next], current[next], current[j]], [0x777668, steel, cream, steel, joint, 0x909a9a][j], j === 5 ? 5 : 0)
    }
    if (i === 25) face([current[0], current[1], current[4], current[5]], steel)
    previous = current
  }
  const edges = [-104.35, ...Array.from({ length: 25 }, (_, i) => -104 + i * 6), 41.36]
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1], b = edges[i]
    for (const z of [-5.4, -44.7]) face([[a, -1, z], [b, -1, z], [b, height(b) - 0.53, z], [a, height(a) - 0.53, z]], cream, 0, z < -6 ? 0.82 : 1)
  }
  for (const x of [-104.35, 41.36]) {
    const y = height(x) - 0.53
    face([[x, -1, -5.4], [x, -1, -44.7], [x, y, -44.7], [x, y, -5.4]], joint)
  }
  // Low wings behind the long span stair-step at the map's service returns.
  box(-60, -1, -54, -35.5, 9.5, -44.63, joint)
  box(-37.1, -1, -64, -29.15, 13.75, -44.65, cream)
  box(-29.15, -1, -54.15, 30.08, 13.78, -44.65, joint)
  box(30.08, -1, -51.82, 36.1, 13.82, -44.65, steel)
  for (let i = 0; i < 8; i++) {
    const z = -5.44 - 4.9 * i
    box(41.36, 4.15, z - 4.88, 41.42, 13.43, z, 0xbabaaa)
    box(41.42, 4.1, z - 0.17, 41.76, 14.26, z, trim)
    box(41.36, 13.5, z - 4.88, 41.4, 14.6, z, pane, 9.375)
  }
}

function cladding(f, height, mullions) {
  const { face } = f
  function strip(l, y, r, h, z, c, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
  }
  // Follow the measured silhouette at both ends of each run of panel joints.
  for (let i = 0; i < 24; i++) {
    const x = -104 + i * 6, a = height(x) - 0.56, b = height(x + 6) - 0.56
    for (let y = 0.43; y < Math.max(a, b); y += 0.38) {
      const t = a === b ? 0 : Math.min(1, Math.max(0, (y - a) / (b - a)))
      const l = a >= y ? x : x + 6 * t, r = b >= y ? x + 6 : x + 6 * t
      if (r - l > 0.01) strip(l, y, r, y + 0.037, -5.38, seam)
    }
    strip(x, 0, x + 0.031, a, -5.375, seam)
  }
  for (const [l, y, r, c] of [
    [-102, 7.5, -88, teal], [-99, 6.3, -85, blue], [-98, 4.2, -89, yellow], [-95, 2.92, -73, blue],
    [-91, 8.4, -75, teal], [-83, 5.7, -72, blue], [-75, 6.46, -64, teal], [-70, 5.23, -63, blue],
    [-70, 7.63, -61, blue], [-69, 9.77, -61, teal], [-62, 8, -58.5, yellow], [-60, 10.6, -56, blue],
    [-53, 12.45, -45, teal], [-38, 14.65, -27, blue], [-33, 14.19, -21, teal], [-23, 15.1, -17, teal],
    [-21.2, 12.38, -15, yellow], [-17, 15.93, -13.2, teal], [-13.65, 14.81, -7.38, blue], [-12, 12.2, -6, teal],
    [-7, 14.45, 3.27, blue], [-3.5, 16.41, 6.07, yellow], [-6.58, 13.09, -1.65, blue], [-0.74, 12.99, 3.61, teal],
    [4.93, 13.81, 9.67, blue], [7.1, 11.66, 11.2, yellow], [9.21, 18.29, 11.46, teal], [8, 17.7, 12, teal],
    [11.31, 14.8, 15.02, teal], [11.5, 17.65, 18.8, blue], [15.97, 15.71, 23.3, teal], [13.48, 13.92, 16.24, blue],
    [18.87, 12.95, 26.61, yellow], [25.04, 15.86, 26.94, blue], [28.77, 16.29, 31.34, blue],
    [29.19, 13.65, 36.09, teal], [29.82, 13.25, 33.3, blue], [31.64, 11.87, 33.49, teal], [34.53, 14.58, 36.72, yellow],
    [30.1, 2.1, 36.2, graphite], [32, 3.17, 36.5, joint], [37.2, 2.49, 40.8, graphite],
  ]) strip(l, y, r, y + 0.285, -5.34, c)
  strip(-35, 4.06, 39.48, 10.62, -5.29, pane, 9.375)
  for (const [a, b] of [[37, 40], [40, 41.34]]) {
    face([[a, 10.62, -5.29], [b, 10.62, -5.29], [b, height(b) - 0.59, -5.29], [a, height(a) - 0.59, -5.29]], pane, 9.375)
  }
  face([[39.48, 4.06, -5.29], [39.92, 4.06, -5.29], [41.34, 10.62, -5.29], [39.48, 10.62, -5.29]], pane, 9.375)
  for (const x of mullions) strip(x - 0.052, 4.06, x + 0.052, 10.64, -5.26, mullion)
  // Four shallow courses over a taller lower light.
  for (let i = 0; i <= 8; i++) {
    const y = 6.63 + i * 0.96, r = Math.min(41.28, 39.94 + 0.21 * (y - 4.18))
    f.box(y > 10.62 ? 37 : -35, y, -5.29, r, y + 0.11, -5.09, rail)
  }
  f.box(-35, 3.81, -5.45, 40.08, 4.14, -5.03, trim)
  strut(f, [40, 4.08, -5.09], [41.45, 12.44, -5.09], 0.21, trim)
}

function gallery(f) {
  const { face, box } = f
  // Fit the spacing on each side of the plan bend separately. The deep
  // dark band immediately under the fascia continues behind the uprights.
  for (const [x, z, u, bays] of [[-34.15, 9.54, 0, 21], [0, 0, 30.2, 18]]) {
    const p = (i, y, s = 0) => [x + i * (u - x) / bays, y, z * (1 - i / bays) + s]
    function band(y, h, offset, color, kind = 0) {
      face([p(0, y, offset), p(bays, y, offset), p(bays, h, offset), p(0, h, offset)], color, kind)
    }
    band(-1, 3.23, 0, 0x465056, 9.375)
    band(3.23, 4.22, 0, 0x222d33, 9.375)
    band(3.17, 3.29, 0.05, graphite)
    face([p(0, 4.22), p(bays, 4.22), p(bays, 4.22, 0.37), p(0, 4.22, 0.37)], graphite)
    band(4.22, 4.58, 0.37, trim)
    face([p(0, 4.58, 0.37), p(bays, 4.58, 0.37), [u, 4.58, -5.36], [x, 4.58, -5.36]], steel, 5)
    band(4.61, 4.70, 0, steel)
    band(5.68, 5.76, 0, rail)
    for (let i = x === 0 ? 1 : 0; i <= bays; i++) {
      const [a, , b] = p(i, 0)
      box(a - 0.046, -1, b - 0.07, a + 0.046, 4.22, b + 0.12, 0xbabab1)
      if (a < 16.35) box(a - 0.036, 4.58, b - 0.036, a + 0.036, 5.72, b + 0.036, mullion)
    }
  }
  // Close the projecting end back to the ribbed block.
  box(-34.21, 5.68, 1.53, -34.09, 5.76, 9.54, rail)
  for (let i = 1; i <= 4; i++) {
    const z = 9.54 - 1.6 * i
    box(-34.19, 4.58, z - 0.04, -34.11, 5.72, z + 0.04, mullion)
  }
  box(30.13, -1, -5.4, 30.26, 4.58, 0, joint)
  box(-34.25, -1, -5.4, -34.09, 4.58, 9.6, steel)
  box(16.35, 4.55, -0.15, 30.19, 5.74, 0.17, cream)
  for (let x = 16.6; x < 30; x += 0.4) box(x, 4.58, 0.17, x + 0.056, 5.73, 0.207, trim)
  // Projecting ribbed block and the flight partly hidden by the lawn.
  box(-47.56, -1, -5.41, -34.18, 11.12, 1.34, joint)
  box(-47.58, 3.95, 1.34, -34.16, 11.16, 1.55, 0x9dbfc2, 9.375)
  for (let x = -47.5; x < -34.1; x += 0.97) box(x, 3.91, 1.55, x + 0.11, 11.22, 1.69, trim)
  box(-47.71, 10.99, -5.35, -34.11, 11.26, 1.74, trim)
  box(-47.62, 3.91, 1.3, -34.14, 4.14, 1.71, rail)
  for (let x = -45.7; x < -35.1; x += 1.81) {
    box(x, 0, 1.34, x + 1.61, 3.81, 1.43, graphite, 9.375)
    box(x, 2.65, 1.43, x + 1.61, 2.79, 1.49, trim)
  }
  for (let i = 0; i < 7; i++) box(-44.61, -1, 1.29, -37.1, 1.09 - i * 0.157, 2.21 + 0.34 * i, joint)
}

export function draw(batch, { ring: [a, b], fit }) {
  const f = rowFrame(batch, a, b, -0.9)
  function height(x) {
    const k = (x + 104) / 6, i = Math.min(23, Math.max(0, Math.floor(k)))
    return fit.roofElevation[i] * (1 + i - k) + fit.roofElevation[i + 1] * (k - i) - fit.ground
  }
  shell(f, height)
  suspension(f, height)
  cladding(f, height, fit.mullions)
  gallery(f)
}
