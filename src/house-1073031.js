import { rowFrame } from './row-frame.js'

const grade = -0.68, stone = 0xe1d5bf, base = 0xcbbca5, cap = 0xefe5cf, shade = 0x91816e
const joinery = 0xd5c193, iron = 0x292a2c

function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

// Wall between cut openings. Horizontal joints in the rustication
// stop at the jambs; the ashlar above the second belt is much smoother.
function pier(f, l, r, low, high, color) {
  const first = Math.ceil(low / 0.406)
  let y = low
  for (let j = first; j * 0.406 < high; j++) {
    const t = j * 0.406
    if (t > 13 || t < 2 || t < low + 0.05) continue
    panel(f, l, y, r, t - 0.043, 0, color)
    panel(f, l, t - 0.043, r, t, 0, 0x84745e)
    y = t
  }
  panel(f, l, y, r, high, 0, color)
}

function opening(f, x, low, high, width, color, arch, door) {
  const { face } = f, l = x - width / 2, r = x + width / 2
  const recess = door ? -0.68 : -0.281
  const spring = arch ? high - width / 2 : high
  for (const u of [l, r]) {
    face([[u, low, 0], [u, spring, 0], [u, spring, recess], [u, low, recess]], shade, 0, u === l ? 0.84 : 1)
  }
  face([[l, low, 0], [r, low, 0], [r, low, recess], [l, low, recess]], base)
  if (arch) {
    const pt = (i, z) => [x + width / 2 * Math.cos(i * Math.PI / 12), spring + width / 2 * Math.sin(i * Math.PI / 12), z]
    for (let i = 0; i < 12; i++) {
      const a = pt(i, 0), b = pt(i + 1, 0)
      const band = [a, b]
      if (i !== 5) band.push([b[0], high, 0])
      if (i !== 6) band.push([a[0], high, 0])
      face(band, color)
      face([a, b, pt(i + 1, recess), pt(i, recess)], shade, 0, 0.67)
      face([[x, spring, recess], pt(i, recess), pt(i + 1, recess)], iron)
    }
  } else {
    face([[l, high, 0], [r, high, 0], [r, high, recess], [l, high, recess]], shade, 0, 0.61)
  }
  if (door) {
    panel(f, l, low, r, spring, recess, 0x413934)
    for (const u of [l, x]) {
      for (const [a, b] of [[0.21, 1.1], [1.22, 3.42]]) panel(f, u + 0.12, a, u + width / 2 - 0.12, b, recess + 0.042, iron)
    }
    return
  }
  panel(f, l, low, r, spring, recess, low < 6 ? 0x41484a : 0x68777d, 9.375)
  if (low < 6) {
    for (let j = 1; j < 9; j++) {
      const u = l + j * width / 9
      const h = spring + (arch ? Math.sqrt((u - l) * (r - u)) - 0.03 : 0)
      panel(f, u - 0.021, low, u + 0.021, h, -0.074, iron)
    }
    for (const y of [low + 0.3, spring - 0.32]) panel(f, l, y, r, y + 0.054, -0.068, iron)
  } else {
    for (const u of [l + 0.027, x, r - 0.027]) panel(f, u - 0.027, low, u + 0.027, high, -0.214, joinery)
    for (const t of [0.02, 0.34, 0.7, 0.98]) {
      const y = low + t * (high - low)
      panel(f, l, y - 0.032, r, y + 0.032, -0.192, t === 0.7 ? cap : joinery)
    }
  }
}

function pediment(f, x, round) {
  const { box, face } = f
  box(x - 0.868, 11.133, 0, x + 0.868, 11.64, 0.17, base)
  box(x - 1.049, 11.64, 0, x + 1.049, 11.78, 0.34, cap)
  const n = round ? 8 : 2
  const p = (i, y, z) => {
    const t = 2 * i / n - 1
    return [x + 1.02 * t, y + 0.45 * (round ? 1 - t * t : 1 - Math.abs(t)), z]
  }
  for (let i = 0; i < n; i++) {
    const a = p(i, 11.84, 0.092), b = p(i + 1, 11.84, 0.092)
    face([a, b, [b[0], 11.78, 0.092], [a[0], 11.78, 0.092]], shade)
    face([p(i, 11.824, 0.32), p(i + 1, 11.824, 0.32), p(i + 1, 11.974, 0.32), p(i, 11.974, 0.32)], cap)
    face([p(i, 11.974, 0), p(i + 1, 11.974, 0), p(i + 1, 11.974, 0.32), p(i, 11.974, 0.32)], stone)
    face([p(i, 11.824, 0), p(i + 1, 11.824, 0), p(i + 1, 11.824, 0.32), p(i, 11.824, 0.32)], shade)
  }
  // Short stone balustrade in front of each full-height light.
  box(x - 0.85, 8.326, -0.016, x + 0.85, 8.452, 0.27, cap)
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 0.265
    box(u - 0.05, 7.73, 0.04, u + 0.05, 8.327, 0.17, stone)
  }
}

function rosette({ face }, x) {
  const pt = (i, r, z) => [x + r * Math.cos(i * Math.PI / 6), 19.18 + r * Math.sin(i * Math.PI / 6), z]
  for (let i = 0; i < 12; i++) {
    face([pt(i, 0.325, 0.008), pt(i + 1, 0.325, 0.008), pt(i + 1, 0.236, 0.096), pt(i, 0.236, 0.096)], cap)
    face([pt(i, 0.236, 0.096), pt(i + 1, 0.236, 0.096), [x, 19.18, 0.172]], base)
  }
}

function elevation(f, fit, side) {
  const { box, length: w } = f, axes = fit.axes[side]
  let left = 0
  for (const [i, x] of axes.entries()) {
    const right = i + 1 === axes.length ? w : (x + axes[i + 1]) / 2
    const door = side && (i === 2 || i === 6), arch = !side || i < 3 || door
    const ground = door ? [0, 6.32, 2.76] : arch ? [2.54, 5.94, 1.41] : [2.97, 5.51, 1.01]
    const boundaries = [-0.56, 7.595, 13.765, 19.86, 23.875]
    for (const [j, [low, high, width]] of [ground, ...fit.levels].entries()) {
      const l = x - width / 2, r = x + width / 2, tint = j === 0 ? base : stone
      pier(f, left, right, boundaries[j], low, tint)
      pier(f, left, l, low, high, tint)
      pier(f, r, right, low, high, tint)
      pier(f, left, right, high, boundaries[j + 1], tint)
      opening(f, x, low, high, width, tint, j === 0 && arch, j === 0 && door)
    }
    pediment(f, x, i % 2)
    if (!(i % 2)) rosette(f, x)
    for (const u of [left + 0.47, right - 0.47]) {
      box(u - 0.187, 8.293, 0, u + 0.187, 12.898, 0.154, stone)
      box(u - 0.255, 12.898, 0, u + 0.255, 13.16, 0.238, cap)
    }
    for (const u of [x - 0.79, x + 0.65]) box(u, 8.37, -0.01, u + 0.14, 11.15, 0.095, cap)
    box(x - 0.795, 17.679, 0, x + 0.795, 18.107, 0.112, base)
    box(x - 0.991, 18.107, 0, x + 0.991, 18.245, 0.277, cap)
    left = right
  }
  const belts = [[2.39, 2.54, 0.112], [7.32, 7.595, 0.317], [7.595, 7.73, 0.18], [13.16, 13.47, 0.138],
    [13.47, 13.765, 0.317], [14.99, 15.082, 0.145], [19.84, 19.964, 0.122], [22.72, 22.91, 0.322],
    [23.308, 23.52, 0.87], [23.52, 23.655, 1.04]]
  for (const [y, h, z] of belts) box(side ? -z : 0, y, -0.05, side ? w : w + z, h, z, cap)
  const count = side ? 63 : 37
  for (let i = 0; i < count; i++) {
    const u = w * (i + 0.5) / count
    box(u - 0.128, 22.895, 0, u + 0.128, 23.31, 0.691, stone)
  }
  box(0, 23.78, -0.38, w, 24.34, 0.05, base)
  box(0, 24.955, -0.17, w, 25.045, -0.092, shade)
  for (let i = 0; i <= axes.length; i++) {
    const u = 0.042 + (w - 0.084) * i / axes.length
    box(u - 0.041, 24.34, -0.18, u + 0.041, 24.955, -0.08, base)
  }
}

// x runs south along Fifth. Depth into the block is negative local z.
function terraces({ box, face }, stone) {
  const roof = 0x918c85, upper = 0xbeb4a4
  // Gallery behind the low north bay and sunken inner court.
  box(0.034, -0.56, -21.96, 3.94, 14.315, -8.91, stone)
  box(3.94, -0.56, -11.97, 7.46, 14.315, -8.91, stone)
  box(3.94, -0.56, -21.96, 14.56, 4.705, -11.97, stone)
  box(7.46, 4.69, -15.04, 14.56, 14.015, -12.61, stone)
  // Rear return follows the shallow jogs of the mapped lot.
  const outline = [[0.026, 44.575], [10.752, 44.854], [10.972, 44.459], [15.632, 44.465], [15.418, 40.201]]
  const plane = (i, y) => [outline[i][0], y, -outline[i][1]]
  for (let i = 0; i < outline.length - 1; i++) {
    const j = i + 1
    face([plane(i, -0.56), plane(j, -0.56), plane(j, 25.27), plane(i, 25.27)], upper)
    face([[0.026, 25.27, -40.201], plane(i, 25.27), plane(j, 25.27)], roof, 5)
  }
  face([[0.026, -0.56, -40.201], plane(0, -0.56), plane(0, 25.27), [0.026, 25.27, -40.201]], stone)
  face([[0.026, 23.875, -40.201], plane(4, 23.875), plane(4, 25.27), [0.026, 25.27, -40.201]], upper)
  // The perimeter stays low. Set back the upper levels independently on both streets.
  box(15.37, 23.86, -27.54, 27.56, 28.335, -5.59, upper)
  box(22.42, 23.86, -38.28, 27.64, 27.455, -27.54, upper)
  box(0.22, 23.86, -44.12, 11.32, 27.635, -24.72, upper)
  box(11.32, 23.86, -39.89, 22.42, 27.54, -26.63, upper)
  box(14.83, 27.53, -39.63, 19.65, 31.215, -28.25, 0xb0a99e)
  box(4.01, 27.61, -43.71, 10.06, 29.005, -39.35, upper)
  // East fall of the rear crown: robust fit on the slope, not the mixed centre.
  const slope = (x, z) => [x, 32.193 - 0.6384 * (x - 19.65), z]
  const fall = [slope(19.65, -28.25), slope(22.42, -28.25), slope(22.42, -39.63), slope(19.65, -39.63)]
  face(fall, roof, 5)
  for (let i = 0; i < 4; i++) {
    const a = fall[i], b = fall[(i + 1) % 4]
    face([a, b, [b[0], 27.52, b[2]], [a[0], 27.52, a[2]]], upper)
  }
  box(11.32, 27.53, -39.63, 14.83, 31.12, -33.24, 0xa09991)
  box(10.93, 23.86, -26.63, 15.88, 33.79, -22.14, upper)
  box(14.94, 27.53, -29.86, 17.38, 33.59, -27.81, upper)
  for (const [x, y, d, r, t] of [[15.37, 28.335, 5.59, 27.56, 27.54], [0.22, 27.635, 24.72, 11.32, 44.12],
    [10.93, 33.79, 22.14, 15.88, 26.63], [14.83, 31.215, 28.25, 19.65, 39.63]]) {
    face([[x, y + 0.013, -d], [r, y + 0.013, -d], [r, y + 0.013, -t], [x, y + 0.013, -t]], roof, 5)
  }
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring, lot = rowFrame(m, a, b, grade)
  function at(x, d) {
    const u = (b[0] - a[0]) / lot.length, v = (b[1] - a[1]) / lot.length
    return [a[0] + u * x + v * d, a[1] + v * x - u * d]
  }
  const corner = at(30.9, 0.201)
  elevation(rowFrame(m, at(7.46, 0.201), corner, grade), fit, 0)
  elevation(rowFrame(m, corner, at(30.9, 40.201), grade), fit, 1)
  const other = [[30.9, 40.201], [0.026, 40.201], [0.026, 21.96], [14.56, 21.96],
    [14.56, 12.61], [7.46, 12.61], [7.46, 0.201]]
  for (let i = 1; i < other.length; i++) {
    const [x, d] = other[i - 1], [r, s] = other[i]
    lot.face([[x, -0.56, -d], [r, -0.56, -s], [r, 23.875, -s], [x, 23.875, -d]], base)
  }
  for (const [x, d, s] of [[7.46, 0.201, 12.61], [14.56, 12.61, 21.96], [0.026, 21.96, 40.201]]) {
    lot.face([[x, 23.875, -d], [30.9, 23.875, -d], [30.9, 23.875, -s], [x, 23.875, -s]], 0x938f86, 5)
  }
  lot.box(0.034, -0.56, -8.91, 7.46, 5.625, -0.201, base)
  terraces(lot, stone)
}
