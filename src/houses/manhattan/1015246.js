import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const ashlar = 0x70504c, brown = 0x57403e, light = 0xf8ecd7, stone = 0xe1ceb0
const shadow = 0x8e7868, iron = 0x272428, glass = 0x2d323c, wood = 0xab7750
const wall = -0.52

function panel({ face }, l, y, r, h, z, color) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], color)
}

function strip({ face }, a, b, color, light = 1) {
  for (let i = 1; i < a.length; i++) face([a[i-1],a[i],b[i],b[i-1]], color, 0, light)
}

// The arch is a pair of tangent curves with a distinct crown point.
function contour([x,r,y,s,h], w = 0) {
  const half = sign => Array.from({ length: 7 }, (_, i) => {
    const t = i / 6
    return [x + sign * (r+w) * (1-t*t), s + (h+w-s) * (1.5*t-0.5*t*t)]
  })
  return [[x-r-w,y], ...half(-1), ...half(1).slice(0,6).reverse(), [x+r+w,y]]
}

function pierce({ face }, polygon, holes, z, color, kind = 0) {
  const points = polygon.slice(), starts = []
  for (const opening of holes) {
    starts.push(points.length)
    points.push(...contour(opening))
  }
  const triangles = earcut(points.flat(), starts)
  for (let i=0; i<triangles.length; i+=3)
    face(triangles.slice(i,i+3).map(j => [...points[j],z]), color, kind)
}

function arch(f, hole, portal = false, niche = false) {
  const [x,r,y,s] = hole, back = wall - (portal ? 0.82 : niche ? 0.29 : 0.44)
  const rim = (w,z) => contour(hole,w).map(p => [...p,z])
  const thick = portal ? 0.39 : r < 0.8 ? 0.18 : 0.29
  strip(f,rim(0,back),rim(0,wall-0.13),shadow,0.71)
  strip(f,rim(0,wall-0.13),rim(thick*0.41,wall+0.16),light)
  strip(f,rim(thick*0.41,wall+0.16),rim(thick*0.55,wall+0.12),shadow)
  strip(f,rim(thick*0.55,wall+0.12),rim(thick,wall+0.22),light)
  strip(f,rim(thick,wall+0.22),rim(thick,wall),stone,0.78)
  f.face([[x-r,y,wall],[x+r,y,wall],[x+r,y,back],[x-r,y,back]],stone)
  pierce(f,contour(hole),[],back,niche ? brown : glass,niche ? 0 : 9.375)
  for (const sign of [-1,1]) {
    const c = x + sign*(r+thick/2)
    f.box(c-thick*0.73,s-0.095,wall,c+thick*0.73,s+0.04,wall+0.29,stone)
  }
}

// Distinct measured pitch on each side of the nave; the aisles have lower, shallower roofs.
function shell(f, { fit, front }) {
  const { face, length: w } = f
  const D = 30.9909, height = (i,x,d) => {
    const [a,b,c] = fit.planes[i]
    return a + b*x + c*d
  }
  function section(d) {
    const t = d / D, ridge = 11.385 - 0.225*t
    const marks = [0,6.02,6.02,ridge,16.68,16.68,w]
    return marks.map((v,i) => {
      const x = i === 3 ? v : v-0.25994*t
      return [x,height([0,0,1,1,2,3,3][i],x,d),-d]
    })
  }
  const a = section(-wall), b = section(D), foot = ([x,,z]) => [x,-0.63,z]
  for (let i=0; i<6; i++) {
    const step = i===1 || i===4
    face([a[i],a[i+1],b[i+1],b[i]], step ? brown : 0x525052, step ? 0 : 5)
    if (!step) face([b[i],b[i+1],foot(b[i+1]),foot(b[i])], brown)
  }
  for (const i of [0,6]) face([a[i],b[i],foot(b[i]),foot(a[i])], brown)

  const { portals, aisle, slits, lancets, great, niches } = front
  const rows = [
    [portals[0],aisle[0]],
    [portals[1],great,...niches,...slits.map(x => [x,0.45,2.62,4.4,5.46]),
      ...lancets.map(x => [x,0.53,8.63,10.61,11.58])],
    [portals[2],aisle[1]],
  ]
  const profiles = [
    [[0,13.23],[6.02,18.1]],
    [[6.02,19.48],[11.38,fit.crest],[16.68,19.48]],
    [[16.68,18.1],[w,13.23]],
  ]
  for (const [i,profile] of profiles.entries()) {
    const l = profile[0][0], r = profile.at(-1)[0], holes = rows[i]
    pierce(f,[[l,-0.63],...profile,[r,-0.63]],holes,wall,ashlar)
    for (const hole of holes) arch(f,hole,portals.includes(hole),niches.includes(hole))
    const line = (h,z) => profile.map(([x,y]) => [x,y+h,z])
    strip(f,line(0,wall+0.17),line(0,-1.05),stone)
    strip(f,line(-0.19,wall+0.17),line(0,wall+0.17),light)
    strip(f,line(0,-1.05),line(-4,-1.05),brown)
    for (const [x,y] of [profile[0],profile.at(-1)])
      face([[x,y,wall],[x,y,-1.05],[x,y-4,-1.05],[x,y-4,wall]],brown)
    for (const h of [8.35,12.36]) {
      f.box(l,h-0.14,wall-0.03,r,h+0.08,wall+0.18,stone)
      f.box(l,h+0.08,wall-0.03,r,h+0.17,wall+0.27,light)
    }
  }
}

function ring(f,x,y,r,z,color,steps=12) {
  const line = t => Array.from({length:steps+1}, (_,i) => {
    const a = i * 2*Math.PI / steps
    return [x + t*Math.cos(a), y + t*Math.sin(a), z]
  })
  strip(f,line(r),line(r*0.79),color)
}

function flower(f,x,y,r,z,n,color) {
  for (let i=0;i<n;i++) {
    const a = 2 * Math.PI * i / n
    ring(f,x+r*Math.sin(a),y+r*Math.cos(a),r*0.72,z,color,10)
  }
}

function tracery(f,[x,r,y,s,h],large) {
  const scale = large ? 0.68 : 0.32, z = wall-0.346
  const cy = large ? 15.03 : y+1.07
  ring(f,x,cy,scale*2.83,z,wood,24)
  ring(f,x,cy,scale*1.32,z+0.011,stone,20)
  flower(f,x,cy,scale*1.99,z+0.021,large ? 9 : 6,wood)
  flower(f,x,cy,scale*0.72,z+0.029,4,stone)
  if (large) {
    for (const [i,j] of [[0,3.66],[-1.44,2.78],[1.44,2.78],[-2.59,-2.39],[2.59,-2.39]])
      ring(f,x+scale*i,cy+scale*j,0.278,z+0.026,wood)
    panel(f,x-0.04,y,x+0.04,h-0.24,z+0.037,wood)
  }
}

function entry(f,portal) {
  const [x,r,y,s,h] = portal, { face,box } = f
  const a = x-r, b = x+r, wide = r>1.6, z = wall-0.75
  const half = wide ? 0.67 : 0.5
  ring(f,x,s+(h-s)*0.34,(h-s)*0.316,z,wood,16)
  flower(f,x,s+(h-s)*0.34,(h-s)*0.195,z+0.021,5,wood)
  box(a,y,z-0.03,b,4.17,z+0.094,wood)
  box(a-0.07,4.14,z-0.05,b+0.07,4.28,wall+0.12,shadow)
  for (const sign of [-1,1]) {
    const c = x + sign*half
    panel(f,c-half+0.06,y+0.25,c+half-0.06,4,z+0.112,0x926039)
    panel(f,c-half+0.11,y+1.32,c+half-0.11,3.92,z+0.13,glass)
    box(c-sign*(half-0.11)-0.034,2.17,z+0.18,c-sign*(half-0.11)+0.034,2.77,z+0.25,stone)
    // Open red leaves frame the deeper pair. Lattice remains visible from the street.
    const hinge = x+sign*(r-0.063), tip = hinge-sign*0.61
    function leaf(t,y,off=0) { return [hinge+(tip-hinge)*t,y,wall+0.067+t*0.49+off] }
    function part(l,y,r,h,d,color) {
      face([leaf(l,y,d),leaf(r,y,d),leaf(r,h,d),leaf(l,h,d)],color)
    }
    part(0,y,1,4.14,0,0xcd1b32)
    part(0.096,2.17,0.904,4.03,0.017,iron)
    for (const t of [0.28,0.5,0.72]) part(t,2.17,t+0.037,4.03,0.031,shadow)
  }
  const run = 0.284, n = 7
  for (let i=0;i<n;i++) {
    const h = y*(1-i/n), d = wall+0.22+(i+1)*run
    box(a,-0.57,i ? d-run-0.003 : -1.35,b,h,d,0x585052)
    box(a,h-0.043,d-0.02,b,h,d+0.039,0x958b84)
  }
  for (const sign of [-1,1]) {
    const c = x+sign*r
    box(c-0.18,-0.58,wall,c+0.18,y+0.07,1.72,stone)
    box(c-0.22,y+0.07,wall,c+0.22,y+0.18,1.81,light)
  }
  for (const cx of [a+0.176,x,b-0.176]) {
    const at = t => [cx,y+0.9-t*(y-0.22),wall+0.4+t*1.69]
    for (const t of [0,0.5,1]) {
      const [u,h,d] = at(t)
      box(u-0.023,h-1.07,d-0.023,u+0.023,h,d+0.023,iron)
    }
    const [p,q] = [at(0),at(1)]
    const offset = ([x,y,z],a,b) => [x+a,y+b,z]
    for (const sign of [-1,1]) {
      const side = 0.029*sign
      face([offset(p,side,0),offset(p,side,0.066),offset(q,side,0.066),offset(q,side,0)],iron)
    }
    face([offset(p,-0.029,0.066),offset(p,0.029,0.066),offset(q,0.029,0.066),offset(q,-0.029,0.066)],iron)
  }
}

function pier(f,x,tall) {
  const { box, face } = f, r = tall ? 0.592 : 0.38, cap = tall ? 25.67 : 16.83
  const slab = (w,y,h,d,color) => box(x-w,y,-1.14,x+w,h,d,color)
  slab(r+0.14,-0.64,1.88,0.58,brown)
  for (const y of [0.43,1.36,1.83]) slab(r+0.18,y,y+0.21,0.63,stone)
  slab(r,1.99,cap-1.51,0.38,ashlar)
  for (let i=0;i<(tall?24:14);i++) slab(r+0.008,2.08+i*0.839,2.49+i*0.839,0.394,light)
  for (const y of tall ? [2.16,8.35,12.36,16.32,21.5] : [2.16,8.35,12.36]) {
    slab(r+0.077,y-0.125,y+0.052,0.475,stone)
    slab(r+0.122,y+0.052,y+0.136,0.52,light)
  }
  for (const dx of [-r+0.091,r-0.091]) box(x+dx-0.11,1.98,0.358,x+dx+0.11,cap-1.42,0.429,stone)
  if (tall) {
    slab(r+0.009,16.47,21.34,0.41,stone)
    for (const dx of [-0.29,0,0.29])
      box(x+dx-0.023,16.46,0.418,x+dx+0.023,21.32,0.487,light)
  }
  slab(r+0.085,cap-2.2,cap-1.75,0.521,light)
  slab(r+0.16,cap-1.78,cap-1.57,0.608,stone)
  const tip = [x,cap,-0.18], edges = [[-r,0.47],[r,0.47],[r,-0.97],[-r,-0.97]]
  for (let i=0;i<4;i++) {
    const point = j => [x+edges[j%4][0],cap-1.57,edges[j%4][1]]
    face([point(i),point(i+1),tip],light,0,[1,0.8,0.69,0.86][i])
  }
  face([[x-r,cap-1.57,0.59],[x+r,cap-1.57,0.59],[x,cap-0.89,0.59]],light)
  face([[x-r*0.76,cap-1.55,0.6],[x+r*0.76,cap-1.55,0.6],[x,cap-1.07,0.6]],shadow)
}

function details(f, { front, fit }) {
  const { box, face } = f
  box(6.2,19.45,wall-0.08,16.32,19.63,wall+0.18,stone)
  for (const [x,r,y,s,h] of front.niches) {
    const scale = (h-y)/3
    box(x-r*0.88,y-0.09,wall-0.29,x+r*0.88,y+0.11,wall+0.084,stone)
    const at = (i,j,z) => [x+i*scale,y+j*scale,wall+z]
    for (const sign of [-1,1]) {
      face([at(0,0.11,0.025),at(0.39*sign,0.11,-0.09),at(0.295*sign,1.82,-0.1),at(0,2.15,0.025)],light,0,sign>0 ? 1 : 0.81)
    }
    face([at(0,1.98,0.028),at(0.205,2.33,0.04),at(0,2.62,0.03),at(-0.205,2.33,0.04)],stone)
  }
  box(10.77,25,-1.18,11.99,25.84,wall,stone)
  box(10.94,25.83,-1.07,11.82,26.17,wall+0.06,light)
  box(11.09,26.17,-1,11.67,26.53,wall,stone)
  box(11.28,26.52,-0.88,11.48,fit.cross,-0.61,shadow)
  box(10.59,27.49,-0.85,12.17,27.68,-0.6,shadow)
  for (const x of [8.07,14.69]) {
    flower(f,x,7.15,0.264,wall+0.04,5,light)
    flower(f,x,18.05,0.272,wall+0.04,4,light)
    box(x-0.56,-0.39,wall,x+0.56,1.97,0.43,brown)
    panel(f,x-0.43,0.015,x+0.43,1.71,0.449,0x8d1b28)
    box(x-0.6,1.82,wall,x+0.6,2.02,0.49,stone)
    box(x-0.36,2.09,-0.32,x+0.36,2.38,0.25,iron)
  }
  // Shallow curved bands over the smaller lights, under the straight aisle verges.
  for (const [x,w,sign] of [[1.07,4.76,1],[20.48,3.84,-1]]) {
    const course = y => Array.from({length:13}, (_,i) => {
      const a = i*Math.PI/24
      return [x+sign*w*(1-Math.cos(a)),12.55+y+3.03*Math.sin(a),wall+0.092]
    })
    strip(f,course(0),course(0.24),stone)
    strip(f,course(0.24),course(0.3),light)
  }
  for (const x of [3.52,18.54]) flower(f,x,13.74,0.298,wall+0.04,3,stone)
  box(5.77,2.56,0.425,6.77,3.88,0.573,iron)
  panel(f,5.84,2.67,6.7,3.79,0.58,0x692928)
  for (const y of [3,3.21,3.46,3.62]) panel(f,5.99,y,6.55,y+0.027,0.59,stone)
  for (const x of front.piers) {
    box(x-0.076,3.91,0.39,x+0.076,4.34,0.66,iron)
    box(x-0.16,4.24,0.51,x+0.16,4.67,0.79,0xeac082,9.25)
    box(x-0.2,4.67,0.42,x+0.2,4.82,0.85,iron)
  }
  box(16.31,5.55,0.38,16.39,7.25,1.04,iron)
  box(16.22,5.46,0.99,16.48,7.94,1.18,0xffe1e3,9.25)
  box(15.64,7.12,1.01,17.06,7.36,1.19,0xffe1e3,9.25)
}

export function draw(m,spec) {
  const { ring, front } = spec
  const f = rowFrame(m,ring[0],ring[1],-0.68)
  shell(f,spec)
  for (const x of front.piers) pier(f,x,true)
  for (const x of [0.52,f.length-0.52]) pier(f,x,false)
  for (const p of front.portals) entry(f,p)
  tracery(f,front.great,true)
  for (const p of front.aisle) tracery(f,p,false)
  details(f,spec)
}
