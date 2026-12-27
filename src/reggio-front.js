import { Batch } from './tiles.js'

const green = 0x175743,
  pine = 0x0d372c,
  jade = 0x308265,
  pale = 0xa2cba9,
  cream = 0xffefd1,
  wine = 0x8f2426,
  red = 0xc74639,
  brass = 0xe4ae5b,
  copper = 0xad6032,
  wood = 0x663327,
  iron = 0x241e23,
  light = 9,
  door = 1.9

// BIN 1008746: the mapped sign on the shared (683,49)–(647,103) edge
// in 14/4824/6159. Metres right, above paving and out into MacDougal.
function elevation(m) {
  const u = 3 / Math.sqrt(13),
    v = 2 / Math.sqrt(13)
  function face(points, color, shade = 1, kind = 0, top = color) {
    m.quad(
      ...points.map(([a, h, d], i) =>
        m.vertex(
          301.67 + v * a + u * d,
          h - 0.68,
          -1820.48 - u * a + v * d,
          i < 2 ? color : top,
          shade,
          kind,
        ),
      ),
    )
  }
  function panel(x, y, d, w, h, c, depth = 0, kind = 0, top = c) {
    const a = x - w / 2,
      b = x + w / 2,
      t = y + h,
      r = d - depth
    face(
      [
        [a, y, d],
        [b, y, d],
        [b, t, d],
        [a, t, d],
      ],
      c,
      1,
      kind,
      top,
    )
    if (!depth) return
    for (const p of [a, b])
      face(
        [
          [p, y, r],
          [p, y, d],
          [p, t, d],
          [p, t, r],
        ],
        c,
        p === a ? 0.72 : 0.84,
      )
    for (const p of [y, t])
      face(
        [
          [a, p, r],
          [b, p, r],
          [b, p, d],
          [a, p, d],
        ],
        c,
        p === t ? 1.12 : 0.64,
      )
    if (r > 0.3)
      face(
        [
          [a, y, r],
          [b, y, r],
          [b, t, r],
          [a, t, r],
        ],
        c,
        0.74,
      )
  }
  function taper(x, y, d, w, h, tip, c, kind = 0) {
    face(
      [
        [x - w / 2, y, d],
        [x + w / 2, y, d],
        [x + tip / 2, y + h, d],
        [x - tip / 2, y + h, d],
      ],
      c,
      1,
      kind,
    )
  }
  function pen(x, y, X, Y, d, w, c, k = 0) {
    const s = w / (2 * Math.hypot(X - x, Y - y)),
      a = (X - x) * s,
      b = (Y - y) * s
    face(
      [
        [x - 0.62 * a - b, y - 0.62 * b + a, d],
        [X + 0.62 * a - b, Y + 0.62 * b + a, d],
        [X + 0.62 * a + b, Y + 0.62 * b - a, d],
        [x - 0.62 * a + b, y - 0.62 * b - a, d],
      ],
      c,
      1,
      k,
    )
  }
  // Brush on a six by eight grid. Thin crossbars, heavier downstrokes.
  function word(text, x, y, d, width, h, color, kind = 0) {
    const advance = (c) => (c === ' ' ? 5 : c === 'I' ? 6 : 9)
    const sx = width / [...text].reduce((n, c) => n + advance(c), 0)
    let left = x - width / 2
    for (const c of text) {
      const origin = left + (advance(c) / 2 - 3) * sx
      if (c !== ' ')
        for (const line of letters[c].split(' ')) {
          for (let i = 0; i < line.length - 2; i += 2) {
            const [a, b, e, f] = [...line.slice(i, i + 4)].map(Number)
            pen(
              origin + sx * a,
              y + (b * h) / 8,
              origin + sx * e,
              y + (f * h) / 8,
              d,
              Math.min(sx * 1.45, h * (b === f ? 0.094 : 0.151)),
              color,
              kind,
            )
          }
        }
      left += advance(c) * sx
    }
  }
  return { face, panel, taper, pen, word }
}
const letters = {
  A: '003860 1353 0020 4060',
  C: '666858180602105061',
  E: '675808005061 0454',
  F: '67580800 0454 0020',
  G: '6668581806021050616333',
  I: '183858 3830 1050',
  L: '08006062',
  N: '00086068',
  O: '185867615010010718',
  P: '00085867655303 0020',
  R: '00085867655303 3360 0020 4060',
  U: '080210506268',
  1: '163830 1050',
  9: '1050626758180705135365',
}

// A stepped, bracketed cornice, with dark red letters edged in cream.
function fascia({ panel, pen, word }) {
  panel(0, 3.04, 0.29, 7.34, 0.83, green, 0.26)
  panel(0, 3.16, 0.3, 7.13, 0.646, pale)
  for (const y of [3.195, 3.75]) panel(0, y, 0.315, 7, 0.018, pine)
  word('CAFFE REGGIO', 0.021, 3.271, 0.324, 5.57, 0.39, cream, light)
  word('CAFFE REGGIO', 0, 3.291, 0.337, 5.57, 0.39, wine, light)
  for (const side of [-1, 1]) {
    const x = side * 3.11
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4
      pen(
        x + Math.sin(a) * 0.07,
        3.48 + Math.cos(a) * 0.07,
        x + Math.sin(a) * 0.179,
        3.48 + Math.cos(a) * 0.179,
        0.332,
        0.055,
        green,
      )
    }
    panel(x, 3.442, 0.342, 0.076, 0.076, wine)
  }
  for (let i = -15; i <= 15; i++) panel(i * 0.23, 3.83, 0.4, 0.098, 0.119, jade, 0.13)
  panel(0, 3.938, 0.47, 7.4, 0.075, pine, 0.46)
  panel(0, 4.013, 0.5, 7.4, 0.06, jade, 0.49)
  panel(0, 3.065, 0.38, 7.4, 0.068, pine, 0.37)
  panel(0, 3.133, 0.39, 7.4, 0.028, brass, 0.38)
}

// Project the window shade and barrel canopy separately, leaving the
// entrance on the right (see the 119 MacDougal block survey).
function canvas({ face, panel, word }) {
  const left = -3.57,
    width = 4.59
  for (let i = 0; i < 18; i++) {
    const a = left + (i * width) / 18,
      b = a + width / 18
    face(
      [
        [a, 2.67, 1.024],
        [b, 2.67, 1.024],
        [b, 3.1, 0.256],
        [a, 3.1, 0.256],
      ],
      i % 2 ? green : 0x21664e,
    )
    face(
      [
        [a, 2.4, 1.024],
        [b, 2.4, 1.024],
        [b, 2.67, 1.024],
        [a, 2.67, 1.024],
      ],
      pine,
    )
    // Gold piping across the scalloped edge.
    for (let j = 0; j < 4; j++) {
      const lip = (k) => 2.4 - 0.061 * Math.sin((k * Math.PI) / 4)
      const x = a + ((b - a) * j) / 4,
        X = x + (b - a) / 4
      face(
        [
          [x, lip(j), 1.024],
          [X, lip(j + 1), 1.024],
          [X, 2.41, 1.024],
          [x, 2.41, 1.024],
        ],
        pine,
      )
      face(
        [
          [x, lip(j), 1.033],
          [X, lip(j + 1), 1.033],
          [X, lip(j + 1) + 0.014, 1.033],
          [x, lip(j) + 0.014, 1.033],
        ],
        brass,
      )
    }
  }
  word('ORIGINAL CAPPUCCINO', left + width / 2, 2.451, 1.04, 3.49, 0.153, cream, light)
  for (const x of [left, left + width]) {
    face(
      [
        [x, 2.4, 0.232],
        [x, 2.4, 1.024],
        [x, 2.67, 1.024],
        [x, 3.1, 0.232],
      ],
      green,
      0.78,
    )
  }
  for (let i = 0; i < 16; i++) {
    function rim(j, d, offset = 0) {
      const t = (Math.PI * j) / 16
      return [door - 0.812 * Math.cos(t), 2.428 + 0.395 * Math.sin(t) + offset, d]
    }
    const a = rim(i, 0.93),
      b = rim(i + 1, 0.93)
    face(
      [a, b, rim(i + 1, 0.22), rim(i, 0.22)],
      i % 2 ? green : jade,
      0.8 + 0.27 * Math.sin((i * Math.PI) / 16),
    )
    face([[a[0], 2.27, 0.93], [b[0], 2.27, 0.93], b, a], pine)
    face(
      [
        rim(i, 0.937, -0.042),
        rim(i + 1, 0.937, -0.042),
        rim(i + 1, 0.937, -0.022),
        rim(i, 0.937, -0.022),
      ],
      brass,
    )
  }
  panel(door, 2.294, 0.941, 1.62, 0.022, brass)
  word('119', door, 2.416, 0.953, 0.61, 0.242, cream, light)
  for (const a of [-0.798, 0.798]) panel(door + a, 2.287, 0.93, 0.027, 0.141, pine, 0.734)
}

function entrance({ panel, pen, word }) {
  panel(door, 0.012, 0.14, 1.28, 2.54, green, 0.1)
  panel(door, 0.075, 0.156, 1.18, 0.14, brass)
  panel(door, 0.586, 0.151, 1.033, 1.63, 0x4e3024, 0, 9.25, 0x977048)
  for (let j = 0; j < 3; j++) {
    const x = door + (j - 1) * 0.341
    panel(x, 0.245, 0.16, 0.311, 0.266, pine)
    panel(x, 0.269, 0.171, 0.272, 0.221, green)
    for (const y of [0.59, 1.13, 1.67])
      pen(x - 0.141, y + 0.254, x + 0.018, y + 0.464, 0.16, 0.027, 0xaf7951)
  }
  for (const x of [door - 0.17, door + 0.17]) panel(x, 0.56, 0.184, 0.038, 1.688, pine, 0.04)
  for (const y of [0.56, 1.096, 1.643, 2.191]) panel(door, y, 0.189, 1.08, 0.049, pine, 0.044)
  panel(door, 1.259, 0.202, 0.491, 0.207, wine, 0.023)
  word('OPEN', door, 1.303, 0.213, 0.428, 0.112, cream, light)
  panel(door - 0.575, 0.817, 0.196, 0.089, 0.403, copper, 0.052)
  for (const y of [0.858, 1.136]) panel(door - 0.575, y, 0.29, 0.052, 0.059, brass, 0.1)
  panel(door - 0.575, 0.858, 0.301, 0.034, 0.337, brass, 0.034)
  panel(door, 0, 0.43, 1.34, 0.059, 0xbab2a3, 0.42)
  const x = 3.105
  panel(x, 0.21, 0.218, 0.776, 2.7, pine, 0.16)
  panel(x, 0.952, 0.267, 0.724, 1.1, brass, 0.079)
  panel(x, 0.99, 0.275, 0.661, 1.024, wood)
  panel(x, 1.033, 0.284, 0.586, 0.938, cream)
  word('CAFFE', x, 1.78, 0.297, 0.389, 0.075, wine)
  for (let i = 0; i < 12; i++) {
    const y = 1.099 + 0.052 * i
    panel(x - 0.066, y, 0.299, 0.267 + 0.057 * Math.cos(7 * i), i % 4 ? 0.009 : 0.018, wood)
    panel(x + 0.188, y, 0.299, 0.064, 0.012, wood)
  }
  panel(x, 2.141, 0.427, 0.301, 0.061, iron, 0.249)
  panel(x, 2.192, 0.401, 0.223, 0.275, 0xffc372, 0.191, light)
  panel(x, 2.454, 0.461, 0.334, 0.057, iron, 0.267)
  for (const a of [-0.095, 0, 0.095]) panel(x + a, 2.199, 0.417, 0.018, 0.264, iron, 0.026)
}

function joinery({ panel, pen, taper }) {
  panel(0, -0.1, 0.053, 7.32, 3.22, pine, 0.08)
  for (const x of [-3.55, -1.26, 1.13, 2.665, 3.55]) {
    panel(x, 0, 0.314, 0.197, 3.12, green, 0.28)
    panel(x, 0.261, 0.325, 0.128, 2.451, jade)
    for (const a of [-0.037, 0, 0.037]) panel(x + a, 0.32, 0.336, 0.012, 2.324, green)
    for (const y of [0, 2.778]) {
      panel(x, y, 0.362, 0.245, 0.268, pine, 0.218)
      panel(x, y + 0.206, 0.372, 0.276, 0.046, jade, 0.234)
    }
  }
  for (const x of [-2.405, -0.065]) {
    panel(x, 0, 0.233, 2.102, 0.585, green, 0.187)
    panel(x, 0.556, 0.361, 2.153, 0.067, jade, 0.317)
    panel(x, 0.623, 0.376, 2.189, 0.032, pale, 0.322)
    panel(x, 0.655, 0.079, 2.19, 2.419, 0x48211d, 0, 9.25, 0xb57646)
    panel(x, 0.657, 0.109, 2.19, 0.432, wood)
    for (let i = -4; i <= 4; i++) {
      const a = x + i * 0.224
      panel(a, 0.696, 0.12, 0.201, 0.326, 0x411f1a)
      panel(a, 0.718, 0.128, 0.181, 0.283, 0x86402b)
      for (const s of [-1, 1]) {
        pen(a, 0.77, a + s * 0.056, 0.861, 0.136, 0.012, copper)
        pen(a, 0.952, a + s * 0.056, 0.861, 0.136, 0.012, copper)
      }
    }
    panel(x, 1.067, 0.238, 2.155, 0.048, copper, 0.135)
    panel(x, 1.113, 0.237, 2.139, 0.026, brass)
    for (const a of [-0.523, 0.523]) {
      panel(x + a, 0.069, 0.246, 0.989, 0.412, pine)
      panel(x + a, 0.098, 0.253, 0.928, 0.35, jade)
      panel(x + a, 0.118, 0.257, 0.877, 0.311, green)
      // Milk-glass pendant lights, backed by a pool of reflected gold.
      panel(x + a, 2.05, 0.092, 0.023, 0.71, iron)
      taper(x + a, 1.983, 0.1, 0.228, 0.13, 0.078, brass)
      taper(x + a, 1.879, 0.101, 0.104, 0.104, 0.219, 0xffd079, light)
      taper(x + a, 1.893, 0.106, 0.074, 0.09, 0.119, cream, light)
      panel(x + a, 2.087, 0.109, 0.116, 0.022, wood)
      pen(x + a - 0.299, 1.61, x + a - 0.061, 1.873, 0.204, 0.024, 0xcb9268)
      pen(x + a - 0.313, 1.571, x + a - 0.2, 1.699, 0.205, 0.012, 0x976855)
    }
    for (let i = -3; i < 3; i++) {
      const a = x + (i + 0.5) * 0.295
      panel(a, 2.293, 0.175, 0.271, 0.39, i % 2 ? 0x537761 : 0x6f6952, 0, light)
      for (const s of [-1, 1]) {
        pen(a, 2.291, a + s * 0.119, 2.454, 0.196, 0.017, brass)
        pen(a, 2.617, a + s * 0.119, 2.454, 0.196, 0.017, brass)
      }
      panel(a, 2.426, 0.213, 0.063, 0.061, wine)
    }
    panel(x, 2.226, 0.263, 2.182, 0.073, jade, 0.203)
    for (let i = -3; i <= 3; i++) panel(x + i * 0.295, 2.3, 0.244, 0.041, 0.773, green, 0.158)
  }
}

function cup({ taper, panel, pen }, x, y, d) {
  taper(x, y, d, 0.137, 0.022, 0.208, cream)
  taper(x, y + 0.022, d, 0.088, 0.079, 0.149, cream)
  panel(x, y + 0.091, d + 0.005, 0.122, 0.009, wood)
  pen(x + 0.071, y + 0.082, x + 0.101, y + 0.072, d, 0.015, cream)
  pen(x + 0.101, y + 0.072, x + 0.055, y + 0.028, d, 0.015, cream)
}

function displays(e) {
  const { panel, pen, taper } = e
  // Tall copper urn on a turned base; dark bands frame the pressure dial.
  const x = -2.44
  panel(x, 1.14, 0.157, 0.545, 0.066, iron)
  taper(x, 1.206, 0.147, 0.487, 0.129, 0.344, brass)
  panel(x, 1.32, 0.164, 0.432, 0.395, copper)
  taper(x, 1.715, 0.165, 0.437, 0.138, 0.139, brass)
  for (let i = -4; i <= 4; i++)
    panel(
      x + i * 0.043,
      1.34,
      0.174,
      0.032,
      0.35,
      [wood, copper, brass, cream, brass, copper, copper, wood, wood][i + 4],
    )
  for (const y of [1.313, 1.69, 1.735]) panel(x, y, 0.179, 0.491, 0.034, iron)
  panel(x, 1.839, 0.177, 0.162, 0.036, iron)
  for (const a of [-1, 1]) {
    pen(x, 1.908, x + a * 0.137, 1.963, 0.18, 0.044, brass)
    pen(x + a * 0.033, 1.893, x + a * 0.149, 1.926, 0.18, 0.024, brass)
    panel(x + a * 0.26, 1.421, 0.181, 0.126, 0.058, copper)
    panel(x + a * 0.37, 1.421, 0.189, 0.126, 0.058, iron)
    panel(x + a * 0.292, 1.325, 0.184, 0.031, 0.112, brass)
    cup(e, x + a * 0.292, 1.14, 0.2)
  }
  panel(x, 1.862, 0.186, 0.05, 0.087, brass)
  for (const [d, r, c] of [
    [0.183, 0.085, iron],
    [0.19, 0.062, cream],
  ]) {
    taper(x, 1.517 - r, d, r, r, 2 * r, c)
    taper(x, 1.517, d, 2 * r, r, r, c)
  }
  pen(x, 1.517, x - 0.021, 1.549, 0.198, 0.012, iron)
  for (let i = 0; i < 4; i++) {
    const a = -3.274 + i * 0.117
    panel(a, 1.14, 0.133, 0.094, 0.161 + 0.018 * i, green)
    panel(a, 1.292 + 0.018 * i, 0.133, 0.041, 0.104, pine)
    panel(a, 1.189, 0.143, 0.077, 0.066, i % 2 ? cream : red)
  }
  for (let i = 0; i < 3; i++) cup(e, -1.72, 1.14 + 0.094 * i, 0.192 + 0.005 * i)
  // Torta, chocolate and fruit under the brass rails of a pastry case.
  for (let j = 0; j < 3; j++) {
    const a = (j - 1) * 0.626 - 0.066,
      y = 1.233 + 0.138 * (1 - (j % 2))
    taper(a, 1.14, 0.152, 0.141, y - 1.14, 0.036, brass)
    panel(a, y, 0.177, 0.534, 0.037, cream)
    for (let i = 0; i < 5; i++)
      panel(
        a,
        y + 0.038 + i * 0.043,
        0.181,
        0.446,
        0.043,
        i % 2 || i === 4 ? 0xf8d38c : [wood, wine, copper][j],
      )
    for (let i = -2; i <= 2; i++) {
      taper(a + i * 0.081, y + 0.253, 0.186, 0.082, 0.037, 0.051, cream)
      taper(a + i * 0.081, y + 0.29, 0.187, 0.038, 0.036, 0.024, red)
    }
  }
  for (const a of [-1.035, 0.895]) panel(a, 1.14, 0.221, 0.026, 0.61, brass, 0.067)
  panel(-0.07, 1.733, 0.233, 1.976, 0.035, brass, 0.106)
}

// The little terrace stops short of both the door and walking lane.
function terrace(e) {
  const { panel, pen, taper, word } = e
  for (const x of [-2.428, -0.127]) {
    panel(x, 0, 0.833, 0.334, 0.038, iron, 0.29)
    panel(x, 0.038, 0.729, 0.067, 0.682, iron, 0.067)
    panel(x, 0.71, 0.983, 0.578, 0.054, 0xc3966e, 0.553)
    panel(x, 0.713, 0.991, 0.586, 0.024, copper, 0.568)
    for (const side of [-1, 1]) {
      const a = x + side * 0.56
      panel(a, 0.415, 0.926, 0.41, 0.042, wood, 0.417)
      for (const i of [-1, 1]) {
        const d = 0.704 + 0.184 * i
        for (const s of [-1, 1]) pen(a + s * 0.17, 0.012, a - s * 0.17, 0.41, d, 0.028, iron)
        pen(a + side * 0.133, 0.472, a + side * 0.237, 0.892, d, 0.03, iron)
      }
      panel(a + side * 0.217, 0.832, 0.921, 0.058, 0.064, wood, 0.438)
      panel(a + side * 0.19, 0.729, 0.921, 0.046, 0.033, iron, 0.438)
      cup(e, x + side * 0.146, 0.764, 0.876)
    }
    taper(x, 0.764, 0.737, 0.079, 0.14, 0.044, 0x8dcac4)
    for (let i = -1; i <= 1; i++) {
      const a = x + 0.075 * i,
        y = 0.977 + 0.091 * (1 - Math.abs(i))
      pen(x, 0.904, a, y, 0.732, 0.016, jade)
      taper(a, y, 0.744, 0.068, 0.053, 0.099, i ? wine : red)
      taper(a, y + 0.053, 0.744, 0.099, 0.029, 0.047, i ? red : 0xf77b63)
    }
  }
  for (const x of [-3.393, -1.287, 0.819]) {
    panel(x, 0, 1.133, 0.063, 0.848, pine, 0.061)
    panel(x, 0.837, 1.142, 0.087, 0.054, brass, 0.09)
    panel(x, 0.888, 1.128, 0.058, 0.048, green, 0.063)
  }
  panel(-1.287, 0.211, 1.086, 4.219, 0.45, pine, 0.028)
  for (const y of [0.234, 0.625]) panel(-1.287, y, 1.091, 4.128, 0.012, jade)
  for (const y of [0.156, 0.739]) panel(-1.287, y, 1.113, 4.204, 0.046, green, 0.061)
  for (const x of [-2.867, -1.813, -0.761, 0.293]) {
    word('CAFFE', x, 0.45, 1.103, 0.613, 0.112, cream)
    word('REGGIO', x, 0.302, 1.103, 0.761, 0.112, pale)
  }
  for (const x of [-3.393, 0.819]) panel(x, 0.738, 1.094, 0.059, 0.047, green, 0.869)
}

export function reggioFront() {
  const m = new Batch(),
    e = elevation(m)
  joinery(e)
  displays(e)
  entrance(e)
  fascia(e)
  canvas(e)
  terrace(e)
  return m.pack()
}
