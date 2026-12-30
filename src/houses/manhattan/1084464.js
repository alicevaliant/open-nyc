import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const brick = 0x955347, recess = 0x673a35, red = 0x834638
const cream = 0xe9d6b8, trim = 0xcbb295, shadow = 0x93755e, leaf = 0x528773
const pi = Math.PI

export function draw(batch, spec) {
  const frame = rowFrame(batch, ...spec.ring.slice(0, 2), -0.9)
  const { box, face, length } = frame
  const { dome, nave, transept, columns, roundel } = spec.fit
  const [cx, cd, peak, k] = dome
  const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
  const u = (bx - ax) * TILE / 4096 / length, v = (bz - az) * TILE / 4096 / length
  const plan = spec.ring.map(([x, z]) => [
    ((x - ax) * u + (z - az) * v) * TILE / 4096,
    ((z - az) * u - (x - ax) * v) * TILE / 4096,
  ])
  const quad = (l, b, r, t, z, color, kind = 0) =>
    face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], color, kind)
  // Open porch: fold the wall behind the columns, carry the roof across it.
  const sill = 0.68, deck = 11.18
  const walls = [[0,0],[3.14,0],[3.14,-3.48],[14.86,-3.48],[14.86,0],...plan.slice(1)]
  for (const [i, [x,z]] of walls.entries()) {
    const [X,Z] = walls[(i+1)%walls.length]
    face([[x,-0.45,z],[X,-0.45,Z],[X,deck,Z],[x,deck,z]],
      i >= 1 && i <= 3 ? recess : brick, 0, i < 5 ? 1 : 0.86)
  }
  const roof = earcut(plan.flat())
  for (let i = 0; i < roof.length; i += 3) {
    face(roof.slice(i,i+3).map(j => [plan[j][0],deck,plan[j][1]]),0x867f72)
  }
  // Two independent laser ridges, with small measured transverse drifts.
  function gable([axis, drift, height, pitch], start, end, half, cross) {
    function point(d, offset, h = height - pitch*Math.abs(offset)) {
      const x = axis + d*drift + offset
      return cross ? [d,h,-x] : [x,h,-d]
    }
    for (const w of [-half,half]) {
      face([point(start,w,deck),point(end,w,deck),point(end,w),point(start,w)],red)
      face([point(start,w),point(end,w),point(end,0),point(start,0)],leaf,0,w<0 ? 0.86 : 1)
    }
    for (const d of [start,end]) {
      face([point(d,-half,deck),point(d,half,deck),point(d,half),point(d,-half)],brick)
      face([point(d,-half),point(d,half),point(d,0)],brick)
    }
  }
  gable(nave,3.45,37.08,5.85,false)
  gable(transept,-3.22,21.38,5.8,true)
  for (let i=13; i<19; i++) {
    const edge = y => [i,i+1].map(j => [plan[j][0],y,plan[j][1]])
    face([...edge(deck),...edge(13.9).reverse()],red)
    face([...edge(13.9),[9.35,16.4,-37]],leaf)
  }

  // Surfaces of revolution around a vertical axis. The half-step places a
  // flat face of the sixteen-sided drum on the chapel axis.
  function turn(x,z,n,profile) {
    const p = (i,r,h) => {
      const a = (i-0.5)*2*pi/n
      return [x+r*Math.sin(a),h,z+r*Math.cos(a)]
    }
    for (let j=1; j<profile.length; j++) {
      const [r,y] = profile[j-1], [s,h,c] = profile[j]
      for (let i=0; i<n; i++) {
        const pts = [p(i,r,y),p(i+1,r,y),p(i+1,s,h)]
        if (s) pts.push(p(i,s,h))
        face(pts,c,0,0.9+0.1*Math.cos(2*pi*i/n))
      }
    }
  }
  turn(cx,-cd,16,[[9.16,deck],[9.16,23.97,red],[9.4,24.1,trim],[9.4,24.28,brick],
    [9.76,24.38,recess],[9.76,24.58,leaf],[8.19,24.8,leaf],[8.19,26.2,red],
    [8.42,26.37,shadow],[8.42,26.52,leaf],[7.7,26.52,leaf],[7.7,26.0,leaf]])
  turn(cx,-cd,32,[8,7,6,5,4,3,2,1.1].map(r => [r,peak-k*r*r,leaf]))
  // Tangent arches with alternating brick voussoirs and inset glazing.
  function arch(at, w, spring, bottom, rim, glass, kind = 9.375) {
    const arc = (i,r,z) => at(r*Math.cos(i*pi/10),spring+r*Math.sin(i*pi/10),z)
    const outer = w+rim
    for (let i=0; i<10; i++) {
      face([at(0,spring,0.02),arc(i,w,0.02),arc(i+1,w,0.02)],glass,kind)
      face([arc(i,w,0.02),arc(i,w,0.13),arc(i+1,w,0.13),arc(i+1,w,0.02)],recess)
      face([arc(i,w,0.13),arc(i,outer,0.13),arc(i+1,outer,0.13),arc(i+1,w,0.13)],i%2 ? red : brick)
    }
    face([at(-w,bottom,0.02),at(w,bottom,0.02),at(w,spring,0.02),at(-w,spring,0.02)],glass,kind)
    for (const j of [-1,1]) {
      face([at(j*w,bottom,0.02),at(j*w,spring,0.02),at(j*w,spring,0.13),at(j*w,bottom,0.13)],recess)
      face([at(j*w,bottom,0.13),at(j*w,spring,0.13),at(j*outer,spring,0.13),at(j*outer,bottom,0.13)],brick)
    }
  }
  for (let i=0; i<16; i++) {
    const a = i*pi/8, radius = 9.16*Math.cos(pi/16)
    arch((x,y,z) => [cx+(radius+z)*Math.sin(a)+x*Math.cos(a),y,
      -cd+(radius+z)*Math.cos(a)-x*Math.sin(a)],0.83,22.31,18.75,0.34,0x27323f)
    turn(cx+9.12*Math.sin(a+pi/16),-cd+9.12*Math.cos(a+pi/16),8,
      [[0.35,18.1],[0.35,23.52,brick],[0.43,23.6,trim],[0.43,23.83,shadow],[0.35,24,trim]])
  }
  turn(cx,-cd,12,[[1.22,30],[1.22,30.44,leaf],[0.8,30.52,trim],[0.8,32.93,0x393637],
    [1.18,33.03,trim],[1.18,33.24,leaf],[0.83,33.58,leaf],[0,33.99,leaf]])
  for (let i=0; i<10; i++) turn(cx+Math.sin(i*pi/5),-cd+Math.cos(i*pi/5),6,[[0.12,30.4],[0.12,33.1,trim]])
  box(cx-0.1,33.83,-cd-0.1,cx+0.1,34.98,-cd+0.1,leaf)
  box(cx-0.38,34.4,-cd-0.07,cx+0.38,34.59,-cd+0.07,leaf)

  // Pavement, entry recess and the four tapered shafts under the frieze.
  box(3.12,-0.4,-3.5,14.88,sill,0.63,trim)
  for (let j=1; j<=5; j++) box(3.15,-0.35,0.63+(j-1)*0.32,14.85,sill*(6-j)/6,0.63+j*0.32,cream)
  box(3.14,8.61,-3.49,14.86,deck-0.06,0.03,shadow)
  box(7.43,sill,-3.5,10.57,6.4,-3.32,trim)
  box(7.2,5.53,-3.35,10.8,5.78,-3.19,shadow)
  for (const [j,h] of [6.12,6.36,6.67].entries()) box(7.2-j*0.12,h,-3.45,10.8+j*0.12,h+0.19,-3.09+j*0.06,cream)
  quad(7.7,sill,10.3,5.38,-3.29,0x20191b)
  for (const x of [3.33,13.66]) quad(x,sill,x+1,3.4,-3.42,0x462622)
  for (const x of columns) {
    box(x-0.69,sill,-0.7,x+0.69,0.91,0.63,cream)
    turn(x,0,16,[[0.65,0.91],[0.65,1.01,trim],[0.56,1.11,cream],[0.51,1.18,trim],
      [0.44,8.12,cream],[0.51,8.21,trim],[0.53,8.38,cream],[0.61,8.5,trim]])
    box(x-0.64,8.48,-0.6,x+0.64,8.68,0.62,cream)
    for (const j of [-1,1]) turn(x+j*0.44,0.43,8,[[0.09,8.24],[0.17,8.37,shadow],[0.18,8.51,cream]])
  }
  box(0,8.67,-0.5,length,10.95,0.18,cream)
  for (const [h,t,d,c] of [[8.6,8.76,0.3,trim],[8.87,9.01,0.28,trim],[9.04,9.11,0.25,shadow],
    [10.04,10.23,0.31,trim],[10.24,10.55,0.51,shadow],[10.55,11.17,0.62,trim]]) {
    box(-0.06,h,-0.25,length+0.06,t,d,c)
  }
  lettering(frame,'PRO ECCLESIA DEI',9,9.27,0.207,8.62,0.51,0x554239,0.85,0)
  for (const x of [4.17,6.68,11.93,13.83]) quad(x-0.042,9.48,x+0.042,9.56,0.21,shadow)
  for (const x of [1.59,16.41]) {
    // A shallow blind niche, not another entrance.
    quad(x-1.14,0.47,x+1.14,8.12,0.026,recess)
    quad(x-1.08,0.48,x+1.08,8.01,0.05,red)
    arch((a,b,c) => [x+a,b,c+0.06],0.69,3.78,0.65,0.2,0x583635,0)
    quad(x-0.55,0.65,x+0.55,3.85,0.12,red)
    for (let j=0; j<30; j++) {
      const y = 4.96+0.1*j
      quad(x-1.06,y,x+1.06,y+0.013,0.065,0x9a5e51)
    }
    quad(x-1.13,9.12,x+1.13,10.02,0.22,0x59443b)
    for (const j of [-1,1]) {
      const c = x+j*0.72
      face([[c-0.14,9.57,0.24],[c,9.42,0.24],[c+0.14,9.57,0.24],[c,9.72,0.24]],trim)
    }
    quad(x-0.29,9.51,x+0.29,9.63,0.24,trim)
    quad(x-0.06,9.28,x+0.06,9.86,0.25,trim)
    box(x-1.61,11.16,-0.25,x-0.54,12.05,0.4,trim)
    box(x+0.54,11.16,-0.25,x+1.61,12.05,0.4,trim)
    box(x-0.15,11.16,-0.25,x+0.15,12.05,0.4,trim)
  }
  box(-0.06,11.92,-0.25,length+0.06,12.19,0.48,cream)
  box(-0.12,12.19,-0.29,length+0.12,12.27,0.53,shadow)
  for (const x of [6.79,11.21]) box(x-0.45,11.16,-0.25,x+0.45,11.92,0.39,cream)
  for (const [l,r] of [[3.2,6.34],[7.24,10.76],[11.66,14.8]]) {
    for (let i=0; i<9; i++) turn(l+(i+0.5)*(r-l)/9,0.16,6,
      [[0.13,11.16],[0.08,11.42,trim],[0.14,11.62,cream],[0.08,11.78,trim],[0.1,11.92,cream]])
  }
  // Roundel behind the balusters. Pale projecting stepped rings around a
  // flush warm disc; the image inside cannot be resolved in this view.
  const [x,y,r] = roundel
  function ring(i,radius,z) {
    return [x+radius*Math.cos(i*pi/24),y+radius*Math.sin(i*pi/24),z]
  }
  for (let i=0; i<48; i++) {
    face([[x,y,-3.37],ring(i,r-0.26,-3.37),ring(i+1,r-0.26,-3.37)],0xd2af98)
    const bands = [[r-0.26,-3.37],[r-0.18,-3.18,cream],[r,-3.12,i%2?trim:cream],[r+0.08,-3.41,shadow]]
    for (let j=1; j<bands.length; j++) {
      const [a,b] = bands[j-1], [c,d,color] = bands[j]
      face([ring(i,a,b),ring(i+1,a,b),ring(i+1,c,d),ring(i,c,d)],color)
    }
  }
  for (const j of [-1,1]) {
    const e = 9+j*5.86
    face([[9,18.24,-3.29],[e,16.04,-3.22],[e,15.74,-3.22],[9,17.94,-3.29]],trim)
    face([[9,18.33,-3.22],[e,16.13,-3.14],[e,16.03,-3.14],[9,18.23,-3.22]],cream)
    const a = 9+j*3.73
    box(a-0.13,11.2,-3.52,a+0.13,15.77,-3.32,trim)
    face([[a,15.77,-3.3],[9+j*2,16.42,-3.3],[9+j*2,16.05,-3.3],[a,15.42,-3.3]],cream)
    box(9+j*5-0.9,15.53,-3.51,9+j*5+0.9,15.8,-3.1,trim)
  }
  box(8.88,18.2,-3.54,9.12,19.35,-3.15,cream)
  box(8.62,18.87,-3.49,9.38,19.12,-3.17,cream)
}
