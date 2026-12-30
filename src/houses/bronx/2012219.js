import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'

const brick = 0xa26650, fired = 0x8b5443, ochre = 0xb57857, shadow = 0x473a35
const limestone = 0xd4c8ae, sill = 0xbba890, glass = 0x323d43, joint = 0x65544b

// Local z projects out of the wall. Openings have an inner soffit and
// a separate raised archivolt; the dark centres are not through-holes.
function arc({ face }, x, y, r, w, z, color, kind = 0) {
  const at = (i, a, t) => [x + a * Math.cos(i * Math.PI / 12), y + a * Math.sin(i * Math.PI / 12), t]
  for (let i = 0; i < 12; i++) {
    const a = at(i, r, z), b = at(i + 1, r, z)
    if (!w) face([a, b, [x, y, z]], color, kind)
    else {
      face([a, at(i, r + w, z), at(i + 1, r + w, z), b], color, 0, i % 2 ? 1 : 0.93)
      face([a, b, at(i + 1, r, 0.01), at(i, r, 0.01)], color, 0, 0.6)
    }
  }
}

function arch(f, x, y, r, h, w, z, color, fill = glass) {
  panel(f, x - r, y, x + r, h, 0.024, fill, fill === glass ? 9.375 : 0)
  arc(f, x, h, r, 0, 0.024, fill, fill === glass ? 9.375 : 0)
  arc(f, x, h, r, w, z, color)
  for (const dir of [-1, 1]) {
    const a = x + dir * (r + w / 2)
    f.box(a - w / 2, y, 0.009, a + w / 2, h, z, color)
    f.box(a - w * .77, h - .09, z - .04, a + w * .77, h, z + .056, limestone)
  }
}

function oculusMoulding(f, x, y, r, z, color, width) {
  roundel(f, { x, y, segments: 24 }, ({ radial, band }, i) => {
    radial(r, z, r + width, z, color, 0, i % 2 ? 1 : .93)
    band(r, z, r, .01, color, 0, .6)
  })
}

function oculus(f, x, y, r, z) {
  roundel(f, { x, y, segments: 24 }, ({ fan }) => fan(r, .04, glass, 9.375))
  oculusMoulding(f, x, y, r, z, sill, .11)
  panel(f, x - .034, y - r, x + .034, y + r, z - .02, joint)
  panel(f, x - r, y - .034, x + r, y + .034, z - .02, joint)
}

function portals(f) {
  const { box, face } = f
  for (const x of [7.31, 10.61, 13.91]) {
    arch(f, x, .74, 1.19, 4.435, .24, .37, limestone, 0x342e2d)
    arc(f, x, 4.435, 1.43, .115, .28, sill)
    for (const sign of [-1, 1]) {
      const a = x + sign * .47
      box(a - .459, .74, .025, a + .459, 3.08, .083, 0xb57a31)
      for (const y of [.89, 1.89]) {
        panel(f, a - .34, y, a + .34, y + .9, .092, 0x915427)
        panel(f, a - .302, y + .035, a + .302, y + .86, .1, 0xac6a29)
      }
      box(a - sign * .34 - .022, 1.62, .09, a - sign * .34 + .022, 1.95, .16, joint)
      panel(f, a - .43, 3.14, a + .43, 4.18, .044, glass, 9.375)
    }
    box(x - 1.17, 4.23, .04, x + 1.17, 4.395, .28, joint)
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * i / 6, point = (r, b) => [x + r * Math.cos(b), 4.435 + r * Math.sin(b), .29]
      face([point(1.44, a - .017), point(1.54, a - .017), point(1.54, a + .017), point(1.44, a + .017)], joint)
    }
  }
  for (const x of [5.66, 8.96, 12.26, 15.56]) trimBands(f, x, x, [
    [.7, 4.45, .17, 0, .48, sill],
    [.71, 1.15, .28, .02, .54, limestone],
    [4.26, 4.48, .35, .04, .59, limestone],
  ])
  box(5.4, 6, 0, 15.8, 6.19, .21, limestone)
  box(5.37, 6.62, 0, 15.85, 6.75, .24, sill)
  box(5.36, 6.74, 0, 15.86, 6.92, .46, shadow)
  for (let i = -2; i <= 2; i++) {
    const x = 10.61 + 1.77 * i
    arch(f, x, 6.95, .648, 8.74, .119, .18, limestone)
    arc(f, x, 8.74, .77, .123, .128, ochre)
    for (const y of [7.29, 8.17, 8.72]) panel(f, x - .63, y, x + .63, y + .043, .087, sill)
  }
}

function rose(f) {
  const x = 10.61, y = 12.69
  arch(f, x, 10.54, 1.85, y + .78, .17, .23, limestone, shadow)
  arc(f, x, y + .78, 2.02, .29, .184, ochre)
  arc(f, x, y + .78, 2.31, .067, .14, sill)
  roundel(f, { x, y, segments: 24 }, ({ fan }) => fan(1.66, .054, glass, 9.375))
  for (const r of [.44, 1.59]) oculusMoulding(f, x, y, r, .195, limestone, .111)
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6
    const pt = (r, t) => [x + r * Math.cos(a) + t * Math.sin(a), y + r * Math.sin(a) - t * Math.cos(a), .176]
    f.face([pt(.5, -.047), pt(1.6, -.047), pt(1.6, .047), pt(.5, .047)], limestone)
    f.face([pt(1.24, -.046), pt(1.56, -.19), pt(1.56, .19), pt(1.24, .046)], sill)
  }
}

function towerFace(f) {
  const { box, length } = f, x = length / 2
  box(0, -.58, 0, length, 1.6, .124, sill)
  box(-.04, 1.57, 0, length + .04, 1.76, .21, limestone)
  box(x - .93, 3.7, 0, x + .93, 5.38, .118, limestone)
  for (const dir of [-1, 1]) {
    const c = x + .401 * dir
    panel(f, c - .29, 3.86, c + .29, 5.12, .132, glass, 9.375)
    panel(f, c - .29, 4.44, c + .29, 4.49, .15, joint)
  }
  arch(f, x, 7.1, .58, 8.85, .154, .196, limestone)
  arc(f, x, 8.85, .734, .198, .145, ochre)
  panel(f, x - .58, 7.96, x + .58, 8.03, .058, joint)
  for (const [y, color, w] of [[6.88, shadow, .28], [8.78, sill, .105], [11.32, limestone, .26], [17.79, joint, .27], [22.17, limestone, .235]]) {
    const courses = [[y, y + .145, .045, 0, w, color]]
    if (y !== 8.78) courses.push([y + .145, y + .26, .1, 0, w + .122, color])
    trimBands(f, 0, length, courses)
  }
  arch(f, x, 11.61, 1.034, 15.02, .133, .164, limestone, shadow)
  arc(f, x, 15.02, 1.17, .201, .142, ochre)
  for (const center of [x - .514, x + .514]) {
    panel(f, center - .414, 11.62, center + .414, 14.536, .049, glass, 9.375)
    arc(f, center, 14.536, .414, 0, .05, glass, 9.375)
    arc(f, center, 14.536, .417, .064, .176, limestone)
  }
  box(x - .087, 11.62, .033, x + .087, 14.526, .211, limestone)
  box(x - .177, 14.44, .05, x + .177, 14.593, .25, sill)
  oculus(f, x, 15.37, .373, .138)
  oculus(f, x, 19.44, .525, .112)
  for (const y of [16.87, 21.36]) {
    for (let i = -4; i <= 4; i++) {
      const c = x + i * .4
      panel(f, c - .13, y, c + .13, y + .206, .036, shadow)
      panel(f, c - .088, y - .11, c + .088, y, .034, fired)
    }
    box(x - 1.889, y + .168, 0, x + 1.889, y + .276, .13, ochre)
  }
}

function cross({ box }, x, y, z, h) {
  box(x - .057, y, z - .055, x + .057, y + h, z + .055, joint)
  box(x - .29 * h, y + .63 * h, z - .078, x + .29 * h, y + .63 * h + .106, z + .078, joint)
}

function crown(f, x, right) {
  const { box, face } = f
  const h = right ? 25.62 : 24.43, r = right ? 1.81 : 1.36
  box(x - r * .94, 21.96, -2.88 - r * .94, x + r * .94, h - 1.37, -2.88 + r * .94, fired)
  box(x - r, h - 1.45, -2.88 - r, x + r, h - 1.29, -2.88 + r, shadow)
  const p = (a, b) => [x + a * r, h - 1.29, -2.88 + b * r]
  const corners = [p(-1, 1), p(1, 1), p(1, -1), p(-1, -1)]
  corners.forEach((a, i) => face([a, corners[(i + 1) % 4], [x, h, -2.88]], 0x645c57, 0, [.92, .74, .81, 1][i]))
  cross(f, x, h - .08, -2.88, .91)
}

function aisle(f) {
  const { length, box } = f
  box(0, -.6, 0, length, 1.55, .093, sill)
  box(0, 1.56, 0, length, 1.73, .154, limestone)
  for (const y of [8.85, 10.36]) box(0, y, 0, length, y + .16, .15, fired)
  for (let i = 0; i < 7; i++) {
    const x = 3.06 + i * 5.68
    arch(f, x, 3.01, .899, 6.76, .114, .119, limestone)
    arc(f, x, 6.76, 1.014, .195, .137, ochre)
    box(x - 1.31, 2.9, 0, x + 1.31, 3.055, .248, limestone)
    panel(f, x - .04, 3.06, x + .04, 7.61, .065, joint)
    for (const y of [4.04, 5.12, 6.2, 6.76]) panel(f, x - .89, y, x + .89, y + .06, .072, joint)
    if (i) box(x - 2.99, 1.74, 0, x - 2.68, 10.69, .179, fired)
  }
}

function gable(f) {
  const { face, box } = f
  box(5.25, 10.43, 0, 15.96, 10.69, .27, limestone)
  for (const y of [14.16, 16.43, 17.19, 17.57]) box(5.25, y, 0, 15.96, y + .142, .152, y < 16 ? ochre : sill)
  box(5.2, 17.71, 0, 16.01, 17.92, .314, shadow)
  for (let i = -1; i <= 1; i++) arch(f, 10.61 + i * .928, 18.2, .291, 19.92 - .31 * Math.abs(i), .098, .106, ochre)
  for (const sign of [-1, 1]) {
    const pt = (t, y, z) => [10.61 + sign * t, 22.67 - .76 * t + y, z]
    rakeBands(f, [10.61, 22.67], [10.61 + sign * 5.4, 22.67 - .76 * 5.4], [[0, -.26, .26, limestone]])
    face([pt(0, 0, .26), pt(5.4, 0, .26), pt(5.4, 0, -.92), pt(0, 0, -.92)], joint)
    for (let t = .18; t < 5; t += .423) {
      const x = pt(t, 0, 0)[0], y = pt(t, 0, 0)[1]
      box(x - .107, y - .57, 0, x + .107, y - .236, .198, sill)
    }
  }
  // Close the raised front tympanum above the lower nave roof.
  box(5.46, 17.45, -.91, 15.74, 18.55, -.024, brick)
  face([[5.21, 18.55, -.024], [16.01, 18.55, -.024], [10.61, 22.64, -.024]], brick)
  face([[5.21, 18.55, -.91], [16.01, 18.55, -.91], [10.61, 22.64, -.91]], fired)
  cross(f, 10.61, 22.56, -.46, 1.81)
}

export function draw(batch, spec) {
  const [a, b, c] = spec.ring
  const f = rowFrame(batch, a, b, -.68)
  const { length: width, face, box } = f
  const e = (b[0] - a[0]) / width, g = (b[1] - a[1]) / width
  const local = (x, d) => [a[0] + e * x + g * d, a[1] + g * x - e * d]
  const along = (l, r, d) => rowFrame(batch, local(l, d), local(r, d), -.68)
  const side = rowFrame(batch, b, c, -.68)
  const stone = 0x897972
  // The brick face between towers is set back. Carry the ridge through
  // to the rear, with both aisle roofs several metres lower.
  const profile = (d) => [[0, -.58], [0, 10.81], [5.19, 12.58], [5.19, 17.9],
    [10.55, 21.715], [15.97, 17.86], [15.97, 12.48], [width, 10.75], [width, -.58]]
    .map(([x, y]) => [x - .01837 * d, y, -d])
  const start = 1.06, end = 47.84
  const front = profile(start), back = profile(end)
  for (let i = 0; i < 8; i++) {
    const isWall = [0, 2, 5, 7].includes(i)
    face([front[i], front[i + 1], back[i + 1], back[i]], isWall ? brick : stone, 0, [.8, .97, .88, 1, .86, .78, .88, .95][i])
  }
  for (const p of [front, back]) {
    const base = (i) => [p[i][0], -.58, p[i][2]]
    for (const i of [1, 3, 4, 6]) face([base(i), base(i + 1), p[i + 1], p[i]], brick)
  }
  box(5.58, -.57, -start, 15.62, 9.94, -.78, brick)
  const middle = along(0, width, start)
  portals(along(0, width, .78))
  rose(middle)
  gable(middle)
  for (let i = 0; i < 4; i++) box(5.65, -.58, -start, 15.52, .185 * (i + 1), .82 - i * .347, sill)
  // The outer tower line follows the slight skew of the Belmont wall.
  for (const right of [false, true]) {
    const l = right ? width - 5.52 : 0, r = l + 5.52
    const point = (x, d, y) => [x - .01837 * d, y, -d]
    const ring = (y) => [point(l, 0, y), point(r, 0, y), point(r, 5.8, y), point(l, 5.8, y)]
    const floor = ring(-.6), top = ring(22.01)
    face(top, stone)
    box(l, 21.96, -5.8, r - .095, 22.43, 0, brick)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([floor[i], floor[j], top[j], top[i]], brick, 0, [1, .9, .74, .83][i])
    }
    towerFace(along(l, r, 0))
    crown(f, (l + r) / 2, right)
  }
  towerFace({ ...side, length: 5.8 })
  aisle(rowFrame(batch, local(width - .01837 * 5.81, 5.81), c, -.68))
  // Stepped mass in the extra west leg of the mapped footprint.
  for (const [d, end, top] of [[25.86, 29, 4.95], [29, 31, 2.14], [31, 36.4, 6.79], [36.4, 47.95, 10.89]]) {
    const x = (v) => -5.649 - .0337 * (v - 25.608)
    const loop = (y) => [[x(d), y, -d], [-.01837 * d, y, -d], [-.01837 * end, y, -end], [x(end), y, -end]]
    const floor = loop(-.6), roof = loop(top)
    face(roof, stone)
    for (const i of [0, 2, 3]) {
      const j = (i + 1) % 4
      face([floor[i], floor[j], roof[j], roof[i]], fired)
    }
  }
}
