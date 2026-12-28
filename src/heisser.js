import { Batch } from './tiles.js'
import { openFences } from './fences.js'
import { geographic, rad } from './geo.js'
import { parkFixtures } from './park-fixtures.js'

// © OpenStreetMap contributors: way 1067240167, memorial node 12873793244.
// Metres from the Doughboy along the Knickerbocker fence (+u), SW out to the
// sidewalk (+v). Kerbs adjusted to the road widths of harbor/14-4827-6160.
// Memorial Day planting and palette inspired by the Heisser Triangle views at
// bridgeandtunnelclub.com/bigmap/brooklyn/bushwick/heissertriangle/ (May 2010).
// Original stylised figure; fixtures, heights and seasonal details illustrative.
const c = 0.85139349,
  s = 0.52452753,
  grade = -0.72
const east = (u, v) => 7255.51 + c * u - s * v
const south = (u, v) => 1694.74 + s * u + c * v
const bed = [
  [-12, 4.94],
  [4.08, 4.94],
  [5.79, -9.88],
]
const edge = [
  [-15.55, 5.72],
  [-15.28, 6.38],
  [-3.6, 8.22],
  [6.85, 9.37],
  [8.37, 9.02],
  [9.18, 7.66],
  [10.74, -14.2],
  [10, -15.32],
  [9.27, -15.5],
]
const iron = 0x253332,
  stone = 0xd6d3c8,
  bronze = 0x475550,
  patina = 0x63756a,
  deep = 0x2d3837
const red = 0xb03d46,
  blue = 0x375081,
  white = 0xfff5de
const tau = 2 * Math.PI
const mix = ([u, v], [x, z], t) => [u + t * (x - u), v + t * (z - v)]

export function heisser() {
  const m = new Batch()
  const vertex = ([u, v, h], color, light = 1) =>
    m.vertex(east(u, v), grade + h, south(u, v), color, light)
  function quad(a, b, c, d, color, light) {
    m.quad(...[a, b, c, d].map((p) => vertex(p, color, light)))
  }
  // Rail, coping or sloping timber with a rectangular section.
  function rail([u, v, h], [x, z, y], width, height, color) {
    const k = (width * 0.5) / Math.hypot(x - u, z - v),
      a = (v - z) * k,
      b = (x - u) * k
    const top = [
      [u + a, v + b, h],
      [x + a, z + b, y],
      [x - a, z - b, y],
      [u - a, v - b, h],
    ]
    const low = top.map(([i, j, l]) => [i, j, l - height])
    quad(...top, color, 1.09)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(low[i], low[j], top[j], top[i], color, [0.96, 0.8, 0.64, 0.86][i])
    }
  }
  function box(u, v, lo, hi, w, d, color) {
    rail([u - w / 2, v, hi], [u + w / 2, v, hi], d, hi - lo, color)
  }
  // Skinned horizontal ellipses: height, centre, half-width and half-depth.
  function loft(rows, color, n = 8) {
    let prev
    for (const [h, u, v, w, d = w] of rows) {
      const ring = Array.from({ length: n }, (_, i) => {
        const a = (i * tau) / n
        return vertex(
          [u + w * Math.cos(a), v + d * Math.sin(a), h],
          color,
          0.94 + 0.24 * Math.sin(a - 0.65),
        )
      })
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(prev[i], prev[j], ring[j], ring[i])
        }
      prev = ring
    }
    for (let i = 2; i < n; i++) m.indices.push(prev[0], prev[i - 1], prev[i])
  }
  function oval(u, v, h, w, d, r, color, n = 6) {
    loft(
      [
        [h - r, u, v, 0.24 * w, 0.24 * d],
        [h, u, v, w, d],
        [h + r, u, v, 0.4 * w, 0.4 * d],
      ],
      color,
      n,
    )
  }
  function slab(loop, h, top, side) {
    const middle = vertex([0, 0, h], top)
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i],
        b = loop[(i + 1) % loop.length]
      m.indices.push(middle, vertex([...a, h], top), vertex([...b, h], top))
      quad([...a, -1.28], [...b, -1.28], [...b, h], [...a, h], side)
    }
  }
  function plaza() {
    // 6 cm of paving on the path foundation clears the street overlay at -.68.
    slab(edge, 0.06, 0xc9c1b4, 0x938a7f)
    slab(bed, 0.16, 0x806047, 0x675648)
    slab(
      bed.map((p) => mix(p, [0, 0], 0.26)),
      0.173,
      0x7b873e,
      0x675648,
    )
    for (let i = 0; i < edge.length; i++) {
      const a = edge[i],
        b = edge[(i + 1) % edge.length]
      const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.68)
      for (let j = 0; j < n; j++) {
        const p = mix(a, b, j / n),
          q = mix(a, b, (j + 0.984) / n)
        rail([...p, 0.078], [...q, 0.078], 0.15, 0.25, j % 3 ? stone : 0xc9c1ac)
        // The end courses fan out into the clipped tips of the island.
        if (n > 3) {
          const t = j / n
          let end
          if (i === 5) end = mix(bed[1], bed[2], t)
          else if (i === 8) end = mix(bed[2], bed[0], t)
          else end = mix(bed[0], bed[1], i === 1 ? t * 0.54 : 0.54 + t * 0.46)
          rail([...p, 0.066], [...end, 0.066], 0.016, 0.008, 0x958878)
        }
      }
    }
    // Dimpled crossing warnings on either side of the Bleecker corner.
    for (const [u, v] of [
      [6, 8.78],
      [8.84, 6.75],
    ]) {
      const across = u > 8
      box(u, v, 0.06, 0.072, across ? 0.44 : 1.45, across ? 1.45 : 0.44, 0xaf684e)
      for (let i = -6; i <= 6; i++)
        for (let j = -1; j <= 1; j++)
          box(
            u + 0.107 * (across ? j : i),
            v + 0.107 * (across ? i : j),
            0.072,
            0.081,
            0.037,
            0.037,
            0xde9a70,
          )
    }
    function fixture(u, v, angle = 0) {
      const { lon, lat } = geographic(east(u, v), south(u, v))
      return [lon, lat, Math.atan2(s, c) / rad + angle]
    }
    const lamps = [
      [-9.35, 5.44],
      [5.17, 5.25],
      [7, -10.9],
    ]
    for (const [u, v] of lamps) {
      box(u, v, 0.06, 0.49, 0.34, 0.34, iron)
      box(u, v, 0.465, 0.528, 0.38, 0.38, 0x394b44)
    }
    parkFixtures(m, () => grade + 0.06, {
      benches: [
        [...fixture(-4.45, 5.56), 'green', 1.93, true, true],
        [...fixture(5.46, -1.7, -83.4), 'green', 1.93, true, true],
      ],
      lamps: lamps.map(([u, v]) => fixture(u, v)),
    })
  }
  function fence() {
    for (let i = 0; i < bed.length; i++) {
      const a = bed[i],
        b = bed[(i + 1) % bed.length]
      const count = Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.89)
      rail([...a, 0.477], [...b, 0.477], 0.325, 0.428, 0x9f9484)
      rail([...a, 0.509], [...b, 0.509], 0.342, 0.048, 0xbeb5a4)
      for (const h of [0.558, 1.13, 1.24]) rail([...a, h], [...b, h], 0.063, 0.052, iron)
      for (let j = 0; j < count * 12; j++) {
        const [u, v] = mix(a, b, j / (count * 12))
        if (j % 12 === 0) {
          box(u, v, 0.5, 1.41, 0.091, 0.091, iron)
          box(u, v, 1.38, 1.44, 0.132, 0.132, 0x425046)
          oval(u, v, 1.47, 0.056, 0.056, 0.07, iron)
        } else {
          box(u, v, 0.5, 1.32, 0.026, 0.026, iron)
          loft(
            [
              [1.32, u, v, 0.026],
              [1.415, u, v, 0.003],
            ],
            iron,
            4,
          )
        }
      }
    }
  }
  // Small stroke alphabet for the park plaque and cut granite dates.
  function label(text, u, v, h, unit, color) {
    const letters = {
      ' ': '',
      O: '0006464000',
      M: '0006234640',
      F: '000646 0333',
      Y: '062346 2320',
      W: '0610233046',
      D: '00063645413000',
      U: '06004046',
      K: '0600 0246 1340',
      B: '0006364544330343413000',
      V: '062046',
      C: '46060040',
      H: '0006 0343 4046',
      E: '46060040 0333',
      I: '0646 2620 0040',
      S: '460603434000',
      R: '0006464303 2340',
      T: '0646 2620',
      A: '002640 1333',
      N: '00064046',
      G: '460600404323',
      L: '060040',
      1: '152620 1030',
      7: '064610',
      8: '0006464000 0343',
      9: '004046060343',
      '-': '0333',
    }
    for (let i = 0; i < text.length; i++)
      for (const path of letters[text[i]].split(' ')) {
        const left = u + unit * (6 * i - 3 * text.length + 1)
        for (let j = 2; j < path.length; j += 2) {
          const x = path[j] - path[j - 2],
            y = path[j + 1] - path[j - 1],
            k = 0.41 / Math.hypot(x, y)
          const p = (d, t) => [
            left + unit * (+path[j - 2] + x * d + y * k * t),
            v,
            h + unit * (+path[j - 1] + y * d - x * k * t),
          ]
          quad(p(0, 1), p(0, -1), p(1, -1), p(1, 1), color)
        }
      }
  }
  function granite() {
    box(2.72, 4.994, 0.72, 1.26, 1.36, 0.034, 0x1f5043)
    label('HEISSER', 2.72, 5.016, 1.033, 0.026, white)
    label('TRIANGLE', 2.72, 5.016, 0.814, 0.024, white)
    for (const [h, y, w, d, color] of [
      [0.16, 0.33, 1.84, 1.61, 0xb6afa2],
      [0.33, 0.54, 1.55, 1.28, stone],
      [0.54, 0.62, 1.42, 1.18, 0xaca99f],
      [0.62, 1.88, 1.33, 1.11, 0xe1ded2],
      [1.88, 1.94, 1.24, 1.04, 0xbebcb3],
      [1.94, 2.08, 1.21, 1.01, stone],
      [2.08, 2.22, 1.06, 0.88, bronze],
    ])
      box(0, 0, h, y, w, d, color)
    label('1917-1918', 0, 0.56, 1.16, 0.015, 0x786f64)
    const lines = [
      'TO THE MEMORY',
      'OF THE',
      'BUSHWICK-RIDGEWOOD',
      'BOYS WHO SERVED',
      'IN THE WORLD WAR',
    ]
    lines.forEach((line, i) => label(line, 0, 0.56, 1.678 - i * 0.104, 0.0096, 0x948f82))
  }

  // Bareheaded soldier with rolled sleeves, wrapped puttees and cartridge belt.
  // Left foot advanced over the plinth, right arm slightly behind the torso.
  function doughboy() {
    for (const side of [-1, 1]) {
      const u = 0.248 * side,
        v = 0.18 * side
      loft(
        [
          [2.215, u, v + 0.08, 0.112, 0.21],
          [2.27, u, v + 0.08, 0.114, 0.21],
          [2.34, u, v + 0.026, 0.098, 0.139],
          [2.4, u, v, 0.076, 0.105],
        ],
        deep,
      )
      loft(
        [
          [2.33, u, v, 0.08, 0.09],
          [2.52, u, v, 0.084, 0.095],
          [2.7, u, v - 0.015, 0.114, 0.128],
          [2.84, u, v, 0.093, 0.113],
        ],
        bronze,
      )
      for (let i = 0; i < 7; i++) {
        const h = 2.4 + i * 0.059,
          w = 0.083 + 0.032 * Math.sin(i * 0.4)
        loft(
          [
            [h, u, v - 0.01, w, 0.021 + w],
            [h + 0.026, u, v - 0.01, w + 0.004, 0.024 + w],
          ],
          patina,
        )
      }
      loft(
        [
          [2.81, u, v, 0.097, 0.12],
          [2.9, u, v + 0.02, 0.14, 0.151],
          [2.96, u, v + 0.046, 0.122, 0.16],
          [3.02, u * 0.94, v, 0.152, 0.182],
          [3.086, u * 0.86, v, 0.137, 0.18],
          [3.25, u * 0.62, v * 0.34, 0.154, 0.175],
          [3.43, u * 0.5, 0, 0.129, 0.18],
        ],
        bronze,
        10,
      )
    }
    loft(
      [
        [3.24, 0, 0, 0.245, 0.157],
        [3.38, 0, 0.014, 0.273, 0.18],
        [3.51, 0, 0, 0.246, 0.161],
        [3.59, -0.016, 0.04, 0.285, 0.18],
        [3.635, -0.018, 0.042, 0.269, 0.176],
        [3.81, -0.036, 0.07, 0.316, 0.203],
        [3.99, -0.057, 0.1, 0.303, 0.18],
        [4.09, -0.06, 0.12, 0.131, 0.121],
      ],
      bronze,
      12,
    )
    loft(
      [
        [3.408, 0, 0, 0.29, 0.208],
        [3.518, 0, 0, 0.284, 0.202],
      ],
      deep,
      12,
    )
    for (const side of [-1, 1]) {
      for (let i = 1; i <= 3; i++)
        box(side * i * 0.077, 0.215 - i * i * 0.01, 3.4, 3.52, 0.067, 0.073, bronze)
      box(side * 0.26, -0.04, 3.39, 3.52, 0.091, 0.13, bronze)
      box(-0.036 + side * 0.153, 0.237, 3.737, 3.87, 0.131, 0.044, 0x505f59)
      box(-0.036 + side * 0.153, 0.241, 3.856, 3.89, 0.146, 0.062, patina)
      const collar = [-0.06 + side * 0.151, 0.267, 4.043]
      quad(
        collar,
        [-0.06 + side * 0.191, 0.259, 3.971],
        [-0.06, 0.292, 3.695],
        [-0.06, 0.3, 3.754],
        patina,
      )
      const shoulder = side * 0.287 - 0.041,
        elbow = side * 0.412,
        hand = side * 0.431,
        reach = side > 0 ? 0.33 : -0.052
      loft(
        [
          [3.57, elbow, 0, 0.088, 0.106],
          [3.623, elbow, 0, 0.126, 0.13],
          [3.72, elbow * 0.94, 0.02, 0.096, 0.117],
          [3.94, shoulder, 0.062, 0.124, 0.143],
          [4, shoulder - 0.015, 0.067, 0.087, 0.102],
        ],
        bronze,
      )
      loft(
        [
          [3.516, elbow, 0.012, 0.116, 0.135],
          [3.564, elbow, 0.005, 0.139, 0.145],
          [3.614, elbow, 0.002, 0.126, 0.132],
        ],
        patina,
      )
      loft(
        [
          [3.283, hand, reach, 0.062, 0.063],
          [3.41, elbow, reach * 0.6, 0.09, 0.095],
          [3.56, elbow, 0, 0.098, 0.115],
        ],
        bronze,
      )
      oval(hand, reach, 3.237, 0.075, 0.089, 0.12, patina)
      oval(hand - side * 0.043, reach + 0.063, 3.25, 0.04, 0.039, 0.071, bronze)
    }
    box(0, 0.213, 3.43, 3.51, 0.094, 0.035, 0x94907c)
    // Face turned slightly to his right beneath the darker cropped hair.
    loft(
      [
        [3.96, -0.08, 0.12, 0.116],
        [4.165, -0.09, 0.15, 0.099],
      ],
      deep,
    )
    loft(
      [
        [4.09, -0.096, 0.219, 0.061, 0.081],
        [4.158, -0.096, 0.189, 0.12, 0.13],
        [4.238, -0.092, 0.17, 0.133, 0.159],
        [4.322, -0.086, 0.154, 0.141, 0.162],
        [4.41, -0.078, 0.144, 0.134, 0.157],
        [4.46, -0.07, 0.145, 0.093, 0.12],
      ],
      patina,
      12,
    )
    loft(
      [
        [4.36, -0.073, 0.133, 0.143, 0.17],
        [4.44, -0.08, 0.15, 0.144, 0.166],
        [4.496, -0.103, 0.173, 0.077, 0.1],
      ],
      deep,
      11,
    )
    for (const side of [-1, 1]) {
      oval(-0.092 + side * 0.133, 0.178, 4.26, 0.025, 0.04, 0.056, bronze)
      oval(-0.118 + side * 0.056, 0.317 - side * 0.014, 4.307, 0.049, 0.016, 0.014, deep)
    }
    loft(
      [
        [4.214, -0.128, 0.316, 0.03, 0.04],
        [4.255, -0.129, 0.333, 0.026, 0.042],
        [4.33, -0.114, 0.301, 0.017, 0.025],
      ],
      patina,
      5,
    )
    rail([-0.17, 0.31, 4.17], [-0.076, 0.323, 4.17], 0.014, 0.012, deep)
    // Rifle across the left thigh, with sling and tapered bayonet.
    rail([-0.29, 0.45, 2.708], [0.805, 0.251, 3.567], 0.069, 0.091, deep)
    rail([-0.431, 0.482, 2.584], [0.645, 0.295, 3.43], 0.036, 0.034, patina)
    rail([0.61, 0.29, 3.387], [0.936, 0.214, 3.609], 0.084, 0.138, bronze)
    rail([0.47, 0.324, 3.199], [0.681, 0.271, 3.168], 0.018, 0.015, deep)
    rail([0.681, 0.271, 3.168], [0.901, 0.216, 3.491], 0.018, 0.015, deep)
    quad(
      [-0.413, 0.48, 2.581],
      [-0.445, 0.487, 2.529],
      [-0.62, 0.52, 2.377],
      [-0.477, 0.482, 2.491],
      0x929b89,
    )
    oval(0.321, -0.17, 2.282, 0.212, 0.175, 0.063, patina)
    oval(0.321, -0.17, 2.34, 0.16, 0.149, 0.097, bronze)
  }
  function wreath(side) {
    const x = side * 1.29
    for (const i of [-1, 1]) rail([x + i * 0.36, 1.54, 0.192], [x, 1.23, 2.03], 0.031, 0.045, iron)
    rail([x, 0.68, 0.184], [x, 1.23, 2.03], 0.033, 0.048, iron)
    for (let i = 0; i < 30; i++) {
      const a = (tau * i) / 30
      for (const [r, v, color] of [
        [0.371, 1.43, blue],
        [0.459, 1.429, white],
        [0.413, 1.489, i % 3 ? red : white],
      ]) {
        const t = a + r * 2 + 0.032 * Math.sin(i * 14)
        oval(x + Math.cos(t) * r, v, 1.58 + Math.sin(t) * r, 0.071, 0.06, 0.068, color, 4)
      }
    }
    rail([x - 0.3, 1.55, 1.323], [x + 0.34, 1.55, 1.955], 0.019, 0.102, white)
    rail([x - 0.3, 1.563, 1.294], [x + 0.34, 1.563, 1.926], 0.015, 0.026, blue)
    for (const i of [-1, 1]) {
      const p = [x + i * 0.082, 1.53, 0.867],
        q = [x + i * 0.146, 1.596, 0.606]
      rail(p, [x, 1.541, 1.19], 0.036, 0.061, red)
      rail(q, p, 0.036, 0.064, white)
    }
    oval(x, 1.558, 1.148, 0.137, 0.078, 0.083, blue)
    rail([x, 1.285, 2.024], [x + 0.192 * side, 1.255, 2.785], 0.021, 0.058, stone)
    // A folded miniature flag above each stand.
    const p = (i, j) => [
      x + side * (0.19 + i * 0.073 - 0.006 * j),
      1.25 + 0.058 * Math.sin(i * 1.7),
      2.757 - 0.023 * j + 0.035 * Math.sin(i * 0.91),
    ]
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 13; j++)
        quad(
          p(i, j),
          p(i + 1, j),
          p(i + 1, j + 1),
          p(i, j + 1),
          i < 3 && j < 7 ? blue : j % 2 ? white : red,
        )
  }

  function garden() {
    // Fan the branches out from opposite ends, keeping the central sightline open.
    function tree(u, v, scale, colors) {
      const p = (x, z, h) => [u + x * scale, v + z * scale, h * scale]
      loft(
        [
          [0.16, u, v, 0.21 * scale],
          [0.48, u, v, 0.154 * scale],
          [2.18 * scale, u + 0.03, v, 0.125 * scale],
          [3.6 * scale, u - 0.11, v, 0.093 * scale],
        ],
        0x665140,
      )
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 1.75 - 0.124 * i
        const x = r * Math.cos(a),
          z = r * Math.sin(a),
          h = 4.49 + i * 0.32
        const fork = p(0.64 * x, 0.67 * z, h - 0.98)
        rail(p(0, 0, 2.14 + i * 0.137), fork, 0.127 * scale, 0.24 * scale, 0x6d5440)
        rail(fork, p(x, z, h), 0.085 * scale, 0.131 * scale, 0x705a45)
        for (let j = 0; j < 5; j++) {
          const top = p(
            x + 0.68 * Math.cos(a + j * 1.28),
            z + 0.71 * Math.sin(a + j * 1.28),
            h + 0.44 * Math.sin(3.73 * j + i),
          )
          oval(...top, scale * 0.96, scale * 0.86, scale * 0.91, colors[(i + j) % colors.length])
        }
      }
    }
    tree(3.23, 3.48, 0.93, [0x5b7835, 0x788e3f, 0x52753f, 0x89a94d, 0x728b39])
    tree(-5.01, 1.47, 0.67, [0x884b42, 0xaa634b, 0x935049, 0x6e4840])
    for (const [u, v, r, h] of [
      [-3.3, -1, 0.77, 2.38],
      [-1.69, -2.42, 0.84, 3.05],
      [0.35, -4, 0.82, 2.78],
      [1.99, -5.46, 0.88, 2.51],
      [4.49, -7.3, 0.54, 1.86],
      [4.02, -4.28, 0.81, 3.12],
      [3.67, -1.88, 0.73, 2.04],
    ]) {
      for (let j = 0; j < 5; j++) {
        const w = r * (1 - j * 0.126),
          y = 0.18 + 0.156 * h * j
        loft(
          [
            [y, u, v, w],
            [y + 0.089 * h, u + 0.045, v, 0.91 * w],
            [y + h * 0.392, u, v, 0.07],
          ],
          j % 2 ? 0x355a42 : 0x416246,
          9,
        )
      }
    }
    // Repeated groups along each edge. Keep the front bank below the inscription.
    const flower = [0xdf5d4e, 0xf8d2ba, 0xc8465f, 0xffc960]
    for (let i = 0; i < 3; i++) {
      const a = bed[i],
        b = bed[(i + 1) % 3]
      for (let j = 0; j < 14; j++) {
        const point = mix(a, b, (j + 0.54) / 14)
        const [u, v] = mix(point, [0, 0], 0.176)
        const [x, z] = mix(point, [0, 0], 0.355)
        oval(x, z, 0.386, 0.56, 0.473, 0.264, j % 2 ? 0x697c3d : 0x637834, 5)
        const h = (i ? 0.83 : 0.606) + 0.17 * Math.sin(2.54 * j)
        oval(u, v, 0.16 + h * 0.5, 0.59, 0.51, h * 0.51, j % 2 ? 0x5b762d : 0x55713e)
        for (let k = 0; k < 9; k++) {
          const t = 2.4 * k + i + j,
            x = u + 0.421 * Math.cos(t),
            z = v + 0.333 * Math.sin(t),
            y = 0.16 + h * (0.79 + 0.18 * Math.sin(k * 3.5))
          const tip = [x + 0.186 * Math.cos(t), z + 0.195 * Math.sin(t), y + 0.121]
          quad(
            [u, v, 0.19],
            [x - 0.079, z, y - 0.15],
            tip,
            [x + 0.074, z - 0.042, y - 0.14],
            k % 2 ? 0x94a548 : 0x698332,
          )
          if (k % 3 === 0) oval(x, z, y, 0.063, 0.061, 0.059, flower[(i + j) % 4], 4)
        }
      }
    }
    for (const [u, v] of [
      [-3.34, 2.38],
      [2.66, 0.58],
      [1.76, -2.32],
      [-6.65, 3.22],
      [2.94, -5.22],
      [-1.65, -0.39],
    ]) {
      for (let j = 0; j < 32; j++) {
        const x = Math.cos(j * 2.4),
          z = Math.sin(j * 2.4),
          r = 0.39 + 0.314 * Math.cos(j * 1.6)
        const h = 1.21 - 0.614 * r + 0.26 * Math.sin(j)
        quad(
          [u, v, 0.196],
          [u + x * 0.26 - z * 0.067, v + z * 0.26 + x * 0.067, h * 0.76],
          [u + x * r, v + z * r, h],
          [u + x * 0.26 + z * 0.067, v + z * 0.26 - x * 0.067, h * 0.76],
          j % 2 ? 0xb6b45b : 0x929c48,
        )
      }
    }
  }
  plaza()
  const fenceStart = m.indices.length
  fence()
  const fenceEnd = m.indices.length
  granite()
  doughboy()
  wreath(-1)
  wreath(1)
  garden()
  return openFences(m.pack(), [[fenceStart, fenceEnd]])
}
