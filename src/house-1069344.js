import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const stone = 0xd3c2ac, light = 0xede2d0, shadow = 0x9f8873, brick = 0x87413c
const iron = 0x353134, glass = 0x4d5d6f

// Split the exact ring just behind the avenue pavilion. Meet, but don't
// substitute for, the second map volume beginning at absolute height 37.
function shell(batch, ring) {
  const plan = ring.map(p => p.map(t => t * TILE / 4096))
  const [a,b] = plan, width = Math.hypot(b[0] - a[0], b[1] - a[1])
  const depth = ([x,z]) => ((x-a[0])*(b[1]-a[1]) - (z-a[1])*(b[0]-a[0])) / width
  function at(p,q) {
    const t = (14.75 - depth(p)) / (depth(q) - depth(p))
    return p.map((v,i) => v + t * (q[i] - v))
  }
  const right = at(b,plan[2]), left = at(plan[11],plan[12])
  function part(loop, h, rear) {
    const cap = earcut(loop.flat())
    for (const i of cap) batch.indices.push(batch.vertex(loop[i][0],h,loop[i][1],0x9b9085,1,5))
    for (let i = 0; i < loop.length; i++) {
      if (!rear && i === 2) continue
      const [x,z] = loop[i], [r,s] = loop[(i+1)%loop.length]
      const join = rear && i === loop.length - 1
      const y = join ? 36.16 - 0.68 : -2
      const plain = join || !rear
      const { code, bays, left } = wallPlan(Math.hypot(x-r,z-s), h, 1, 0, 10)
      const vertex = (u,v,t,q) => batch.vertex(u,t,v,plain ? stone : 0xcabeaa,
        t < 0 ? 0.79 : 0.98, plain ? 0 : code, q)
      batch.quad(vertex(x,z,y,left), vertex(r,s,y,left+bays), vertex(r,s,h,left+bays), vertex(x,z,h,left))
    }
  }
  part([a,b,right,left,plan[12],plan[13]], 36.16 - 0.68, false)
  part([right,...plan.slice(2,12),left], 37, true)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], color, kind)
}

// A small carved motif, not a reproduction of the separate inset photograph.
function relief({ face }, x, y, scale) {
  function plate(offsets, color, z) {
    face(offsets.map(([a,b]) => [x+a*scale,y+b*scale,z]),color)
  }
  plate([[-0.3,-0.14],[0.3,-0.14],[0.43,0.6],[-0.43,0.6]], shadow, 0.33)
  plate([[-0.22,-0.12],[0.22,-0.12],[0.36,0.53],[-0.36,0.53]], stone, 0.36)
  plate([[-0.24,0.26],[0,-0.16],[0.24,0.26],[0,0.45]], light, 0.40)
  plate([[-0.17,0.23],[0.09,0.09],[0.12,0.14],[-0.21,0.29]],shadow,0.425)
  for (let i = 0; i < 10; i++) {
    const point = j => [0.135*Math.cos(j*Math.PI/5),0.45+0.16*Math.sin(j*Math.PI/5)]
    plate([[0,0.45],point(i),point(i+1)], i<5 ? light : stone, 0.45)
  }
}

function windowBay(f, x, y, h, width, keyed, divided) {
  const { box } = f
  const l = x - width/2, r = x + width/2
  panel(f,l-0.06,y-0.08,r+0.06,h+0.06,0.124,iron)
  panel(f,l+0.08,y+0.08,r-0.08,h-0.11,0.15,glass,9.375)
  const split = y + 0.45*(h-y)
  panel(f,l,split-0.044,r,split+0.044,0.19,iron)
  if (divided) box(x-0.05,y,0.1,x+0.05,h,0.21,iron)
  for (const edge of [l-0.17,r]) {
    box(edge,y-0.12,0.048,edge+0.17,h+0.14,0.245,stone)
    panel(f,edge+0.04,y,edge+0.09,h,0.267,light)
  }
  box(l-0.23,y-0.18,0.03,r+0.23,y,0.35,light)
  box(l-0.17,h,0.025,r+0.17,h+0.17,0.285,stone)
  panel(f,l-0.18,h+0.13,r+0.18,h+0.19,0.30,light)
  if (keyed) relief(f,x,h+0.12,keyed)
}

function courses(f, span) {
  const { box } = f
  // Broad courses at base and top narrow to rusticated quoins around the brick.
  for (let i=0; i<77; i++) {
    const y = 0.46*i
    if (y > 14 && y < 30) {
      panel(f,0,y,1.42,y+0.038,0.037,shadow)
      panel(f,span-1.42,y,span,y+0.038,0.037,shadow)
    } else panel(f,0,y,span,y+0.038,0.037,shadow)
  }
  panel(f,1.41,14,span-1.41,30.18,0.045,brick)
  for (let y=14.1; y<30.1; y+=0.185) panel(f,1.42,y,span-1.42,y+0.018,0.068,0xa86255)
  for (const [y,h,d] of [[0.25,0.59,0.25],[3.99,4.31,0.27],[9.75,10.13,0.38],
    [13.56,14,0.41],[30.08,30.23,0.22],[35.13,35.53,0.41],[36.04,36.64,0.98]]) {
    box(-d/2,y,-0.035,span+d/2,h,d,stone)
    box(-d/2,h-0.09,d,span+d/2,h+0.06,d+0.08,light)
    panel(f,0,y-0.12,span,y,0.087,shadow)
  }
  box(0,36.16,-0.4,span,36.7,0.79,stone)
  for (let x=0.18; x<span; x+=0.335) box(x-0.07,35.83,0.1,x+0.07,36.06,0.66,light)
  for (let x=0.47; x<span; x+=1.99) {
    box(x-0.17,35.48,0.13,x+0.17,36.06,0.55,shadow)
    box(x-0.2,35.71,0.35,x+0.2,36.06,0.87,stone)
  }
}

function base(f, span, reverse) {
  // Lower two rows are partly behind the inset: carry over the four-bay
  // rhythm of the opposite wing with the paired light nearest the centre.
  const { box } = f
  for (const [i,t] of [0.19,0.41,0.59,0.775].entries()) {
    const x = (reverse ? 1-t : t)*span
    windowBay(f,x,1.11,3.5,i ? 1.07 : 1.88,0,!i)
    windowBay(f,x,4.62,8.42,i ? 1.27 : 2.02,0.89,!i)
  }
  for (const y of [0.24,1.23,1.36]) box(0,y,0.7,span,y+0.05,0.78,iron)
  for (let x=0.12; x<span; x+=0.21) box(x-0.019,0.22,0.71,x+0.019,1.36,0.765,iron)
  box(0,-0.14,0.4,span,0.25,0.93,stone)
}

function threeLights(f) {
  // One framed triplet on the return. Depth is less certain than the tiers.
  panel(f,2.45,14,10.4,30.13,0.09,stone)
  for (const [y,h] of [[10.56,12.55],[14.28,17.44],[19.47,22.91],[24.94,28.53],[30.4,33.8]]) {
    for (const [x,w] of [[4.05,1.08],[6.4,2.56],[8.75,1.08]]) windowBay(f,x,y,h,w,0,w>2)
  }
  for (const x of [3.1,5,7.8,9.7]) {
    f.box(x-0.12,14.06,0.19,x+0.12,17.68,0.36,stone)
    f.box(x-0.22,17.5,0.12,x+0.22,17.92,0.48,light)
  }
  f.box(2.56,17.94,0.14,10.27,18.42,0.52,stone)
  relief(f,6.4,23.46,1.63)
  relief(f,6.4,28.91,1.48)
}

export function draw(batch, { ring, fit }) {
  shell(batch,ring)
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  const side = rowFrame(batch,ring[1],ring[2],-0.68)
  courses(f,f.length)
  base(f,f.length,false)
  for (const x of fit.axes) {
    for (const [i,[y,h]] of fit.openings.entries()) {
      windowBay(f,x,y,h,[1.08,1.29,1.29,1.19,1.16][i],[0.65,0,0,1.58,0][i])
    }
  }
  courses(side,13)
  base(side,13,true)
  threeLights(side)
}
