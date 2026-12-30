import { rowFrame } from '../../row-frame.js'

// New Lots Community Church. The photographed long side faces the cemetery.
const boards = 0xebece9, trim = 0xfffdf4, edge = 0xccd1d2, seam = 0xbcbfc3
const roof = 0x424755, sash = 0xe7e3d8, pane = 0x576369, dark = 0x323741
const towerX = 6.55, towerZ = -1.9

function siding({ face, box, length }, shade) {
  const strip = (a, b, z, color) => face([[0, a, z], [length, a, z], [length, b, z], [0, b, z]], color, 0, shade)
  strip(-1.24, 0.31, 0, 0x8e8981)
  strip(0.31, 8.04, 0, boards)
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

// Two curved arcs with a small Y-tracery below their meeting point.
function lancet({ face, box }, x, sill, top, r, entry = false) {
  const spring = top - r * 1.34
  const panel = (l, y, b, h, z, tint, kind = 0) => face([[l, y, z], [b, y, z], [b, h, z], [l, h, z]], tint, kind)
  panel(x-r, sill, x+r, spring, 0.04, entry ? edge : pane, entry ? 0 : 9.375)
  box(x-r-0.132, sill-0.082, 0, x+r+0.132, sill, 0.168, sash)
  for (const s of [-1, 1]) {
    const post = x + (r+0.043)*s
    box(post-0.045, sill, 0, post+0.045, spring, 0.11, trim)
    const arc = (i, extra, z) => {
      const t = i/9
      return [x+s*(r+extra)*(1-t*t), spring+(top-spring+extra)*t*(1.35-0.35*t), z]
    }
    for (let i = 0; i < 9; i++) {
      face([[x, spring, 0.04], arc(i, 0, 0.04), arc(i+1, 0, 0.04)], pane, 9.375)
      face([arc(i, 0, 0.11), arc(i+1, 0, 0.11), arc(i+1, 0.091, 0.11), arc(i, 0.091, 0.11)], trim)
      face([arc(i, 0, 0.04), arc(i+1, 0, 0.04), arc(i+1, 0, 0.11), arc(i, 0, 0.11)], edge)
    }
    const trace = (i, offset) => [x + s*r*0.56*(i/6)**2+offset, spring+(top-spring)*i/9, 0.085]
    for (let i = 0; i < 6; i++) face([trace(i, -0.024), trace(i, 0.024), trace(i+1, 0.024), trace(i+1, -0.024)], trim)
  }
  if (entry) {
    for (const s of [-1, 1]) {
      const m = x+s*r/2
      box(m-r/2+0.018, sill, 0.045, m+r/2-0.018, spring, 0.064, boards)
    }
    box(x-r, spring-0.07, 0.04, x+r, spring, 0.115, trim)
  } else {
    box(x-0.024, sill, 0.04, x+0.024, spring+0.03, 0.087, sash)
    for (const t of [0.19, 0.63]) {
      const y = sill + t*(spring-sill)
      panel(x-r, y, x+r, y+0.035, 0.06, 0x959894)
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
    rect(-0.51, 13.85, 0.51, 14.61, 1.565, edge)
    rect(-0.47, 13.89, 0.47, 14.56, 1.576, boards)
    rect(-0.65, 14.67, 0.65, 14.78, 1.58, trim)
    rect(-0.65, 19.17, 0.65, 19.24, 1.58, edge)
    const radius = y => 0.454 * (1 - Math.max(0, (y-16.75)/0.81)**2)
    for (let j=0; j<23; j++) {
      const y = 14.85+j*0.123, h = Math.min(17.56, y+0.123)
      const a = radius(y), b = j === 22 ? 0 : radius(h)
      if (b) face([point(-a, y, 1.56), point(a, y, 1.56), point(b, h, 1.56), point(-b, h, 1.56)], dark)
      else face([point(-a, y, 1.56), point(a, y, 1.56), point(0, h, 1.56)], dark)
      if (b) rect(-b, h-0.045, b, h, 1.59, edge)
      for (const s of [-1, 1]) {
        const step = 0.084
        face([point(s*a, y, 1.587), point(s*b, h, 1.587), point(s*(b+step), h, 1.587), point(s*(a+0.084), y, 1.587)], trim, 0, light)
      }
    }
  }
  base(0.045, 22.25, 22.78, dark)
  box(towerX-0.16, 22.51, towerZ-0.04, towerX+0.16, 22.59, towerZ+0.04, dark)
}

export function draw(batch, { ring }) {
  const walls = ring.map((a, i) => rowFrame(batch, a, ring[(i+1)%4], -0.73))
  const [front, , , side] = walls
  for (const [i, f] of walls.entries()) siding(f, [1, 0.87, 0.82, 0.87][i])
  nave(front)
  for (const x of [2.94, 6.9, 10.91, 14.96]) lancet(side, x, 2.015, 6.52, 0.658)
  for (const x of [2.4, 6.55, 10.4]) {
    lancet(front, x, 4.29, 6.61, 0.57)
    lancet(front, x, 0.32, 3.78, 0.8, x===6.55)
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
