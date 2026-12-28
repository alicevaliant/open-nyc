import { lettering } from './lettering.js'

// NYC Parks monument 735: nine-foot central stele, 3′6″ bronze bust.
// The offsets of the relief, drapery and carved swags are illustrative.
const stone = 0xddd4be,
  cap = 0xf0e6d2,
  shade = 0xb6ab98,
  bronze = 0x45534d,
  patina = 0x687b6b,
  dark = 0x283533
export function holley(m, { vertex, box, sweep, quad, face }) {
  // Semicircular approach step, with a straight back under the screen.
  const hub = vertex([0, 0.11, 0], stone, 1)
  const edge = (i, h) => [1.56 * Math.cos((Math.PI * i) / 36), h, 1.17 * Math.sin((Math.PI * i) / 36)]
  for (let i = 0; i < 36; i++) {
    m.indices.push(hub, vertex(edge(i, 0.11), stone, 1), vertex(edge(i + 1, 0.11), stone, 1))
    quad(edge(i, -0.05), edge(i + 1, -0.05), edge(i + 1, 0.11), edge(i, 0.11), shade)
  }
  box(0, -0.28, 3.12, 0.56, -0.05, 0.11, shade)
  box(0, 0, 3.1, 0.98, 0.11, 0.22, stone)
  box(0, 0, 2.99, 0.85, 0.22, 0.26, cap)
  box(0, 0, 2.94, 0.34, 0.26, 1.27, stone)
  box(0, 0, 2.92, 0.42, 1.27, 1.32, shade)
  box(0, 0, 2.92, 0.46, 1.32, 1.38, cap)
  for (const side of [-1, 1]) {
    const a = 1.29 * side
    box(a, 0, 0.46, 0.59, 0.26, 0.4, shade)
    box(a, 0, 0.37, 0.48, 0.4, 1.42, stone)
    box(a, 0, 0.44, 0.55, 1.42, 1.49, shade)
    box(a, 0, 0.42, 0.53, 1.49, 1.53, cap)
    sweep(
      [
        [a, 1.53, 0, 0.196, 0.25],
        [a, 1.77, 0, 0.184, 0.237],
        [a, 1.89, 0, 0.133, 0.16],
        [a, 1.98, 0, 0.02],
      ],
      stone,
      12,
    )
    box(a, 0, 0.273, 0.489, 1.55, 1.76, cap)
  }
  for (const [w, d, y, Y, color] of [
    [1.14, 0.95, 0.26, 0.35, shade],
    [1.08, 0.9, 0.35, 0.42, cap],
    [0.96, 0.86, 0.42, 2.16, stone],
    [1, 0.89, 2.16, 2.205, cap],
    [1, 0.91, 2.205, 2.4, stone],
    [1.05, 0.94, 2.4, 2.46, shade],
    [1.09, 0.97, 2.46, 2.65, stone],
    [1.15, 1, 2.65, 2.71, cap],
    [1.12, 0.96, 2.71, 2.745, stone],
  ])
    box(0, 0, w, d, y, Y, color)
  lettering({ face }, 'HOLLEY', 0, 2.25, 0.46, 0.78, 0.105, 0x746c60, 0.68, 0)
  // Swags under the dentil course and a pair of smaller scrolls below the name.
  for (let i = -7; i <= 7; i++) box(i * 0.071, 0.49, 0.041, 0.04, 2.606, 2.66, cap)
  for (const [n, span, y, v] of [
    [5, 0.19, 2.58, 0.49],
    [2, 0.307, 1.87, 0.433],
  ]) {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 9; j++) {
        const x = (i - n / 2 + j / 8) * span,
          h = y - 0.4 * span * Math.sin((j * Math.PI) / 8)
        sweep(
          [
            [x, h - 0.026, v, 0.01],
            [x, h, v + 0.009, 0.025],
            [x, h + 0.022, v, 0.012],
          ],
          j % 2 ? cap : shade,
          5,
        )
      }
  }
  for (let i = 0; i < 7; i++)
    box(0, -0.437, 0.71 - (i % 3) * 0.046, 0.02, 1.09 + i * 0.067, 1.104 + i * 0.067, shade)
  // The coat, folded lapels, cravat and high collar carry the silhouette.
  const cast = (rows, color = bronze, n = 12) =>
    sweep(
      rows.map(([x, h, v, r, d = r]) => [x, 2.745 + h, v, r, d]),
      color,
      n,
    )
  cast(
    [
      [0, 0, 0, 0.47, 0.246],
      [0, 0.046, 0, 0.5, 0.26],
      [0, 0.09, 0, 0.42, 0.22],
    ],
    dark,
    18,
  )
  cast([
    [0, 0.06, 0, 0.355, 0.202],
    [0, 0.39, -0.02, 0.407, 0.199],
    [0, 0.456, -0.033, 0.354, 0.184],
    [0, 0.539, -0.041, 0.211, 0.16],
    [0, 0.63, -0.012, 0.107, 0.107],
  ])
  for (const s of [-1, 1]) {
    const coat = (a, b, c, d, color) =>
      quad(...[a, b, c, d].map(([u, h, v]) => [s * u, 2.745 + h, v]), color)
    coat(
      [-0.076, 0.114, 0.222],
      [0.294, 0.39, 0.134],
      [0.2, 0.52, 0.116],
      [-0.039, 0.212, 0.214],
      s < 0 ? patina : bronze,
    )
    coat([0, 0.207, 0.202], [0.236, 0.45, 0.15], [0.211, 0.546, 0.117], [0.113, 0.521, 0.169], patina)
    cast(
      [
        [s * 0.15, 0.664, 0.019, 0.022],
        [s * 0.175, 0.742, 0.013, 0.044],
        [s * 0.157, 0.788, 0.012, 0.027],
      ],
      bronze,
      8,
    )
  }
  cast(
    [
      [0, 0.24, 0.195, 0.013],
      [0, 0.43, 0.179, 0.05, 0.038],
      [0, 0.47, 0.179, 0.025],
      [0, 0.5, 0.17, 0.055, 0.027],
    ],
    dark,
  )
  cast([
    [0.01, 0.535, 0.057, 0.069],
    [0.005, 0.607, 0.067, 0.127, 0.133],
    [-0.008, 0.689, 0.058, 0.157, 0.147],
    [-0.025, 0.78, 0.05, 0.165, 0.145],
    [-0.028, 0.916, 0.02, 0.153, 0.154],
    [-0.025, 0.994, 0.0, 0.114, 0.109],
  ])
  cast(
    [
      [-0.019, 0.689, 0.19, 0.031, 0.045],
      [-0.024, 0.71, 0.208, 0.036, 0.049],
      [-0.031, 0.823, 0.184, 0.016, 0.021],
    ],
    patina,
    7,
  )
  for (const s of [-1, 1]) {
    cast(
      [
        [0.056 * s, 0.638, 0.192, 0.016],
        [0.035 * s, 0.666, 0.213, 0.05, 0.021],
        [0.01 * s, 0.69, 0.203, 0.022],
      ],
      dark,
      8,
    )
    cast(
      [
        [s * 0.059 - 0.024, 0.762, 0.183, 0.042, 0.01],
        [s * 0.059 - 0.024, 0.79, 0.182, 0.048, 0.019],
        [s * 0.063 - 0.024, 0.802, 0.181, 0.041, 0.015],
      ],
      dark,
      8,
    )
  }
  cast(
    [
      [-0.024, 0.845, 0.007, 0.158, 0.162],
      [-0.024, 0.941, -0.02, 0.192, 0.19],
      [-0.019, 1.038, -0.025, 0.127, 0.126],
      [-0.018, 1.066, -0.027, 0.028],
    ],
    dark,
  )
  for (let j = 0; j < 15; j++) {
    const a = 2.4 * j,
      x = 0.16 * Math.cos(a) - 0.023,
      z = 0.168 * Math.sin(a) - 0.017,
      h = 0.85 + 0.085 * Math.sin(a)
    cast(
      [
        [x, h - 0.045, z, 0.022],
        [x, h + 0.015, z, 0.057],
        [x * 0.74, 1.007, z * 0.75, 0.046],
        [x * 0.51, 1.039, z * 0.41, 0.018],
      ],
      j % 3 ? bronze : patina,
      7,
    )
  }
}
