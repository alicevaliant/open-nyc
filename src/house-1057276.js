import { rowFrame } from './row-frame.js'

const cream = 0xe4d8c4, sun = 0xf2ead9, stone = 0xb5a18d, buff = 0xcfb192
const iron = 0x302f32, wood = 0x864623, dark = 0x583420, glass = 0x536574
const joint = 3.094956, rise = 0.814462

function panel({ face }, a, y, b, h, z, color, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
}

function arch(f, [x, r, y, t], i, top) {
  const { face, box } = f, entry = i === 1, grill = i === 0
  const left = x - r, right = x + r, depth = entry ? -0.31 : -0.23
  const arc = (j, a, z) => [x - a * Math.cos(j * Math.PI / 20), t + a * Math.sin(j * Math.PI / 20), z]
  const paint = entry ? wood : glass, kind = entry ? 0 : 9.375
  panel(f, left, y, right, t, depth, paint, kind)
  for (const l of [left, right]) {
    face([[l, y, depth], [l, t, depth], [l, t, 0], [l, y, 0]], stone)
    const a = l === left ? left - 0.137 : right
    box(a, y, -0.017, a + 0.137, t, 0.066, cream)
  }
  for (let j = 0; j < 20; j++) {
    const strip = (a, z, b, d, color) => face([arc(j, a, z), arc(j + 1, a, z), arc(j + 1, b, d), arc(j, b, d)], color)
    const a = arc(j, r, 0), b = arc(j + 1, r, 0)
    face([a, b, [b[0], top, 0], [a[0], top, 0]], i < 2 ? cream : buff)
    face([[x, t, depth], arc(j, r, depth), arc(j + 1, r, depth)], paint, kind)
    strip(r, depth, r, 0, stone)
    strip(r, 0.066, r + 0.136, 0.066, cream)
    strip(r + 0.136, 0.065, r + 0.158, 0, stone)
    strip(r - 0.061, depth + 0.012, r, depth + 0.046, entry ? dark : iron)
    if (grill) for (const a of [0.59, 0.45, 0.31]) strip(a, 0.048, a + 0.022, 0.048, iron)
  }
  if (entry) {
    for (const a of [left + 0.09, x + 0.047]) for (const [b, h] of [[1.13, 1.96], [2.07, 2.77]]) {
      box(a, b, depth, a + 0.456, h, -0.272, dark)
      box(a + 0.041, b + 0.038, -0.274, a + 0.413, h - 0.041, -0.243, 0x96552e)
    }
    box(left, 2.83, depth, right, 2.913, -0.22, dark)
    box(x - 0.021, t, depth, x + 0.021, t + 0.61, -0.247, dark)
    box(left + 0.066, 1.79, -0.25, left + 0.126, 2.1, -0.169, 0xb68b51)
  } else {
    box(left - 0.054, y - 0.082, depth, right + 0.054, y, 0.125, cream)
    box(left, t - 0.045, depth, right, t + 0.026, -0.152, iron)
    if (grill) {
      for (let j = -6; j <= 6; j++) {
        const a = x + j * 0.109
        box(a - 0.012, y, 0.033, a + 0.012, t, 0.063, iron)
      }
      for (const b of [1.67, 2.36, 2.62]) box(left, b, 0.026, right, b + 0.038, 0.081, iron)
    }
  }
}

function entrance(f, fit) {
  const { box, length } = f
  for (let j = 0; j < 7; j++) {
    const b = -0.447 + 0.617 * j
    box(0, b, -0.09, 1.69, b + 0.617, 0.018, stone)
    panel(f, 0.025, b + 0.026, 1.662, b + 0.59, 0.031, j % 2 ? 0xbfae9d : 0xc4b4a3)
  }
  let start = 1.69
  for (const i of [0, 1]) {
    const [x, r, y] = fit.arches[i]
    panel(f, start, -0.46, x - r, 3.9, 0, cream)
    panel(f, x - r, -0.46, x + r, y, 0, cream)
    arch(f, fit.arches[i], i, 3.9)
    start = x + r
  }
  panel(f, start, -0.46, length, 3.9, 0, cream)
  for (const x of [2.32, 4.27, 6.09]) {
    box(x - 0.114, 3.08, -0.02, x + 0.114, 3.86, 0.281, stone)
    for (const [y, d] of [[3.11, 0.297], [3.49, 0.413], [3.69, 0.555]]) box(x - 0.157, y, 0, x + 0.157, y + 0.136, d, cream)
  }
  for (const [y, h] of [[2.19, 2.6], [2.04, 2.133]]) box(5.91, y, 0, 6.23, h, 0.064, 0x484f50)
  box(4.19, -0.22, -0.33, 6.23, 1, 0.84, stone)
  for (let i = 0; i < 5; i++) {
    const z = 0.84 + i * 0.267, y = (5 - i) / 6
    box(4.19, -0.22, z, 6.23, y, z + 0.267, stone)
    box(4.18, y - 0.036, z, 6.24, y, z + 0.294, cream)
  }
  box(2.12, -0.09, 1.24, 4.13, 1.23, 1.54, stone)
  box(2.08, 1.23, 1.21, 4.16, 1.31, 1.57, cream)
  for (let j = 0; j < 19; j++) {
    const x = 2.16 + j * 0.105
    box(x - 0.011, 1.31, 1.378, x + 0.011, 1.68, 1.402, iron)
  }
  box(2.15, 1.58, 1.363, 4.07, 1.613, 1.414, iron)
}

function barred(f, a, y, b, h) {
  const { face, box } = f
  panel(f, a, y, b, h, -0.21, glass, 9.375)
  for (const x of [a, b]) face([[x, y, 0], [x, h, 0], [x, h, -0.21], [x, y, -0.21]], stone)
  for (const t of [y, h]) face([[a, t, 0], [b, t, 0], [b, t, -0.21], [a, t, -0.21]], stone)
  for (const x of [a - 0.119, b]) {
    box(x, y, -0.073, x + 0.119, h, 0.061, cream)
    for (let j = 0; j < 4; j++) {
      const t = y + (h - y) * j / 4
      box(x - 0.042, t, -0.031, x + 0.165, t + 0.2, 0.066, sun)
    }
  }
  box(a - 0.15, y - 0.097, -0.22, b + 0.15, y, 0.114, cream)
  box(a - 0.149, h, -0.17, b + 0.149, h + 0.134, 0.097, cream)
  for (const t of [y + 0.04, (y + h) / 2, h - 0.082]) box(a, t, -0.18, b, t + 0.049, -0.042, sun)
  for (let j = 1; j <= 8; j++) {
    const x = a + (b - a) * j / 9
    box(x - 0.013, y, -0.028, x + 0.013, h, 0.006, cream)
  }
}

function railing(f, a, b, y, count) {
  const { box } = f
  box(a, y, 0.041, b, y + 0.126, 0.26, stone)
  box(a, y + 0.564, 0.028, b, y + 0.67, 0.289, cream)
  for (let j = 0; j <= count; j++) {
    const x = a + (b - a) * j / count
    if (j % 8 === 0) {
      box(x - 0.107, y + 0.12, 0.05, x + 0.107, y + 0.587, 0.26, cream)
      panel(f, x - 0.068, y + 0.17, x + 0.068, y + 0.542, 0.266, stone)
    } else {
      box(x - 0.045, y + 0.118, 0.104, x + 0.045, y + 0.57, 0.204, cream)
      box(x - 0.071, y + 0.19, 0.084, x + 0.071, y + 0.359, 0.224, sun)
    }
  }
}

// Each bay follows its own edge of the bow. Convert x on the photo chord
// into length along the respective angled wall before cutting the windows.
function bow(f, offset, width, rows) {
  const { box, length } = f
  const along = x => (x - offset) * length / width
  let start = 3.89
  for (const [i, [l, r, y, h]] of rows.entries()) {
    const a = along(l), b = along(r)
    panel(f, 0, start, length, y, 0, buff)
    panel(f, 0, y, a, h, 0, buff)
    panel(f, b, y, length, h, 0, buff)
    barred(f, a, y, b, h)
    if (!i) {
      box(a - 0.174, h + 0.125, -0.043, b + 0.174, h + 0.414, 0.095, cream)
      for (const x of [a - 0.036, b - 0.25]) {
        box(x, h + 0.15, 0.092, x + 0.296, h + 0.365, 0.134, stone)
        box(x + 0.059, h + 0.185, 0.132, x + 0.237, h + 0.331, 0.147, sun)
      }
      box(a - 0.26, h + 0.396, -0.022, b + 0.26, h + 0.506, 0.264, cream)
    }
    start = h
  }
  panel(f, 0, start, length, 10.86, 0, buff)
  for (const [y, h, d, color] of [[3.79, 3.92, 0.22, stone], [3.92, 4, 0.275, cream],
    [10.59, 10.68, 0.13, stone], [10.75, 10.9, 0.26, cream]]) box(0, y, -0.083, length, h, d, color)
  railing(f, offset ? 0 : 1.72, length, 4, offset ? 16 : 8)
  railing(f, 0.034, length - 0.034, 10.9, 16)
  if (!offset) for (let j = 0; j < 9; j++) box(0, 4.09 + j * 0.72, -0.012, 0.24, 4.43 + j * 0.72, 0.04, cream)
}

function attic(f, { arches }) {
  const { box, face, length } = f
  for (const y of [3.9, 10.86]) face([[0, y, 0], [joint, y, rise], [length, y, 0]], stone)
  let start = 0
  for (const i of [2, 3]) {
    const [x, r, y] = arches[i]
    panel(f, start, 10.86, x - r, 14.48, 0, buff)
    panel(f, x - r, 10.86, x + r, y, 0, buff)
    arch(f, arches[i], i, 14.48)
    start = x + r
  }
  panel(f, start, 10.86, length, 14.48, 0, buff)
  for (const [y, h, z, color] of [[13.63, 13.72, 0.126, cream], [13.74, 14.21, 0.088, stone],
    [14.17, 14.37, 0.437, cream], [14.37, 14.48, 0.496, sun]]) box(-0.057, y, -0.08, length + 0.057, h, z, color)
  for (let j = 0; j < 18; j++) {
    const x = 0.052 + j * 0.351
    box(x, 13.795, 0.077, x + 0.144, 14.19, 0.326, cream)
  }
}

function dormer(f) {
  const { face, box } = f
  box(1.26, 14.43, -2.28, 5.03, 16.86, -0.56, cream)
  for (let j = 0; j < 3; j++) {
    const x = 1.47 + j * 1.154
    panel(f, x, 15.24, x + 1.015, 16.65, -0.542, glass, 9.375)
    for (const t of [15.31, 15.95, 16.54]) box(x, t, -0.545, x + 1.015, t + 0.05, -0.461, cream)
    for (let i = 1; i < 6; i++) box(x + i * 0.166, 15.24, -0.494, x + i * 0.166 + 0.025, 16.65, -0.456, sun)
  }
  box(1.2, 16.72, -0.691, 5.09, 16.87, -0.382, stone)
  // Rounded central crown runs into concave shoulders above the three lights.
  const profile = [[0, 18.39], [0.19, 18.34], [0.33, 18.17], [0.54, 17.74], [0.76, 17.39], [1.03, 17.13], [1.36, 16.97], [1.87, 16.91]]
  for (const side of [-1, 1]) for (let j = 1; j < profile.length; j++) {
    const pos = (k, z, lift = 0) => [3.145 + profile[k][0] * side, profile[k][1] + lift, z]
    const a = pos(j - 1, -0.56), b = pos(j, -0.56)
    face([a, b, [b[0], 16.84, -0.56], [a[0], 16.84, -0.56]], cream)
    face([a, b, pos(j, -2.98), pos(j - 1, -2.98)], stone)
    face([pos(j - 1, -0.434), pos(j, -0.434), pos(j, -0.434, 0.111), pos(j - 1, -0.434, 0.111)], sun)
    face([pos(j - 1, -0.434, 0.111), pos(j, -0.434, 0.111), pos(j, -0.694), pos(j - 1, -0.694)], cream)
  }
}

function shell(f, [a, b, c]) {
  const { face, box, length } = f
  const slope = (x, d) => [x, a + b * x + c * d, -d]
  const left = d => -0.781884 * d / 18.406845
  const right = d => length + (5.570921 - length) * d / 23.684559
  const wall = (s, t, y = -0.46) => face([[s[0], y, s[2]], [t[0], y, t[2]], t, s], 0xaf8f74)
  const a0 = [0, 14.48, 0], b0 = [length, 14.48, 0]
  const a1 = [left(3.72), 19.42, -3.72], b1 = [right(3.72), 19.42, -3.72]
  const a2 = slope(left(4.86), 4.86), b2 = slope(right(4.86), 4.86)
  const a3 = slope(-0.781884, 18.406845), b3 = slope(right(18.21137), 18.21137)
  const notch = slope(2.475965, 18.21137)
  face([a0, b0, b1, a1], 0x97534a, 5)
  face([a1, b1, b2, a2], 0x75403d, 5)
  face([a2, b2, b3, notch], 0x827f80, 5)
  face([a2, notch, a3], 0x827f80, 5)
  for (const [s, t] of [[a0, a1], [a1, a2], [a2, a3], [a3, notch], [b0, b1], [b1, b2], [b2, b3]]) wall(s, t)
  wall(notch, b3, 14.22)
  const wing = [notch, b3, [5.570921, 0, -23.684559], [2.541122, 0, -23.489088], [1.987288, 0, -22.64205]]
    .map(([x, , z]) => [x, 14.22, z])
  for (let i = 1; i < 5; i++) wall(wing[i], wing[(i + 1) % 5])
  for (let i = 1; i < 4; i++) face([wing[0], wing[i], wing[i + 1]], 0x827f80, 5)
  box(0.81, 17, -15.97, 3.88, 19.57, -15.13, 0x907763, 5)
  for (const [x, d, y] of [[-0.14, 4.24, 20.8], [5.61, 5.28, 21.7]]) {
    box(x, 16.93, -d, x + 0.465, y - 0.12, -2.77, stone)
    box(x - 0.047, y - 0.44, -d - 0.035, x + 0.512, y - 0.34, -2.73, cream)
    box(x - 0.082, y - 0.16, -d - 0.067, x + 0.547, y, -2.69, 0x816956)
  }
}

function sideWindow(f) {
  const { length, box } = f
  const l = length - 3.49, r = length - 0.54
  box(l, 7.28, -0.08, r, 10.56, 0.56, cream)
  panel(f, l + 0.6, 7.85, r - 0.6, 9.98, 0.569, glass, 9.375)
  box(l + 0.57, 8.91, 0.56, r - 0.57, 8.983, 0.625, sun)
  for (const y of [7.67, 10.04, 10.43]) box(l - 0.03, y, -0.012, r + 0.03, y + 0.16, 0.681, sun)
}

export function draw(batch, { ring, fit }) {
  const frame = (i, j) => rowFrame(batch, ring[i], ring[j], -0.68)
  const f = frame(0, 2)
  shell(f, fit.plane)
  sideWindow(frame(7, 0))
  entrance(f, fit)
  bow(frame(0, 1), 0, joint, [fit.bow[0], fit.bow[2]])
  bow(frame(1, 2), joint, f.length - joint, [fit.bow[1], fit.bow[3]])
  attic(f, fit)
  dormer(f)
}
