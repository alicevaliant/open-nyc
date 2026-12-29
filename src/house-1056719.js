import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x995c41, shadow = 0x633e33, stone = 0xe0c9a6, high = 0xf0dcbc
const buff = 0xc3a57e, joint = 0x997e63, frame = 0x392d29, wood = 0x7f4428

function roof({ face, length: w }, ring, fit) {
  const [a, b] = ring, k = TILE / 4096
  const u = (b[0] - a[0]) * k / w, v = (b[1] - a[1]) * k / w
  const points = ring.map(([x, z]) => [k * ((x-a[0])*u + (z-a[1])*v), k * ((z-a[1])*u - (x-a[0])*v)])
  // Split the short low tail off along the line of the long rear wall.
  const [x3, z3] = points[3], [x2, z2] = points[2], [x5, z5] = points[5]
  const slope = (z2-z3) / (x2-x3), t = (z3-slope*x3) / (z5-slope*x5)
  points.push([x5*t, z5*t])
  const p = (i, y) => [points[i][0], y, points[i][1]]
  const wall = (i, j, h, low = -1.4) => face([p(i, low), p(j, low), p(j, h), p(i, h)], brick, 0, 0.83)
  const { deck, annex, roofCentre: [cx, d], radius, ridge, fall } = fit
  wall(1, 2, deck)
  wall(2, 3, deck)
  wall(3, 6, deck, annex)
  wall(6, 0, deck)
  for (const [i, j] of [[3, 4], [4, 5], [5, 6]]) wall(i, j, annex)
  face([0, 1, 2, 6].map(i => p(i, deck)), 0x897e74, 5)
  face([3, 4, 5, 6].map(i => p(i, annex)), 0x80746c, 5)
  // Approximate the curved perimeter; the scan rises mostly along the depth.
  const point = (i, base = false) => {
    const theta = i * Math.PI / 24, offset = radius * Math.sin(theta)
    return [cx + radius * Math.cos(theta), base ? deck : ridge - fall * Math.abs(offset), -d + offset]
  }
  for (let i = 0; i < 48; i++) {
    face([point(i, true), point(i + 1, true), point(i + 1), point(i)], 0x997c67, 0, 0.85)
    face([[cx, ridge, -d], point(i), point(i + 1)], 0x8f8781, 5, i < 24 ? 1 : 0.91)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: w } = f
  const { axes } = fit
  roof(f, ring, fit)
  const panel = (l, b, r, t, z, c, kind = 0) => face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], c, kind)
  function arc(x, y, inner, outer, depth, color, start = 0, end = 1, steps = 16) {
    const pt = (i, r) => {
      const a = Math.PI * (start + (end-start) * i / steps)
      return [x + r*Math.cos(a), y + r*Math.sin(a), depth]
    }
    for (let i = 0; i < steps; i++) {
      face([pt(i, inner), pt(i, outer), pt(i+1, outer), pt(i+1, inner)], color)
    }
  }
  // The door fanlights and both rows of windows are set behind the wall plane.
  function row(centres, b, t, r, color, recess, arch = false) {
    let left = 0
    for (const x of centres) {
      const l = x-r, right = x+r, top = arch ? t+r+0.12 : t
      panel(left, b, l, top, 0, color)
      for (const edge of [l, right]) face([[edge,b,0],[edge,t,0],[edge,t,recess],[edge,b,recess]], joint)
      face([[l,b,0],[right,b,0],[right,b,recess],[l,b,recess]], buff)
      if (arch) {
        const pt = (i, z) => [x + r * Math.cos(i*Math.PI/16), t + r * Math.sin(i*Math.PI/16), z]
        for (let i = 0; i < 16; i++) {
          const a = pt(i, 0), c = pt(i+1, 0)
          face([a, c, [c[0],top,0], [a[0],top,0]], color)
          face([a, c, pt(i+1,recess), pt(i,recess)], joint)
          face([[x,t,recess], pt(i,recess), pt(i+1,recess)], 0x564e40, 9.375)
        }
      } else face([[l,t,0],[right,t,0],[right,t,recess],[l,t,recess]], shadow)
      left = right
    }
    panel(left, b, w, arch ? t+r+0.12 : t, 0, color)
  }
  panel(0, -1.4, w, 0.33, 0, stone)
  row(axes, 0.33, 2.64, 0.82, stone, -0.26, true)
  panel(0, 3.58, w, 4.11, 0, stone)
  panel(0, 4.11, w, 5.2, 0, buff)
  row(axes, 5.2, 7.73, 0.69, brick, -0.19)
  panel(0, 7.73, w, 9.65, 0, brick)
  row(axes.slice(1), 9.65, 11.43, 0.69, brick, -0.19)
  panel(0, 11.43, w, fit.deck, 0, brick)
  box(0, fit.deck - 0.02, -0.39, w, fit.attic, 0, brick)
  for (let i = 0; i < axes.length; i++) {
    const x = axes[i], end = i === 0 || i === 4
    const l = end ? x - 1.02 : 7.47, r = end ? x + 1.02 : 15.7
    if (i !== 2 && i !== 3) {
      box(l, -0.29, -0.05, r, 0.16, 0.68, 0x938271)
      box(l+0.09, 0.16, -0.26, r-0.09, 0.33, 0.36, 0xad9981)
    }
    panel(x-0.82, 0.33, x+0.82, 2.64, -0.26, frame)
    for (const a of [x-0.397, x+0.397]) {
      panel(a-0.376, 0.36, a+0.376, 2.56, -0.23, wood)
      for (const h of [0.5, 2.42]) panel(a-0.31, h, a+0.31, h+0.035, -0.211, 0xac6744)
      for (const dx of [-0.31, 0.29]) panel(a+dx, 0.5, a+dx+0.02, 2.43, -0.21, shadow)
      for (const radius of [0.14, 0.26, 0.33]) arc(a, 1.37, radius-0.03, radius, -0.18, 0xbb7b4b, 0, 2, 24)
    }
    box(x-0.82, 2.56, -0.26, x+0.82, 2.65, -0.16, frame)
    arc(x, 2.64, 0.75, 0.82, -0.19, frame)
    for (let j = 1; j < 6; j++) arc(x, 2.64, 0.05, 0.77, -0.2, frame, j/6-0.008, j/6+0.008, 1)
    arc(x, 2.64, 0.86, 0.91, 0.035, high)
    for (let j = 1; j < 9; j++) arc(x, 2.64, 0.92, 1.29, 0.008, joint, j/9-0.003, j/9+0.003, 1)
    for (const b of i === 0 ? [5.2] : [5.2, 9.65]) {
      const top = b === 5.2 ? 7.73 : 11.43, patterned = b === 5.2 && !end
      panel(x-0.69,b,x+0.69,top,-0.19, patterned ? 0x414354 : 0x566262, 9.375)
      for (let j = -1; j <= 1; j++) panel(x+j*0.44-0.022,b,x+j*0.44+0.022,top,-0.146,frame)
      const count = b === 5.2 ? 6 : 4
      for (let j = 1; j < count; j++) {
        const y = b + j*(top-b)/count
        panel(x-0.69, y-0.024, x+0.69, y+0.024, -0.14, frame)
      }
      if (patterned) {
        for (const r of [0.26, 0.5]) arc(x, 6.99, r-0.032, r, -0.11, 0xac8760)
        for (const dx of [-0.5, 0.47]) panel(x+dx,5.31,x+dx+0.03,7,-0.11,0xac8760)
      }
      box(x-0.78,b-0.09,-0.19,x+0.78,b,0.13,stone)
    }
    if (end) {
      arc(x, 7.79, 1.08, 1.18, 0.018, shadow)
      for (const dx of [-1.18, 1.08]) panel(x+dx,5.2,x+dx+0.1,7.79,0.018,shadow)
    } else box(x-0.69,8.35,0,x+0.69,9.04,0.048,buff)
    for (const dx of [-0.89,0.69]) box(x+dx,5.19,-0.04,x+dx+0.2,7.94,0.103,buff)
    box(x-0.9,7.73,-0.04,x+0.9,7.94,0.132,stone)
    panel(x-0.69,4.53,x+0.69,5.11,0.026,shadow)
    for (let j = -3; j <= 3; j++) {
      const a = x + j*0.203
      box(a-0.046,4.53,0.031,a+0.046,5.11,0.137,stone)
      box(a-0.073,4.65,0.029,a+0.073,4.89,0.162,buff)
    }
  }
  // Narrow bed joints stop at each doorway instead of crossing its reveal.
  for (let j = 1; j <= 11; j++) {
    const y = j * 0.334, opening = y < 3.5
    let left = 0
    for (let i = 0; i <= (opening ? axes.length : 0); i++) {
      const right = opening && i < axes.length ? axes[i]-1.01 : w
      panel(left, y, right, y+0.018, 0.011, 0xab9272)
      for (let x = left + (j%2 ? 0.44 : 0.89); x < right-0.05; x += 0.89) {
        panel(x,y-0.32,x+0.016,y,0.012,0xbb9f80)
      }
      left = right + 2.02
    }
  }
  for (const [b,t,z,c] of [[4.04,4.18,0.16,stone],[4.45,4.53,0.13,stone],[5.1,5.2,0.15,high],
    [11.74,12.24,0.1,buff],[12.24,12.39,0.19,stone],[12.39,12.53,0.32,high],
    [12.53,12.63,0.34,joint],[12.63,12.76,0.39,stone],[15.29,15.55,0.21,stone]]) {
    box(0,b,-0.047,w,t,z,c)
  }
  for (const x of [7.16,10.08,13.15,16.02]) {
    box(x-0.36, 5.2, -0.03, x+0.36, 11.73, 0.196, buff)
    box(x-0.45, 4.11, -0.03, x+0.45, 5.21, 0.26, stone)
    for (const y of [5.19,5.34,11.05,11.61]) box(x-0.407,y,-0.04,x+0.407,y+0.11,0.276,high)
    for (let j = -2; j <= 2; j++) box(x+j*0.128-0.033,11.16,0.17,x+j*0.128+0.033,11.61,0.254,stone)
  }
  for (let i = 0; i < 10; i++) {
    const x = 7.16 + i*0.984
    arc(x, 11.98, 0.12, 0.193, 0.129, joint, 0, 2)
    for (let j = 0; j < 6; j++) arc(x,11.98,0.034,0.126,0.14,high,j/3,j/3+0.14,2)
  }
  // Framed tablet occupies the missing high left opening.
  box(1.99,9.57,0,5.08,11.07,0.109,buff)
  panel(2.12,9.71,4.95,10.93,0.123,shadow)
  panel(2.21,9.8,4.86,10.84,0.142,stone)
  for (const x of [3.48,19.44]) {
    panel(x-0.44,13.4,x+0.44,14.41,0.025,shadow)
    panel(x-0.37,13.43,x+0.41,14.31,0.038,brick)
    box(x-0.49,13.29,-0.07,x+0.49,13.4,0.12,stone)
  }
  face([[6.53,12.67,0.31],[16.68,12.67,0.31],[11.61,14.88,0.31]],stone)
  for (const x of [6.53,16.68]) {
    const ridge = (y, z) => [[x,12.67+y,z],[11.61,14.88+y,z]]
    face([...ridge(0,0.398),...ridge(0.1,0.398).reverse()],joint)
    face([...ridge(0.1,0.414),...ridge(0.2,0.414).reverse()],high)
    face([...ridge(0.2,0.414),...ridge(0.2,-0.04).reverse()],buff)
    face([...ridge(0,0.398),...ridge(0,0.31).reverse()],joint)
  }
  // Rounded navy canopy, supported at the outer edge. No lettering.
  const x = axes[2], blue = 0x203c57, tip = 5.67
  const edge = (i, z) => [x+1.01*Math.cos(i*Math.PI/16), 2.88+0.53*Math.sin(i*Math.PI/16), z]
  for (let i = 0; i < 16; i++) {
    face([edge(i,0),edge(i+1,0),edge(i+1,tip),edge(i,tip)],blue,0,0.8+0.32*Math.sin(i*Math.PI/16))
    face([[x,2.88,tip],edge(i,tip),edge(i+1,tip)],blue)
  }
  panel(x-1.01,2.67,x+1.01,2.88,tip,blue)
  for (const a of [x-1.01,x+0.96]) {
    box(a,2.67,0,a+0.05,2.88,tip,blue)
    box(a,-0.23,tip-0.18,a+0.05,2.67,tip-0.13,0x79716a)
  }
}
