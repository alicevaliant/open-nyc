import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

const brick = 0x954d41, red = 0x863f36, stone = 0xd6c7b1, pale = 0xeee1ce, shade = 0xa1907f
const glass = 0x39404b, sash = 0x30292a, bronze = 0x8d6647, roof = 0x827975

const bays = [8.69, 12.21, 15.7]
const niches = [3.04, 21.35]

function massing(f) {
  const { box, face, length } = f
  // Across the auditorium the roof is nearly level; along the depth
  // there is a long table between two steep slopes.
  const section = [[-3.85, 15.2], [-5.42, 15.2], [-10.78, 18.9], [-20.52, 18.9],
    [-26.98, 14.51], [-26.98, 6.6], [-30, 6.6]]
  for (let i = 1; i < section.length; i++) {
    const [z, y] = section[i - 1], [v, h] = section[i]
    face([[0, y, z], [26.28, y, z], [26.28, h, v], [0, h, v]], roof, 5)
    if (z !== v) for (const x of [0, 26.28])
      face([[x, -0.3, z], [x, -0.3, v], [x, h, v], [x, y, z]], red)
  }
  box(0, -0.3, -30.02, 35.96, 6.58, -29.98, red)
  box(26.28, -0.3, -29.98, 35.96, 6.6, -25.63, red)
  box(26.28, -0.3, -25.7, length, 22.32, -3.89, red)
  box(29.55, 22.32, -18.55, 33.9, 25.85, -11.34, roof)
  archedWall(f, 0, 18.35, 16.24, -3.9, [niches[0], ...bays])
  box(0, 16.24, -0.38, 6.11, 17.17, 0, brick)
  box(6.11, 16.24, -0.38, 18.35, 17.54, 0, brick)
  for (const z of [0, -0.38]) face([[7.56, 17.54, z], [16.86, 17.54, z], [12.21, 19.21, z]], brick)
  for (const x of [7.56, 16.86]) face([[x, 17.54, 0], [12.21, 19.21, 0],
    [12.21, 19.21, -0.38], [x, 17.54, -0.38]], roof)
  archedWall(f, 18.35, length, 19.02, -3.91, [niches[1]])
  box(18.35, 19.02, -0.35, length, 19.87, 0, brick)
  box(23.48, 19.02, -3.3, 27.18, 23.2, 0.04, brick)
}

function light(f, x, b, w, h, trim = true) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l, b, r, h, 0.044, sash)
  panel(f, l + 0.06, b + 0.06, r - 0.06, h - 0.06, 0.057, glass, 9.375)
  const mid = (b + h) / 2
  panel(f, l, mid - 0.04, r, mid + 0.04, 0.08, sash)
  f.box(l - 0.1, b - 0.095, 0, r + 0.1, b, 0.2, pale)
  if (trim) {
    f.box(l - 0.12, h, 0, r + 0.12, h + 0.2, 0.17, stone)
    for (const a of [l - 0.075, r]) f.box(a, b, 0, a + 0.075, h, 0.13, stone)
  }
}

// The spring lines, radii and axes are unchanged. Relief is an estimate:
// leave a deep pocket for each urn and a shallower rebate for the glass.
function archedWall(f, left, right, top, back, axes) {
  rectReveal(f, left, -0.3, right, top, { to: back, color: brick, light: [0.56, 0.83, 1.06, 0.74] })
  panel(f, left, -0.3, right, top, back, brick, 0, 0.82)
  panel(f, left, 10, right, top, 0, brick)
  let edge = left
  for (const x of axes) {
    const niche = niches.includes(x)
    const [b, spring, r, depth] = niche ? [6.38, 8.76, 0.59, -0.31] : [5, 8.83, 0.91, -0.18]
    panel(f, edge, -0.3, x - r, 10, 0, brick)
    panel(f, x - r, -0.3, x + r, b, 0, brick)
    round(f, x, b, spring, r, depth, niche)
    edge = x + r
  }
  panel(f, edge, -0.3, right, 10, 0, brick)
}

function round(f, x, b, y, r, depth, niche = false) {
  const { face, box } = f
  const l = x - r, u = x + r, trim = niche ? pale : red
  panel(f, l, b, u, y, depth, niche ? 0x987e65 : glass, niche ? 0 : 9.375)
  if (depth < 0) face([[l, b, 0], [u, b, 0], [u, b, depth], [l, b, depth]], shade)
  for (const a of [l - 0.035, u - 0.035]) {
    box(a, b, Math.min(0, depth), a + 0.07, y, 0.152, niche ? pale : sash)
    box(a - 0.15, y - 0.1, 0, a + 0.22, y + 0.07, 0.19, pale)
  }
  archHead(f, { x, spring: y, radius: r, segments: 16 }, head => {
    if (depth < 0) head.spandrel(10, brick)
    head.fan(depth, niche ? shade : glass, niche ? 0 : 9.375)
    head.band(0, depth, 0, 0.13, niche ? shade : 0x5d302b)
    head.band(0, 0.13, 0.13, 0.13, trim)
    head.band(0.13, 0.13, 0.13, 0, trim)
  })
  const spoke = i => [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16), depth + 0.033]
  for (let i = 0; i < 16; i += niche ? 1 : 4)
    face([[x, y, depth + 0.033], spoke(i), spoke(i + 0.26)], niche ? stone : sash)
  const key = [[x - 0.076, y + r - 0.06], [x + 0.076, y + r - 0.06],
    [x + 0.125, y + r + 0.32], [x - 0.125, y + r + 0.32]]
  face(key.map(p => [...p, 0.18]), pale)
  for (let i = 0; i < 4; i++) {
    const a = key[i], b = key[(i + 1) % 4]
    face([[...a, 0.18], [...b, 0.18], [...b, 0], [...a, 0]], stone, 0, i === 0 ? 0.6 : 0.88)
  }
  if (niche) return
  for (let i = 1; i < 4; i++) {
    const a = l + i * r / 2
    box(a - 0.033, b, depth, a + 0.033, y, depth + 0.053, sash)
  }
  for (let v = y; v > b; v -= 0.465) box(l, v - 0.038, depth + 0.01, u, v + 0.038, depth + 0.059, sash)
}

function balcony(f, x, y, r) {
  const { box, face } = f
  const rail = (i, h) => [x + i * r / 6, y + h, 0.45 - 0.008 * i * i]
  for (let i = -6; i <= 6; i++) {
    const [u, , v] = rail(i, 0)
    panel(f, u - 0.014, y, u + 0.014, y + 0.76, v, sash)
    if (i < 6) for (const h of [0, 0.715]) face([rail(i, h), rail(i + 1, h),
      rail(i + 1, h + 0.045), rail(i, h + 0.045)], sash)
  }
  for (const a of [x - r * 0.64, x, x + r * 0.64]) box(a - 0.034, y - 0.16, 0, a + 0.034, y, 0.43, sash)
}

function pediment(f, x, y, r, rise) {
  const { face, box } = f
  box(x - r, y - 0.17, 0, x + r, y, 0.36, pale)
  face([[x - r, y, 0.15], [x, y + rise, 0.15], [x + r, y, 0.15]], stone)
  for (const sign of [-1, 1]) {
    const a = x + sign * r
    for (const [h, d, color] of [[0, 0.25, shade], [0.09, 0.36, pale]]) {
      face([[a, y + h, d], [x, y + h + rise, d], [x, y + h + rise + 0.09, d], [a, y + h + 0.09, d]], color)
      face([[a, y + h, 0], [x, y + h + rise, 0], [x, y + h + rise, d], [a, y + h, d]], shade)
    }
  }
  if (r > 1) for (let i = -8; i <= 8; i++) {
    const a = x + i * r / 10, b = y + rise * (1 - Math.abs(i) / 10)
    box(a - 0.058, b - 0.13, 0.15, a + 0.058, b, 0.27, pale)
  }
}

function frontispiece(f, x) {
  const { box, face } = f
  for (const side of [-1, 1]) {
    const a = x + side * 2.53
    // Replace the five painted stripes with cut channels between stone fillets.
    rectReveal(f, a - 0.36, 5.58, a + 0.36, 13.09, { to: 0.15, color: stone, light: 0.78 })
    panel(f, a - 0.36, 5.58, a + 0.36, 5.97, 0.15, stone)
    panel(f, a - 0.36, 12.39, a + 0.36, 13.09, 0.15, stone)
    let edge = a - 0.36
    for (let i = -2; i <= 2; i++) {
      const l = a + i * 0.12 - 0.024, r = l + 0.048
      panel(f, edge, 5.97, l, 12.39, 0.15, stone)
      rectReveal(f, l, 5.97, r, 12.39, { from: 0.15, to: 0.118, color: stone, light: [1, 0.92, 0.62, 0.65] })
      panel(f, l, 5.97, r, 12.39, 0.118, shade)
      edge = r
    }
    panel(f, edge, 5.97, a + 0.36, 12.39, 0.15, stone)
    for (const h of [5.65, 5.83, 12.41, 12.91]) box(a - 0.4, h, 0, a + 0.4, h + 0.11, 0.22, pale)
    light(f, x + side * 0.61, 11.25, 1, 12.88)
  }
  box(x - 2.91, 13.03, 0, x + 2.91, 14, 0.19, stone)
  box(x - 2.95, 13.09, 0, x + 2.95, 13.26, 0.26, pale)
  box(x - 2.24, 11.14, 0, x + 2.24, 11.23, 0.11, stone)
  pediment(f, x, 14, 3.03, 1.45)
  // Profile of the hanging corbel, fluted cup, foot, vase and finial.
  const profile = [[0.04, 5.84], [0.7, 6.36], [0.7, 6.46], [0.18, 6.46], [0.12, 6.85],
    [0.23, 7.09], [0.24, 7.42], [0.13, 7.59], [0.19, 7.68], [0.04, 7.85]]
  const rim = (i, [r, h]) => [x + r * Math.cos(i * Math.PI / 10), h, 0.21 + r * Math.sin(i * Math.PI / 10)]
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1], b = profile[j]
    // Return the corbel to the wall. Above it the urn turns all the way round.
    if (j <= 3) for (const i of [0, 10]) {
      const p = rim(i, a), q = rim(i, b)
      face([p, q, [q[0], q[1], 0], [p[0], p[1], 0]], stone, 0, 0.8)
    }
    for (let i = 0; i < (j <= 3 ? 10 : 20); i++)
      face([rim(i, a), rim(i + 1, a), rim(i + 1, b), rim(i, b)], i % 2 ? stone : pale, 0, j === 1 ? 0.7 : 0.96)
  }
}

function facade(f) {
  const { box, face, length } = f
  for (const x of niches) frontispiece(f, x)
  for (const x of [6.02, 18.38, 24.26, 26.88, 33.32, 36.9]) {
    const h = x === 6.02 ? 17.14 : 19.8
    box(x - 0.125, 5.44, 0, x + 0.125, h, 0.075, stone)
    for (let y = 5.55; y < h - 0.32; y += 0.72) panel(f, x - 0.215, y, x + 0.215, y + 0.35, 0.092, pale)
  }
  for (const x of bays) {
    light(f, x, 11.22, 1.15, 12.76)
    balcony(f, x, 11.17, 0.77)
    pediment(f, x, 13.18, 0.86, 0.31)
    box(x - 0.1, 13.23, 0.21, x + 0.1, 13.72, 0.41, pale)
    light(f, x, 14.31, 1.18, 15.69)
  }
  box(6.08, 13.97, 0, 18.31, 14.26, 0.11, pale)
  for (const x of [8.69, 15.7]) {
    box(x - 0.54, 16.24, 0, x + 0.54, 16.36, 0.095, stone)
    box(x - 0.12, 16.17, 0, x + 0.12, 16.46, 0.18, pale)
  }
  const at = (i, r) => [12.21 + r * Math.cos(i * Math.PI / 8), 17.69 + r * Math.sin(i * Math.PI / 8), 0.14]
  for (let i = 0; i < 16; i++) {
    face([[12.21, 17.69, 0.14], at(i, 0.39), at(i + 1, 0.39)], shade)
    face([at(i, 0.39), at(i, 0.56), at(i + 1, 0.56), at(i + 1, 0.39)], pale)
  }
  for (const [l, r] of [[0, 6.1], [18.35, length]]) {
    for (const [y, h, d] of [[15.82, 15.94, 0.15], [15.94, 16.15, 0.24], [16.15, 16.28, 0.36], [17.01, 17.16, 0.18]])
      box(l, y, 0, r, h, d, stone)
  }
  for (const [y, h] of [[18.36, 18.55], [18.99, 19.19], [19.8, 19.96]]) box(18.35, y, 0, length, h, 0.23, pale)
  box(24.3, 13.87, 0, length, 13.98, 0.13, pale)
  for (const x of [20.48, 21.73, 25.27, 28.04, 30.09, 32.13, 34.97]) {
    light(f, x, 17, 0.88, 18.32, false)
    for (const h of [16.32, 19.26]) for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.17
      panel(f, u - 0.052, h, u + 0.052, h + 0.39, 0.103, pale)
    }
    if (x < 24) continue
    light(f, x, 14.12, 0.89, 15.53, false)
    light(f, x, 10.97, 0.88, 12.36)
    light(f, x, 8.12, 0.88, 9.53)
    if (x > 27 && x < 33) {
      balcony(f, x, 8.03, 0.62)
      for (const h of [10.03, 12.95]) {
        box(x - 0.44, h, 0, x + 0.44, h + 0.42, 0.1, stone)
        panel(f, x - 0.29, h + 0.08, x + 0.29, h + 0.34, 0.115, shade)
      }
    } else light(f, x, 5.5, 0.88, 6.83)
  }
  round(f, 25.33, 20.01, 20.81, 0.49, 0.086)
  for (const x of [23.59, 24.59, 26.1, 27.08]) box(x - 0.11, 19.96, 0, x + 0.11, 23.12, 0.23, pale)
  for (const y of [21.56, 22.31, 23.08]) box(23.37, y, 0, 27.29, y + 0.16, 0.35, stone)
}

function entry(f) {
  const { box, length } = f
  box(0, -0.25, 0, length, 5.48, 0.021, shade)
  for (let i = 0; i < 11; i++) {
    const y = i * 0.38
    panel(f, 0, y, length, y + 0.353, 0.047, stone)
  }
  box(0, 4.16, 0, length, 4.33, 0.27, pale)
  box(0, 4.41, 0, length, 5.33, 0.089, stone)
  box(0, 5.33, 0, length, 5.53, 0.18, pale)
  for (let x = 0.2; x < length - 0.1; x += 0.22)
    panel(f, x, 4.63, x + 0.053, 5.12, 0.13, shade)
  for (const [l, r, h] of [[0.85, 3.84, 3.14], [22.56, 23.61, 2.39], [26.33, 27.17, 2.36],
    [27.71, 28.54, 2.36], [34.83, 36.32, 2.52]]) {
    panel(f, l, 0, r, h, 0.085, sash)
    for (const a of [l - 0.08, r]) box(a, 0, 0, a + 0.08, h, 0.16, pale)
    box(l - 0.09, h, 0, r + 0.09, h + 0.12, 0.18, pale)
  }
  for (const [left, n] of [[6.22, 6], [12.92, 8]]) {
    const right = left + 0.85 * n
    box(left - 0.11, 0, 0, right + 0.11, 3.23, 0.09, sash)
    for (let i = 0; i < n; i++) {
      const x = left + 0.85 * i
      box(x, 0, 0.09, x + 0.83, 2.39, 0.16, bronze)
      panel(f, x + 0.07, 0.19, x + 0.76, 2.31, 0.197, 0x322d29, 9.25)
      const u = x + (i % 2 ? 0.16 : 0.67)
      box(u, 0.79, 0.171, u + 0.035, 1.24, 0.25, pale)
    }
  }
}

function canopy(f) {
  const { box, face } = f
  // Canopy depth and roof from the scan; blank fascia without show graphics.
  box(4.12, 3.68, 0.05, 20.37, 4.12, 3.98, 0x43383a)
  box(4.1, 4.11, 3.88, 20.39, 5.16, 4.08, 0x554349)
  box(4.09, 5.13, 3.86, 20.4, 5.2, 4.1, bronze)
  for (let i = 0; i < 12; i++) {
    const x = 4.39 + i * 1.31
    panel(f, x, 4.23, x + 1.23, 5.03, 4.09, 0x42363a)
    box(x + 0.51, 3.65, 3.35, x + 0.69, 3.68, 3.53, 0xffdfb2, 9.25)
  }
  for (const x of [4.14, 20.35]) {
    box(x - 0.047, 4.08, 3.93, x + 0.047, 6.18, 4.05, sash)
    face([[x, 4.12, 0.04], [x, 4.12, 3.94], [x, 6.16, 3.94], [x, 5.87, 0.04]], 0x53484a)
    face([[x, 4.13, 0.04], [x + 0.08, 4.13, 0.04], [x + 0.08, 6.16, 3.94], [x, 6.16, 3.94]], sash)
  }
}

export function draw(batch, { ring: [a, b] }) {
  const frame = rowFrame(batch, a, b, -0.68)
  massing(frame)
  facade(frame)
  entry(frame)
  batch.overhang(() => canopy(frame))
}
