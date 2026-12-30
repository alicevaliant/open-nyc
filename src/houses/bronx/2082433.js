import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { cappedSteps } from '../../kit/entrances.js'

const white = 0xe2e2d8, trim = 0xf7f4e6, seam = 0xb5b7b2, shadow = 0x787972
const glass = 0x344156, iron = 0x2d3035, slate = 0x59575a, patina = 0x7b9992

// The heads here are straight-sided, including the two leaves of the entry.
function light(f, x, y, w, top, rise, entry = false) {
  const h = top - rise
  for (const [extra, z, color] of [[.115, .024, seam], [.092, .057, trim], [.035, .072, entry ? 0xb98751 : shadow], [0, .084, entry ? 0x902d2a : glass]]) {
    const a = x - w - extra, b = x + w + extra, k = h + extra * .42
    panel(f, a, y - extra, b, k, z, color, color === glass ? 9.375 : 0)
    f.face([[a, k, z], [b, k, z], [x, top + extra * 1.4, z]], color, color === glass ? 9.375 : 0)
  }
  if (entry) {
    panel(f, x - .012, y, x + .012, top - .02, .09, iron)
    for (const s of [-1, 1]) {
      const c = x + s * w / 2
      f.face([[c - .13, 2.32, .10], [c, 2.50, .10], [c + .13, 2.32, .10], [c, 2.14, .10]], iron)
      f.box(x + s * .08 - .018, 1.39, .10, x + s * .08 + .018, 1.62, .17, iron)
    }
    return
  }
  f.box(x - w - .12, y - .105, .02, x + w + .12, y, .135, trim)
  if (w > .34) {
    const step = w / 2
    for (let j = 0; j < 4; j++) {
      const a = x - w + j * step, b = a + step
      for (let k = y; k + .27 < h; k += .27) {
        const line = (u, v) => f.face([[a, u, .09], [b, v, .09], [b, v + .02, .09], [a, u + .02, .09]], seam)
        line(k, k + .25)
        line(k + .25, k)
      }
    }
    panel(f, x - .018, y, x + .018, top - .06, .098, shadow)
    panel(f, x - w, (h + y) / 2, x + w, (h + y) / 2 + .04, .098, shadow)
  }
}

function siding(f, left, right, bottom, top) {
  panel(f, left, bottom, right, top, 0, white)
  for (let y = .64; y < top - .02; y += .195)
    if (y > bottom) panel(f, left, y, right, y + .019, .014, seam)
  for (const x of [left, right - .125]) panel(f, x, bottom, x + .125, top, .018, trim)
}

// Square stages under an eight-sided shingled spire.
function steeple(f, side) {
  const { face, box } = f
  for (const [w, low, high] of [[1.21, -.42, 3.8], [1.09, 3.8, 6.72], [1.02, 6.72, 9.38], [.91, 9.38, 12.87]]) {
    box(-w - .07, high - .19, -w - .07, w + .07, high, w + .07, trim)
    box(-w - .085, high - .215, -w - .085, w + .085, high - .19, w + .085, seam)
    for (let i = 0; i < 4; i++) {
      const wall = side(i, w)
      siding(wall, -w, w, low, high)
      if (i < 2 && low === 3.8) light(wall, 0, 4.91, .16, 5.93, .23)
      if (i < 2 && low === 6.72) light(wall, 0, 7.35, .17, 8.79, .26)
      if (i === 0 && low < 0) light(wall, 0, .63, .71, 3.54, .79, true)
      if (low === 9.38) for (const x of [-.8, 0, .8])
        wall.box(x - .055, 12.45, 0, x + .055, 12.76, .31, white)
    }
  }
  // Struts splay below the first belt, beside the recessed red door.
  for (const s of [-1, 1]) {
    const a = s * 1.14, b = s * 1.63
    box(b - .09, -.42, -.52, b + .09, 2.21, 1.24, trim)
    panel(f, Math.min(a,b), -.42, Math.max(a,b), 2.21, 1.23, white)
    face([[b, 2.21, 1.23], [a, 2.21, 1.23], [a, 3.75, 1.23]], white)
    face([[b, 2.21, -.52], [a, 3.75, -.52], [a, 3.75, 1.24], [b, 2.21, 1.24]], slate)
    face([[b - .08, 2.21, 1.26], [b + .08, 2.21, 1.26], [a + .08, 3.77, 1.26], [a - .08, 3.77, 1.26]], trim)
  }
  box(-1.21, -.42, 1.21, 1.21, .63, 1.65, seam)
  cappedSteps(f, { start: 1.65, height: .63, risers: 4, run: .29, bottom: -.42,
    thickness: .04, nosing: .035, body: [-.9, .9, shadow], tread: [-.94, .94, seam] })
  box(-1.35, 12.69, -1.35, 1.35, 12.88, 1.35, trim)
  box(-1.38, 12.88, -1.38, 1.38, 12.96, 1.38, shadow)
  function point(i, k, add = 0) {
    const a = i * Math.PI / 4, r = 1.16 - k * 1.09 + add
    return [Math.sin(a) * r, 12.96 + 4.34 * k, Math.cos(a) * r]
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 22; j++) {
      const a = j / 22, b = (j + 1) / 22
      face([point(i, a), point(i+1, a), point(i+1, b), point(i, b)], j % 2 ? 0x434851 : 0x484c54, 0, .75 + .09 * (i % 4))
    }
    for (const s of [-1, 1]) face([point(i, 0, .025), point(i + .055*s, 0, .02), point(i + .055*s, 1, .02), point(i, 1, .025)], patina)
  }
  box(-.025, 17.29, -.025, .025, 18.15, .025, iron)
  box(-.50, 17.87, -.024, .47, 17.92, .024, iron)
  face([[.42, 17.79, 0], [.64, 17.90, 0], [.42, 18, 0]], iron)
}

export function draw(batch, { ring }) {
  const frames = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % 4], -.68))
  const [front, west] = frames, { face } = front
  for (const [i, wall] of frames.entries()) {
    const w = wall.length
    siding(wall, 0, w, -.42, 4.16)
    wall.box(0, .38, 0, w, .52, .06, seam)
    if (i % 2) {
      wall.face([[0, 4.16, 0], [w, 4.16, 0], [w/2, 9.98, 0]], white)
      const at = (x) => [x, 4.16, .04]
      for (const x of [0, w]) wall.face([at(x), at(x ? w-.18 : .18), [w/2, 9.71, .04], [w/2, 9.98, .04]], trim)
    } else wall.box(0, 4.03, 0, w, 4.16, .15, trim)
  }
  for (const dx of [-1.68, 0, 1.68]) light(west, west.length/2 + dx, 2.34, .255, 4.35, .39)
  panel(west, 2, 2.2, 6.35, 2.32, .12, trim)
  light(west, west.length/2, 5.43, .93, 7.63, .94)
  light(front, 17.53, 1.89, .405, 3.67, .4)
  // Join the gable midpoints, preserving both non-square ends.
  for (const [ax, az, bx, bz] of [[0, 0, front.length, 0], [-.07463, -8.45484, 19.57514, -8.33756]]) {
    const p = (x, z, t) => [x, 4.16 + 5.82*t, z]
    const a = t => p(ax + t*(-.037315-ax), az + t*(-4.22742-az), t)
    const b = t => p(bx + t*(19.39389-bx), bz + t*(-4.16878-bz), t)
    for (let i = 0; i < 36; i++) {
      const l = i / 36, h = (i + 1) / 36
      face([a(l), b(l), b(h), a(h)], i % 2 ? slate : 0x605d5e)
    }
  }
  front.box(18.92, 9.94, -4.20, 19, 10.86, -4.12, iron)
  front.box(18.7, 10.55, -4.2, 19.22, 10.63, -4.12, iron)
  const [dx, dz] = ring[0].map((a, i) => (ring[1][i]-a) / front.length)
  function side(i, offset) {
    const a = i*Math.PI/2, u = Math.cos(a), v = Math.sin(a)
    const x = 14.35 + offset*v, z = .65 + offset*u
    const start = [ring[0][0]+dx*x-dz*z, ring[0][1]+dz*x+dx*z]
    return rowFrame(batch, start, [start[0]+u*dx+v*dz, start[1]+u*dz-v*dx], -.68)
  }
  steeple(side(0, 0), side)
}
