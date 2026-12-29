import { rowFrame } from './row-frame.js'

const grade = -1.78
const white = 0xfffdf3, paint = 0xeae8df, shade = 0xb9b6ae, iron = 0x37343b
const stone = 0x8b7365, plinth = 0x68534a, slate = 0x615f61

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function sash(f, x, y, h, w) {
  const { box } = f, l = x - w / 2, r = x + w / 2, mid = (y + h) / 2
  for (const [b, t, z] of [[y, mid, -0.119], [mid, h, -0.152]]) {
    panel(f, l, b, r, t, z, 0x414950, 9.375)
    for (const p of [x - w / 6, x + w / 6]) box(p - 0.012, b, z - 0.004, p + 0.012, t, z + 0.021, paint)
    const m = (b + t) / 2
    if (h < 5) box(l, m - 0.012, z - 0.002, r, m + 0.012, z + 0.02, paint)
  }
  for (const p of [l - 0.096, r - 0.024]) box(p, y, -0.17, p + 0.12, h, 0.04, white)
  box(l, mid - 0.028, -0.154, r, mid + 0.028, -0.073, white)
  box(l - 0.124, h, -0.166, r + 0.124, h + 0.078, 0.064, white)
  box(l - 0.138, y - 0.123, -0.17, r + 0.138, y, 0.109, shade)
  box(l - 0.145, y - 0.057, -0.17, r + 0.145, y, 0.133, white)
}

function fan({ face }, x, y, z, w, h) {
  const arc = (i, r, d) => [x + w * r * Math.cos(Math.PI * i / 18), y + h * r * Math.sin(Math.PI * i / 18), z + d]
  for (let i = 0; i < 18; i++) {
    face([[x, y, z], arc(i, 1, 0), arc(i + 1, 1, 0)], 0x42444b, 9.375)
    const ring = (r, t, d, e, color) => face([arc(i, r, d), arc(i + 1, r, d), arc(i + 1, t, e), arc(i, t, e)], color)
    ring(1, 1, 0, 0.075, shade)
    ring(1, 1.123, 0.075, 0.075, white)
    ring(0.49, 0.526, 0.023, 0.023, paint)
    if (i && i % 3 === 0) face([arc(i - 0.13, 0.5, 0.027), arc(i + 0.13, 0.5, 0.027), arc(i + 0.072, 1, 0.027), arc(i - 0.072, 1, 0.027)], white)
  }
}

function entry(f, y, t, upper) {
  const { box, length } = f, x = length / 2
  panel(f, x - 1.13, y, x + 1.13, t, -0.185, shade)
  for (const side of [-1, 1]) {
    const a = x + side * 0.862, b = x + side * 0.26
    panel(f, a - 0.195, y + 0.65, a + 0.195, t, -0.115, 0x535047, 9.375)
    for (const v of [0.584, 1.118]) {
      const p = x + side * v
      box(p - 0.071, y, -0.19, p + 0.071, t, 0.09, white)
    }
    box(b - 0.257, y, -0.19, b + 0.257, t, -0.094, paint)
    for (const v of [0.13, 0.86]) {
      const high = v < 0.5 ? y + 0.75 : t - 0.088
      panel(f, b - 0.193, y + v, b + 0.193, high, -0.081, upper ? 0x4e5258 : shade)
      if (!upper) panel(f, b - 0.157, y + v + 0.034, b + 0.157, high - 0.035, -0.066, paint)
    }
    for (let i = 1; i < 4; i++) {
      const low = y + 0.65 + i * (t - y - 0.65) / 4
      panel(f, a - 0.198, low, a + 0.198, low + 0.025, -0.096, white)
    }
  }
  box(x - 1.236, t, -0.19, x + 1.236, t + 0.107, 0.133, white)
  fan(f, x, t + 0.107, 0.019, upper ? 0.704 : 1.037, upper ? 0.666 : 0.492)
}

// A backed opening between separate boards, not glazing projected on the siding.
function wall(f, axes, rows, front) {
  const { box, length } = f, holes = []
  for (const [y, h, width] of rows) for (const x of axes) {
    holes.push([x - width / 2, y, x + width / 2, h])
    sash(f, x, y, h, width)
  }
  if (front) {
    for (const [y, h] of [[1.23, 3.88], [4.94, 6.82]]) {
      holes.push([length / 2 - 1.13, y, length / 2 + 1.13, h])
      entry(f, y, h, y > 4)
    }
    holes.push([1.493, 0.19, 2.513, 1.008])
    sash(f, 2.003, 0.19, 1.008, 1.02)
  }
  function strips(y, t, fn) {
    const end = [0, length]
    for (const [l, low, r, high] of holes) if (low < t && high > y) end.push(l, r)
    end.sort((a, b) => a - b)
    for (let j = 0; j < end.length; j += 2) fn(end[j], end[j + 1])
  }
  const cuts = [...new Set([-0.51, 1.09, 8.29, ...holes.flatMap(([, y, , h]) => [y, h])])].sort((a, b) => a - b)
  for (let j = 1; j < cuts.length; j++) {
    const y = cuts[j - 1], t = cuts[j]
    strips(y, t, (l, r) => panel(f, l, y, r, t, 0, t <= 1.09 ? stone : paint))
  }
  for (let y = 1.31; y < 7.9; y += 0.30) strips(y, y + 0.012, (l, r) => panel(f, l, y, r, y + 0.012, 0.006, shade))
  for (const [y, h, depth] of [[1.07, 1.23, 0.1], [4.82, 4.97, 0.079], [7.86, 8.11, 0.178], [8.16, 8.29, 0.251]]) {
    box(-0.09, y, -0.12, length + 0.09, h, depth, white)
  }
  for (let p = 0.14; p < length; p += 0.312) box(p - 0.06, 8.083, 0, p + 0.06, 8.17, 0.228, paint)
  for (let j = 0; j < 21; j++) {
    const y = 1.26 + j * 0.313, w = j % 2 ? 0.361 : 0.609
    for (const x of [0, length - w]) box(x - 0.039, y, -0.068, x + w + 0.04, y + 0.264, 0.084, white)
  }
}

function fence({ box, face }, x, z, length, y, count, sideways = false) {
  const p = (u, v, w) => sideways ? [x + w, y + v, z - u] : [x + u, y + v, z + w]
  for (const t of [0.054, 0.702]) box(...p(0, t, -0.045), ...p(length, t + 0.065, 0.045), white)
  for (let i = 0; i <= count; i++) {
    const a = i * length / count, b = (i + 1) * length / count
    if (i % 4 === 0 || i === count) box(...p(a - 0.044, 0, -0.044), ...p(a + 0.044, 0.824, 0.044), white)
    if (i === count) break
    for (const [l, r, d] of [[a, b, 0], [b, a, 0.014]]) {
      face([p(l - 0.025, 0.097, d), p(l + 0.025, 0.097, d), p(r + 0.025, 0.73, d), p(r - 0.025, 0.73, d)], white)
    }
  }
}

function column({ box, face }, x) {
  const z = -0.236
  box(x - 0.366, 0.16, z - 0.366, x + 0.366, 1.662, z + 0.366, plinth)
  box(x - 0.395, 1.641, z - 0.395, x + 0.395, 1.752, z + 0.395, stone)
  box(x - 0.302, 1.748, z - 0.302, x + 0.302, 1.876, z + 0.302, paint)
  const profile = [[1.869, 0.297], [1.971, 0.24], [7.471, 0.196], [7.515, 0.228], [7.642, 0.289]]
  function p(i, j) {
    const [h, r] = profile[j], a = i * Math.PI / 8
    return [x + r * Math.cos(a), h, z + r * Math.sin(a)]
  }
  for (let j = 1; j < profile.length; j++) for (let i = 0; i < 16; i++) {
    face([p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j)], white, 0, 0.87 - 0.13 * Math.cos(i * Math.PI / 8))
  }
  box(x - 0.338, 7.631, z - 0.338, x + 0.338, 7.768, z + 0.338, white)
}

function portico(f, profile) {
  const { face, box } = f
  box(0.018, -0.49, -2.51, 9.79, 1.09, 0.086, plinth)
  box(-0.04, 1.08, -2.56, 9.862, 1.23, 0.131, stone)
  for (const x of [0.385, 3.253, 6.776, 9.466]) column(f, x)
  for (const x of [0.162, 9.568]) {
    box(x - 0.23, 1.31, -2.507, x + 0.23, 7.76, -2.017, paint)
    box(x - 0.332, 1.22, -2.575, x + 0.332, 1.69, -1.991, stone)
    box(x - 0.341, 7.577, -2.59, x + 0.341, 7.743, -1.951, white)
  }
  for (let i = 0; i < 6; i++) {
    const z = 0.113 + i * 0.262, h = 1.23 * (6 - i) / 7
    box(3.574, -0.44, z, 6.44, h, z + 0.273, plinth)
    box(3.553, h - 0.046, z, 6.46, h + 0.004, z + 0.296, stone)
  }
  for (const x of [3.615, 6.391]) {
    for (let i = 0; i < 5; i++) {
      const z = 0.061 + i * 0.385
      box(x - 0.018, 1.05 - i * 0.228, z, x + 0.018, 2.048 - i * 0.265, z + 0.036, iron)
    }
    for (const t of [-0.021, 0.021]) face([[x + t, 2.026, 0.05], [x + t, 2.076, 0.05], [x + t, 1.016, 1.64], [x + t, 0.966, 1.64]], iron)
  }
  // The balcony floats behind the full-height shafts.
  box(1.67, 4.645, -2.497, 8.13, 4.846, -1.184, shade)
  box(1.621, 4.839, -2.492, 8.176, 4.94, -1.139, white)
  fence(f, 1.716, -1.236, 6.35, 4.94, 24)
  for (const x of [1.716, 8.066]) fence(f, x, -1.236, 1.03, 4.94, 4, true)
  box(-0.037, 7.743, -2.61, 9.894, 8.016, 0.147, paint)
  box(-0.104, 8.006, -2.633, 9.966, 8.19, 0.216, shade)
  box(-0.178, 8.176, -2.65, 10.014, 8.29, 0.314, white)
  for (let x = 0; x < 9.88; x += 0.271) box(x, 7.964, 0.046, x + 0.124, 8.137, 0.246, white)
  const [peak, pitch, center] = profile
  const apex = [center, peak, 0.19]
  const reach = (peak - 8.29) / pitch
  face([[center - reach, 8.29, 0.19], apex, [center + reach, 8.29, 0.19]], paint)
  for (const sign of [-1, 1]) {
    const point = (distance, y, depth) => [center + sign * distance, peak - pitch * distance + y, depth]
    face([apex, point(reach, 0, 0.19), point(reach, 0, -6.65), point(0, 0, -6.65)], slate, 5)
    face([apex, point(reach, -0.147, 0.19), point(reach, -0.147, 0.36), point(0, 0, 0.36)], shade)
    face([point(0, 0, 0.36), point(reach, -0.147, 0.36), point(reach, 0, 0.36), point(0, 0.147, 0.36)], white)
    for (let p = 0.5; p < 4.24; p += 0.293) {
      const [x, y] = point(p, -0.246, 0)
      box(x - 0.054, y, 0.178, x + 0.054, y + 0.132, 0.289, white)
    }
  }
  fan(f, center, 8.562, 0.212, 0.794, 0.728)
  box(center - 0.986, 8.404, 0.167, center + 0.986, 8.565, 0.348, white)
}

function roof(f, fit) {
  const { face, box } = f
  const [a, b, top] = fit.hip, dx = (top - 8.29) / a, dd = (top - 8.29) / b
  const ring = (x, d, y) => [[-3.98 + x, y, -1.98 - d], [13.55 - x, y, -1.98 - d],
    [13.55 - x, y, -14.67 + d], [-3.98 + x, y, -14.67 + d]]
  const base = ring(0, 0, 8.29), cap = ring(dx, dd, top)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([base[i], base[j], cap[j], cap[i]], slate, 5)
  }
  box(-3.89, 8.116, -14.839, 13.507, 8.285, -2.076, shade)
  box(0.45, 10.12, -10.48, 8.95, top, -6.44, 0x777576, 5)
  for (const z of [-10.45, -6.473]) fence(f, 0.48, z, 8.44, top, 24)
  for (const x of [0.48, 8.92]) fence(f, x, -6.473, 3.977, top, 11, true)
  for (const [l, r, d, e, h] of [[-1.41, 0.351, 8.13, 9.42, 13], [11.701, 12.779, 5.31, 6.846, 12.9]]) {
    box(l, 8.39, -e, r, h - 0.102, -d, 0xc8b1a1)
    for (let y = 10.46; y < h - 0.12; y += 0.119) panel(f, l, y, r, y + 0.015, -d + 0.005, stone)
    box(l - 0.094, h - 0.111, -e - 0.094, r + 0.094, h, -d + 0.094, shade)
  }
}

// Retain the notched back of the mapped wing. Neither the east nor rear
// window schedule is established by the southwest photograph.
function remainder(m, f, ring) {
  const { face, box } = f
  for (let j = 3; j < 13; j++) {
    const frame = rowFrame(m, ring[j], ring[j + 1], grade)
    panel(frame, 0, -0.43, frame.length, 1.11, 0, stone)
    panel(frame, 0, 1.11, frame.length, 8.29, 0, paint)
    frame.box(-0.036, 8.061, -0.257, frame.length + 0.036, 8.29, 0.128, white)
  }
  box(1.154, 8.224, -17.662, 8.438, 8.74, -13.358, slate, 5)
  const low = [[1.168, 8.29, -17.438], [8.47, 8.29, -17.438], [8.53, 8.29, -24.745],
    [6.732, 8.29, -26.68], [2.829, 8.29, -26.517], [0.91, 8.29, -24.759]]
  const high = [[3.262, 10.52, -18.465], [6.137, 10.52, -18.465], [6.137, 10.52, -23.566],
    [5.569, 10.52, -24.197], [3.894, 10.52, -24.197], [3.262, 10.52, -23.566]]
  for (let i = 0; i < low.length; i++) {
    const j = (i + 1) % low.length
    face([low[i], low[j], high[j], high[i]], slate, 5)
    face([high[i], high[j], [4.8, 10.52, -21.06]], slate, 5)
  }
  box(2.948, 8.23, -26.58, 6.71, 8.357, -24.45, slate, 5)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], grade)
  const south = rowFrame(m, ring[14], ring[3], grade)
  const west = rowFrame(m, ring[13], ring[14], grade)
  wall(south, fit.axes, fit.rows, true)
  wall(west, fit.west, fit.rows, false)
  remainder(m, f, ring)
  roof(f, fit)
  portico(f, fit.gable)
}
