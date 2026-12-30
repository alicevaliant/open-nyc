import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const roof = 0x756a61

// The scan shows two inclined strips surrounding a lower, nearly level roof.
// Local depth is positive into the building from 14th Street.
function shell(m, ring, f) {
  const [a, b] = ring
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
  const c = Math.cos(ang), s = Math.sin(ang)
  const p = ring.map(([x,z]) => {
    const u = (x - a[0]) * TILE / 4096, v = (z - a[1]) * TILE / 4096
    return [c * u + s * v, s * u - c * v]
  })
  const on = (i, t) => p[i].map((v, j) => v + t * (p[(i + 1) % p.length][j] - v))
  const L = on(5, 1 - 5.2 / p[5][1]), R = on(2, (p[2][0] - 30) / (p[2][0] - p[3][0]))
  const elbow = [30, 5.2], ridge = 39.91, deck = 36.89
  const pt = ([x,d], h) => [x, h, -d]
  const span = (l, r, y, h, tint) => f.face([pt(l,y), pt(r,y), pt(r,h), pt(l,h)], tint)
  const inner = [L, elbow, R, p[3], p[4], p[5]]
  const tris = earcut(inner.flat())
  for (let i = 0; i < tris.length; i += 3) {
    f.face(tris.slice(i, i + 3).map(j => pt(inner[j], deck)), roof)
  }
  f.face([pt(p[0],36.67), pt(p[1],36.67), pt(elbow,ridge), pt(L,ridge)], roof)
  f.face([pt(p[1],36.67), pt(p[2],36.3), pt(R,ridge), pt(elbow,ridge)], roof)
  span(elbow, L, deck, ridge, roof)
  span(R, elbow, deck, ridge, roof)
  for (let i = 2; i < 6; i++) {
    span(inner[i], inner[(i+1)%6], -0.6, deck, wall)
  }
  f.face([pt(p[2],-0.6), pt(R,-0.6), pt(R,ridge), pt(p[2],36.3)], wall)
  f.face([pt(L,-0.6), pt(p[0],-0.6), pt(p[0],36.67), pt(L,ridge)], wall)
  const rise = [[24.5,12.8],[28.2,12.8],[28.2,15],[24.5,15]]
  f.face(rise.map(p => pt(p, 41.18)), roof)
  rise.forEach((p,i) => span(p, rise[(i+1)%4], deck, 41.18, roof))
}

const wall = 0xd7c9b6, trim = 0xeee4d4, cut = 0xad9b87, shade = 0x766a60, iron = 0x393533
const bays14 = [3.06, 7.77, 12.6, 17.5, 22.32, 27.23, 32.56]
const baysSquare = [2.4, 6.12, 9.78, 13.5]

function elevation({ face, box, length }, square) {
  const bays = square ? baysSquare : bays14
  const pane = (l,y,r,h,z,color,kind=0) => face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
  const band = (y,h,color=wall) => pane(0,y,length,h,0,color)
  const course = (y,h,z,color) => box(-z/2,y,-0.02,length+z/2,h,z,color)
  // Fill the spandrels outside each arch and turn the masonry back to the glass.
  function opening(x,y,w,h,arc,wide,door=false) {
    const r = w / 2, l = x - r, u = x + r, spring = arc ? h - r : h
    const d = door ? -0.68 : y < 1 ? -0.42 : -0.26
    const color = y < 1 ? 0x354449 : 0x58616a
    pane(l,y,u,h,d,color,9.375)
    const reveal = (a,b,c) => face([[...a,0],[...b,0],[...b,d],[...a,d]],c)
    reveal([l,y],[l,spring],cut)
    reveal([u,spring],[u,y],shade)
    reveal([u,y],[l,y],trim)
    if (arc) {
      const n = wide ? 14 : 6, t = door ? 0.56 : wide ? square ? 0.45 : 0.55 : 0.145
      const point = (i,rad,z) => [x + rad*Math.cos(i*Math.PI/n),spring + rad*Math.sin(i*Math.PI/n),z]
      for (let i = 0; i < n; i++) {
        const a = point(i,r,0), b = point(i+1,r,0)
        face([b,a,[a[0],h+0.04,0],[b[0],h+0.04,0]],wall)
        face([a,b,point(i+1,r,d),point(i,r,d)],shade)
        const tint = wide && y < 20 && i%2 ? 0xc5b59e : trim
        face([point(i,r,0.045),point(i,r+t,0.12),point(i+1,r+t,0.12),point(i+1,r,0.045)],tint)
        if (wide) {
          face([point(i,r+t,0.12),point(i,r+t+0.075,0.11),point(i+1,r+t+0.075,0.11),point(i+1,r+t,0.12)],cut)
          if (door) face([point(i,r+0.14,0.09),point(i,r+0.23,0.1),point(i+1,r+0.23,0.1),point(i+1,r+0.14,0.09)],shade)
        }
      }
    } else reveal([l,h],[u,h],shade)
    const rail = y < 1 ? 3.75 : y + (h-y)*0.47
    pane(l,rail-0.042,u,rail+0.042,d+0.04,iron)
    if (wide) {
      pane(x-0.076,y,x+0.076,h,d+0.06,iron)
      for (const edge of [l,u]) pane(edge-0.08,spring-0.11,edge+0.08,spring+0.08,0.13,trim)
    }
    if (y < 1) {
      pane(l,y,u,0.4,d+0.05,iron)
      if (!door) box(l-0.12,h-0.19,0,u+0.12,h,0.27,iron)
    }
    if (y === 7.36 || y === 23.8) pane(l-0.06,h-0.08,u+0.06,h+0.10,0.09,cut)
  }
  function tier(y,h,style,w,offset=0) {
    const wide = !offset, arc = style === 'round'
    let end = 0
    for (const [j,bay] of bays.entries()) {
      const door = square && y < 1 && j === 3
      const width = door ? 2.3 : w
      for (const shift of wide ? [0] : [-offset,offset]) {
        const x = door ? 14.0 : bay+shift
        const left = x-width/2, right = x+width/2
        pane(end,y,left,h+(arc?0.04:0),0,wall)
        if (y < 1 || y === 15.63) {
          for (let k=y+0.35; k<h-0.2; k+=0.36) pane(end,k,left,k+0.029,0.01,cut)
        }
        if (door) pane(left,5.02+0.04,right,h,0,wall)
        opening(x,y,width,door ? 5.02 : h,arc||door,wide,door)
        end = right
      }
    }
    pane(end,y,length,h+(arc?0.04:0),0,wall)
  }
  tier(-0.6,5.98,'flat',square ? 3.22 : 3.78)
  band(5.98,7.36)
  course(6.79,6.93,0.33,trim)
  tier(7.36,10.05,'flat',square ? 1.13 : 1.42,square ? 0.73 : 0.94)
  band(10.05,11.08)
  tier(11.08,14.2,'round',square ? 2.5 : 3.18)
  band(14.24,15.63)
  course(15.26,15.49,0.14,wall)
  tier(15.63,18.36,'round',square ? 1.13 : 1.38,square ? 0.74 : 0.94)
  band(18.4,19.46)
  course(18.93,19.11,0.27,trim)
  tier(19.46,22.25,'flat',square ? 1.16 : 1.46,square ? 0.75 : 0.96)
  band(22.25,23.8)
  course(22.93,23.18,0.26,trim)
  tier(23.8,25.94,'flat',square ? 1.14 : 1.42,square ? 0.72 : 0.91)
  band(25.94,27.02)
  tier(27.02,29.59,'round',square ? 2.51 : 3.19)
  band(29.63,31.05)
  course(30.42,30.57,0.28,trim)
  tier(31.05,33.37,'round',square ? 1.02 : 1.24,square ? 0.74 : 0.9)
  band(33.41,34.94)
  course(33.89,34.25,0.28,cut)
  course(34.51,34.73,0.47,trim)
  for (let i = 0; i <= bays.length; i++) {
    const x = i === 0 ? 0.29 : i === bays.length ? length-0.29 : (bays[i-1]+bays[i])/2
    box(x-0.18,7,0,x+0.18,12.51,0.09,wall)
    box(x-0.28,12.28,0,x+0.28,12.53,0.18,trim)
    box(x-0.23,12.11,0,x+0.23,12.27,0.15,cut)
  }
  const corner = square ? 0.4 : length - 0.4
  for (const y of [19.25,29.58]) {
    face([[corner-0.36,y+0.5,0.16],[corner,y-0.17,0.25],[corner+0.36,y+0.5,0.16]],cut)
    box(corner-0.28,y+0.11,0.05,corner+0.28,y+0.69,0.23,trim)
  }
  const teeth = bays.length * 8
  for (let i=0; i<teeth; i++) {
    const x = (i+0.5)*length/teeth
    pane(x-0.12,34.05,x+0.12,34.54,0.36,trim)
    pane(x-0.07,18.72,x+0.07,18.94,0.16,cut)
  }
  const count = bays.length * 3
  band(34.94,36.3)
  if (square) face([[0,36.3,0],[length,36.3,0],[0,36.67,0]],wall)
  else band(36.3,36.67)
  for (let i=0; i<count; i++) {
    const x = (i+0.5)*length/count, r = length/count*0.32
    pane(x-r,35,x+r,36.06,0.018,iron)
    pane(x-r,35,x+r,35.94,0.035,0x4c5156,9.375)
  }
  course(36.29,36.53,0.51,trim)
  course(36.53,36.68,0.63,iron)
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch,ring[0],ring[1],grade)
  shell(batch,ring,front)
  elevation(front,false)
  elevation(rowFrame(batch,ring[1],ring[2],grade),true)
}
