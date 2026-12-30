import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'

const brick = 0xb66c50, stone = 0x907767, sill = 0xad9481, shade = 0x5c493f
const iron = 0x342f31, glass = 0x526169, slate = 0x484745
const grade = -0.68, start = 7.75

export function draw(m, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(m, a, b, grade), unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [dx * u + dz * v, dz * u - dx * v]
  })
  const { face, box, length } = f
  function shell(indices, [height, fall], first) {
    const rim = roofCap(f, indices.map(i => plan[i]), (_, z) => height + fall * z, slate)
    for (let i = first; i < rim.length; i++) {
      const p = rim[i], q = rim[(i + 1) % rim.length]
      const base = indices[i] === 3 && indices[i + 1] === 8
        ? z => fit.rear[0] + fit.rear[1] * z : () => -0.45
      face([[p[0], base(p[2]), p[2]], [q[0], base(q[2]), q[2]], q, p], stone)
    }
  }
  shell([0,1,2,3,8,9], fit.main, 1)
  shell([8,3,4,5,6,7], fit.rear, 1)
  box(4, 17.45, -9.5, 6, 21.09, -7.5, stone)
  box(6.4, 17.45, -9.3, 9, 20.355, -7.7, shade)
  box(0, fit.main[0], -0.28, length, 18.81, 0, slate)

  // The other two thirds fall outside the photograph. Use the city's
  // procedural window treatment, not reflected copies of the west bay.
  const h = fit.main[0], { code, left, bays } = wallPlan(start, h + grade, 1, 0, 5)
  const wall = (x, y, t) => m.vertex(a[0] * unit + u * x, grade + y,
    a[1] * unit + v * x, brick, 0.9, code, t)
  m.quad(wall(start, -0.45, left), wall(0, -0.45, left + bays),
    wall(0, h, left + bays), wall(start, h, left))
  panel(f, start, -0.45, length, 6.32, 0, stone)
  panel(f, start, 6.32, length, h, 0, brick)
  corniceBands(f, start, length, 2.16, [[2.25, 0, 0.16, shade], [2.37, 0, 0.21, sill]])
  for (const y of [2.9, 6.26, 6.47, 10.45, 13.28, 13.56])
    box(start, y, 0, length, y + 0.11, 0.14, stone)
  for (const y of [6.55, 7.58, 8.61, 9.64])
    box(start, y, 0, length, y + 0.13, 0.045, sill)

  for (const [l, y, r, top] of fit.pairs[0]) {
    sash(f, l, 0.19, r, 1.94, 2)
    sash(f, l, y, r, top, 3)
    archHead(f, { x:(l + r) / 2, spring:top, radius:(r - l) / 2, rise:0.12, segments:12 }, s => {
      s.fan(0.04, glass, 9.375)
      s.band(0, 0.08, 0.06, 0.08, iron)
      s.band(0.06, 0.08, 0.16, 0.17, sill)
    })
    box((l + r) / 2 - 0.09, top + 0.15, 0, (l + r) / 2 + 0.09, top + 0.34, 0.2, stone)
    box(l, 4.77, 0.08, r, 4.88, 0.14, shade)
    for (const z of [3.01, 3.87, 4.12]) box(l - 0.05, z, 0.2, r + 0.05, z + 0.035, 0.25, iron)
    for (let i = 0; i <= 8; i++) {
      const x = l + (r - l) * i / 8
      box(x - 0.013, 3, 0.21, x + 0.013, 4.22, 0.24, iron)
    }
  }
  oriel(f)
  for (const [l,y,r,t] of fit.pairs[1]) sash(f,l,y,r,t,2)
  corniceBands(f, start, length, 13.59, [
    [13.78, 0, 0.26, stone], [13.88, 0, 0.32, iron], [14.24, 0, 0.14, shade],
    [14.37, 0, 0.54, iron], [14.47, 0, 0.45, slate], [14.55, 0, 0.55, iron],
  ])
  for (let i = 0; i < 10; i++) {
    const x = 7.85 + 0.365 * i
    box(x, 13.87, 0.14, x + 0.16, 14.24, 0.42, slate)
  }
  for (const [l,y,r,t] of fit.pairs[2]) sash(f,l,y,r,t,2)
  corniceBands(f, start, length, 16.44, [[16.71,0,0.24,stone], [16.92,0,0.36,slate], [17.11,0,0.43,iron]])
  panel(f, start, 17.11, length, h, 0.02, slate)
  const tip = [9.51, 19.04, 0.21]
  face([[7.8,17.11,0.21],[11.26,17.11,0.21],tip],brick)
  for (const x of [7.8,11.26]) {
    face([[x,17.11,0.28],tip,[tip[0],18.81,0.25],[x,16.88,0.28]],slate)
    face([[x,17.11,0.28],tip,[tip[0],19.04,-0.12],[x,17.11,-0.12]],iron)
  }
  box(9.43,18.94,0,9.59,19.42,0.2,iron)
  box(9.09,17.12,0.21,9.93,17.91,0.27,stone)
  archHead(f, {x:9.51, spring:17.91, radius:0.42, rise:0.32, segments:12}, s => {
    s.fan(0.27, stone)
    s.band(-0.04,0.29,0.06,0.35,sill)
    s.band(-0.15,0.31,-0.08,0.31,shade)
  })
}

function sash(f,l,y,r,t,rows) {
  for (const x of [l - 0.13, r]) f.box(x,y,0,x + 0.13,t,0.13,stone)
  dividedLight(f,l,y,r,t,0.04,glass,{trim:iron,bars:[
    {columns:1,z:0.08,half:0.045}, {rows,z:0.09,half:0.035},
  ]})
  f.box(l - 0.14,y - 0.10,0,r + 0.14,y,0.17,sill)
  if (rows === 2) f.box(l - 0.14,t,0,r + 0.14,t + 0.14,0.15,stone)
}

// Sweep the sill, apron, glazing, transoms and hood around one bowed plan.
function oriel({face}) {
  for (let i = 0; i < 36; i++) {
    const p = (k,y,z) => {
      const t = k / 18 - 1
      return [9.39 + 1.31 * t, y, 0.28 + 0.62 * (1 - t*t) + z]
    }
    const band = (lo,hi,z,color,kind=0,end=z) => face([
      p(i,lo,z), p(i+1,lo,z), p(i+1,hi,end), p(i,hi,end),
    ],color,kind)
    band(5.88,6.38,-0.94,shade,0,0.06)
    band(6.38,6.51,0.06,iron)
    band(6.51,6.51,0.06,shade,0,0)
    band(6.51,6.92,0,stone)
    band(6.92,6.92,0,shade,0,0.06)
    band(6.92,7.04,0.06,sill)
    const post = i < 2 || i >= 34 || (i >= 9 && i < 13) || (i >= 23 && i < 27)
    band(7.04,7.04,0.06,shade,0,post ? 0 : -0.045)
    band(9.25,9.25,post ? 0 : -0.045,shade,0,0.05)
    if (post) band(7.04,9.25,0,stone)
    else {
      band(7.04,9.25,-0.045,glass,9.375)
      band(8.17,8.24,-0.015,iron)
    }
    band(9.25,9.4,0.05,shade)
    band(9.4,9.58,0.05,sill,0,0.09)
    band(9.58,9.58,0.09,shade,0,0)
    band(10.14,10.14,0,shade,0,0.12)
    band(9.58,10.14,0,stone)
    band(10.14,10.31,0.12,shade)
    band(10.31,10.4,0.12,sill,0,-1.04)
    for (const k of [i,i+1]) {
      if ([9,13,23,27].includes(k) && k === i)
        face([p(k,7.04,0), p(k,7.04,-0.045), p(k,9.25,-0.045), p(k,9.25,0)], shade)
      if ([0,36].includes(k)) face([p(k,6.38,-0.28),p(k,6.38,0),p(k,10.35,0),p(k,10.35,-0.28)],shade)
    }
  }
}
