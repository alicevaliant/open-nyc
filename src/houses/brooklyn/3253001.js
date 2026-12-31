import { lancetHalf } from '../../kit/lancet.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

// New Lots Community Church. The photographed long side faces the cemetery.
const boards = 0xebece9, trim = 0xfffdf4, edge = 0xccd1d2, seam = 0xbcbfc3
const roof = 0x424755, sash = 0xe7e3d8, pane = 0x576369, dark = 0x323741
const towerX = 6.55, towerZ = -1.9

const sideLights = [2.94, 6.9, 10.91, 14.96]
const sideSill = 2.015, sideTop = 6.52, sideRadius = 0.658

function siding(f, shade, pierced) {
  const { box, length } = f
  function strip(y, h, z, color) {
    let left = 0
    if (pierced && y >= sideSill && h <= sideTop) {
      for (const x of sideLights) {
        panel(f, left, y, x-sideRadius, h, z, color, 0, shade)
        left = x+sideRadius
      }
    }
    panel(f, left, y, length, h, z, color, 0, shade)
  }
  strip(-1.24, 0.31, 0, 0x8e8981)
  if (pierced) {
    strip(0.31, sideSill, 0, boards)
    strip(sideSill, sideTop, 0, boards)
    strip(sideTop, 8.04, 0, boards)
  } else strip(0.31, 8.04, 0, boards)
  for (let y = 0.31; y < 8; y += 0.294) strip(y, y + 0.019, 0.013, seam)
  for (const x of [0, length - 0.13]) box(x, 0.31, 0, x + 0.13, 7.9, 0.044, trim)
  box(-0.04, 7.77, 0, length + 0.04, 7.93, 0.103, edge)
  box(-0.12, 7.93, 0, length + 0.12, 8.04, 0.176, trim)
}

function nave(f) {
  const { face, box } = f
  const peak = [6.5, 12.2], tail = [6.52, 12.28]
  for (const [x, y, z] of [[6.5, 12.2, 0], [6.52, 12.28, -18.215]]) {
    const l = z ? -0.272 : 0
    face([[l, 8.04, z], [l + f.length, 8.04, z], [x, y, z]], boards)
    for (let h = 8.18; h < y - 0.05; h += 0.294) {
      const r = (y - h) * 1.65, t = z ? z - 0.013 : 0.013
      face([[x-r, h, t], [x+r, h, t], [x+r, h+0.019, t], [x-r, h+0.019, t]], seam)
    }
  }
  box(-0.21, 8.04, -0.12, 13.79, 8.17, 0.28, edge)
  box(-0.25, 8.17, -0.1, 13.83, 8.24, 0.315, trim)
  for (const [x, h, xr, hr] of [[-0.34, 8.23, -0.53, 8.19], [13.76, 8.09, 13.56, 8.26]]) {
    const a = [x, h, 0.33], b = [xr, hr, -18.46]
    face([a, b, [tail[0], tail[1], b[2]], [peak[0], peak[1], a[2]]], roof, 5)
    face([a, b, [xr, hr-0.14, b[2]], [x, h-0.14, a[2]]], edge)
    face([[x, h-0.14, a[2]], [xr, hr-0.14, b[2]], [xr+(xr<0?0.48:-0.43), 8.03, b[2]], [x+(x<0?0.42:-0.34), 8.03, a[2]]], trim)
    for (const [e, ridge, t] of [[a, peak, 1], [b, tail, -1]]) {
      const end = (p, y, offset) => [p[0], p[1]-y, e[2]-offset*t]
      for (const [lo, hi, inset, color] of [[0, 0.087, 0, roof], [0.087, 0.225, 0.034, trim], [0.225, 0.31, 0.09, edge]]) {
        face([end(e, lo, inset), end(ridge, lo, inset), end(ridge, hi, inset), end(e, hi, inset)], color)
        face([end(e, hi, inset), end(ridge, hi, inset), end(ridge, hi, 0.34), end(e, hi, 0.34)], edge)
      }
    }
  }
  box(6.05, 11.8, -18.03, 6.66, 12.88, -17.45, edge)
  box(5.98, 12.88, -18.1, 6.73, 12.99, -17.38, boards)
}

// The small pane below the short white rail kicks out on the left light only.
function vent(f, x, sill, r, glass) {
  const left = x-r+0.012, right = x-0.033, foot = sill+0.04, head = 2.82
  panel(f, left, sill, right, head, glass+0.01, dark)
  f.box(left, head, glass, right, head+0.04, 0.014, sash)
  const leaf = { face(points, ...args) {
    f.face(points.map(([u, y, z]) => [u, y, z + 0.29*(head-y)/(head-foot)]), ...args)
  } }
  rectReveal(leaf, left, foot, right, head, { from: -0.04, to: 0.01, color: edge })
  sashFrame(leaf, left, foot, right, head, {
    stiles: [0.04, 0.01, edge], rails: [0.052, 0.01, sash], at: [foot, head-0.052], inset: 0.04,
  })
  rectReveal(leaf, left+0.04, foot+0.052, right-0.04, head-0.052, { from: 0.01, to: -0.02, color: seam })
  panel(leaf, left+0.04, foot+0.052, right-0.04, head-0.052, -0.02, dark, 9.375)
}

// Two curved arcs with a small Y-tracery below their meeting point.
function lancet(f, x, sill, top, r, { entry, recessed } = {}) {
  const { face, box } = f
  const spring = top - r * 1.34, glass = recessed ? -0.065 : 0.04
  const projection = recessed ? 0.065 : 0.11
  const head = { face: (p, c, k) => face(p, c, k, c === boards ? 0.87 : 1) }
  panel(f, x-r, sill, x+r, spring, glass, entry ? edge : pane, entry ? 0 : 9.375)
  box(x-r-0.132, sill-0.082, Math.min(glass, 0), x+r+0.132, sill, 0.168, sash)
  for (const s of [-1, 1]) {
    const jamb = x+s*r, outer = x+s*(r+0.091)
    if (recessed) {
      const post = (u, z) => [[u, sill, z], [u, spring, z]]
      face([...post(jamb, glass), ...post(jamb, projection).reverse()], seam, 0, 0.64)
      face([...post(jamb, projection), ...post(outer, projection).reverse()], trim)
      face([...post(outer, projection), ...post(outer, 0).reverse()], edge)
    } else {
      const post = x + (r+0.043)*s
      box(post-0.045, sill, 0, post+0.045, spring, projection, trim)
    }
    lancetHalf(head, { x, spring, side: s, radius: r, rise: top-spring, segments: 9, bow: 0.35 }, section => {
      section.fan(glass, pane, 9.375)
      section.band(0, projection, 0.091, projection, trim)
      section.band(0, glass, 0, projection, recessed ? seam : edge)
      if (recessed) {
        section.spandrel(top, 0, boards, true)
        section.band(0.091, 0, 0.091, projection, edge)
      }
    })
    const trace = (i, offset) => [x + s*r*0.56*(i/6)**2+offset, spring+(top-spring)*i/8, glass+0.045]
    for (let i = 0; i < 6; i++) face([trace(i, -0.024), trace(i, 0.024), trace(i+1, 0.024), trace(i+1, -0.024)], trim)
  }
  if (entry) {
    for (const s of [-1, 1]) {
      const m = x+s*r/2
      box(m-r/2+0.018, sill, 0.045, m+r/2-0.018, spring, 0.064, boards)
    }
    box(x-r, spring-0.07, 0.04, x+r, spring, 0.115, trim)
  } else {
    box(x-0.024, sill, glass, x+0.024, spring+0.03, glass+0.047, sash)
    if (recessed) {
      box(x-r, 4.34, glass, x+r, 4.39, glass+0.069, roof)
      vent(f, x, sill, r, glass)
      return
    }
    for (const t of [0.19, 0.63]) {
      const y = sill + t*(spring-sill)
      panel(f, x-r, y, x+r, y+0.035, 0.06, 0x959894)
    }
  }
}

function bell({ box, face }) {
  const base = (r, y, h, tint) => box(towerX-r, y, towerZ-r, towerX+r, h, towerZ+r, tint)
  base(2.04, 10.62, 13.24, boards)
  for (let y=11.04; y<13.22; y+=0.295) base(2.051, y, y+0.025, seam)
  base(2.12, 13.24, 13.41, edge)
  base(2.26, 13.41, 13.55, trim)
  base(2.39, 13.55, 13.63, edge)
  base(2.42, 13.63, 13.69, roof)
  const cap = [[19.42, 1.55, trim], [19.62, 1.62, edge], [19.76, 1.76, trim],
    [19.91, 1.87, edge], [19.99, 1.9, roof], [20.17, 1.19, roof], [20.31, 0.97, roof],
    [20.67, 0.82, roof], [21.08, 0.73, roof], [21.54, 0.54, roof], [22.08, 0.12, roof], [22.26, 0.05, edge]]
  for (let i=0; i<8; i++) {
    const t = Math.PI*i/4, light = 0.84+0.15*Math.cos(t-0.4)
    const point = (u, y, r) => [towerX+r*Math.sin(t)+u*Math.cos(t), y, towerZ+r*Math.cos(t)-u*Math.sin(t)]
    const rect = (l, y, r, h, z, tint) => face([point(l, y, z), point(r, y, z), point(r, h, z), point(l, h, z)], tint, 0, light)
    const end = (s, [h, r]) => point(s*r*Math.tan(Math.PI/8), h, r)
    let prev = [13.69, 1.55]
    for (const next of cap) {
      face([end(-1, prev), end(1, prev), end(1, next), end(-1, next)], next[2], 0, light)
      prev = next
    }
    rect(-0.51, 13.85, 0.51, 14.79, 1.565, edge)
    rect(-0.47, 13.89, 0.47, 14.74, 1.576, boards)
    rect(-0.65, 14.86, 0.65, 14.97, 1.58, trim)
    rect(-0.65, 19.17, 0.65, 19.24, 1.58, edge)
    // One dark opening behind the blades. Keep the long straight jambs
    // continuous; only the narrowing head needs stations at each blade.
    const baseY = 15.04, pitch = (17.62-baseY)/22
    const radius = y => 0.389 * (1 - Math.max(0, (y-16.85)/0.77)**2)
    for (let j=0; j<22; j++) {
      const y = baseY+j*pitch, h = y+pitch
      const a = radius(y), b = j === 21 ? 0 : radius(h)
      const lip = y+0.042, w = a+(b-a)*0.042/pitch
      const p = point(-w, lip, 1.68), q = point(w, lip, 1.68)
      face([point(-a, y, 1.68), point(a, y, 1.68), q, p], seam, 0, light*0.88)
      const back = [p, q, point(b, h, 1.56)]
      if (b) back.push(point(-b, h, 1.56))
      face(back, edge, 0, light*0.74)
      if (j < 14) continue
      const start = j === 14 ? baseY : y
      const opening = [point(-a, start, 1.56), point(a, start, 1.56), point(b, h, 1.56)]
      if (b) opening.push(point(-b, h, 1.56))
      face(opening, 0x505660)
      for (const s of [-1, 1]) {
        const rail = (offset, z) => [point(s*(a+offset), start, z),
          b ? point(s*(b+offset), h, z) : point(0, h+offset, z)]
        const strip = (lower, upper, color) => face([...lower, upper[1], upper[0]], color, 0, light)
        strip(rail(0, 1.56), rail(0, 1.7), edge)
        strip(rail(0, 1.7), rail(0.12, 1.7), trim)
        strip(rail(0.12, 1.7), rail(0.12, 1.55), edge)
      }
    }
  }
  base(0.045, 22.25, 22.78, dark)
  box(towerX-0.16, 22.51, towerZ-0.04, towerX+0.16, 22.59, towerZ+0.04, dark)
}

export function draw(batch, { ring }) {
  const walls = ring.map((a, i) => rowFrame(batch, a, ring[(i+1)%4], -0.73))
  const [front, , , side] = walls
  for (const [i, f] of walls.entries()) siding(f, [1, 0.87, 0.82, 0.87][i], f === side)
  nave(front)
  for (const x of sideLights) lancet(side, x, sideSill, sideTop, sideRadius, { recessed: true })
  for (const x of [2.4, 6.55, 10.4]) {
    lancet(front, x, 4.29, 6.61, 0.57)
    lancet(front, x, 0.32, 3.78, 0.8, { entry: x===6.55 })
  }
  const { box } = front
  for (const x of [5.37, 7.73]) {
    box(x-0.26, 4.29, 0.02, x+0.26, 5.25, 0.079, pane, 9.375)
    box(x-0.34, 4.23, 0, x+0.34, 4.31, 0.16, trim)
    box(x-0.12, 3.64, 0.19, x+0.12, 3.87, 0.39, edge)
    box(x-0.155, 3.87, 0, x+0.155, 3.94, 0.42, dark)
  }
  box(5.36, -0.81, 0, 7.78, 0.3, 0.76, 0xa7a7a3)
  box(5.29, -0.81, 0.76, 7.85, 0.15, 1.06, 0x989793)
  bell(front)
}
