import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'

// Church of Sweden, East 48th Street. The two street corners rise above
// the roof deck. The highest return is farther north on the west side.
const stone = 0xd2c9bc, trim = 0xe5dccd, joint = 0xbcb4aa, shadow = 0x968b80
const roof = 0x797d7c, bronze = 0x416058, iron = 0x343534, ash = 0xa29787

function shell(f, ring, fit) {
  const { face, length: w } = f, [a, b] = ring
  const unit = TILE / 4096, u = (b[0] - a[0])*unit/w, v = (b[1] - a[1])*unit/w
  const plan = ring.map(([x, z]) => {
    const i = (x - a[0])*unit, j = (z - a[1])*unit
    return [u*i + v*j, v*i - u*j]
  })
  const [A, B, C, D] = plan
  const l = d => [D[0]*d/D[1], d], r = d => [w+(C[0]-w)*d/C[1], d]
  const mid = d => [3.08,d], back = mid(D[1]+(C[1]-D[1])*(3.08-D[0])/(C[0]-D[0]))
  function wall([x,d], [a,b], h, t=h, y=-1.36) {
    face([[x,y,-d], [a,y,-b], [a,t,-b], [x,h,-d]], ash, 0, 0.79)
  }
  function deck(p, q, a, b, y, t=y) {
    face([[p[0],y,-p[1]], [q[0],y,-q[1]], [a[0],t,-a[1]], [b[0],t,-b[1]]], roof, 5)
  }
  const { front, shoulder, cap, left, rearL, rearR } = fit
  deck(A,B,r(9.7),l(9.7),front)
  wall(A,l(9.7),front)
  wall(B,r(9.7),front)
  // Three stages on the west and a falling plane to their east.
  const slope = d => fit.intercept + fit.slope*d
  deck(mid(9.7),r(9.7),r(22),mid(22),slope(9.7),slope(22))
  wall(r(9.7),r(22),slope(9.7),slope(22))
  wall(mid(9.7),r(9.7),slope(9.7),slope(9.7),front)
  for (const [d,end,y] of [[9.7,11.42,shoulder],[11.42,13.64,cap],[13.64,22,left]]) {
    deck(l(d),mid(d),mid(end),l(end),y)
    wall(l(d),l(end),y)
    wall(mid(d),mid(end),y,y,18)
  }
  wall(l(9.7),mid(9.7),shoulder,shoulder,front)
  wall(l(11.42),mid(11.42),cap,cap,shoulder)
  wall(l(13.64),mid(13.64),cap,cap,left)
  wall(l(22),mid(22),left,left,rearL)
  wall(mid(22),r(22),slope(22),slope(22),rearR)
  deck(l(22),mid(22),back,D,rearL)
  deck(mid(22),r(22),C,back,rearR)
  wall(l(22),D,rearL)
  wall(D,back,rearL)
  wall(mid(22),back,rearL,rearL,rearR)
  wall(back,C,rearR)
  wall(C,r(22),rearR)
}

function portal(f, center, width, middle) {
  const { face, box } = f
  const spring = middle ? 8.47 : 9.09, peak = middle ? 10.24 : 10.33
  const steps = middle ? 24 : 16
  // Pointed side heads have a cusp; the central reveal rolls over in one arc.
  function rim(i, shrink, z) {
    const t = -Math.cos(i*Math.PI/steps)
    const y = middle ? Math.sqrt(1-t*t) : Math.sqrt(1-(0.52+Math.abs(t)*0.48)**2)/Math.sqrt(1-0.52**2)
    return [center+(width-shrink)*t, spring+(peak-spring-shrink)*y, z]
  }
  for (let i=0; i<steps; i++) {
    const a = rim(i,0,0), b = rim(i+1,0,0)
    face([a, b, [b[0],10.56,0], [a[0],10.56,0]], stone)
  }
  let prev = 0, out = 0
  // Two recessed orders return down the jambs. A dark soffit behind each
  // arris keeps the breaks legible looking up from the opposite pavement.
  const layers = middle ? [
    [0.03,-0.16,stone], [0.03,-0.29,shadow], [0.17,-0.29,trim],
    [0.19,-0.49,joint], [0.19,-0.62,shadow], [0.33,-0.62,stone], [0.38,-0.87,ash],
  ] : [[0.045,-0.32,joint],[0.115,-0.4,stone],[0.13,-0.71,ash]]
  for (const [shrink,z,tint] of layers) {
    for (let i=0; i<steps; i++) {
      face([rim(i,prev,out), rim(i+1,prev,out), rim(i+1,shrink,z), rim(i,shrink,z)], tint, 0, z === out ? 0.88 : 0.62)
    }
    for (const i of [0,steps]) {
      const a = rim(i,prev,out), b = rim(i,shrink,z)
      face([[a[0],-1.36,out], [b[0],-1.36,z], b, a], tint, 0, i ? 0.77 : 0.87)
    }
    prev = shrink
    out = z
  }
  const l = center-width+prev, r = center+width-prev
  const tint = middle ? 0x95877a : 0x786d62
  for (let i=0; i<steps; i++) {
    face([rim(i,prev,out), rim(i+1,prev,out), [center,spring,out]], tint)
  }
  // Modulate the courses rather than drawing subpixel mortar lines.
  for (let y=-1.36, i=0; y<spring; y+=0.412, i++) {
    panel(f,l,y,r,Math.min(y+0.412,spring),out,tint,0,i%2 ? 0.94 : 1)
  }
  if (!middle) return
  // Narrow light above the shadowed lintel. Keep the masked door plain.
  const x = center
  box(x-1.07,-0.23,out,x+1.07,4.11,-0.76,iron)
  for (const a of [x-0.93,x+0.04]) {
    box(a,-0.19,-0.761,a+0.89,3.85,-0.698,0x4e4238)
    panel(f,a+0.06,0.15,a+0.83,3.69,-0.683,0x372f2a)
  }
  box(x-1.21,4.08,-0.86,x+1.21,4.22,-0.55,bronze)
  box(x-1.15,4.22,out,x+1.15,5.13,-0.665,iron)
  for (const a of [x-1.15,x+1.02]) box(a,4.22,-0.665,a+0.13,5.01,-0.58,bronze)
  box(x-1.2,5.01,-0.665,x+1.2,5.13,-0.55,iron)
  box(x-1.27,5.13,out,x+1.27,5.31,-0.49,bronze)
  // One slender bright strip beneath a curved dark hood, not twin bars.
  const radius = 0.182, head = 7.17, glass = 0x858889
  panel(f,x-radius,5.44,x+radius,head,-0.848,glass,9.375)
  for (const a of [x-radius-0.12,x+radius]) box(a,5.44,out,a+0.12,head,-0.756,iron)
  box(x-radius-0.12,5.34,out,x+radius+0.12,5.44,-0.742,iron)
  archHead(f, { x, spring: head, radius, segments: 10 }, ({ fan, band }) => {
    fan(-0.848,glass,9.375)
    band(0,-0.848,0,-0.756,iron)
    band(0,-0.756,0.12,-0.756,iron)
    band(0.12,-0.756,0.12,out,iron)
  })
}

function arcade(f) {
  const { length: w, box } = f, mid = w/2
  let x = 0
  for (const [a,b] of [[1.14,0.842], [mid,1.86], [w-1.14,0.842]]) {
    panel(f,x,-1.36,a-b,10.56,0,stone)
    for (let y=0.315; y<9.15; y+=0.417) panel(f,x,y,a-b,y+0.012,0.009,joint)
    portal(f,a,b,a === mid)
    x = a+b
  }
  panel(f,x,-1.36,w,10.56,0,stone)
  box(0,-0.89,-0.915,w,0.063,0.084,shadow)
}

function windowLight(f, l, b, r, h, rounded) {
  const { box, face } = f, x = (l+r)/2, z = -0.218
  const glass = rounded ? 0x4e535d : 0x404653
  panel(f,l,b,r,h,z,glass,9.375)
  for (const a of [l,r]) face([[a,b,z], [a,h,z], [a,h,0], [a,b,0]], shadow)
  box(l-0.052,b-0.064,z,r+0.052,b,0.041,trim)
  for (const a of [l,r-0.04]) box(a,b,z,a+0.04,h,z+0.049,iron)
  if (!rounded) {
    face([[l,h,0], [l,h,z], [r,h,z], [r,h,0]], 0x71675b)
    box(l,h-0.78,z,r,h-0.689,-0.024,trim)
    return
  }
  // A round outer head over two narrower shaded lights and a stone mullion.
  box(x-0.06,b,z,x+0.06,h,-0.011,stone)
  const arch = (i, depth) => [x-(x-l)*Math.cos(i*Math.PI/16),h+0.625*Math.sin(i*Math.PI/16),depth]
  for (let i=0; i<16; i++) {
    const a = arch(i,0), c = arch(i+1,0)
    face([a, c, [c[0],18.48,0], [a[0],18.48,0]], stone)
    face([a, c, arch(i+1,z), arch(i,z)], shadow)
    face([arch(i,z), arch(i+1,z), [x,h,z]], glass, 9.375)
  }
  for (const u of [(l+x)/2,(r+x)/2]) {
    for (let i=0; i<8; i++) {
      const curve = (j,s) => [u+s*Math.cos(Math.PI*j/8),h-0.06+s*Math.sin(Math.PI*j/8),-0.023]
      face([curve(i,0.185), curve(i+1,0.185), curve(i+1,0.266), curve(i,0.266)], joint)
    }
  }
}

function upper(f, fit) {
  const { length: w, box } = f
  const axes = [1.1,w-1.19]
  function row(lights, base, top) {
    let start = 0
    for (const [x,half,b,h,rounded] of lights) {
      const l = x-half, r = x+half
      panel(f,start,base,l,top,0,stone)
      panel(f,l,base,r,b,0,stone)
      panel(f,l,rounded ? 18.48 : h,r,top,0,stone)
      windowLight(f,l,b,r,h,rounded)
      start = r
    }
    panel(f,start,base,w,top,0,stone)
  }
  const lower = x => [x,0.273,11.7,14.075]
  row([lower(axes[0]), ...[2.95,3.8,4.98,5.83].map(x => [x,0.304,11.82,13.87]), lower(axes[1])],10.56,14.97)
  const high = x => [x,0.542,15.85,17.585,true]
  row([high(axes[0]), ...[3.0,3.87,4.76].map(x => [x,0.3,15.67,17.78]), high(axes[1])],14.97,fit.front)
  for (const x of [2.19,6.51]) box(x-0.1,10.53,-0.01,x+0.1,fit.center,0.087,trim)
  for (const [l,r] of [[0,2.27], [w-2.51,w]]) {
    box(l,fit.front,-0.896,r,fit.corners-0.11,0,stone)
    box(l-0.027,fit.corners-0.11,-0.945,r+0.027,fit.corners,0.055,trim)
    // Short corner returns; not full-height towers over the deck.
    const end = l === 0 ? l : r-0.22
    box(end,fit.front,-4.72,end+0.22,fit.corners-0.08,-0.89,joint)
  }
  box(2.27,fit.front,-0.394,w-2.51,fit.center,0,stone)
  for (const x of [2.8,3.8,4.8,5.8]) {
    panel(f,x-0.064,19.84,x+0.064,20.08,0.016,shadow)
  }
}

function balcony(f) {
  const { box, length:w } = f
  const l = w/2-1.676, r = w/2+1.676
  // Three broad openings between stone cheeks. The inner pair of corbels
  // starts higher to clear the arch, rather than hanging over the void.
  bars(f, { x:l, span:r-l, divisions:3, count:4 }, i => [
    [0.102, i === 0 || i === 3 ? 10.072 : 10.24, 10.36, -0.01, 0.38, shadow],
    [0.137, 10.36, 10.50, -0.01, 0.64, ash],
    [0.184, 10.50, 10.63, -0.01, 0.87, joint],
  ])
  box(l-0.164,10.63,0,r+0.164,10.81,0.903,joint)
  box(l-0.108,10.81,0.691,r+0.108,10.959,0.866,trim)
  box(l-0.118,11.829,0.683,r+0.118,11.951,0.88,bronze)
  bars(f, { x:l, span:r-l, divisions:3, count:2, first:1 }, [
    [0.098, 10.959, 11.829, 0.698, 0.853, stone],
  ])
  for (const a of [l,r]) {
    box(a-0.10,10.81,0,a+0.10,11.829,0.691,joint)
    box(a-0.10,10.959,0.691,a+0.10,11.829,0.853,stone)
    box(a-0.118,11.829,0,a+0.118,11.951,0.683,bronze)
  }
}

function flag(f) {
  const { box, face } = f, x = 3.85
  box(x-0.032,20.12,-0.173,x+0.032,20.195,3.22,iron)
  const color = (i,j) => (i >= 4 && i < 6) || (j >= 5 && j < 7) ? 0xf3c950 : 0x1964a0
  // A banner suspended by the short edge from the projecting staff.
  const point = (i,j) => [x+0.09*Math.sin(i*0.8+j*0.26)*j/16,20.12-j*0.223,0.74+i*0.223+j*0.017]
  for (let i=0; i<10; i++) {
    for (let j=0; j<16; j++) {
      face([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)], color(i,j), 0, 0.94+0.06*Math.sin(0.8*i+0.26*j))
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  shell(f,ring,fit)
  arcade(f)
  upper(f,fit)
  balcony(f)
  flag(f)
}
