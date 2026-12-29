import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -1.78
const rock = 0x64524b, mortar = 0x89776b, granite = 0xa4927f
const recess = 0x322c2b, jamb = 0x776154, slate = 0x536171

function rect({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l,y,d],[r,y,d],[r,h,d],[l,h,d]],color,kind)
}

function courses(f, height) {
  const w = f.length
  f.box(0, -0.42, -0.03, w, 0.51, 0.052, jamb)
  f.box(0, 0.5, -0.01, w, 0.61, 0.091, mortar)
  for (let i = 0; i < (height - 0.84) / 0.28; i++) {
    const y = 0.61 + i * 0.28
    rect(f, 0, y, w, y+0.021, 0.012, mortar)
    for (let x = 0.2 + (i % 3)*0.32; x < w-0.03; x += 0.93) {
      rect(f, x, y+0.021, x+0.023, y+0.28, 0.012, mortar)
    }
  }
}

function arch(f, x, width, bottom, top, door = false) {
  const { face, box } = f, radius = width/2, spring = top-radius
  const trim = door ? 0.25 : 0.15, depth = door ? 0.42 : 0.27
  const color = door ? 0x432f28 : 0x273c50
  const arc = (i,r,d) => [x-r*Math.cos(i*Math.PI/12),spring+r*Math.sin(i*Math.PI/12),d]
  const l = x-radius, r = x+radius
  rect(f,l,bottom,r,spring,0.095,color,door ? 0 : 9.375)
  for (let i = 0; i < 12; i++) {
    const a = i+1, p = arc(i,radius,0.095), q = arc(a,radius,0.095)
    const u = arc(i,radius,depth), v = arc(a,radius,depth)
    const m = arc(i,radius+trim,depth), n = arc(a,radius+trim,depth)
    face([p,q,[x,spring,0.095]],color,door ? 0 : 9.375)
    face([p,q,v,u],recess)
    face([arc(i,radius+0.042,depth),arc(a,radius+0.042,depth),n,m],i%3 === 0 ? granite : mortar)
    face([m,n,arc(a,radius+trim,0),arc(i,radius+trim,0)],jamb)
    face([u,v,arc(a,radius+0.042,depth),arc(i,radius+0.042,depth)],granite,0,1.08)
  }
  for (const a of [l-trim,r]) {
    box(a,bottom,0,a+trim,spring,depth,jamb)
    box(a-0.04,spring-0.1,0,a+trim+0.04,spring,depth+0.067,granite)
    for (let y = bottom+0.24; y < spring-0.12; y += 0.31) {
      rect(f,a,y,a+trim,y+0.032,depth+0.004,granite)
    }
  }
  if (door) {
    box(l, spring-0.09, 0.09, r, spring, 0.16, recess)
    box(x-0.03,bottom,0.09,x+0.03,spring,0.16,recess)
    for (const a of [l, x]) for (const y of [0.39, 1.24]) {
      box(a+0.09,y,0.09,a+radius-0.09,y+0.66,0.13,0x503730)
    }
    box(l-0.28,0.01,0,r+0.28,0.18,0.73,mortar)
  } else {
    box(l-0.21,bottom-0.12,0,r+0.21,bottom,depth+0.06,granite)
    box(x-0.026,bottom,0.09,x+0.026,top,0.155,recess)
    for (let y = bottom+0.54; y < spring; y += 0.56) rect(f,l,y,r,y+0.038,0.16,recess)
  }
}

function eye({ face }, x, y, r) {
  const p = (i,a,z) => [x+a*Math.sin(i*Math.PI/12),y+a*Math.cos(i*Math.PI/12),z]
  for (let i = 0; i < 24; i++) {
    const a = i+1
    face([p(i,r,0.08),p(a,r,0.08),[x,y,0.08]],0x334652,9.375)
    face([p(i,r,0.08),p(a,r,0.08),p(a,r,0.3),p(i,r,0.3)],recess)
    face([p(i,r,0.3),p(a,r,0.3),p(a,r+0.21,0.3),p(i,r+0.21,0.3)],i%3 ? mortar : granite)
    face([p(i,r+0.21,0.3),p(a,r+0.21,0.3),p(a,r+0.21,0),p(i,r+0.21,0)],jamb)
  }
}

// Coordinates are x along the south wall and positive depth northward.
function shell(f, ring, fit) {
  const { face, length: w } = f, [a,b] = ring, u = TILE / 4096
  const co = (b[0]-a[0])*u/w, si = (b[1]-a[1])*u/w
  const plan = ring.map(([x,z]) => [u*((x-a[0])*co+(z-a[1])*si),u*((x-a[0])*si-(z-a[1])*co)])
  const nave = (x,d) => fit.ridge-1.04*Math.abs(d-5.76-0.01257*x)
  const wing = (x,d) => 8.33+0.038*x-0.946*Math.abs(d-19.21)
  const link = x => 7.3-0.894*Math.abs(x-11.03)
  const porch = x => 6.13-0.812*Math.abs(x-15.18)
  const xyz = ([x,d],h) => [x,h,-d]
  const roof = (...pts) => face(pts,slate,5)
  const point = (i,fn) => xyz(plan[i],fn(...plan[i]))
  const n = i => point(i,nave), g = i => point(i,wing), l = i => point(i,link), p = i => point(i,porch)
  const wall = ([x,h,z],[r,k,d]) => face([[x,-0.58,z],[r,-0.58,d],[r,k,d],[x,h,z]],rock)
  const run = (...vertices) => {
    for (let i=1; i<vertices.length; i++) wall(vertices[i-1],vertices[i])
  }
  const ridge = x => [x,fit.ridge,-5.76-0.01257*x]
  const west = ridge(-0.42), east = ridge(22.66)
  run(n(0),n(1)); run(n(4),n(5),east,n(6),n(7)); run(n(16),n(17))
  // Close the nave along the abutting roofs too: the link is lower in
  // places, the porch higher at its peak.
  run(n(1),n(4)); run(n(7),n(16)); run(n(17),west,n(0))
  for (const [i,j] of [[0,1],[1,4],[4,5],[6,7],[7,16],[16,17]]) {
    roof(n(i),n(j),ridge(plan[j][0]),ridge(plan[i][0]))
  }
  roof(n(0),west,ridge(0)); roof(n(17),west,ridge(plan[17][0]))
  for (const i of [5,6]) roof(n(i),east,ridge(plan[i][0]))
  const peak = [15.18,6.13,2.84], back = [15.18,6.13,-0.07]
  run(p(1),p(2),peak,p(3),p(4),back,p(1))
  roof(p(1),p(2),peak,back); roof(peak,p(3),p(4),back)
  f.box(14.88,5.81,2.1,15.54,7.68,2.81,rock)
  f.box(14.81,7.68,2.03,15.61,7.84,2.88,mortar)
  // The north wing has its own ridge parallel to, but lower than, the nave.
  const rear = x => [x,wing(x,19.21),-19.21]
  const end = rear(-5.2), join = rear(8.7)
  run(g(15),g(14),end,g(13),g(12),g(11))
  run(g(15),join,g(11)); roof(g(14),g(15),join,end); roof(end,join,g(12),g(13))
  const hi = [11.03,7.3,-20.56], lo = [11.03,7.3,-11.73]
  run(l(7),l(8),l(9),l(10),hi,l(11),l(15),l(16),lo,l(7))
  roof(l(16),l(15),l(11),hi); roof(l(16),hi,lo)
  roof(lo,l(7),l(9),hi); roof(l(7),l(8),l(9)); roof(l(9),l(10),hi)
  // Lower cross gable behind the tower at the western end.
  const side = [0,2.8], corner = [-4.5,2.8]
  const cap = ([x,d]) => [x,Math.max(5.72,9.13-Math.abs(d-5.66)),-d]
  const m = cap([-4.51,5.66]), q = cap([-0.41,5.66])
  run(cap(side),cap(corner),m,cap(plan[19]),cap(plan[18]),cap(plan[17]),q,cap(side))
  roof(cap(side),cap(corner),m,q); roof(m,q,cap(plan[18]),cap(plan[19]))
  roof(q,cap(plan[18]),cap(plan[17]))
  const base = [plan[20],plan[21],plan[0],side,corner].map(p => xyz(p,12.24))
  run(...base,base[0])
  for (let i=0; i<base.length; i++) roof(base[i],base[(i+1)%base.length],[-2.22,12.24,-0.51])
}

function tower({ face, box }, top) {
  const x = -2.22, z = -0.51
  for (const h of [5.38,9.17,11.98]) box(-4.58,h,-2.9,0.07,h+0.19,1.9,mortar)
  // Square base to octagonal upper tier and steep, foliage-obscured spire.
  const at = (i,h,r) => [x+r*Math.sin((i+0.5)*Math.PI/4),h,z+r*Math.cos((i+0.5)*Math.PI/4)]
  for (let i=0; i<8; i++) {
    const j=i+1, light = 0.73+0.07*(i%4)
    for (const [a,r,b,s,color] of [[12.24,2.42,12.61,2.16,jamb],[12.61,2.16,top-0.24,2.16,mortar],
      [top-0.24,2.16,top,2.32,granite]]) {
      face([at(i,a,r),at(j,a,r),at(j,b,s),at(i,b,s)],color,0,light)
    }
    face([at(i+0.19,13.24,2.34),at(j-0.19,13.24,2.34),at(j-0.19,16.38,2.34),at(i+0.19,16.38,2.34)],recess)
    face([at(i,top,2.32),at(j,top,2.32),[x,25.24,z]],slate,5,light)
  }
}

export function draw(batch,{ ring, fit }) {
  const frame = i => rowFrame(batch,ring[i],ring[(i+1)%ring.length],grade)
  const s = frame(0), east = frame(5), porch = frame(2), returnWall = frame(3)
  shell(s,ring,fit)
  tower(s,fit.tower)
  courses(s,5.46); courses(east,5.49); courses(porch,4.1); courses(returnWall,4.1)
  arch(s,3.2,1.45,0.17,3.17,true)
  eye(s,3.2,4.2,0.59)
  for (const x of [8.62,11.6]) arch(s,x,1.14,1.12,4.37)
  courses(frame(4),5.35)
  arch(frame(4),3.09,1.14,1.12,4.37)
  arch(porch,2.29,1.96,0.16,3.57,true)
  arch(returnWall,1.47,0.98,1.02,3.16)
  for (const x of [4.06,6.02,7.78]) arch(east,x,0.98,1.41,x===6.02 ? 6.04 : 4.49)
  eye(east,6.02,7.56,1.015)
  const base = frame(20)
  courses(base,9.16)
  arch(base,2.19,1.47,0.16,3.12,true)
}
