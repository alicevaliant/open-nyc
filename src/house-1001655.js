import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const brick = 0xa8604c, seam = 0x673f34, buff = 0xc6a77b, tan = 0x907358
const column = 0xe8dcc7, paint = 0xf0eae0, shadow = 0x675544, iron = 0x393638
const center = 3.649

function panel({ face }, l, b, r, h, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

function shaft({ face, box }, x, b, h, scale) {
  const foot = b + 0.16 * scale, neck = h - 0.285 * scale
  const at = (i, y, r) => [x + scale * r * Math.cos(i * Math.PI / 8), y,
    0.172 + scale * r * Math.sin(i * Math.PI / 8)]
  const profile = [[foot, 0.176], [foot + 0.073 * scale, 0.176], [foot + 0.11 * scale, 0.127],
    [neck, 0.115], [neck + 0.063 * scale, 0.158], [h, 0.226]]
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1], c = profile[j]
    for (let i = 0; i < 8; i++) {
      face([at(i, ...a), at(i + 1, ...a), at(i + 1, ...c), at(i, ...c)],
        j === 3 ? column : buff, 0, 0.57 + 0.46 * Math.sin((i + 0.23) * Math.PI / 8))
    }
  }
  const r = 0.22 * scale
  box(x - r, b, 0, x + r, foot, 0.377, tan)
  box(x - r, h - 0.061, 0, x + r, h, 0.395, column)
  for (const t of [-0.135, 0, 0.135]) {
    const a = x + t * scale
    box(a - 0.043 * scale, h - 0.175 * scale, 0.31, a + 0.043 * scale, h - 0.062 * scale, 0.389, buff)
  }
}

// Each opening is cut through the wall plane to the rear sash; short arches
// share the spring course, but only the middle rank has triangular hoods.
function arcade(f, count, bottom, spring, top, rail, glass) {
  const { face, box } = f, small = count === 6, step = 5.25 / count
  const r = small ? 0.225 : 0.626, inset = small ? -0.19 : -0.328
  const left = center - 2.625, right = center + 2.625
  const material = small ? tan : brick
  for (let j = 0; j <= count; j++) {
    const x = left + step * j, l = j ? x - step / 2 + r : 0, a = j < count ? x + step / 2 - r : f.length
    panel(f, l, bottom, a, spring, 0, material)
    shaft(f, x, bottom, spring, small ? 0.644 : 1)
  }
  for (const [l, a] of [[0, left], [right, f.length]]) panel(f, l, spring, a, top, 0, material)
  for (let j = 0; j < count; j++) {
    const x = left + (j + 0.5) * step
    panel(f, x - r, bottom, x + r, spring, inset, glass, small ? 0 : 9.375)
    for (const a of [x - r, x + r]) {
      face([[a, bottom, inset], [a, spring, inset], [a, spring, 0.262], [a, bottom, 0.262]], shadow)
      box(a - 0.032, bottom, inset, a + 0.032, spring, inset + 0.079, column)
    }
    if (!small) {
      box(x - r, rail, inset, x + r, rail + 0.062, inset + 0.121, iron)
      box(x - r, rail - 0.035, inset, x + r, rail, inset + 0.088, paint)
    }
    const segments = small ? 10 : 18
    const arc = (i, radius, z) => [x - radius * Math.cos(i * Math.PI / segments),
      spring + radius * Math.sin(i * Math.PI / segments), z]
    const crown = (i, y, z) => {
      const u = 2 * i / segments - 1, d = Math.abs(u)
      const rise = small ? 0.389 : bottom > 10 ? 1.57 - d * 0.84 : 1.426 - 0.342 * d - 0.316 * d ** 3
      return [x + u * step / 2, spring + rise + y, z]
    }
    for (let i = 0; i < segments; i++) {
      const a = i + 1, p = arc(i, r, inset), q = arc(a, r, inset)
      face([p, q, [x, spring, inset]], glass, small ? 0 : 9.375)
      face([p, q, arc(a, r, 0.262), arc(i, r, 0.262)], shadow, 0, 0.73)
      const s = small ? 0.043 : 0.079
      face([arc(i, r, 0.262), arc(a, r, 0.262), arc(a, r + s, 0.262), arc(i, r + s, 0.262)], column)
      face([arc(i, r + s, 0.262), arc(a, r + s, 0.262), crown(a, 0, 0.21), crown(i, 0, 0.21)],
        buff, 0, i % 4 === 0 ? 0.94 : 1)
      const l = crown(i, 0.067, 0.267), t = crown(a, 0.067, 0.267)
      face([crown(i, 0, 0.21), crown(a, 0, 0.21), t, l], column)
      face([l, t, [t[0], t[1], 0], [l[0], l[1], 0]], tan)
      face([[l[0], l[1], 0], [t[0], t[1], 0], [t[0], top, 0], [l[0], top, 0]], material)
    }
    // Close each spring shoulder between the rounded intrados and the hood.
    for (const s of [-1, 1]) {
      const a = x + s * step / 2, p = crown(s < 0 ? 0 : segments, 0, 0.21)
      face([[a, spring, 0.21], [x + s * (r + (small ? 0.043 : 0.079)), spring, 0.262], p], buff)
    }
  }
}

function ground(f) {
  const { box, length: w } = f
  panel(f, 0, -1.3, w, 4.62, -0.32, 0x343334)
  for (const x of [0, w - 0.77]) {
    box(x, -1.2, -0.33, x + 0.77, 5.5, 0.136, paint)
    for (let j = 0; j < 7; j++) {
      const y = 0.59 + j * 0.66
      box(x, y, 0.11, x + 0.77, y + 0.079, 0.218, paint)
    }
    box(x, 0, 0.11, x + 0.77, 0.59, 0.249, column)
  }
  for (const x of [0.8, 2.676, 4.64, 6.46]) {
    box(x - 0.071, -0.45, -0.34, x + 0.071, 4.63, 0.145, paint)
    for (const y of [0.46, 1.12, 3.8]) box(x - 0.104, y, 0.12, x + 0.104, y + 0.098, 0.192, column)
    box(x - 0.135, 0, 0, x + 0.135, 0.46, 0.193, paint)
  }
  panel(f, 0.865, 1.216, 2.516, 4.62, -0.227, 0x414d51, 9.375)
  box(0.857, 0.28, -0.328, 2.617, 1.208, -0.06, paint)
  box(0.857, 1.152, -0.084, 2.617, 1.231, 0.015, column)
  for (const [l, r] of [[2.78, 4.535], [4.773, 6.358]]) {
    box(l, 0.107, -0.315, r, 3.387, -0.209, paint)
    box(l, 3.308, -0.26, r, 3.447, -0.091, column)
    panel(f, l, 3.447, r, 4.62, -0.201, 0x403e36, 9.375)
  }
  for (const [l, r] of [[2.945, 3.482], [3.816, 4.301], [4.827, 5.105], [5.539, 6.141]]) {
    panel(f, l, 1.205, r, 3.004, -0.193, 0x454e4e, 9.375)
    box(l, 0.454, -0.21, r, 1.067, -0.167, column)
  }
  box(3.615, 0.133, -0.215, 3.665, 3.307, -0.126, column)
  box(5.182, 0.126, -0.217, 5.28, 3.32, -0.098, iron)
  lettering(f, '8', 5.543, 3.456, -0.135, null, 0.245, paint, 1, 0)
  box(0, 4.62, -0.329, w, 5.32, 0.125, paint)
  for (const [b, h, z, c] of [[5.32, 5.49, 0.231, column], [5.49, 5.57, 0.343, paint],
    [5.57, 5.69, 0.224, shadow], [5.69, 5.8, 0.373, paint], [5.8, 6.294, 0.156, tan],
    [6.294, 6.46, 0.233, shadow]]) box(0, b, -0.34, w, h, z, c)
}

function crown(f, ridge) {
  const { face, box, length: w } = f
  for (const x of [0, w - 0.71]) {
    box(x, 6.46, -0.02, x + 0.71, 17.73, 0.094, seam)
    for (let j = 0; j < 12; j++) {
      const b = 6.46 + 0.75 * j
      box(x, b, 0.083, x + 0.71, b + 0.691, 0.213, brick)
    }
    box(x, 15.46, 0.02, x + 0.71, 15.72, 0.31, buff)
    shaft(f, x + 0.355, 15.72, 17.28, 0.82)
    box(x, 17.28, 0.02, x + 0.71, 17.76, 0.24, tan)
    box(x + 0.059, 17.76, -0.074, x + 0.651, 19.74, 0.34, iron)
    for (const y of [18.41, 19.37, 19.74]) box(x, y, -0.126, x + 0.71, y + 0.147, 0.476, shadow)
    box(x + 0.209, 19.84, 0.042, x + 0.501, 20.15, 0.326, iron)
  }
  for (const y of [11.07, 15.55]) {
    box(0.67, y - 0.196, -0.34, w - 0.67, y, 0.267, iron)
    box(0.67, y - 0.073, 0.22, w - 0.67, y, 0.299, buff)
  }
  box(0.54, 17.561, -0.22, w - 0.54, 17.6, 0.055, shadow)
  panel(f, 0, 17.6, w, 19.37, 0, iron)
  for (const [b, h, z] of [[17.6, 17.77, 0.34], [18.49, 18.62, 0.59], [19.17, 19.37, 0.39]]) {
    box(0.54, b, -0.078, w - 0.54, h, z, iron)
  }
  for (let j = 0; j < 7; j++) {
    const x = center + (j - 3) * 0.865
    box(x - 0.13, 17.81, 0, x + 0.13, 18.49, 0.367, shadow)
    box(x - 0.105, 18.136, 0.356, x + 0.105, 18.326, 0.424, buff)
    box(x - 0.167, 18.62, 0, x + 0.167, 18.98, 0.294, seam)
  }
  face([[0, 19.37, 0], [w, 19.37, 0], [center, ridge, 0]], brick)
  for (const x of [0, w]) {
    face([[x, 19.37, 0.122], [x, 19.17, 0.122], [center, ridge - 0.2, 0.122], [center, ridge, 0.122]], iron)
    face([[x, 19.37, 0], [x, 19.37, 0.122], [center, ridge, 0.122], [center, ridge, 0]], shadow)
  }
  const p = (i, r, z) => [center + r * Math.cos(i * Math.PI / 16), 20.017 + r * Math.sin(i * Math.PI / 16), z]
  for (let j = 0; j < 32; j++) {
    face([p(j, 0.662, 0.035), p(j + 1, 0.662, 0.035), [center, 20.017, 0.035]], 0x445160, 9.375)
    face([p(j, 0.662, 0.035), p(j + 1, 0.662, 0.035), p(j + 1, 0.73, 0.168), p(j, 0.73, 0.168)], column)
    face([p(j, 0.73, 0.168), p(j + 1, 0.73, 0.168), p(j + 1, 0.95, 0.193), p(j, 0.95, 0.193)],
      j % 4 === 0 ? buff : tan)
  }
  box(center - 0.032, 19.37, 0.017, center + 0.032, 20.665, 0.089, paint)
  box(center - 0.62, 19.692, 0.017, center + 0.62, 19.747, 0.089, paint)
}

function shell({ face, box, length: w }, { ring, fit: { deck, ridge } }) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const rear = ring.slice(2).map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [dx * u + dz * v, deck, dz * u - dx * v]
  })
  const [r, l] = rear
  const floor = ([x, , z]) => [x, -1.37, z]
  const slope = [l, r].map(([x, , z], i) => {
    const a = i * w, p = [a, 19.37, 0]
    const q = [a - 2.1 * (x - a) / z, deck, -2.1]
    face([p, floor(p), floor(q), q], brick, 0, 0.83)
    face([p, [center, ridge, 0], [center, deck, -2.1], q], 0x826756, 5)
    return q
  })
  face([...slope, r, l], 0x968b81, 5)
  for (const [p, q] of [[slope[0], l], [l, r], [r, slope[1]]]) {
    face([p, q, floor(q), floor(p)], brick, 0, 0.78)
  }
  for (const [x, a, near, far, h] of [[1.9, 3.1, 6, 11.6, 24.175], [1.6, 4.95, 14.5, 15.5, 25.02],
    [6.1, 7.21, 16, 20, 24.955]]) {
    box(x, deck, -far, a, h - 0.12, -near, 0xa28f7c)
    box(x - 0.025, h - 0.12, -far - 0.025, a + 0.025, h, -near + 0.025, 0x716960, 5)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  ground(f)
  arcade(f, 3, 6.46, 8.98, 11.07, 7.71, 0x485761)
  arcade(f, 3, 11.07, 13.265, 15.55, 11.87, 0x68839c)
  arcade(f, 6, 15.55, 16.92, 17.6, null, 0x292627)
  crown(f, spec.fit.ridge)
}
