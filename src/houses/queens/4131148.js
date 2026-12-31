import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

// Bay Terrace Library. x increases toward Bell Boulevard; z is out toward
// 23rd Avenue. The two street levels differ by about seven risers.
const buff = 0xc5a277, grout = 0xb49773, stone = 0xbdb19d, cap = 0x918e86
const sash = 0x4a3d33, glass = 0x46545a, bronze = 0x77523c, shade = 0x584536
const landing = 1.05, header = 4.055, coping = 5.31

function brick(f, a, y, b, h, z = 0, tint = buff) {
  panel(f, a, y, b, h, z, tint)
  for (let i = Math.max(0, Math.ceil(y / 0.083)); i * 0.083 < h - 0.013; i++) {
    const t = i * 0.083
    panel(f, a, t, b, t + 0.009, z + 0.008, grout)
    for (let j = 0; a + 1.15 + j * 2.76 < b; j++) {
      const x = a + 2.76 * j + 0.111 * ((i * 7 + j * 2) % 9)
      panel(f, x, t + 0.01, x + 0.219, Math.min(t + 0.082, h), z + 0.01, i % 3 ? 0xc09972 : 0xd1af85)
    }
  }
}

function plaque(f, a, b) {
  f.box(a, 4.53, 0, b, 5.062, 0.144, 0xdedfd7)
  f.box(a, 4.49, 0, b, 4.53, 0.106, shade)
  lettering(f, 'BAY TERRACE', b - 1.17, 4.658, 0.154, 1.91, 0.216, 0x405965, 0.81, 0)
}

function light(f, a, b, y) {
  const { box } = f
  panel(f, a, y, b, header, -0.153, glass, 9.32)
  for (const x of [a, b]) box(x - 0.038, y, -0.165, x + 0.038, header, 0.016, sash)
  box(a, y - 0.062, -0.167, b, y + 0.02, 0.056, cap)
  box(a, header - 0.042, -0.161, b, header, 0.018, shade)
}

// Four high panes share a sill and three mullions. The last stile
// continues down the face of the brickwork beside the full-height light.
function ribbon(f) {
  const sill = 3.386
  panel(f, 22.74, sill, 28.56, header, -0.153, 0x414445, 9.32)
  panel(f, 28.56, 1.62, 29.88, header, -0.153, 0x494744, 9.32)
  bars(f, { x: 22.74, pitch: 1.455, count: 4 }, [
    [0.048, sill, header, -0.16, 0.004, sash],
    [0.033, sill, header - 0.065, 0, 0.025, 0x716659],
  ])
  for (const x of [28.56, 29.88]) f.box(x - 0.054, 1.62, -0.165, x + 0.054, header, 0.026, sash)
  trimBands(f, 22.74, 28.53, [
    [sill - 0.075, sill, 0.015, -0.166, 0.091, cap],
    [sill, sill + 0.035, 0, -0.159, -0.035, sash],
  ])
  f.box(28.56, 1.558, -0.167, 29.88, 1.64, 0.056, cap)
  f.box(22.74, header - 0.067, -0.161, 29.88, header, 0.023, sash)
}

function south(f) {
  const { length: w, box } = f
  brick(f, 0, header, w, 5.2)
  let last = 0
  for (const a of [8.1, 9.53, 10.91, 12.28, 13.65]) {
    const b = a + 0.555
    brick(f, last, -1.38, a, header)
    brick(f, a, -1.38, b, 1.735)
    light(f, a, b, 1.735)
    last = b
  }
  brick(f, last, -1.38, 16.29, header)
  stair(f)
  brick(f, 18.52, -1.38, 22.74, header)
  brick(f, 22.74, -1.38, 28.56, 3.386)
  brick(f, 28.56, -1.38, 29.88, 1.62)
  ribbon(f)
  brick(f, 29.88, -1.38, w, header)
  box(0, 5.2, -0.245, w, coping, 0.044, cap)
  plaque(f, 22.53, 29.78)
}

function stair(f) {
  const { box, face } = f
  // The flat face projects above a single timber-coloured recess. No
  // visibility into the interior or the back of the white fascia.
  box(16.29, -0.14, -0.369, 18.52, header, -0.262, bronze)
  for (const x of [16.29, 18.52]) box(x - 0.079, 0.94, -0.33, x + 0.079, header, 0.03, shade)
  box(16.31, 3.935, -0.318, 18.49, 4.055, 1.157, shade)
  box(16.24, 4.055, -0.032, 18.56, 5.275, 1.183, 0xe4dcc8)
  box(16.19, 5.274, -0.065, 18.61, 5.374, 1.218, cap)
  box(16.025, -0.42, -0.304, 18.83, landing, 1.025, stone)
  for (let i = 0; i < 6; i++) {
    const z = 1.025 + 0.305 * i
    box(16.025, -0.435, z, 18.83, landing - 0.15 * (i + 1), z + 0.305, stone)
  }
  for (const x of [15.795, 18.815]) {
    box(x, -0.4, -0.05, x + 0.245, 1.863, 1.026, buff)
    for (const u of [x, x + 0.245]) {
      face([[u, -0.4, 1.025], [u, -0.4, 2.955], [u, 0.816, 2.955], [u, 1.863, 1.025]], grout)
    }
    face([[x, 1.863, 1.025], [x + 0.245, 1.863, 1.025], [x + 0.245, 0.816, 2.955], [x, 0.816, 2.955]], stone)
    panel(f, x, -0.4, x + 0.245, 0.816, 2.955, buff)
  }
}

// In the Bell frame x is distance north along the building. The arcade
// turns the corner behind the first pier, not through the ribbon window.
function bell(f) {
  const { length: w, box } = f
  brick(f, 0, header, w, 5.2)
  brick(f, 0, -1.38, 0.81, header)
  box(0, 5.2, -0.246, w, coping, 0.044, cap)
  plaque(f, 5.15, 16.875)
  box(1.23, 4.312, 0, 1.483, 4.546, 0.089, stone)
  box(1.294, 4.328, 0.054, 1.572, 4.467, 0.275, 0xede8dc)
  box(0.79, 3.934, -3.396, 10.265, header, 0.021, 0xb2a994)
  for (const x of [0.675, 10.215]) box(x, landing, -3.473, x + 0.145, 3.945, 0.008, 0x836849)
  box(0.809, landing, -3.489, 10.22, 3.948, -3.354, shade)
  panel(f, 5.68, landing, 9.34, 3.845, -3.33, 0x293337, 9.24)
  for (const x of [5.68, 6.56, 7.51, 8.46, 9.34]) box(x - 0.038, landing, -3.36, x + 0.038, 3.88, -3.24, sash)
  for (const y of [1.075, 3.255, 3.859]) box(5.65, y - 0.035, -3.37, 9.37, y + 0.035, -3.206, sash)
  for (const x of [7.395, 7.625]) box(x - 0.015, 1.945, -3.25, x + 0.015, 2.302, -3.175, stone)
  brick(f, 10.245, -1.38, 11.96, header)
  bellReturn(f)
  brick(f, 17.12, -1.38, w, header)
}

function bellReturn(f) {
  // The pale soffit continues past the pier. A dark strip turns above
  // the brick return; the photograph doesn't resolve panes in this run.
  f.box(10.265, 3.934, -0.35, 17.12, header, 0.092, 0xb7ad99)
  brick(f, 13.488, -1.38, 17.12, 3.22)
  // Follow only the exposed L-shaped reveal; the soffit closes the top.
  const edge = (x, y, u, v, light) => {
    f.face([[x, y, 0], [u, v, 0], [u, v, -0.25], [x, y, -0.25]], grout, 0, light)
  }
  edge(11.96, 3.934, 11.96, 1.44, 0.8)
  edge(11.96, 1.44, 13.488, 1.44, 0.84)
  edge(13.488, 1.44, 13.488, 3.22, 0.72)
  edge(13.488, 3.22, 17.12, 3.22, 0.84)
  edge(17.12, 3.22, 17.12, 3.934, 0.72)
  panel(f, 13.488, 3.22, 17.12, 3.934, -0.25, 0x413d38)

  // A deep foot below the projecting shelf, distinct from the glazed pair.
  brick(f, 11.96, -1.38, 13.488, 1.44)
  panel(f, 11.96, 1.44, 13.488, 1.93, -0.25, shade)
  panel(f, 11.96, 1.93, 13.488, 2.59, -0.25, glass, 9.32)
  panel(f, 11.96, 2.59, 13.488, 3.934, -0.25, 0x323536, 9.32)
  for (const x of [11.99, 13.458]) f.box(x - 0.035, 1.93, -0.258, x + 0.035, 3.934, -0.11, sash)
  trimBands(f, 11.96, 13.488, [
    [1.84, 1.94, 0.075, -0.26, 0.244, stone],
    [2.57, 2.734, 0, -0.26, -0.076, cap],
  ])
}

function forecourt({ box, face }) {
  box(0.16, -1.36, -3.487, 13.78, landing, 0.041, stone)
  // Taper the higher pavement back into the flat city surface on three sides.
  const rim = [[0.16, landing, 0.041], [13.78, landing, 0.041], [13.78, landing, -0.31], [0.16, landing, -0.31]]
  const foot = [[-2.91, -0.37, 4.415], [16.58, -0.37, 4.415], [16.58, -0.37, -0.31], [-2.91, -0.37, -0.31]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([rim[i], rim[j], foot[j], foot[i]], stone)
  }
  // Continue the pavement joint rhythm across the grade transition.
  for (let row = 0; row < 3; row++) {
    const point = (u, v) => {
      const z = 0.041 + 4.374 * v
      return [0.16 + 13.62 * u + (5.87 * u - 3.07) * v, landing + 0.012 - 1.42 * v, z]
    }
    const v = row / 3, t = (row + 1) / 3
    face([point(0, v), point(1, v), point(1, v + 0.006), point(0, v + 0.006)], cap)
    for (let i = 1; i < 9; i++) {
      const u = i / 9
      face([point(u, v), point(u + 0.0016, v), point(u + 0.0016, t), point(u, t)], cap)
    }
  }
}

function roof(f) {
  const { box, length: w, face } = f
  const h = 5.05
  // Lower patch in the southwest corner. The high core interrupts it,
  // but its construction isn't visible from the street.
  box(-0.045, 3.957, -4.62, 6.12, 4.06, -0.16, 0x756b62)
  box(1.627, 4.044, -3.19, 4.24, 5.345, -0.82, 0x938776)
  box(-0.035, 4.04, -4.61, 0.191, 5.201, -0.11, cap)
  box(0, 4.04, -0.17, 6.16, 5.201, -0.005, cap)
  box(0, 4.04, -4.82, 6.145, h, -4.61, shade)
  box(6.117, 4.04, -4.61, 6.21, h, 0, shade)
  const east = (d) => w - 0.202 * d / 24.309
  const west = (d) => -0.202 * d / 24.309
  face([[6.117, h, 0], [w, h, 0], [east(4.61), h, -4.61], [6.117, h, -4.61]], 0x938d82)
  face([[west(4.61), h, -4.61], [east(4.61), h, -4.61], [east(24.309), h, -24.309], [-0.202, h, -24.309]], 0x938d82)
}

function garden(f) {
  // Planting bed under the long window, rising toward the high corner.
  const { face } = f
  const y = (x) => 0.12 + (x - 19.45) * 0.085
  face([[19.45, y(19.45), 0], [29.88, y(29.88), 0], [29.88, y(29.88), 2.18], [19.45, y(19.45), 2.18]], 0x766b41)
  face([[19.45, y(19.45), 2.18], [29.88, y(29.88), 2.18], [29.88, -0.56, 3.11], [19.45, -0.56, 3.11]], 0x787746)
  // A pale curb runs beneath the hedge and turns up the bank by the stairs.
  const curb = (x, z, h) => [x, y(x) + h, z]
  face([curb(22, 2.11, 0.096), curb(29.88, 2.11, 0.096), curb(29.88, 2.29, 0.096), curb(22, 2.29, 0.096)], stone)
  face([curb(22, 2.29, 0.096), curb(29.88, 2.29, 0.096), curb(29.88, 2.29, -0.21), curb(22, 2.29, -0.21)], stone)
  face([curb(22, 2.11, 0.096), curb(29.88, 2.11, 0.096), curb(29.88, 2.11, 0), curb(22, 2.11, 0)], cap)
  face([curb(29.88, 2.11, 0.096), curb(29.88, 2.29, 0.096), curb(29.88, 2.29, -0.21), curb(29.88, 2.11, -0.21)], cap)
  for (const x of [21.84, 22]) {
    face([[x, 0.96, 0], [x, 0.22, 3.11], [x, -0.56, 3.11], [x, 0.22, 0]], cap)
  }
  face([[21.84, 0.96, 0], [22, 0.96, 0], [22, 0.22, 3.11], [21.84, 0.22, 3.11]], stone)
  panel(f, 21.84, -0.56, 22, 0.22, 3.11, stone)
  for (const x of [19.45, 29.88]) face([[x, y(x), 2.18], [x, -0.56, 3.11], [x, -0.56, 2.18]], grout)
  // The leaf clusters rise above a tawny base and fan out across the
  // end of the hedge, rather than radiating from one point at ground level.
  for (const [x, z, h] of [[29.18, 1.64, 1.53], [29.45, 0.76, 1.68]]) {
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4, u = Math.cos(a), v = Math.sin(a)
      const point = (r, height, w) => [x + r * u - w * v, height, z + r * v + w * u]
      const root = point(0.065, h, 0), spread = 0.27 + (i % 4) * 0.106
      face([point(0.245, 0.93, -0.096), point(0.245, 0.93, 0.096), root], i % 2 ? 0x836d45 : 0x68593c)
      const left = point(spread / 2, h + 0.39, -0.074), right = point(spread / 2, h + 0.39, 0.074)
      const tint = [0x596837, 0x81934d, 0x536844][i % 3]
      face([root, left, right], tint, 0, 0.8)
      face([right, left, point(spread, h + 1.14 - spread, 0)], tint)
    }
  }
  for (const x of [19.45, 29.88]) face([[x, y(x), 0], [x, y(x), 2.18], [x, -0.56, 2.18], [x, -0.56, 0]], grout)
  for (let i = 0; i < 7; i++) {
    const x = 24.075 + 0.796 * i, h = 2.88 + 0.125 * Math.sin(i * 2.7) - (i === 0 ? 0.31 : 0)
    const tint = [0x4c5c35, 0x506236, 0x445531][i % 3]
    const pt = (j, r, t) => {
      const a = j * Math.PI / 5 + i * 0.32
      return [x + r * Math.cos(a), t, 0.968 + r * Math.sin(a)]
    }
    for (let j = 0; j < 10; j++) {
      const light = 0.71 + 0.095 * (j % 4)
      face([pt(j, 0.704, y(x) - 0.081), pt(j + 1, 0.704, y(x) - 0.081), pt(j + 1, 0.88, h - 0.487), pt(j, 0.88, h - 0.487)], tint, 0, light)
      face([pt(j, 0.88, h - 0.487), pt(j + 1, 0.88, h - 0.487), pt(j + 1, 0.556, h), pt(j, 0.556, h)], tint, 0, light + 0.12)
      face([pt(j, 0.556, h), pt(j + 1, 0.556, h), [x, h + 0.11, 0.968]], tint, 0, 1.12)
    }
  }
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch, ring[0], ring[5], -0.68)
  const side = rowFrame(batch, ring[5], ring[6], -0.68)
  south(front)
  bell(side)
  forecourt(side)
  roof(front)
  garden(front)
  // Keep the surveyed short returns on the rear and west walls. No
  // openings inferred for elevations that aren't in the photograph.
  for (let i = 6; i < ring.length; i++) {
    const { length: w, box } = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    box(0, -1.38, -0.25, w, 5.2, 0, grout)
    box(0, 5.2, -0.33, w, coping, 0.032, cap)
  }
  front.face([[-0.202, 5.05, -24.309], [30.176, 5.05, -24.309], [15.401, 5.05, -24.599], [12.765, 5.05, -24.484]], cap)
  front.box(12.698, 4.99, -25.321, 15.312, 5.05, -24.19, cap)
  front.box(-1.321, 4.993, -7.932, 0.125, 5.05, -5.816, cap)
}
