// Local meters: the curb runs along X; the road is on the -Z side.
const silver = 0xc4c7c4
const steel = 0x899093
const yellow = 0xffaf12
const black = 0x19212b
const both = [-1, 1]

export function fixture(m, type) {
  function panel(points, color, light = 1) {
    m.quad(...points.map((p) => m.vertex(...p, color, light)))
  }

  function box(x, y, z, w, h, d, color) {
    const a = x - w / 2,
      b = x + w / 2
    const l = y - h / 2,
      t = y + h / 2
    const u = z - d / 2,
      v = z + d / 2
    for (const i of [a, b])
      panel(
        [
          [i, l, u],
          [i, t, u],
          [i, t, v],
          [i, l, v],
        ],
        color,
        i === a ? 0.96 : 0.71,
      )
    for (const i of [u, v])
      panel(
        [
          [a, l, i],
          [a, t, i],
          [b, t, i],
          [b, l, i],
        ],
        color,
        i === u ? 0.78 : 0.87,
      )
    panel(
      [
        [a, t, u],
        [a, t, v],
        [b, t, v],
        [b, t, u],
      ],
      color,
      1.12,
    )
    panel(
      [
        [a, l, u],
        [a, l, v],
        [b, l, v],
        [b, l, u],
      ],
      color,
      0.56,
    )
  }

  // Join profile rings, optionally in a local frame for horizontal pipes and nozzles.
  function turn(levels, color, n = 8, options = {}) {
    const { frame = (x, y, z) => [x, y, z], cap = true, lit = false } = options
    let prev
    for (const [h, r] of levels) {
      const ring = []
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n
        const c = Math.cos(a),
          s = Math.sin(a)
        ring.push(m.vertex(...frame(r * c, h, r * s), color, lit ? 1.36 : 0.85 - 0.23 * c + 0.08 * s))
      }
      if (prev) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(prev[i], prev[j], ring[j], ring[i])
        }
      }
      prev = ring
    }
    if (cap) for (let i = 2; i < n; i++) m.indices.push(prev[0], prev[i - 1], prev[i])
  }

  if (type === 'hydrant') {
    // Black barrel with a silver bonnet and opposing hose connections.
    const iron = 0x333942
    turn(
      [
        [0, 0.21],
        [0.09, 0.21],
        [0.13, 0.157],
        [0.67, 0.157],
        [0.7, 0.19],
      ],
      iron,
      8,
      { cap: false },
    )
    turn(
      [
        [0.7, 0.19],
        [0.76, 0.19],
        [0.86, 0.13],
        [0.9, 0.06],
      ],
      silver,
    )
    turn(
      [
        [0.9, 0.047],
        [0.969, 0.047],
      ],
      steel,
      6,
    )
    for (const s of both) {
      const side = (x, h, z) => [s * h, 0.53 + z, x]
      turn(
        [
          [0.08, 0.099],
          [0.205, 0.099],
          [0.21, 0.119],
          [0.263, 0.119],
        ],
        iron,
        6,
        { frame: side },
      )
      turn(
        [
          [0.263, 0.048],
          [0.303, 0.048],
        ],
        steel,
        6,
        { frame: side },
      )
    }
    return
  }

  if (type === 'bin') {
    // A dark liner set back from the open diamond-pattern steel basket.
    const green = 0x237453
    turn(
      [
        [0.055, 0.205],
        [0.866, 0.29],
        [0.7, 0.26],
      ],
      black,
      8,
    )
    for (const s of both) {
      for (let i = 0; i < 10; i++) {
        function wire(k, offset) {
          const a = ((i + s * k) * Math.PI) / 5 + offset
          const r = 0.25 + 0.031 * k + s * 0.002
          return [r * Math.cos(a), 0.065 + 0.27 * k, r * Math.sin(a)]
        }
        for (let j = 0; j < 3; j++)
          panel([wire(j, -0.045), wire(j, 0.045), wire(j + 1, 0.045), wire(j + 1, -0.045)], green, 1.11)
      }
    }
    turn(
      [
        [0, 0.26],
        [0.085, 0.26],
      ],
      green,
      10,
      { cap: false },
    )
    turn(
      [
        [0.825, 0.35],
        [0.91, 0.35],
        [0.91, 0.28],
        [0.85, 0.28],
      ],
      green,
      10,
      { cap: false },
    )
    return
  }

  turn(
    [
      [0, 0.213],
      [0.115, 0.213],
      [0.145, 0.18],
      [0.58, 0.157],
      [0.69, 0.108],
      [7.23, 0.07],
    ],
    silver,
  )

  if (type === 'lamp') {
    // Rising arm, shallow elliptical shell, contrasting diffuser below.
    const head = (x, h, z) => [x, h, -1.8 + 1.93 * z]
    turn(
      [
        [0, 0.063],
        [0.68, 0.052],
        [1.59, 0.048],
      ],
      silver,
      6,
      {
        frame: (x, h, z) => [x, 7.145 + Math.min(h, 0.68) * 0.52 + z, -h],
        cap: false,
      },
    )
    turn(
      [
        [7.42, 0.21],
        [7.49, 0.239],
        [7.55, 0.213],
        [7.613, 0.133],
      ],
      steel,
      10,
      { frame: head },
    )
    turn(
      [
        [7.42, 0.21],
        [7.366, 0.184],
        [7.326, 0.117],
      ],
      0xffefba,
      10,
      { frame: head, lit: true },
    )
    return
  }

  // Trussed mast with a suspended, double-sided signal head.
  turn(
    [
      [0, 0.07],
      [4.1, 0.052],
    ],
    silver,
    6,
    { frame: (x, h, z) => [x, 6.69 + z, -h] },
  )
  turn(
    [
      [0, 0.04],
      [3.5, 0.026],
    ],
    steel,
    6,
    {
      frame: (x, h, z) => [x, 7.07 - h * 0.108 + z, -h],
      cap: false,
    },
  )
  box(0, 6.53, -4, 0.11, 0.29, 0.13, steel)
  box(0, 5.79, -4, 0.39, 1.24, 0.47, yellow)
  for (const s of both) {
    for (const [y, active, bright] of [
      [6.19, type === 'red', 0xff2020],
      [5.79, false],
      [5.39, type === 'green', 0x22ffa5],
    ]) {
      function lens(depth, r, color, light) {
        const start = m.vertex(s * depth, y, -4, color, light)
        for (let i = 0; i < 10; i++) {
          const a = (Math.PI * i) / 5
          m.vertex(s * depth, y + r * Math.sin(a), -4 + r * Math.cos(a), color, light * 0.84)
          m.indices.push(start, start + i + 1, start + ((i + 1) % 10) + 1)
        }
      }
      lens(0.202, 0.19, black, 1)
      if (active) lens(0.21, 0.151, bright, 1.5)
      // Projecting yellow half-tube over the lens, cut back at its lower corners.
      function visor(i, edge) {
        const a = (Math.PI * i) / 6
        const depth = edge ? 0.31 + 0.145 * Math.sin(a) : 0.195
        return [s * depth, y + 0.19 * Math.sin(a), -4 + 0.19 * Math.cos(a)]
      }
      for (let i = 0; i < 6; i++) {
        const light = 0.68 + 0.38 * Math.sin(((i + 0.5) * Math.PI) / 6)
        panel([visor(i, 0), visor(i, 1), visor(i + 1, 1), visor(i + 1, 0)], yellow, light)
      }
    }
  }

  // A lit palm or walking figure for the crosswalk across this road.
  box(0.156, 2.81, 0, 0.22, 0.1, 0.11, steel)
  box(0.49, 2.81, 0, 0.58, 0.57, 0.27, yellow)
  panel(
    [
      [0.235, 2.56, -0.141],
      [0.745, 2.56, -0.141],
      [0.745, 3.06, -0.141],
      [0.235, 3.06, -0.141],
    ],
    black,
  )
  function stroke(x, y, dx, dy, w, color) {
    const k = (0.005 * w) / Math.hypot(dx, dy)
    const p = (t, s) => [
      0.49 + (x + t * dx) * 0.01 - s * k * dy,
      2.81 + (y + t * dy) * 0.01 + s * k * dx,
      -0.148,
    ]
    panel([p(0, 1), p(1, 1), p(1, -1), p(0, -1)], color, 1.5)
  }
  if (type === 'green') {
    const orange = 0xff4812
    stroke(1, -16, 0, 19, 22, orange)
    stroke(-7, -10, -11, 15, 6, orange)
    for (let i = 0; i < 4; i++) stroke(-8 + i * 6, 2, 0, [13, 17, 15, 11][i], 4, orange)
  } else {
    const white = 0xfff4d5
    stroke(3, 12, 0, 8, 8, white)
    stroke(2, 10, -4, -14, 8, white)
    stroke(0, 7, 13, -10, 4, white)
    stroke(0, 7, -13, -6, 4, white)
    stroke(-2, -2, 13, -16, 6, white)
    stroke(-2, -2, -11, -16, 6, white)
  }

  // Neighborhood-neutral street blade: no invented road name at mapped corners.
  box(0.735, 3.83, 0, 1.45, 0.43, 0.052, 0xeff2de)
  for (const s of both) {
    function stripe(x, y, w, h, lean = 0, bg = false) {
      const p = (a, b) => [0.735 + s * (a - 0.5), 3.83 + b, s * (bg ? 0.032 : 0.039)]
      panel([p(x, y), p(x + w, y), p(x + w + lean, y + h), p(x + lean, y + h)], bg ? 0x087045 : 0xf7ffec)
    }
    stripe(-0.205, -0.195, 1.41, 0.39, 0, true)
    stripe(0.06, -0.127, 0.05, 0.254)
    stripe(0.24, -0.127, 0.05, 0.254)
    stripe(0.24, -0.127, 0.05, 0.254, -0.18)
    stripe(0.475, 0, 0.05, 0.127, -0.09)
    stripe(0.475, 0, 0.05, 0.127, 0.09)
    stripe(0.475, -0.127, 0.05, 0.127)
    stripe(0.71, -0.127, 0.05, 0.254)
    for (const y of [-0.127, 0.077]) stripe(0.71, y, 0.22, 0.05)
  }
}
