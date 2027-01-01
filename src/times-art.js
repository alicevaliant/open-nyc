import { monitor } from './times-screen.js'
const TAU = Math.PI * 2

const mix = (a, b, t) => {
  const c = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t)
  return (c(16) << 16) | (c(8) << 8) | c(0)
}

// Vintage rail travel: sunset, alpine lake and a streamliner on a stone viaduct.
function rail(env) {
  const { w, h, X, Y, shape, fan, poly, npoly, rect, disc, script } = env
  const paper = 0xfff3d8,
    gold = 0xf2c777,
    ink = 0x0a2d3d

  // Art-deco sunburst.
  const sx = X(0.7),
    sy = Y(0.6)
  const bx0 = X(0.03),
    bx1 = X(0.97),
    by0 = Y(0.035),
    by1 = Y(0.965)
  function reach(a) {
    const dx = Math.cos(a),
      dy = Math.sin(a)
    let t = 1e9
    if (dx > 1e-6) t = Math.min(t, (bx1 - sx) / dx)
    if (dx < -1e-6) t = Math.min(t, (bx0 - sx) / dx)
    if (dy > 1e-6) t = Math.min(t, (by1 - sy) / dy)
    if (dy < -1e-6) t = Math.min(t, (by0 - sy) / dy)
    return Math.max(0, t - 0.002)
  }
  const rayColors = [0xffd98f, 0xd46a3d, 0xf6bb72]
  const nRays = 11,
    r0 = 0.22 * h,
    a0 = 0.1,
    step = (Math.PI - 0.2) / nRays
  for (let i = 0; i < nRays; i++) {
    const t0 = a0 + i * step + step * 0.14,
      t1 = t0 + step * 0.66
    const p = (a, r) => [sx + Math.cos(a) * r, sy + Math.sin(a) * r]
    shape([p(t0, r0), p(t0, reach(t0)), p(t1, reach(t1)), p(t1, r0)], rayColors[i % 3], 0.82)
  }
  disc(0.7, 0.6, 0.245, 16, 0xffcf77, 0.83)
  disc(0.7, 0.6, 0.215, 16, 0xffe29c, 0.84)
  disc(0.7, 0.6, 0.13, 12, 0xfff3c9, 0.85)

  // Rolled clouds: hexagon capsules with a darker underside.
  function cloud(u0, u1, v, thick, c1, c2, d) {
    const cy = Y(v),
      r = (thick * h) / 2,
      x0 = X(u0),
      x1 = X(u1)
    const pts = [
      [x0 - r * 0.9, cy],
      [x0 - r * 0.45, cy + r],
      [x1 + r * 0.45, cy + r],
      [x1 + r * 0.9, cy],
      [x1 + r * 0.45, cy - r],
      [x0 - r * 0.45, cy - r],
    ]
    fan(pts, c1, d)
    shape(
      [
        [x0 - r * 0.35, cy - r * 0.2],
        [x1 + r * 0.35, cy - r * 0.2],
        [x1 + r * 0.55, cy - r * 0.68],
        [x0 - r * 0.55, cy - r * 0.68],
      ],
      c2,
      d + 0.004,
    )
  }
  cloud(0.79, 0.91, 0.77, 0.055, 0xffdca3, 0xeb9d5f, 0.86)
  cloud(0.82, 0.875, 0.816, 0.034, 0xffe9bf, 0xf0ad6e, 0.87)
  cloud(0.05, 0.16, 0.66, 0.05, 0xffd49a, 0xd97c49, 0.86)
  cloud(0.068, 0.13, 0.7, 0.032, 0xffe6b9, 0xe08d54, 0.87)

  // Two distant birds.
  for (const [cu, cv, s] of [
    [0.52, 0.78, 0.022],
    [0.57, 0.74, 0.016],
  ]) {
    const x0 = X(cu),
      y0 = Y(cv)
    shape(
      [
        [x0 - s * h, y0],
        [x0, y0 - s * h * 0.28],
        [x0 + s * h, y0],
        [x0, y0 - s * h * 0.1],
      ],
      0x493e4a,
      0.865,
    )
  }

  // Far alpine range with lit facets and snow.
  rect(0.025, 0.3, 0.975, 0.44, 0x2a6479, 0.88)
  const peaks = [
    [0.09, 0.55],
    [0.22, 0.665],
    [0.37, 0.615],
    [0.525, 0.56],
    [0.68, 0.47],
    [0.79, 0.53],
    [0.925, 0.565],
  ]
  for (let i = 0; i < peaks.length; i++) {
    const [pu, pv] = peaks[i]
    poly(
      [
        [pu, pv],
        [Math.max(0.02, pu - 0.095), 0.3],
        [Math.min(0.98, pu + 0.095), 0.3],
      ],
      0x2b667c,
      0.88,
    )
    if (i % 2 === 0)
      poly(
        [
          [pu, pv],
          [pu + 0.075, 0.39],
          [pu + 0.02, 0.46],
        ],
        0x4d8998,
        0.885,
      )
  }
  for (const [pu, pv, d] of [
    [0.22, 0.665, 0.042],
    [0.37, 0.615, 0.036],
    [0.925, 0.565, 0.036],
    [0.09, 0.55, 0.03],
  ]) {
    poly(
      [
        [pu, pv],
        [pu - d, pv - 0.06],
        [pu, pv - 0.08],
        [pu + d, pv - 0.055],
      ],
      0xfff2d2,
      0.89,
    )
  }

  // Forest ridge and firs.
  rect(0.025, 0.13, 0.975, 0.345, 0x13484f, 0.9)
  for (const [u0, u1, v] of [
    [0.02, 0.2, 0.405],
    [0.15, 0.35, 0.435],
    [0.3, 0.52, 0.39],
    [0.48, 0.72, 0.37],
    [0.66, 0.88, 0.39],
    [0.82, 0.98, 0.375],
  ]) {
    const x0 = X(u0),
      x1 = X(u1),
      yb = Y(0.3),
      xm = X((u0 + u1) / 2)
    shape(
      [
        [xm, Y(v)],
        [x1, yb],
        [x0, yb],
      ],
      0x13484f,
      0.9,
    )
  }
  const fir = (cu, baseV, tall, wide, color, d) => {
    const x0 = X(cu),
      y0 = Y(baseV),
      th = tall * h,
      tw = wide * h * 0.5
    shape(
      [
        [x0, y0 + th * 0.72],
        [x0 + tw, y0],
        [x0 - tw, y0],
      ],
      color,
      d,
    )
    shape(
      [
        [x0, y0 + th],
        [x0 + tw * 0.72, y0 + th * 0.38],
        [x0 - tw * 0.72, y0 + th * 0.38],
      ],
      color,
      d,
    )
  }
  for (const [cu, bv, th, tw] of [
    [0.39, 0.37, 0.09, 0.05],
    [0.43, 0.375, 0.12, 0.06],
    [0.475, 0.365, 0.08, 0.045],
    [0.575, 0.36, 0.1, 0.055],
    [0.635, 0.365, 0.075, 0.045],
    [0.72, 0.34, 0.085, 0.05],
    [0.855, 0.365, 0.1, 0.055],
    [0.9, 0.355, 0.075, 0.045],
  ])
    fir(cu, bv - 0.01, th, tw, 0x0c3339, 0.905)

  // Lake and sun reflections.
  npoly(
    [
      [0.5, 0.235],
      [0.59, 0.292],
      [0.74, 0.3],
      [0.88, 0.3],
      [0.97, 0.265],
      [0.92, 0.19],
      [0.78, 0.16],
      [0.62, 0.17],
      [0.52, 0.2],
    ],
    0x279bab,
    0.91,
  )
  for (const [cu, v, ww, hh, c] of [
    [0.71, 0.283, 0.09, 0.008, 0xffe2a0],
    [0.7, 0.263, 0.07, 0.007, 0xfff2cb],
    [0.72, 0.244, 0.11, 0.007, 0xffd98a],
    [0.7, 0.224, 0.06, 0.006, 0xffe9b5],
    [0.71, 0.205, 0.1, 0.006, 0xfff0c4],
    [0.7, 0.186, 0.05, 0.005, 0xffdb93],
  ])
    rect(cu - ww / 2, v, cu + ww / 2, v + hh, c, 0.915)
  rect(0.555, 0.255, 0.63, 0.261, 0x8fe3df, 0.915)
  rect(0.78, 0.27, 0.86, 0.276, 0x8fe3df, 0.915)

  // Arched stone viaduct.
  rect(0.025, 0.13, 0.6, 0.315, 0xdec08e, 0.92)
  rect(0.023, 0.292, 0.602, 0.315, 0xac8b65, 0.925)
  for (const u of [0.025, 0.168, 0.294, 0.42, 0.548]) rect(u, 0.13, u + 0.014, 0.305, 0xf0d6a7, 0.928)
  for (const c of [0.113, 0.24, 0.366, 0.492]) {
    const hw = 0.048,
      v0 = 0.13,
      spring = 0.225,
      top = 0.285
    npoly(
      [
        [c - hw, v0],
        [c - hw, spring],
        [c - hw * 0.55, top],
        [c + hw * 0.55, top],
        [c + hw, spring],
        [c + hw, v0],
      ],
      0x0c3142,
      0.93,
    )
  }
  rect(0.02, 0.315, 0.61, 0.345, paper, 0.935)
  rect(0.02, 0.345, 0.61, 0.352, 0x15384c, 0.94)

  // Steam puffs trailing from the streamlined locomotive.
  for (const [cu, cv, r, c] of [
    [0.515, 0.492, 0.028, 0xffe7b8],
    [0.478, 0.53, 0.04, 0xffedc9],
    [0.425, 0.58, 0.052, 0xffe4b2],
    [0.36, 0.63, 0.06, 0xffdca3],
    [0.305, 0.672, 0.038, 0xf5c183],
  ])
    disc(cu, cv, r, 8, c, 0.945)

  // Passenger cars.
  rect(0.042, 0.35, 0.588, 0.366, 0x173247, 0.948)
  for (const [u0, u1] of [
    [0.05, 0.17],
    [0.185, 0.305],
    [0.32, 0.44],
  ]) {
    rect(u0, 0.365, u1, 0.42, 0xac332d, 0.952)
    rect(u0, 0.42, u1, 0.437, 0x173449, 0.955)
    rect(u0 + 0.004, 0.387, u1 - 0.004, 0.394, 0xf1d49c, 0.958)
    for (let i = 0; i < 3; i++) {
      const cx = u0 + (u1 - u0) * (0.18 + 0.32 * i)
      rect(cx - 0.013, 0.4, cx + 0.013, 0.416, 0xffe4a6, 0.96)
    }
  }
  rect(0.17, 0.37, 0.185, 0.382, 0x102636, 0.959)
  rect(0.305, 0.37, 0.32, 0.382, 0x102636, 0.959)

  // Locomotive, nose to the right.
  for (const [cu, cv] of [
    [0.474, 0.358],
    [0.505, 0.358],
    [0.536, 0.358],
  ]) {
    disc(cu, cv, 0.014, 6, 0x091c2a, 0.953)
    disc(cu, cv, 0.006, 6, 0xe6b25e, 0.956)
  }
  npoly(
    [
      [0.455, 0.36],
      [0.458, 0.446],
      [0.497, 0.45],
      [0.51, 0.426],
      [0.55, 0.42],
      [0.582, 0.398],
      [0.59, 0.378],
      [0.568, 0.36],
    ],
    0x15364c,
    0.952,
  )
  npoly(
    [
      [0.535, 0.36],
      [0.57, 0.36],
      [0.59, 0.38],
      [0.578, 0.402],
      [0.54, 0.414],
    ],
    0xd46132,
    0.955,
  )
  rect(0.468, 0.405, 0.574, 0.411, 0xe8b866, 0.958)
  rect(0.464, 0.375, 0.58, 0.381, 0xe8b866, 0.958)
  rect(0.465, 0.414, 0.476, 0.438, 0xffe6ad, 0.96)
  rect(0.484, 0.414, 0.495, 0.438, 0xffe6ad, 0.96)
  poly(
    [
      [0.526, 0.42],
      [0.53, 0.466],
      [0.543, 0.466],
      [0.547, 0.418],
    ],
    0x102b3d,
    0.956,
  )
  disc(0.576, 0.39, 0.014, 8, 0xffe9a8, 0.962)
  poly(
    [
      [0.588, 0.378],
      [0.604, 0.352],
      [0.578, 0.352],
    ],
    0xd46132,
    0.958,
  )

  // Foreground embankment and framing firs.
  rect(0.02, 0.025, 0.98, 0.12, 0x082b38, 0.965)
  for (const [u0, u1, v] of [
    [0.02, 0.2, 0.15],
    [0.16, 0.38, 0.14],
    [0.34, 0.58, 0.148],
    [0.54, 0.78, 0.138],
    [0.74, 0.98, 0.145],
  ])
    shape(
      [
        [X((u0 + u1) / 2), Y(v)],
        [X(u1), Y(0.1)],
        [X(u0), Y(0.1)],
      ],
      0x082b38,
      0.965,
    )
  for (const [cu, bv, th, tw] of [
    [0.045, 0.115, 0.24, 0.085],
    [0.085, 0.11, 0.17, 0.065],
    [0.025, 0.12, 0.14, 0.05],
    [0.925, 0.112, 0.15, 0.06],
    [0.96, 0.115, 0.2, 0.075],
  ])
    fir(cu, bv, th, tw, 0x07222d, 0.97)

  // Title banner.
  rect(0.045, 0.725, 0.475, 0.965, 0xe7b660, 0.99)
  rect(0.053, 0.735, 0.467, 0.955, ink, 0.992)
  rect(0.462, 0.745, 0.466, 0.945, 0xf0c474, 0.994)
  script('RAIL', 0.26, 0.88, 0.999, 0.37, 0.145, paper, 1.3)
  script('SCENIC', 0.19, 0.78, 0.998, 0.205, 0.044, gold, 1.12)
  script('LINE', 0.35, 0.78, 0.998, 0.11, 0.044, gold, 1.12)
}

// Cool sparkling seltzer: frosted can over citrus, ice and rising bubbles.
function fizz(env) {
  const { w, h, X, Y, shape, fan, poly, nstrip, rect, oval, disc, script, letter } = env
  const deep = 0x063a5e,
    ice = 0xeafcff,
    white = 0xf7fcff
  const cx = X(0.5)

  // Sunburst halo behind the can.
  const hx = X(0.5),
    hy = Y(0.45)
  const bx0 = X(0.03),
    bx1 = X(0.97),
    by0 = Y(0.03),
    by1 = Y(0.97)
  function reach(a) {
    const dx = Math.cos(a),
      dy = Math.sin(a)
    let t = 1e9
    if (dx > 1e-6) t = Math.min(t, (bx1 - hx) / dx)
    if (dx < -1e-6) t = Math.min(t, (bx0 - hx) / dx)
    if (dy > 1e-6) t = Math.min(t, (by1 - hy) / dy)
    if (dy < -1e-6) t = Math.min(t, (by0 - hy) / dy)
    return Math.max(0, t - 0.002)
  }
  const nr = 8,
    hr0 = 0.295 * h,
    step = TAU / nr
  for (let i = 0; i < nr; i++) {
    const a0 = i * step + 0.11,
      a1 = a0 + step * 0.52
    const p = (a, r) => [hx + Math.cos(a) * r, hy + Math.sin(a) * r]
    shape([p(a0, hr0), p(a0, reach(a0)), p(a1, reach(a1)), p(a1, hr0)], i % 2 ? 0xd4f7f2 : ice, 0.82)
  }
  disc(0.5, 0.45, 0.295, 16, 0x9feae4, 0.83)

  // Back bubbles.
  for (const [cu, cv, r, c] of [
    [0.12, 0.78, 0.024, 0xdcfbff],
    [0.22, 0.88, 0.015, ice],
    [0.82, 0.84, 0.028, 0xdcfbff],
    [0.9, 0.68, 0.018, ice],
    [0.1, 0.55, 0.016, 0xdcfbff],
    [0.88, 0.55, 0.022, ice],
    [0.2, 0.68, 0.012, 0xdcfbff],
    [0.76, 0.74, 0.014, ice],
    [0.08, 0.36, 0.02, 0xdcfbff],
    [0.93, 0.38, 0.016, ice],
  ])
    disc(cu, cv, r, 6, c, 0.84)

  // Citrus wheel behind the can, right side.
  function slice(cu, cv, r, rind, pith, flesh1, flesh2, n, m, d) {
    disc(cu, cv, r, n, rind, d)
    disc(cu, cv, r * 0.88, n - 2, pith, d + 0.006)
    const px = X(cu),
      py = Y(cv)
    for (let i = 0; i < m; i++) {
      const a0 = (i * TAU) / m + 0.1,
        a1 = a0 + TAU / m - 0.1
      const p = (a, k) => [px + Math.cos(a) * r * k * h, py + Math.sin(a) * r * k * h]
      shape([p(a0, 0.12), p(a0, 0.78), p(a1, 0.78), p(a1, 0.12)], i % 2 ? flesh1 : flesh2, d + 0.012)
    }
    disc(cu, cv, r * 0.11, 6, pith, d + 0.018)
  }
  poly(
    [
      [0.845, 0.6],
      [0.91, 0.64],
      [0.95, 0.71],
      [0.89, 0.69],
    ],
    0x2c9a63,
    0.848,
  )
  slice(0.775, 0.47, 0.16, 0xffd84a, 0xfff4c8, 0xffcc2e, 0xffe06a, 14, 8, 0.85)

  // Foamy waves along the bottom.
  nstrip(
    [
      [0.02, 0.13],
      [0.24, 0.16],
      [0.5, 0.135],
      [0.75, 0.162],
      [0.98, 0.128],
    ],
    [
      [0.02, 0.02],
      [0.24, 0.02],
      [0.5, 0.02],
      [0.75, 0.02],
      [0.98, 0.02],
    ],
    0x076494,
    0.87,
  )
  nstrip(
    [
      [0.02, 0.1],
      [0.26, 0.118],
      [0.52, 0.095],
      [0.78, 0.12],
      [0.98, 0.098],
    ],
    [
      [0.02, 0.025],
      [0.26, 0.025],
      [0.52, 0.025],
      [0.78, 0.025],
      [0.98, 0.025],
    ],
    0x12b6c2,
    0.878,
  )
  for (const [u0, um, u1, v0, vm, v1] of [
    [0.08, 0.17, 0.29, 0.142, 0.154, 0.15],
    [0.62, 0.75, 0.9, 0.15, 0.16, 0.145],
  ])
    nstrip(
      [
        [u0, v0],
        [um, vm],
        [u1, v1],
      ],
      [
        [u0, v0 - 0.014],
        [um, vm - 0.012],
        [u1, v1 - 0.012],
      ],
      ice,
      0.884,
    )
  for (const [cu, cv, r] of [
    [0.14, 0.158, 0.012],
    [0.2, 0.164, 0.008],
    [0.84, 0.152, 0.011],
  ])
    disc(cu, cv, r, 6, white, 0.886)

  // Can body with vertical colour ramp.
  const y0 = Y(0.16)
  const canRel = [
    [-0.128, 0],
    [-0.142, 0.035],
    [-0.145, 0.1],
    [-0.145, 0.43],
    [-0.14, 0.475],
    [-0.12, 0.52],
    [-0.112, 0.548],
    [0.112, 0.548],
    [0.12, 0.52],
    [0.14, 0.475],
    [0.145, 0.43],
    [0.145, 0.1],
    [0.142, 0.035],
    [0.128, 0],
  ]
  const canPts = canRel.map(([dx, dy]) => [cx + dx * h, y0 + dy * h])
  const canCols = canRel.map(([, dy]) => mix(0x087fc0, 0x35d9d0, dy / 0.548))
  fan(canPts, canCols, 0.9)
  const rel = (pts) => pts.map(([dx, dy]) => [cx + dx * h, y0 + dy * h])
  fan(
    rel([
      [0.098, 0.035],
      [0.143, 0.035],
      [0.145, 0.43],
      [0.13, 0.478],
      [0.108, 0.495],
    ]),
    0x075e9a,
    0.906,
  )
  fan(
    rel([
      [-0.128, 0.055],
      [-0.098, 0.045],
      [-0.088, 0.1],
      [-0.088, 0.43],
      [-0.096, 0.466],
      [-0.12, 0.458],
      [-0.128, 0.1],
    ]),
    0xc7f6f8,
    0.907,
  )
  shape(
    rel([
      [-0.072, 0.08],
      [-0.06, 0.08],
      [-0.06, 0.43],
      [-0.072, 0.43],
    ]),
    0xf3fdff,
    0.91,
  )
  oval(cx, y0 + 0.002 * h, 0.13 * h, 0.022 * h, 10, 0xbfeef3, 0.915)
  const topY = y0 + 0.548 * h
  oval(cx, topY, 0.118 * h, 0.03 * h, 12, 0xd8f0f3, 0.92)
  oval(cx, topY + 0.003 * h, 0.097 * h, 0.019 * h, 10, 0x9dc7d4, 0.925)
  oval(cx - 0.008 * h, topY + 0.006 * h, 0.036 * h, 0.01 * h, 8, 0x396d82, 0.93)
  oval(cx - 0.01 * h, topY + 0.009 * h, 0.02 * h, 0.005 * h, 6, 0xe3f6f9, 0.935)

  // Sweeping cream label band and lettering.
  const uv = (pts) => pts.map(([dx, dy]) => [0.5 + (dx * h) / w, 0.16 + dy])
  nstrip(
    uv([
      [-0.145, 0.33],
      [-0.09, 0.35],
      [-0.02, 0.335],
      [0.055, 0.315],
      [0.145, 0.345],
    ]),
    uv([
      [-0.145, 0.22],
      [-0.09, 0.238],
      [-0.02, 0.25],
      [0.055, 0.232],
      [0.145, 0.255],
    ]),
    0xf8fdff,
    0.94,
  )
  letter('CITRUS', cx, y0 + 0.283 * h, 0.945, 0.252 * h, 0.062 * h, deep, 1.12)
  letter('SODA', cx, y0 + 0.14 * h, 0.945, 0.155 * h, 0.042 * h, deep, 1.15)

  // Condensation droplets and glints on the can.
  for (const [dx, dy, r, c] of [
    [-0.112, 0.405, 0.009, 0xdffbff],
    [-0.103, 0.462, 0.007, 0x9beef2],
    [0.098, 0.412, 0.01, 0xdffbff],
    [0.088, 0.465, 0.007, 0x9beef2],
    [0.118, 0.18, 0.008, 0xdffbff],
    [-0.07, 0.165, 0.008, 0x9beef2],
  ])
    oval(cx + dx * h, y0 + dy * h, r * h, r * h, 6, c, 0.95)
  for (const [dx, dy, s] of [
    [-0.042, 0.455, 0.009],
    [0.06, 0.38, 0.007],
    [0.03, 0.17, 0.006],
  ]) {
    const x0 = cx + dx * h,
      y1 = y0 + dy * h,
      r = s * h
    shape(
      [
        [x0, y1 + r],
        [x0 + r * 0.3, y1],
        [x0, y1 - r],
        [x0 - r * 0.3, y1],
      ],
      0xf3fdff,
      0.952,
    )
  }

  // Lime wheel in front, lower left.
  poly(
    [
      [0.06, 0.3],
      [0.125, 0.335],
      [0.165, 0.4],
      [0.1, 0.36],
    ],
    0x2c9a63,
    0.955,
  )
  slice(0.2, 0.225, 0.135, 0x8ed147, 0xecf8c9, 0xb4e25c, 0xcff084, 12, 7, 0.96)

  // Rising front bubbles and four-point glints.
  for (const [cu, cv, r, c] of [
    [0.09, 0.46, 0.026, ice],
    [0.91, 0.3, 0.021, white],
    [0.84, 0.18, 0.017, ice],
    [0.16, 0.41, 0.019, white],
    [0.7, 0.74, 0.015, ice],
    [0.27, 0.77, 0.013, white],
  ])
    disc(cu, cv, r, 6, c, 0.98)
  for (const [cu, cv, s] of [
    [0.88, 0.9, 0.032],
    [0.11, 0.68, 0.026],
    [0.09, 0.89, 0.02],
  ]) {
    const x0 = X(cu),
      y1 = Y(cv),
      r = s * h
    shape(
      [
        [x0, y1 + r],
        [x0 + r * 0.26, y1],
        [x0, y1 - r],
        [x0 - r * 0.26, y1],
      ],
      0xf7fcff,
      0.982,
    )
    shape(
      [
        [x0 + r * 0.7, y1],
        [x0, y1 + r * 0.2],
        [x0 - r * 0.7, y1],
        [x0, y1 - r * 0.2],
      ],
      0xf7fcff,
      0.982,
    )
  }

  // Headline with icy offset shadow.
  script('FIZZ', 0.512, 0.852, 0.99, 0.76, 0.155, white, 1.32)
  script('FIZZ', 0.5, 0.864, 0.995, 0.76, 0.155, deep, 1.32)
}

// Atmospheric theatre poster: parted curtains, moon, staircase and drifting veil.
function veil(env) {
  const { w, h, X, Y, shape, poly, npoly, rect, oval, disc, script, letter } = env
  const ivory = 0xfff2d4,
    gold = 0xe8ba6c

  // Stage spotlights fanning upward.
  for (const [pts, c, d] of [
    [
      [
        [0.3, 0.34],
        [0.38, 0.34],
        [0.1, 0.965],
        [0.02, 0.965],
      ],
      0x3b2a6d,
      0.82,
    ],
    [
      [
        [0.62, 0.34],
        [0.7, 0.34],
        [0.98, 0.965],
        [0.9, 0.965],
      ],
      0x3b2a6d,
      0.824,
    ],
    [
      [
        [0.44, 0.3],
        [0.56, 0.3],
        [0.62, 0.965],
        [0.38, 0.965],
      ],
      0x49357f,
      0.828,
    ],
    [
      [
        [0.12, 0.28],
        [0.23, 0.28],
        [0.86, 0.965],
        [0.74, 0.965],
      ],
      0x5b468f,
      0.832,
    ],
    [
      [
        [0.77, 0.28],
        [0.88, 0.28],
        [0.26, 0.965],
        [0.14, 0.965],
      ],
      0x5b468f,
      0.836,
    ],
  ])
    poly(pts, c, d)

  // Stars around the moon.
  function star(cu, cv, r, c, d, cross = false) {
    const x0 = X(cu),
      y0 = Y(cv),
      rr = r * h
    shape(
      [
        [x0, y0 + rr],
        [x0 + rr * 0.26, y0],
        [x0, y0 - rr],
        [x0 - rr * 0.26, y0],
      ],
      c,
      d,
    )
    if (cross)
      shape(
        [
          [x0 + rr * 0.72, y0],
          [x0, y0 + rr * 0.2],
          [x0 - rr * 0.72, y0],
          [x0, y0 - rr * 0.2],
        ],
        c,
        d,
      )
  }
  for (const [cu, cv, r, c, cross] of [
    [0.3, 0.79, 0.018, 0xfff1c9, false],
    [0.7, 0.8, 0.016, 0xd9cbff, false],
    [0.27, 0.64, 0.014, 0xfff1c9, false],
    [0.73, 0.66, 0.016, 0xf0cf88, false],
    [0.31, 0.52, 0.012, 0xd9cbff, false],
    [0.69, 0.5, 0.014, 0xfff1c9, false],
    [0.4, 0.86, 0.02, 0xfff1c9, true],
    [0.58, 0.85, 0.024, 0xf0cf88, true],
    [0.5, 0.88, 0.014, 0xfff1c9, false],
    [0.65, 0.87, 0.012, 0xd9cbff, false],
  ])
    star(cu, cv, r, c, 0.842, cross)

  // Luminous full moon.
  disc(0.5, 0.64, 0.2, 16, 0x5d478f, 0.85)
  disc(0.5, 0.64, 0.172, 16, 0xefd08b, 0.855)
  disc(0.5, 0.64, 0.158, 16, 0xffe9ad, 0.86)
  disc(0.512, 0.654, 0.105, 12, 0xfff8de, 0.865)
  disc(0.453, 0.612, 0.026, 6, 0xf0d191, 0.862)
  disc(0.535, 0.695, 0.018, 6, 0xf0d191, 0.862)

  // Warm misted beams crossing the moon.
  poly(
    [
      [0.36, 0.36],
      [0.4, 0.36],
      [0.82, 0.965],
      [0.74, 0.965],
    ],
    0xa58dcc,
    0.88,
  )
  poly(
    [
      [0.6, 0.36],
      [0.64, 0.36],
      [0.26, 0.965],
      [0.18, 0.965],
    ],
    0xa58dcc,
    0.885,
  )

  // Parted curtains.
  for (const side of [-1, 1]) {
    const mu = (u) => (side < 0 ? u : 1 - u)
    const mir = (pts) => pts.map(([u, v]) => [mu(u), v])
    // upper and lower drape halves
    npoly(
      mir([
        [0.015, 0.95],
        [0.36, 0.955],
        [0.19, 0.47],
        [0.015, 0.47],
      ]),
      0x351548,
      0.9,
    )
    npoly(
      mir([
        [0.19, 0.47],
        [0.295, 0.27],
        [0.08, 0.22],
        [0.015, 0.33],
        [0.015, 0.47],
      ]),
      0x351548,
      0.9,
    )
    // folds
    poly(
      mir([
        [0.27, 0.95],
        [0.33, 0.95],
        [0.205, 0.47],
        [0.175, 0.47],
      ]),
      0x6a216b,
      0.905,
    )
    poly(
      mir([
        [0.14, 0.95],
        [0.18, 0.95],
        [0.162, 0.47],
        [0.132, 0.47],
      ]),
      0x250d39,
      0.905,
    )
    poly(
      mir([
        [0.068, 0.94],
        [0.092, 0.94],
        [0.125, 0.48],
        [0.108, 0.48],
      ]),
      0x9b378d,
      0.91,
    )
    poly(
      mir([
        [0.185, 0.47],
        [0.218, 0.47],
        [0.258, 0.278],
        [0.198, 0.262],
      ]),
      0x6a216b,
      0.905,
    )
    poly(
      mir([
        [0.105, 0.45],
        [0.134, 0.45],
        [0.12, 0.275],
        [0.06, 0.252],
      ]),
      0x250d39,
      0.905,
    )
    // gold braid along the inner edge
    poly(
      mir([
        [0.36, 0.955],
        [0.33, 0.955],
        [0.178, 0.47],
        [0.19, 0.47],
      ]),
      gold,
      0.915,
    )
    poly(
      mir([
        [0.192, 0.465],
        [0.178, 0.46],
        [0.275, 0.268],
        [0.295, 0.27],
      ]),
      gold,
      0.915,
    )
    // tieback and tassel
    poly(
      mir([
        [0.12, 0.442],
        [0.215, 0.45],
        [0.212, 0.485],
        [0.117, 0.477],
      ]),
      0xe4ae5f,
      0.922,
    )
    poly(
      mir([
        [0.175, 0.445],
        [0.185, 0.445],
        [0.182, 0.37],
        [0.173, 0.37],
      ]),
      0xdfa85a,
      0.924,
    )
    poly(
      mir([
        [0.177, 0.378],
        [0.193, 0.35],
        [0.168, 0.35],
      ]),
      0xecc574,
      0.926,
    )
  }

  // Scalloped valance across the top.
  rect(0.015, 0.955, 0.985, 0.992, 0x2a0f40, 0.94)
  for (const c of [0.15, 0.325, 0.5, 0.675, 0.85])
    poly(
      [
        [c - 0.075, 0.958],
        [c + 0.075, 0.958],
        [c, 0.923],
      ],
      0x3d1a5a,
      0.943,
    )
  rect(0.02, 0.955, 0.98, 0.963, gold, 0.946)
  poly(
    [
      [0.5, 0.982],
      [0.516, 0.973],
      [0.5, 0.964],
      [0.484, 0.973],
    ],
    0xffe9b0,
    0.95,
  )

  // Grand staircase, red carpet and gold stair nosings.
  npoly(
    [
      [0.24, 0.045],
      [0.76, 0.045],
      [0.615, 0.455],
      [0.385, 0.455],
    ],
    0x0c0622,
    0.955,
  )
  npoly(
    [
      [0.425, 0.05],
      [0.575, 0.05],
      [0.548, 0.445],
      [0.452, 0.445],
    ],
    0x7c1a46,
    0.958,
  )
  const half = (v) => 0.26 - 0.145 * ((v - 0.045) / 0.41)
  for (let j = 0; j < 8; j++) {
    const v = 0.075 + j * 0.045,
      hw = half(v)
    rect(0.5 - hw, v, 0.5 + hw, v + 0.008, j % 2 ? 0xe8ba6c : 0xd39b55, 0.962)
  }
  for (const side of [-1, 1]) {
    const mu = (u) => (side < 0 ? u : 1 - u)
    poly(
      [
        [mu(0.232), 0.045],
        [mu(0.248), 0.045],
        [mu(0.393), 0.455],
        [mu(0.377), 0.455],
      ],
      0x160c2f,
      0.965,
    )
    poly(
      [
        [mu(0.236), 0.045],
        [mu(0.242), 0.045],
        [mu(0.387), 0.455],
        [mu(0.381), 0.455],
      ],
      gold,
      0.967,
    )
    rect(Math.min(mu(0.22), mu(0.256)), 0.032, Math.max(mu(0.22), mu(0.256)), 0.072, 0x180d33, 0.968)
    rect(Math.min(mu(0.222), mu(0.254)), 0.072, Math.max(mu(0.222), mu(0.254)), 0.082, gold, 0.97)
  }

  // Drifting fog ribbons.
  function mist(v, thick, u0, u1, c, d) {
    const top = [],
      bot = []
    for (let i = 0; i < 4; i++) {
      const t = i / 3,
        u = u0 + (u1 - u0) * t
      const lift = Math.sin(t * Math.PI * 2 + v * 12) * thick * 0.32
      const taper = Math.sin(t * Math.PI) ** 0.55
      top.push([u, v + lift + thick * taper])
      bot.push([u, v + lift - thick * taper])
    }
    // Each ribbon narrows to a single point at either end.
    poly([top[0], top[1], bot[1]], c, d)
    poly([top[1], top[2], bot[2], bot[1]], c, d)
    poly([top[2], top[3], bot[2]], c, d)
  }
  mist(0.43, 0.034, 0.17, 0.83, 0x4e3c7d, 0.972)
  mist(0.405, 0.03, 0.08, 0.75, 0x8a73b4, 0.976)
  mist(0.36, 0.028, 0.25, 0.92, 0x5a4789, 0.979)
  mist(0.535, 0.024, 0.18, 0.82, 0xc0abdf, 0.982)
  oval(X(0.13), Y(0.43), 0.04 * h, 0.028 * h, 8, 0x4e3c7d, 0.974)
  oval(X(0.89), Y(0.4), 0.045 * h, 0.03 * h, 8, 0x8a73b4, 0.977)

  // Top copy row.
  script('ONE', 0.235, 0.922, 0.985, 0.145, 0.048, 0xf2d18a, 1.16)
  script('NIGHT', 0.5, 0.922, 0.985, 0.215, 0.048, 0xf2d18a, 1.16)
  script('ONLY', 0.765, 0.922, 0.985, 0.17, 0.048, 0xf2d18a, 1.16)
  rect(0.035, 0.918, 0.135, 0.925, gold, 0.984)
  rect(0.865, 0.918, 0.965, 0.925, gold, 0.984)
  for (const cu of [0.37, 0.63]) {
    const x0 = X(cu),
      y0 = Y(0.9215),
      r = 0.014 * h
    shape(
      [
        [x0, y0 + r],
        [x0 + r * 0.6, y0],
        [x0, y0 - r],
        [x0 - r * 0.6, y0],
      ],
      0xf2d18a,
      0.984,
    )
  }

  // Title and baseline rule.
  rect(0.24, 0.04, 0.76, 0.047, gold, 0.976)
  poly(
    [
      [0.5, 0.056],
      [0.513, 0.0435],
      [0.5, 0.031],
      [0.487, 0.0435],
    ],
    0xffe9b0,
    0.977,
  )
  letter('VEIL', X(0.5) + 0.009 * w, Y(0.135) - 0.012 * h, 0.987, 0.76 * w, 0.16 * h, 0x1d0b3a, 1.55)
  letter('VEIL', X(0.5), Y(0.135), 0.99, 0.76 * w, 0.16 * h, ivory, 1.25)
}

export function campaign(f, x, y, w, h, title, text) {
  const left = x - w / 2
  const X = (u) => left + u * w
  const Y = (v) => y + v * h
  function shape(points, color, d, kind = monitor) {
    f.face(
      points.map(([px, py]) => [px, py, d]),
      color,
      kind,
    )
  }
  // Convex polygons are split into quads and a possible triangle because the
  // host frame accepts only triangle and quad faces.
  function fan(points, color, d, kind = monitor) {
    const n = points.length
    if (n < 3) return
    const emit = (idx) =>
      shape(
        idx.map((i) => points[i]),
        Array.isArray(color) ? idx.map((i) => color[i]) : color,
        d,
        kind,
      )
    if (n < 5) return emit(points.map((_, i) => i))
    let i = 1
    while (i + 2 < n) {
      emit([0, i, i + 1, i + 2])
      i += 2
    }
    if (i + 1 < n) emit([0, i, i + 1])
  }
  function poly(uvs, color, d, kind = monitor) {
    shape(
      uvs.map(([u, v]) => [X(u), Y(v)]),
      color,
      d,
      kind,
    )
  }
  function npoly(uvs, color, d, kind = monitor) {
    fan(
      uvs.map(([u, v]) => [X(u), Y(v)]),
      color,
      d,
      kind,
    )
  }
  function nstrip(top, bottom, color, d, kind = monitor) {
    for (let i = 0; i < top.length - 1; i++) {
      shape(
        [
          [X(top[i][0]), Y(top[i][1])],
          [X(top[i + 1][0]), Y(top[i + 1][1])],
          [X(bottom[i + 1][0]), Y(bottom[i + 1][1])],
          [X(bottom[i][0]), Y(bottom[i][1])],
        ],
        color,
        d,
        kind,
      )
    }
  }
  function rect(u0, v0, u1, v1, color, d, kind = monitor) {
    f.panel(X((u0 + u1) / 2), Y(v0), d, (u1 - u0) * w, (v1 - v0) * h, color, 0, kind)
  }
  function oval(cx, cy, rx, ry, n, color, d, kind = monitor, rot = 0) {
    const pts = []
    const c = Math.cos(rot),
      s = Math.sin(rot)
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        px = Math.cos(a) * rx,
        py = Math.sin(a) * ry
      pts.push([cx + px * c - py * s, cy + px * s + py * c])
    }
    fan(pts, color, d, kind)
  }
  function disc(cu, cv, r, n, color, d, kind = monitor, rot = 0) {
    oval(X(cu), Y(cv), r * h, r * h, n, color, d, kind, rot)
  }
  function letter(word, cx, cy, d, widthAbs, heightAbs, color, weight = 1.2) {
    text(f, word, cx, cy - heightAbs / 2, d, widthAbs, heightAbs, color, weight, monitor)
  }
  function script(word, cu, cv, d, wf, hf, color, weight = 1.2) {
    letter(word, X(cu), Y(cv), d, wf * w, hf * h, color, weight)
  }
  const env = {
    f,
    left,
    w,
    h,
    X,
    Y,
    shape,
    fan,
    poly,
    npoly,
    nstrip,
    rect,
    oval,
    disc,
    script,
    letter,
    text,
  }
  if (title === 'RAIL') rail(env)
  else if (title === 'FIZZ') fizz(env)
  else if (title === 'VEIL') veil(env)
}
