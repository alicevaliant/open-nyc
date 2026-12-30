import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0x944e43, sandstone = 0x7b4940, dark = 0x482f30, granite = 0xa69185
const bronze = 0x496454, mint = 0x91b3a2, iron = 0x3d3939, trim = 0xd2d2cb

// Leave the brick bond to the blank-wall material; the bays are real holes.
function wall(batch, a, b, f, fit) {
  const w = f.length, code = wallPlan(w, fit.eave, 1, w, 4, 0, 'blank').code
  function rectangle(l, bottom, r, top) {
    function at(x, y) {
      const grid = i => (a[i] + (b[i] - a[i]) * x / w) * TILE / 4096
      return batch.vertex(grid(0), y - 0.68, grid(1), brick, 3, code, x / 2.39)
    }
    batch.quad(at(l, bottom), at(r, bottom), at(r, top), at(l, top))
  }
  function band(low, high, axes, radius, recess) {
    let start = 0
    for (const [i, x] of axes.entries()) {
      const half = radius[i] ?? radius[0]
      rectangle(start, low, x - half, high)
      start = x + half
      for (const p of [x - half, x + half])
        f.face([[p, low, 0], [p, high, 0], [p, high, -recess], [p, low, -recess]], sandstone, 0, 0.66)
      for (const y of [low, high])
        f.face([[x - half, y, 0], [x + half, y, 0], [x + half, y, -recess], [x - half, y, -recess]], dark)
    }
    rectangle(start, low, w, high)
  }
  band(-0.45, 4.71, fit.groundAxes, fit.groundRadii, 0.52)
  rectangle(0, 4.71, w, 5.75)
  band(5.75, 13.56, fit.arcadeAxes, [1.08, 1.07, 1.02, 1.02], 0.32)
  rectangle(0, 13.56, w, 14.76)
  band(14.76, 16.59, fit.upperAxes, [0.51], 0.27)
  rectangle(0, 16.59, w, fit.eave)
}

function pane({ face }, l, y, r, h, z, color) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, 9.375)
}

// Fill the spandrel above a round or segmental opening and line its soffit.
function head({ face }, x, spring, radius, rise, top, depth, paint, glass) {
  const arc = (i, extra, z) => [x + (radius + extra) * Math.cos(i * Math.PI / 24),
    spring + (rise + extra) * Math.sin(i * Math.PI / 24), z]
  for (let i = 0; i < 24; i++) {
    const a = arc(i, 0, 0), b = arc(i + 1, 0, 0)
    face([a, b, [b[0], top, 0], [a[0], top, 0]], brick)
    face([a, b, arc(i + 1, 0, -depth), arc(i, 0, -depth)], dark)
    face([[x, spring, -depth], arc(i, 0, -depth), arc(i + 1, 0, -depth)], glass, 9.375)
    const band = (u, v, z, col) => face([arc(i, u, z), arc(i + 1, u, z), arc(i + 1, v, z), arc(i, v, z)], col)
    band(0, 0.09, 0.069, dark)
    band(0.09, 0.32, 0.093, i % 3 ? sandstone : 0x895046)
    band(0.32, 0.395, 0.12, dark)
    band(-0.09, 0, -depth + 0.1, paint)
    if (rise > 1) {
      band(-0.53, -0.44, -depth + 0.132, bronze)
      if (i % 4 === 0 && i > 0)
        face([arc(i - 0.29, -0.49, -0.2), arc(i + 0.29, -0.49, -0.2), arc(i + 0.21, -0.05, -0.2), arc(i - 0.21, -0.05, -0.2)], bronze)
    }
  }
}

function entry(f, x, r, door) {
  const { box } = f, l = x - r, right = x + r, z = door ? -0.5 : -0.32
  const paint = door ? iron : 0x584938, glass = door ? 0x3d4047 : 0x726c60
  head(f, x, 3.76, r, 0.39, 4.71, -z, paint, glass)
  pane(f, l, -0.4, right, 3.76, z, glass)
  for (const y of [0, 2.69, 3.64]) box(l, y, z - 0.03, right, y + 0.12, z + 0.12, paint)
  for (const u of [l, x - 0.046, right - 0.092]) box(u, 0, z - 0.02, u + 0.092, 3.71, z + 0.14, paint)
  if (door) {
    for (const c of [x - r / 2, x + r / 2]) {
      box(c - 0.59, 0, z + 0.01, c + 0.59, 2.63, z + 0.1, 0x76716e)
      pane(f, c - 0.38, 0.84, c + 0.38, 2.36, z + 0.126, 0x39434b)
      for (let i = -2; i <= 2; i++) box(c + i * 0.14, 0.84, z + 0.117, c + i * 0.14 + 0.025, 2.37, z + 0.158, iron)
    }
    box(l, 2.79, z, right, 2.96, z + 0.21, granite)
    box(l, -0.23, z, right, 0.085, 0.035, granite)
  } else {
    for (const u of [x - r * 0.5, x + r * 0.5]) box(u - 0.023, 2.71, z, u + 0.023, 3.76, z + 0.1, paint)
    for (const u of [l + 0.24, right - 0.24]) box(u - 0.021, 1.2, z, u + 0.021, 2.75, z + 0.093, paint)
    box(l, 0.03, z, right, 1.15, z + 0.08, 0x827469)
    for (let i = 1; i < 16; i++) {
      const p = l + 2 * r * i / 16
      box(p - 0.019, 0.04, z + 0.066, p + 0.019, 1.1, z + 0.146, iron)
    }
    box(l, 1.07, z + 0.05, right, 1.2, z + 0.18, iron)
  }
}

function gallery(f, x, r) {
  const { face, box } = f, l = x - r, right = x + r
  head(f, x, 11.94, r, 1.085, 13.56, 0.32, bronze, 0x7a8791)
  for (const [lo, hi, color] of [[5.75, 9.1, 0x414d55], [10.22, 11.94, 0x8996a0]]) {
    pane(f, l, lo, right, hi, -0.31, color)
    for (const u of [l + 0.05, x - 0.55, x + 0.55, right - 0.05])
      box(u - 0.048, lo, -0.33, u + 0.048, hi, -0.125, bronze)
    for (const y of [lo, hi - 0.1]) box(l, y, -0.33, right, y + 0.1, -0.1, mint)
  }
  box(l, 7.99, -0.31, right, 8.1, -0.12, bronze)
  box(x - 0.55, 11.08, -0.32, x + 0.55, 11.14, -0.09, trim)
  box(l, 9.09, -0.33, right, 10.23, -0.065, bronze)
  for (const y of [9.11, 9.31, 9.94, 10.12]) box(l, y, -0.15, right, y + 0.077, 0.034, mint)
  for (let n = -1; n <= 1; n++) {
    const c = x + n * 0.62
    const point = (i, r) => [c + r * Math.cos(i * Math.PI / 8), 9.64 + r * Math.sin(i * Math.PI / 8), 0.05]
    for (let i = 0; i < 16; i++) face([point(i, 0.19), point(i, 0.265), point(i + 1, 0.265), point(i + 1, 0.19)], mint)
    face([[c, 9.47, 0.047], [c + 0.115, 9.64, 0.047], [c, 9.81, 0.047], [c - 0.115, 9.64, 0.047]], mint)
  }
}

function sash(f, x, y, h, r, z, paint) {
  const l = x - r, right = x + r
  pane(f, l, y, right, h, z, 0x96a1ab)
  sashFrame(f, l, y, right, h, {
    stiles: [0.067, z - 0.025, z + 0.128, paint],
    rails: [0.078, z - 0.01, z + 0.11, paint],
    at: [y, y + (h - y) * 0.44, h - 0.078],
  })
}

function dormer(f, x, r, h, peak, color) {
  const { face, box } = f, y = 18.2
  box(x - r, y, -1.36, x + r, h, 0.058, color)
  const gable = z => [[x - r, h, z], [x, peak, z], [x + r, h, z]]
  const front = gable(0.108), back = gable(-1.89)
  face(front, color)
  face(back, color)
  for (const i of [0, 2]) {
    face([front[i], front[1], back[1], back[i]], 0x635d59, 5)
    const slope = off => [[front[i][0], h + off, 0.215], [x, peak + off, 0.215]]
    face([...slope(-0.14), ...slope(0.057).reverse()], dark)
    face([...slope(0.057), ...slope(0.112).reverse()], granite)
  }
  box(x - r - 0.125, h - 0.125, -0.63, x + r + 0.125, h + 0.045, 0.223, r > 1.5 ? dark : mint)
  for (const c of r > 1.5 ? [x - 0.97, x, x + 0.97] : [x]) {
    const rad = r > 1.5 ? 0.303 : 0.61
    box(c - rad - 0.058, y + 0.1, 0.052, c + rad + 0.058, h - 0.29, 0.108, dark)
    sash(f, c, y + 0.15, h - 0.35, rad, 0.119, trim)
  }
  if (r > 1.5) {
    for (let i = -3; i <= 3; i++) {
      const c = x + i * 0.43, a = h + 0.25, b = peak - 0.39 - Math.abs(i) * 0.301
      face([[c, a, 0.139], [c - 0.183, (a + b) / 2, 0.139], [c, b, 0.139], [c + 0.183, (a + b) / 2, 0.139]], sandstone)
    }
  }
}

function shell(f, ring, fit) {
  const { face, box, length: w } = f
  const [a, b, c, d] = ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  function local(p) {
    const x = (p[0] - a[0]) * TILE / 4096, z = (p[1] - a[1]) * TILE / 4096
    return [x * Math.cos(angle) + z * Math.sin(angle), x * Math.sin(angle) - z * Math.cos(angle)]
  }
  const [l, dl] = local(d), [r, dr] = local(c)
  const cross = (dep, y) => [[l * dep / dl, y, -dep], [w + (r - w) * dep / dr, y, -dep]]
  const apron = (p, q, bottom) => face([[p[0], bottom, p[2]], [q[0], bottom, q[2]], q, p], 0x884d42)
  function strip(s, t, color) {
    face([s[0], s[1], t[1], t[0]], color, 5)
    for (const i of [0, 1]) apron(s[i], t[i], -0.5)
  }
  const [base, slope] = fit.mainPlane
  const peak = cross(1.8, base + 1.8 * slope), step = cross(14.15, base + 14.15 * slope)
  const baseLine = cross(0, fit.eave)
  for (const i of [0, 1]) apron(baseLine[i], peak[i], -0.5)
  // Alternating courses share edges instead of decals at nearly equal depth.
  const line = i => cross(1.8 * i / 15, fit.eave + (peak[0][1] - fit.eave) * i / 15)
  for (let i = 0; i < 15; i++)
    face([...line(i), ...line(i + 1).reverse()], i % 2 ? 0x797984 : 0x858592)
  strip(peak, step, 0x746e68)
  apron(...step, fit.rearDeck)
  const drop = cross(26.84, fit.rearDeck)
  strip(cross(14.15, fit.rearDeck), drop, 0x77716c)
  apron(...drop, 3.84)
  const end = [[l, 3.84, -dl], [r, 3.84, -dr]]
  strip(cross(26.84, 3.84), end, 0x605d5d)
  apron(...end, -0.5)
  box(11.32, 20.68, -13.81, 14.53, 23.29, -10.47, 0x86746c, 5)
  box(4.15, 20.68, -14.11, 10.61, 23.74, -13.08, 0x77635e, 5)
  box(4.91, 21, -13.09, 9.79, 21.99, -11.79, 0x7c7771, 5)
  box(2.76, 3.82, -29.7, 7.48, 17.83, -26.46, 0x81584c, 5)
  box(0.03, 13.87, -26.81, 14.91, 14.54, -26.57, sandstone)
  box(0, 22.25, -1.91, w, 22.48, -1.59, mint)
  dormer(f, 2.02, 0.924, 20.67, 21.2, mint)
  dormer(f, 9.57, 2.31, 20.64, 22.58, brick)
  box(3.98, 18.2, -0.89, 4.42, 20.28, -0.21, mint)
  box(3.86, 20.22, -0.97, 4.54, 20.42, -0.12, bronze)
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const { box, length: w } = f
  shell(f, ring, fit)
  wall(batch, a, b, f, fit)
  fit.groundAxes.forEach((x, i) => entry(f, x, fit.groundRadii[i], i === 0))
  for (const [l, r] of [[0, 0.77], [3.33, 4.88], [7.44, 8.55], [11.01, 12.16], [14.48, w]]) {
    box(l, -0.43, -0.22, r, 3.68, 0.104, granite)
    for (const [y, h, z] of [[0, 0.16, 0.21], [0.93, 1.09, 0.154], [1.17, 1.37, 0.24], [3.59, 3.79, 0.22]])
      box(l - 0.04, y, 0.05, r + 0.04, h, z, 0x857675)
  }
  fit.arcadeAxes.forEach((x, i) => gallery(f, x, [1.08, 1.07, 1.02, 1.02][i]))
  for (const x of [0.44, 4.01, 7.8, 11.35, 15.07]) {
    const r = x < 1 || x > 15 ? 0.39 : 0.5
    box(x - r, 5.76, -0.17, x + r, 13.18, 0.094, brick)
    for (const y of [11.72, 12, 13.12, 13.73]) box(x - r - 0.06, y, 0.068, x + r + 0.06, y + 0.09, 0.183, sandstone)
    for (let j = -2; j <= 2; j++) {
      const c = x + j * r * 0.41
      box(c - 0.061, 13.29 - Math.abs(j) * 0.06, 0.08, c + 0.061, 13.72, 0.218, 0x79443a)
    }
    box(x - r - 0.09, 13.78, -0.125, x + r + 0.09, 13.93, 0.27, granite)
  }
  for (const x of fit.upperAxes) {
    sash(f, x, 14.76, 16.59, 0.51, -0.25, bronze)
    box(x - 0.59, 16.59, -0.03, x + 0.59, 16.73, 0.069, sandstone)
  }
  trimBands(f, 0, w, [
    [5.36, 5.62, 0, -0.079, 0.19, sandstone], [5.62, 5.75, 0, -0.079, 0.31, dark],
    [13.94, 14.09, 0, -0.079, 0.22, dark], [14.09, 14.41, 0, -0.079, 0.31, sandstone],
    [14.41, 14.56, 0, -0.079, 0.41, dark], [17.03, 17.15, 0, -0.079, 0.19, sandstone],
    [17.71, 17.94, 0, -0.079, 0.27, dark], [17.94, 18.21, 0, -0.079, 0.39, mint],
  ])
}
