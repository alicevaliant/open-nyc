import { brickFace, rowFrame } from '../../row-frame.js'
import { rectReveal } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

// 203 East 37th Street. Keep the stair recess open all the way up:
// the amber light and paired doors sit on a second plane behind the wings.
const front = -0.15, recess = -2.62
const buff = 0xcebfaa, ochre = 0xb39a7e, deep = 0x79553e, side = 0xa35c48
const ash = 0xb5a896, stone = 0xe2d9c8, pale = 0xf1eadc, slate = 0x756f68
const bronze = 0x453229, walnut = 0x8d4c30, shadow = 0x5e3023, iron = 0x302d31
const amber = 0xc08b42, glass = 0x383642

// Lower sections behind the flanking parapets; raised hall extends back
// to the two surveyed rear corners. No side openings resolved.
function shell(f) {
  const { box, face } = f
  const left = -0.61, right = 8.476
  const back = [[left, 12.32, -24.048], [right, 12.32, -24.5]]
  const edges = [[0, 11.66, left, -24.048, 0.21], [f.length, 11.745, right, -24.5, -0.21]]
  face([[0, 12.32, -5.95], [f.length, 12.32, -5.95], back[1], back[0]], slate, 5)
  face([back[0], back[1], [right, -1.32, -24.5], [left, -1.32, -24.048]], side, 0, 0.83)
  for (const [x, y, rear, z, offset] of edges) {
    const l = x ? 6.34 : x, r = x ? f.length : 2.71
    face([[x, -1.32, front], [x, -1.32, -5.95], [x, y, -5.95], [x, y, front]], side)
    face([[l, y, front], [r, y, front], [r, y, -5.95], [l, y, -5.95]], slate, 5)
    face([[x, -1.32, -5.95], [rear, -1.32, z], [rear, 13.16, z], [x, 13.16, -5.95]], side, 0, 0.89)
    face([[x, 13.16, -5.95], [rear, 13.16, z], [rear + offset, 13.16, z], [x + offset, 13.16, -5.95]], ash)
    face([[x + offset, 13.16, -5.95], [rear + offset, 13.16, z], [rear + offset, 12.32, z], [x + offset, 12.32, -5.95]], side)
    box(l, y, -5.95, r, 12.97, -5.74, side)
    box(l, 12.97, -5.98, r, 13.06, -5.71, ash)
    const wall = x ? l : r
    box(wall - 0.07, y, -5.96, wall + 0.07, 12.47, recess, buff)
    box(Math.min(x, x + offset) + 0.003, y, -5.75, Math.max(x, x + offset) - 0.003, 12.02, front - 0.235, side)
    face([[wall, -1.32, front], [wall, -1.32, recess], [wall, 12, recess], [wall, 12, front]], buff, 0, 0.77)
    box(wall - 0.072, 6.32, recess, wall + 0.072, 6.43, front, stone)
    wing(f, l, r, y, x ? 7.7 : 1.355, x !== 0)
    box(l, 6.32, front, r, 6.43, front + 0.07, stone)
    box(l, 6.425, front, r, 6.46, front + 0.09, pale)
    box(l, 11.07, front, r, 11.115, front + 0.055, ochre)
  }
  box(2.71, -1.32, -5.95, 6.34, 12.46, recess, buff)
  box(2.7, 11.87, recess, 6.35, 11.925, recess + 0.07, ochre)
}

function disc({ face }, x, y, z, r, tint) {
  const p = i => [x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10), z]
  for (let i = 0; i < 20; i++) face([[x, y, z], p(i), p(i + 1)], tint)
}

function crown(f, l, r, z, base, rise, bottom, roundel) {
  const { face } = f, x = (l + r) / 2, width = r - l
  function pt(i, offset, depth) {
    const t = (i - 10) / 10
    return [x + width * t / 2, base + rise * Math.max(0, 1 - (t / 0.79)**2) - offset, z - depth]
  }
  for (let i = 0; i < 20; i++) {
    const a = pt(i, 0, 0), b = pt(i + 1, 0, 0)
    for (const depth of [0, 0.23]) {
      face([pt(i, 0, depth), pt(i + 1, 0, depth), [b[0], bottom, z - depth], [a[0], bottom, z - depth]], buff, brickFace)
    }
    face([a, b, pt(i + 1, 0, 0.23), pt(i, 0, 0.23)], ash)
    for (const [lo, hi, tint, d] of [[0, 0.057, slate, -0.053], [0.057, 0.137, ash, -0.03], [0.255, 0.286, ochre, -0.018]]) {
      face([pt(i, lo, d), pt(i + 1, lo, d), pt(i + 1, hi, d), pt(i, hi, d)], tint)
    }
    if (i>=2 && i < 18) face([pt(i, 0.14, -0.02), pt(i + 0.09, 0.14, -0.02), pt(i + 0.09, 0.25, -0.02), pt(i, 0.25, -0.02)], ochre)
  }
  for (const [i, end] of [[0, l], [20, r]]) face([pt(i, 0, 0), pt(i, 0, 0.23), [end, bottom, z - 0.23], [end, bottom, z]], buff)
  const radius = z === recess ? 0.262 : 0.191
  disc(f, x, roundel, z + 0.045, radius + 0.024, ochre)
  disc(f, x, roundel, z + 0.062, radius, stone)
}

// Each arch has a glazed or masonry tympanum and successive projected
// rings. Expose the inner return as well as the thin voussoir joints.
function arch(f, x, spring, z, r, fill, rings, n = 16, back = 0.024) {
  const { face } = f
  const pt = (i, a, t) => [x + a * Math.cos(i * Math.PI / n), spring + a * Math.sin(i * Math.PI / n), z + t]
  for (let i = 0; i < n; i++) {
    face([[x, spring, z + back], pt(i, r, back), pt(i + 1, r, back)], fill)
    if (back < 0) {
      const p = pt(i, r, 0), q = pt(i + 1, r, 0), h = spring + r + 0.06
      face([p, q, [q[0], h, z], [p[0], h, z]], buff, brickFace)
    }
    let a = r, t = back
    for (const [width, offset, tint, joint] of rings) {
      const b = a + width
      face([pt(i, a, t), pt(i + 1, a, t), pt(i + 1, a, offset), pt(i, a, offset)], tint, 0, 0.7)
      face([pt(i, a, offset), pt(i + 1, a, offset), pt(i + 1, b, offset), pt(i, b, offset)], tint)
      if (joint) face([pt(i, a, offset + 0.01), pt(i + 0.074, a, offset + 0.01), pt(i + 0.074, b, offset + 0.01), pt(i, b, offset + 0.01)], deep)
      a = b
      t = offset
    }
    face([pt(i, a, t), pt(i + 1, a, t), pt(i + 1, a, 0), pt(i, a, 0)], ash)
  }
}

function fan({ face }, x, y, z, r, color) {
  for (const angle of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) {
    const p = (a, t) => [x + Math.cos(angle) * a - Math.sin(angle) * t, y + Math.sin(angle) * a + Math.cos(angle) * t, z]
    face([p(0, -0.019), p(r, -0.019), p(r, 0.019), p(0, 0.019)], color)
  }
}

function entry(f, x, y, z) {
  const { box } = f
  if (z === front) {
    // The unobstructed right portal has one broad leaf with three panels
    // across, unlike the paired leaves at the top of the stair.
    const back = z - 0.18
    rectReveal(f, x - 0.61, y, x + 0.61, y + 2.14, { from: z, to: back, color: ash, light: [1, 0.72, 0.54, 0.8] })
    panel(f, x - 0.61, y, x + 0.61, y + 2.14, back, bronze)
    box(x - 0.556, y + 0.024, back, x + 0.556, y + 2.098, back + 0.027, 0x77432d)
    for (const c of [x - 0.32, x, x + 0.32]) {
      for (const [a, b] of [[0.21, 0.96], [1.1, 1.955]]) {
        panel(f, c - 0.126, y + a, c + 0.126, y + b, back + 0.036, shadow)
        box(c - 0.097, y + a + 0.04, back + 0.036, c + 0.097, y + b - 0.04, back + 0.065, walnut)
      }
    }
  } else {
    panel(f, x - 0.614, y, x + 0.614, y + 2.14, z + 0.027, bronze)
  }
  for (const s of [-1, 1]) {
    const m = x + s * 0.273, j = x + s * 0.699
    box(j - 0.09, y, z, j + 0.09, y + 2.17, z + 0.13, stone)
    if (z === front) continue
    box(m - 0.267, y + 0.025, z + 0.032, m + 0.267, y + 2.087, z + 0.066, walnut)
    for (const [a, b] of [[0.14, 0.96], [1.095, 1.97]]) {
      panel(f, m - 0.212, y + a, m + 0.212, y + b, z + 0.074, shadow)
      box(m - 0.177, y + a + 0.048, z + 0.075, m + 0.177, y + b - 0.042, z + 0.098, walnut)
    }
  }
  box(x - 0.799, y + 2.14, z, x + 0.799, y + 2.28, z + 0.147, stone)
  if (z === front) {
    box(x - 0.85, y + 2.28, z, x + 0.85, y + 2.35, z + 0.19, pale)
    f.face([[x - 0.6, y + 2.35, z + 0.08], [x - 0.2, y + 2.58, z + 0.08], [x + 0.2, y + 2.58, z + 0.08], [x + 0.6, y + 2.35, z + 0.08]], stone)
    disc(f, x, y + 2.63, z + 0.088, 0.195, stone)
    disc(f, x, y + 2.63, z + 0.101, 0.093, slate)
    box(x - 0.066, y + 2.41, z + 0.1, x + 0.066, y + 2.61, z + 0.23, ash)
  } else {
    panel(f, x - 0.578, y + 2.16, x + 0.578, y + 2.605, z + 0.048, ash)
    arch(f, x, y + 2.605, z, 0.578, glass, [[0.067, 0.08, pale], [0.08, 0.119, ash], [0.105, 0.16, stone]])
    fan(f, x, y + 2.605, z + 0.07, 0.578, pale)
    box(x - 0.72, y + 2.57, z, x + 0.72, y + 2.625, z + 0.182, pale)
  }
}

function wing(f, l, edge, top, x, right) {
  const { box, face } = f
  const masonry = (a, y, b, h) => panel(f, a, y, b, h, front, buff, brickFace)
  masonry(l, -1.32, edge, 0.08)
  masonry(l, 0.08, x - 0.61, 2.22)
  masonry(x + 0.61, 0.08, edge, 2.22)
  box(l, 0.76, front, x - 0.79, 0.9, front + 0.06, stone)
  box(x + 0.79, 0.76, front, edge, 0.9, front + 0.06, stone)
  entry(f, x, 0.08, front)

  // Leave actual openings between piers. The spandrels follow the arch
  // segments down to the spring, not a sheet of brick behind the glass.
  let base = 2.22
  function tier(centers, r, y, spring) {
    const h = spring + r + 0.06
    masonry(l, base, edge, y)
    let a = l
    for (const center of centers) {
      masonry(a, y, center - r, h)
      light(center, r, y, spring)
      a = center + r
    }
    masonry(a, y, edge, h)
    base = h
  }
  tier([x - 0.615, x + 0.615], 0.18, right ? 2.88 : 2.94, 4.51)
  tier([x], 0.463, 6.46, right ? 9.99 : 9.89)
  masonry(l, base, edge, top)

  function light(center, r, y, spring) {
    const high = y > 5
    const stop = right && high ? 7.38 : y, back = front - 0.15
    const l = center - r, u = center + r
    face([[l, y, front], [u, y, front], [u, y, back], [l, y, back]], ash)
    for (const a of [l, u]) {
      face([[a, y, back], [a, spring, back], [a, spring, front + 0.07], [a, y, front + 0.07]], high ? deep : ochre, 0, a === l ? 0.8 : 0.62)
    }
    panel(f, l, stop, u, spring, back, 0x26252c, 9.375)
    if (stop > y) {
      panel(f, l, y, u, stop, back, 0xac876e)
      for (let j = 1; j < 7; j++) {
        const seam = l + j * r / 3.5
        panel(f, seam, y, seam + 0.017, stop, back + 0.012, ochre)
      }
    }
    // The two low arch feet nearly meet above the intervening pier.
    const spread = high ? 0.245 : 0.2
    arch(f, center, spring, front, r, high ? 0x263341 : glass,
      [[0.061, 0.07, deep], [0.081, 0.1, ochre], [spread, 0.119, buff, true], [0.061, 0.155, stone]], 16, back - front)
    for (const s of [-1, 1]) {
      const a = center + s * (r + 0.073), b = center + s * (r + 0.175 + spread)
      box(a - 0.071, y, front, a + 0.071, spring, front + 0.086, high ? ochre : buff)
      box(b - 0.054, spring - 0.056, front, b + 0.054, spring + 0.02, front + 0.172, stone)
    }
    box(center - r - 0.237, y - 0.092, front, center + r + 0.237, y, front + 0.176, stone)
    if (high) {
      // A pale semicircle sits inside the dark border of the fanlight.
      const pt = i => [center + 0.302 * Math.cos(i * Math.PI / 12), spring + 0.302 * Math.sin(i * Math.PI / 12), back + 0.015]
      for (let i = 0; i < 12; i++) face([[center, spring, back + 0.015], pt(i), pt(i + 1)], right ? ash : 0x82686b)
      fan(f, center, spring, back + 0.033, 0.302, right ? slate : ash)
      for (const h of [7.39, 7.96, 8.8, 9.26, spring - 0.05]) box(l, h, back, u, h + 0.049, back + 0.047, bronze)
    }
  }
}

function hall(f) {
  const { box } = f
  for (const x of [3.69, 5.36]) entry(f, x, 2.71, recess)
  for (const y of [6.32, 7.79, 8.24]) box(2.71, y, recess, 6.34, y + 0.105, recess + 0.149, stone)
  for (let i = 0; i < 6; i++) {
    const x = 3.26 + 0.509 * i
    panel(f, x - 0.187, 6.43, x + 0.187, 7.16, recess + 0.017, 0xb29b7c)
    arch(f, x, 7.16, recess, 0.187, 0xb29b7c, [[0.065, 0.12, stone]], 10)
    if (!i) box(x - 0.318, 6.43, recess, x - 0.195, 7.16, recess + 0.131, stone)
    box(x + 0.195, 6.43, recess, x + 0.318, 7.16, recess + 0.131, stone)
  }
  const x = 4.525, r = 1.297, y = 10.002
  arch(f, x, y, recess, r, amber, [[0.06, 0.065, bronze], [0.102, 0.1, deep], [0.197, 0.14, buff, true], [0.04, 0.148, ochre]], 26)
  for (let i = 0; i < 3; i++) {
    const l = x - r + i * 2 * r / 3
    panel(f, l, 8.34, l + 2 * r / 3, y, recess + 0.03, i ? amber : glass, 9.375)
    panel(f, l, 8.34, l + 2 * r / 3, 8.72, recess + 0.049, i ? bronze : 0x4c3b58)
  }
  for (const s of [-1, 1]) {
    const m = x + s * r / 3, a = x + s * (r + 0.094)
    box(m - 0.021, 8.34, recess, m + 0.021, 11.24, recess + 0.085, bronze)
    box(a - 0.092, 8.34, recess, a + 0.092, y, recess + 0.103, deep)
  }
  for (const h of [8.7, 9.21, 10]) box(x - r, h, recess, x + r, h + 0.044, recess + 0.085, bronze)
}

function stair({ box, face }) {
  const tread = 3.8 / 14, rise = 2.71 / 14
  box(2.73, -1.3, recess, 6.32, 2.71, -2.06, ash)
  for (let i = 0; i < 14; i++) {
    const z = 1.74 - i * tread, h = (i + 1) * rise
    box(2.73, i ? h - 2 * rise : -1.3, z - tread, 6.32, h - 0.042, z, 0xb69a8c)
    box(2.73, h - 0.042, z - tread, 6.32, h, z + 0.018, 0xd1b4a7)
  }
  for (const x of [2.815, 4.525, 6.235]) {
    const height = z => 2.14 - z * rise / tread
    const pt = (t, y, z) => [x + t, height(z) + y, z]
    const rail = offset => {
      for (const a of [-0.021, 0.021]) {
        face([pt(a, offset, 1.59), pt(a, offset, -1.91), pt(a, offset + 0.039, -1.91), pt(a, offset + 0.039, 1.59)], iron)
      }
      face([pt(-0.021, offset + 0.039, 1.59), pt(-0.021, offset + 0.039, -1.91), pt(0.021, offset + 0.039, -1.91), pt(0.021, offset + 0.039, 1.59)], iron)
    }
    rail(0)
    rail(-0.34)
    for (const z of [-1.91, -0.45, 1.59]) box(x - 0.023, height(z) - 0.966, z - 0.023, x + 0.023, height(z) + 0.04, z + 0.023, iron)
  }
  box(2.798, 2.9, -1.16, 2.835, 3.09, -1.12, iron)
  for (const s of [-1, 1]) {
    const p = (i, r) => [2.816 + r * Math.sin(i * 2 * Math.PI / 3), 3.26 + s * r * Math.cos(i * 2 * Math.PI / 3), -1.14]
    for (let i = 0; i < 3; i++) face([p(i, 0.302), p(i + 1, 0.302), p(i + 1, 0.235), p(i, 0.235)], iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[5], -0.73)
  shell(f)
  crown(f, 0, 2.71, front, 12, 0.59, 11.66, 11.55)
  crown(f, 6.34, f.length, front, 12.06, 0.62, 11.745, 11.68)
  crown(f, 2.71, 6.34, recess, 12.63, 0.98, 12.46, 12.53)
  hall(f)
  stair(f)
}
