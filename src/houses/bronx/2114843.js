import { rowFrame } from '../../row-frame.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const slate = 0x404246, lead = 0x3d4041, pale = 0xf1ebdd, cream = 0xd9d5c6
const brick = 0x9d7057, mortar = 0xb6a58e, shadow = 0x483c31, glass = 0x31414c
const centre = 8.45

function roof({ face, box }) {
  // Around the L, from the lower edge of the steep hip up to the break.
  const eave = [[-0.29, -0.18], [17.35, -0.18], [17.35, 16.34], [9.79, 16.34], [9.79, 8.31], [-0.29, 8.31]]
  const lip = [[1.83, 1.83], [15.2, 1.83], [15.2, 16.34], [12, 16.34], [12, 6.17], [1.83, 6.17]]
  const ridge = [[4, 4], [13.6, 4], [13.6, 16.34], [13.6, 16.34], [13.6, 4], [4, 4]]
  const at = ([x, d], h) => [x, h, -d]
  for (const i of [0, 1, 3, 4, 5]) {
    const j = (i + 1) % 6
    face([at(eave[i], 8.65), at(eave[j], 8.65), at(lip[j], 11.01), at(lip[i], 11.01)], 0x505459)
    face([at(lip[i], 11.01), at(lip[j], 11.01), at(lip[j], 11.16), at(lip[i], 11.16)], cream)
    const upper = [at(lip[i], 11.16), at(lip[j], 11.16), at(ridge[j], 11.48)]
    if (i !== 5) upper.push(at(ridge[i], 11.48))
    face(upper, lead, 5)
    face([at(eave[i], 8.65), at(eave[j], 8.65), at(eave[j], 8.49), at(eave[i], 8.49)], lead)
  }
  for (let n = 1; n < 17; n++) {
    const stripe = t => {
      const z = 0.187 - 2.01 * t
      return [[-0.29 + 2.12 * t, 8.65 + 2.36 * t, z], [17.35 - 2.15 * t, 8.65 + 2.36 * t, z]]
    }
    face([...stripe(n / 17), ...stripe(n / 17 + 0.006).reverse()], 0x64676a)
  }
  // North end of the high wing.
  const gable = (x, h) => [x, h, -16.34]
  for (const [x, h, end, top] of [[9.79, 8.65, 12, 11.01], [12, 11.16, 13.6, 11.48],
    [13.6, 11.48, 15.2, 11.16], [15.2, 11.01, 17.35, 8.65]]) {
    face([gable(x, 8.45), gable(end, 8.45), gable(end, top), gable(x, h)], mortar)
  }
  for (const [x, d, top] of [[3.81, 6.94, 12.86], [13.44, 6.9, 12.92], [13.25, 15.89, 12.73]]) {
    box(x - 0.71, 9.14, -d - 0.51, x + 0.71, top - 0.21, -d + 0.51, 0x9c7963)
    box(x - 0.794, top - 0.21, -d - 0.575, x + 0.794, top - 0.065, -d + 0.575, brick)
    box(x - 0.75, top - 0.065, -d - 0.53, x + 0.75, top, -d + 0.53, lead, 5)
  }

  const link = [[7.92, 3.25], [11.7, 4.95], [15.03, 3.34]]
  const rear = [[21.72, 3.28], [23.57, 4.03], [27.24, 7.44], [31.3, 3.77]]
  for (const [profile, end1, end2, across] of [[link, 16.08, 24.78, true], [rear, 0.53, 16.42, false]]) {
    for (let i = 1; i < profile.length; i++) {
      const [x, h] = profile[i - 1], [r, top] = profile[i]
      const p = (x, y, t) => across ? [x, y, -t] : [t, y, -x]
      face([p(x, h, end1), p(r, top, end1), p(r, top, end2), p(x, h, end2)], slate, 5)
      for (const t of [end1, end2]) face([p(x, 3.1, t), p(r, 3.1, t), p(r, top, t), p(x, h, t)], mortar)
    }
  }
  box(0.55, 3.17, -31.27, 16.41, 3.81, -30.96, mortar)
  box(0.57, 3.16, -23.68, 9.8, 3.32, -21.75, mortar)
  box(14.86, 3.15, -23.71, 16.39, 4.01, -23.36, mortar)
}

// Window dimensions are outside the painted casing. The dormers carry
// three lights across, rather than the four across the lower windows.
function sash(f, x, b, w, h, z, shade, dormer = false) {
  const { box, face } = f, l = x - w / 2, r = x + w / 2, t = b + h
  const a = dormer ? 0.134 : 0.117, n = dormer ? 3 : 4, rows = dormer ? 4 : 6
  panel(f, l, b, r, t, z - 0.145, shade, shade === glass ? 9.375 : 0)
  sashFrame(f, l, b, r, t, { stiles: [a, z - 0.15, z + 0.036, pale] })
  trimBands(f, l, r, [
    [b, b + 0.115, 0.045, z - 0.15, z + 0.1, pale],
    [t - 0.114, t, 0, z - 0.15, z + 0.04, pale],
  ])
  for (let i = 1; i < n; i++) {
    const u = l + a + i * (w - 2 * a) / n
    panel(f, u - 0.019, b + 0.114, u + 0.019, t - 0.111, z - 0.108, pale)
  }
  for (let i = 1; i < rows; i++) {
    const y = b + 0.113 + i * (h - 0.226) / rows
    if (i === rows / 2) box(l + a, y - 0.042, z - 0.143, r - a, y + 0.042, z - 0.044, cream)
    else panel(f, l + a, y - 0.018, r - a, y + 0.018, z - 0.09, pale)
  }
  if (dormer) return
  // Reddish brick surrounds interrupt the rough stone courses.
  for (const e of [l - 0.225, r]) {
    panel(f, e, b - 0.12, e + 0.225, t, 0.027, brick)
    for (let y = b; y < t - 0.018; y += 0.091) panel(f, e, y, e + 0.225, y + 0.012, 0.038, mortar)
  }
  panel(f, l - 0.09, b - 0.193, r + 0.09, b, 0.028, brick)
  for (let i = -8; i < 9; i++) {
    const p = (i, rise) => [x + i * (0.085 + rise * 0.061), t + rise, 0.031]
    face([p(i - 0.44, 0), p(i + 0.44, 0), p(i + 0.44, 0.316), p(i - 0.44, 0.316)], brick)
  }
  // Rounded bosses stand proud of the brick heads, larger on the lower row.
  const radius = b < 5 ? 0.178 : 0.146
  roundel(f, { x, y: t + 0.156, segments: 8, scaleX: 0.81 }, ({ band, disc }, i) => {
    band(radius, 0, radius, 0.092, 0x684a3c)
    band(radius, 0.092, radius * 0.59, 0.183, 0x926d59, 0, i < 4 ? 1 : 0.7)
    disc(radius * 0.59, 0.183, 0x875e49)
  })
}

function cellar(f, x) {
  const { box, face } = f
  panel(f, x - 0.34, -0.36, x + 0.34, 0.586, -0.142, shadow)
  for (const e of [x - 0.34, x + 0.278]) box(e, -0.36, -0.15, e + 0.062, 0.59, 0.032, pale)
  box(x - 0.34, 0.524, -0.15, x + 0.34, 0.59, 0.034, pale)
  bars(f, { x, count: 5, pitch: 0.11, first: -2 }, [[0.015, -0.232, 0.54, -0.055, 0.001, cream]])
  const p = (i, r) => [x + (0.34 + r) * Math.sin(i), 0.586 + (0.151 + r) * Math.cos(i), 0.026]
  for (let i = -6; i < 6; i++) {
    const a = i * Math.PI / 12, b = a + Math.PI / 12
    face([[x, 0.586, 0.025], p(a, 0), p(b, 0)], shadow)
    face([p(a, 0), p(b - 0.027, 0), p(b - 0.027, 0.112), p(a, 0.112)], brick)
  }
}

function dormer(f, x, base) {
  const { box, face } = f, z = 0.223
  sash(f, x, base, 1.12, 1.431, z, glass, true)
  // Apron down to the eave; the three fitted sill heights differ slightly.
  box(x - 0.56, 8.639, 0.02, x + 0.56, base, z, lead)
  trimBands(f, x - 0.56, x + 0.56, [
    [base + 1.431, 10.358, 0.014, -1.55, 0.252, 0xbeb8ab],
    [10.358, 10.46, 0.071, -1.55, 0.285, cream],
    [10.46, 10.52, 0.168, -1.55, 0.344, pale],
  ])
  face([[x - 0.69, 10.52, 0.25], [x + 0.69, 10.52, 0.25], [x, 10.95, 0.25]], cream)
  for (const s of [-1, 1]) {
    const e = x + s * 0.539, edge = x + s * 0.76
    // Lapped boards visible on the left cheek of the eastern dormer.
    for (let i = 0; i < 9; i++) {
      const y = 8.64 + i * 0.192, foot = e + s * 0.021
      face([[foot, y, z], [e, y + 0.192, z], [e, y + 0.192, -1.42], [foot, y, -1.42]], pale, 0, 0.83)
      face([[foot, y, z], [e, y, z], [e, y, -1.42], [foot, y, -1.42]], cream, 0, 0.6)
    }
    rakeBands(f, [x, 11.04], [edge, 10.57], [
      [-0.165, -0.064, 0.327, pale],
      [-0.064, 0, 0.354, lead],
    ], { back: 0.245 })
    face([[x, 10.875, 0.327], [edge, 10.405, 0.327], [edge, 10.405, 0.25], [x, 10.875, 0.25]], cream, 0, 0.72)
    face([[edge, 10.57, 0.354], [edge, 10.506, 0.354], [edge, 10.506, -1.92], [edge, 10.57, -1.92]], lead)
    face([[x, 11.04, 0.245], [edge, 10.57, 0.245], [edge, 10.57, -1.92], [x, 11.04, -1.92]], lead, 5)
  }
}

function entry(f) {
  const { box } = f, x = centre
  panel(f, x - 0.94, 0.91, x + 0.94, 4.08, -0.148, shadow)
  // The door is appreciably narrower than the five-light transom.
  box(x - 0.53, 0.91, -0.15, x + 0.53, 3.21, -0.03, pale)
  for (let i = 0; i < 6; i++) {
    const y = 1.046 + i * 0.352
    panel(f, x - 0.42, y, x + 0.42, y + 0.292, -0.015, 0xc2bdb1)
    panel(f, x - 0.393, y + 0.027, x + 0.393, y + 0.265, -0.003, pale)
  }
  box(x + 0.45, 1.75, -0.032, x + 0.506, 1.986, 0.093, shadow)
  box(x - 0.038, 2.64, -0.024, x + 0.038, 2.944, 0.088, lead)
  sashFrame(f, x - 0.94, 0.98, x + 0.94, 3.21, { stiles: [0.41, -0.15, 0.112, cream] })
  sashFrame(f, x - 0.94, 3.21, x + 0.94, 3.88, { stiles: [0.11, -0.15, 0.12, pale] })
  trimBands(f, x - 0.83, x + 0.83, [
    [3.21, 3.32, 0.025, -0.15, 0.135, pale],
    [3.32, 3.56, 0, -0.15, 0.085, cream],
    [3.56, 3.64, 0.05, -0.15, 0.167, pale],
    [3.88, 4.04, 0.11, -0.15, 0.131, cream],
    [4.04, 4.13, 0.19, -0.15, 0.2, pale],
  ])
  panel(f, x - 0.83, 3.64, x + 0.83, 3.88, -0.095, glass, 9.375)
  bars(f, { x, count: 4, pitch: 0.332, first: -1.5 }, [[0.021, 3.64, 3.88, -0.1, -0.04, cream]])
  for (const s of [-1, 1]) {
    const jamb = x + s * 0.73, flank = x + s * 1.174
    box(jamb - 0.122, 0.98, 0.1, jamb + 0.122, 3.18, 0.158, pale)
    box(jamb - 0.172, 3.18, 0.09, jamb + 0.172, 3.335, 0.216, pale)
    // Painted fields continue to either side of the casing, behind low ledges.
    box(flank - 0.234, 0.98, -0.04, flank + 0.234, 4.26, 0.063, pale)
    const stile = x + s * 1.354
    box(stile - 0.054, 0.98, 0.055, stile + 0.054, 4.26, 0.146, cream)
    const seat = x + s * 1.275
    box(seat - 0.207, 1.324, 0.06, seat + 0.207, 1.394, 1.398, 0x747970)
    box(seat - 0.06, 0.98, 1.16, seat + 0.06, 1.324, 1.28, 0x929689)
  }
  box(x - 0.94, 4.125, -0.044, x + 0.94, 4.26, 0.063, pale)
}

function portico(f) {
  const { face, box } = f, x = centre
  entry(f)
  box(x - 1.494, -0.51, -0.185, x + 1.494, 0.915, 1.658, cream)
  box(x - 1.54, 0.914, 0, x + 1.54, 0.98, 1.672, 0x726457)
  trimBands(f, x - 1.563, x + 1.563, [
    [4.26, 4.36, 0, -0.087, 1.685, pale],
    [4.36, 4.425, -0.035, -0.087, 1.636, 0x323536],
  ])
  box(x - 1.613, 4.425, -0.117, x + 1.613, 4.505, 1.74, lead)
  face([[x - 1.61, 4.505, 1.74], [x + 1.61, 4.505, 1.74], [x + 1.61, 4.87, 0], [x - 1.61, 4.87, 0]], slate)
  for (let i = 0; i < 6; i++) {
    const y = 0.84 - 0.14 * i, z = 1.65 + i * 0.268
    box(x - 1.49, -0.4, z, x + 1.49, y - 0.046, z + 0.268, cream)
    box(x - 1.53, y - 0.046, z, x + 1.53, y, z + 0.288, 0x777668)
  }
  for (const s of [-1, 1]) {
    const post = x + s * 1.407, side = x + s * 1.61
    face([[side, 4.505, 1.74], [side, 4.87, 0], [side, 4.505, 0]], lead)
    for (const [a, b, rad] of [[0.98, 1.258, 0.104], [1.258, 4.053, 0.071], [4.053, 4.15, 0.102], [4.15, 4.26, 0.123]]) {
      box(post - rad, a, 1.48 - rad, post + rad, b, 1.48 + rad, pale)
    }
    box(post - 0.072, 0.01, 3.18, post + 0.072, 0.955, 3.324, pale)
    for (let i = 0; i < 12; i++) {
      const z = 1.61 + i * 0.136, y = 0.92 - 0.07 * i
      box(post - 0.026, y - 0.112, z, post + 0.026, y + 0.846, z + 0.052, pale)
    }
    for (const dx of [-0.063, 0.063]) {
      face([[post + dx, 1.704, 1.48], [post + dx, 1.818, 1.48], [post + dx, 0.95, 3.25], [post + dx, 0.836, 3.25]], pale)
    }
    face([[post - 0.063, 1.818, 1.48], [post + 0.063, 1.818, 1.48], [post + 0.063, 0.95, 3.25], [post - 0.063, 0.95, 3.25]], 0x667065)
  }
}

// Vary the lengths and tones of the fieldstone; the bond isn't a tracing.
function stones(f, l, b, r, t) {
  panel(f, l, b, r, t, 0, mortar)
  const palette = [0x9e876c, 0x85796f, 0xab957b, 0x968571, 0x786d63, 0xa18a72]
  let n = Math.floor(l * 17 + b * 31 + 100)
  for (let y = b; y < t - 0.03; y += 0.161) {
    for (let a = l; a < r - 0.04;) {
      n = (n * 41 + 11) % 1399
      const end = Math.min(a + 0.231 + n % 11 * 0.049, r)
      const h = Math.min(y + 0.156, t) - y
      const splay = Math.min((end - a) / 4, (n % 5) * 0.005), tilt = (n % 7) * h * 0.018
      const left = a + 0.008, right = end - 0.008
      f.face([
        [left, y + 0.009, 0.012], [right - splay, y + 0.009 + tilt, 0.012],
        [right, y + h, 0.012], [left + splay, y + h - tilt, 0.012],
      ], palette[n % 6])
      a = end
    }
  }
}

function front(f) {
  const { box, length } = f
  function course(b, t, holes) {
    let l = 0
    for (const [x, w] of holes) {
      stones(f, l, b, x - w / 2, t)
      l = x + w / 2
    }
    stones(f, l, b, length, t)
  }
  const low = [2.126, 4.768, 6.69, 11.739, 14.849]
  course(-0.365, 0.586, low.map(x => [x, 0.68]))
  low.forEach(x => cellar(f, x))
  stones(f, 0, 0.586, length, 0.91)
  const door = [centre, 1.88]
  course(0.91, 1.835, [door])
  const first = [[2.08, 1.312], [5.12, 1.364], door, [11.81, 1.368], [14.88, 1.345]]
  const upper = [[2.08, 1.307], [5.12, 1.386], [centre, 1.39], [11.76, 1.334], [14.8, 1.348]]
  course(1.835, 3.985, first)
  course(3.985, 4.08, [door])
  stones(f, 0, 4.08, length, 5.36)
  course(5.36, 7.445, upper)
  stones(f, 0, 7.445, length, 7.98)
  for (const [x, w] of first) if (x !== centre) sash(f, x, 1.835, w, 2.15, 0, x > centre ? 0xb2a081 : glass)
  for (const [x, w] of upper) sash(f, x, 5.36, w, 2.085, 0, x === centre ? 0xb2a081 : glass)
  portico(f)
  box(16.245, 2.376, -0.013, 16.87, 2.924, 0.09, lead)
  panel(f, 16.29, 2.42, 16.822, 2.882, 0.104, 0x373229)
  trimBands(f, 0, length, [
    [7.979, 8.092, 0.12, -0.233, 0.133, pale],
    [8.092, 8.491, 0.08, -0.233, 0.065, cream],
    [8.46, 8.548, 0.245, -0.238, 0.231, pale],
  ])
  bars(f, { x: 0.2205, count: 34, pitch: 0.504 }, [[0.0635, 8.357, 8.46, 0.057, 0.194, pale]])
  for (const e of [-0.043, length - 0.07]) box(e, -0.1, -0.024, e + 0.114, 8.43, 0.136, 0x766f61)
  for (const [x, base] of [[3.58, 8.746], [8.39, 8.738], [13.342, 8.706]]) dormer(f, x, base)
}

export function draw(batch, { ring }) {
  const grade = -0.9
  const f = rowFrame(batch, ring[0], ring[1], grade)
  for (let i = 1; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
    const main = i <= 2 || i >= 11
    const h = main ? 8.57 : i === 6 ? 3.83 : 3.345
    panel(side, 0, -0.396, side.length, h, 0, 0x96826b)
    if (main) side.box(0, 7.99, -0.339, side.length, 8.53, 0.212, cream)
  }
  roof(f)
  front(f)
}
