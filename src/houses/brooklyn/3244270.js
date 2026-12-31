import { rowFrame } from '../../row-frame.js'
import { rectReveal } from '../../kit/sash.js'
import { archHead } from '../../kit/arches.js'
import { traceryBar } from '../../kit/rake.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'

// Jewish Center of Brighton Beach. Positive local z is out toward Ocean Parkway.
const ashlar = 0xc69969, buff = 0xd3aa78, sand = 0xe7c595, joint = 0xa97e53
const limestone = 0xb9a381, tread = 0x999388, coping = 0xc7b691, pale = 0xf0dbad
const bronze = 0x664537, door = 0x50332d, reveal = 0x402e27, pane = 0x30373e
const roof = 0x79736b, green = 0x587165

function shell({ face }, patches) {
  // Each patch is convex; only perimeter edges drop to the ground.
  const wall = (p,q) => face([p,q,[q[0],-0.63,q[2]],[p[0],-0.63,p[2]]], joint, 0, 0.91)
  for (const patch of patches) {
    for (let i = 1; i < patch.length-1; i++) face([patch[0],patch[i],patch[i+1]],roof,5)
  }
  const outline = [[21.9543,16.5107,0],[21.6444,16.8847,-0.6648],[15.9643,16.1282,-12.8479],
    [14.686,17.1605,-12.2041],[6.0452,17.2484,-27.25],[5.0275,17.8883,-27.25],
    [3.5224,17.34,-27.25],[-14.0892,17.34,-27.25],[-15.119,16.6302,-27.25],
    [-10.7361,16.6293,-19.3503],[-0.1147,16.627,-0.2067],[0,16.5107,0]]
  for (let i=1; i<outline.length; i++) wall(outline[i-1],outline[i])
  const rear = (v,h) => v.map(([x,d]) => [x,h,-d])
  const a=rear([[-15.119,27.25],[-5.5,27.25],[-5.5,30.7853],[-17.3731,31.3127]],7.1)
  const b=rear([[-5.5,27.25],[6.0452,27.25],[4.264,30.3517],[-5.5,30.7853]],10.1)
  for (const v of [a,b]) {
    face(v,roof,5)
    wall(v[2],v[3])
  }
  wall(a[0],a[3])
  wall(b[0],b[3])
  wall(b[1],b[2])
}

function penthouse(f) {
  const { face, box } = f
  const ring = y => [[14.5,y,-6.1],[18.96,y,-6.1],[15.98,y,-12.16],[11.52,y,-12.16]]
  const top=ring(22.38), foot=ring(16.5)
  face(top,roof,5)
  for (let i=0; i<4; i++) {
    const j=(i+1)%4
    face([foot[i],foot[j],top[j],top[i]],buff,0,i===0 ? 1 : 0.81)
  }
  for (let i=0; i<13; i++) panel(f,14.5,19.13+i*0.24,18.96,19.16+i*0.24,-6.083,joint)
  panel(f,15.71,20.68,16.86,21.99,-6.04,bronze)
  panel(f,15.8,20.75,16.77,21.88,-6.02,pane,9.375)
  box(15.77,21.1,-6.03,16.8,21.17,-5.97,bronze)
  box(14.42,22.31,-6.24,18.99,22.43,-5.98,green)
  box(18.08,16.8,-6.85,18.74,23.86,-5.73,buff)
  for (let i=0; i<11; i++) box(18.06,19.11+i*0.43,-6.87,18.76,19.15+i*0.43,-5.71,joint)
  box(18.01,23.79,-6.91,18.8,23.93,-5.66,limestone)
}

function shaft({ face }, x, z, y, h, bottom, top, color, sides=10) {
  const at = (i,r,Y) => [x+r*Math.cos(i*2*Math.PI/sides),Y,z+r*Math.sin(i*2*Math.PI/sides)]
  for (let i=0; i<sides; i++) {
    face([at(i,bottom,y),at(i+1,bottom,y),at(i+1,top,h),at(i,top,h)],color,0,0.89+0.13*Math.sin(i*2*Math.PI/sides))
  }
}

function loggia(f) {
  const { length: w, face, box } = f
  // Actual recessed gallery behind the columns, with returns and a soffit.
  const l=4.26, r=17.41
  panel(f,0,11.8,l,15.22,0,ashlar)
  panel(f,r,11.8,w,15.22,0,ashlar)
  panel(f,l,13.13,r,15.22,-1.84,0x694d3e)
  for (const x of [l,r]) face([[x,11.8,0],[x,15.22,0],[x,15.22,-1.84],[x,11.8,-1.84]],joint)
  face([[l,15.22,0],[r,15.22,0],[r,15.22,-1.84],[l,15.22,-1.84]],bronze)
  face([[l,11.8,0],[r,11.8,0],[r,11.8,-1.84],[l,11.8,-1.84]],limestone)
  box(-0.04,11.48,-0.08,w+0.04,11.8,0.27,limestone)
  box(-0.06,11.43,-0.08,w+0.06,11.51,0.32,joint)
  const axes = [4.26,6.84,9.5,12.31,14.92,17.41]
  for (const [i,x] of axes.entries()) {
    if (i===0 || i===5) box(x-0.19,11.77,-0.12,x+0.19,15.23,0.19,buff)
    else shaft(f,x,0.04,11.94,15.08,0.216,0.173,sand,12)
    box(x-0.244,11.76,-0.2,x+0.244,11.95,0.29,sand)
    box(x-0.226,15.02,-0.16,x+0.226,15.16,0.24,limestone)
    box(x-0.297,15.15,-0.2,x+0.297,15.27,0.31,sand)
    if (i===5) break
    const next=axes[i+1], mid=(x+next)/2
    panel(f,mid-0.44,13.83,mid+0.44,15.18,-1.79,reveal)
    panel(f,mid-0.35,13.91,mid+0.35,15.1,-1.77,pane,9.375,0.72)
    panel(f,mid-0.36,14.46,mid+0.36,14.54,-1.74,bronze)
    box(mid-0.47,13.76,-1.86,mid+0.47,13.85,-1.67,0x916f55)
    // Two broad heads alternate with three narrow ones just above the rail.
    const radius = i===1 || i===3 ? 0.72 : 0.43
    const a=mid-radius, b=mid+radius
    panel(f,x,11.8,a,13.13,-1.84,0x856347)
    panel(f,b,11.8,next,13.13,-1.84,0x856347)
    rectReveal(f,a,11.8,b,13.13,{ from:-1.84, to:-2.04, color:reveal })
    panel(f,a,11.8,b,13.13,-2.04,0x2c2221)
    box(x+0.19,12.25,-0.08,next-0.19,12.335,0.145,bronze)
    for (const post of [x+0.45,next-0.45]) box(post-0.115,11.79,-0.09,post+0.115,12.29,0.115,limestone)
    for (let j=0; j<5; j++) {
      const p=x+0.697+j*(next-x-1.394)/4
      shaft(f,p,0.025,11.8,11.99,0.053,0.096,pale,6)
      shaft(f,p,0.025,11.99,12.19,0.096,0.044,pale,6)
      shaft(f,p,0.025,12.19,12.26,0.044,0.086,pale,6)
    }
  }
  panel(f,0,15.22,w,16.51,0,ashlar)
  box(0,15.26,-0.05,w,15.38,0.29,limestone)
  box(-0.13,15.95,-0.09,w+0.13,16.33,0.51,joint)
  for (let i=0; i<33; i++) {
    const x=0.36+i*(w-0.72)/32
    box(x-0.11,15.85,0,x+0.11,16.21,0.58,limestone)
  }
  box(-0.18,16.28,-0.07,w+0.18,16.43,0.69,bronze)
  box(-0.2,16.43,-0.07,w+0.2,16.53,0.74,green)
}

// Each leaf has its own little half-round light below the large fan.
function leaf(f, x) {
  const spring=5.79, radius=0.315, rise=0.275, stile=0.441
  const wood=0x513d3c
  panel(f,x-stile,3.8,x+stile,spring,-0.2,wood)
  panel(f,x-stile,spring,x-radius,6.42,-0.2,wood)
  panel(f,x+radius,spring,x+stile,6.42,-0.2,wood)
  // Keep the spandrels on the door plane, not the plane of the stone wall.
  const plane = { face: (points,...style) => f.face(points.map(([u,h,z]) => [u,h,z-0.2]),...style) }
  archHead(plane,{ x, spring, radius, rise, segments:8 }, head => {
    head.spandrel(6.42,wood)
    head.band(0,0,0,-0.05,reveal)
    head.fan(-0.05,0x211f27,9.375)
  })
  f.box(x-radius,spring-0.045,-0.25,x+radius,spring,-0.176,bronze)
  for (const t of [Math.PI/4,Math.PI/2,3*Math.PI/4]) {
    traceryBar(f,[x,spring],[x+radius*Math.cos(t),spring+rise*Math.sin(t)],0.036,-0.217,bronze)
  }
}

function keystone({face,box}, x) {
  // Splayed ridges cast alternating light and dark facets, broadening toward the cap.
  const rib = (i,top) => {
    const lip = i%2 ? 0.092 : 0
    return top ? [x+i*0.052,8.44,0.16+lip] : [x+i*0.03,7.72,0.048+lip]
  }
  for (let i=-5; i<5; i++) {
    face([rib(i,false),rib(i+1,false),rib(i+1,true),rib(i,true)],limestone,0,i%2 ? 0.62 : 1.02)
  }
  for (const i of [-5,5]) face([rib(i,false),rib(i,true),[x+i*0.052,8.44,0],[x+i*0.03,7.72,0]],joint)
  box(x-0.28,8.42,0,x+0.28,8.5,0.29,buff)
  box(x-0.17,7.68,-0.025,x+0.17,7.75,0.154,sand)
}

function fan(f, x) {
  const { face, box } = f, y=6.63, r=0.95, rise=7.72-y
  const p=(i,a,z) => [x+a*Math.cos(i*Math.PI/24),y+a*rise/r*Math.sin(i*Math.PI/24),z]
  for (let i=0; i<24; i++) {
    face([[x,y,-0.24],p(i,r,-0.24),p(i+1,r,-0.24)],door)
    face([p(i,r,-0.24),p(i+1,r,-0.24),p(i+1,r,0),p(i,r,0)],reveal)
    const a=p(i,r,0), b=p(i+1,r,0)
    face([a,b,[b[0],8.61,0],[a[0],8.61,0]],ashlar)
    face([p(i,r,0.029),p(i,1.04,0.029),p(i+1,1.04,0.029),p(i+1,r,0.029)],buff)
  }
  // Four flaring rays on each side of the crown, with a dark gap on axis.
  for (let i=0; i<8; i++) {
    const a=3*i+0.82, b=3*i+2.18
    const ray = z => [p(a,0.366,z),p(a,0.82,z),p(b,0.82,z),p(b,0.366,z)]
    const back=ray(-0.24), front=ray(-0.184)
    face(front,0x957763)
    for (let j=0; j<4; j++) {
      const k=(j+1)%4
      face([back[j],back[k],front[k],front[j]],bronze)
    }
  }
  for (const a of [-0.93,0.93]) box(x+a-0.032,3.8,-0.26,x+a+0.032,y,0,bronze)
  panel(f,x-r,3.8,x+r,y,-0.26,reveal)
  for (const dx of [-0.456,0.456]) leaf(f,x+dx)
  box(x-0.041,3.8,-0.251,x+0.041,6.41,-0.149,0x775244)
  box(x-r,6.31,-0.26,x+r,y,-0.12,bronze)
  box(x-r,6.48,-0.17,x+r,6.55,-0.085,reveal)
  keystone(f,x)
}

function screen(f, x) {
  const { face } = f, y=9.90
  panel(f,x-0.41,y-0.46,x+0.41,y+0.46,0.018,buff)
  panel(f,x-0.37,y-0.42,x+0.37,y+0.42,0.028,reveal)
  const at = (i,r) => [x+r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3),0.08]
  for (let j=0; j<6; j++) {
    const a=(2*j)%6, b=(a+2)%6, offset=j<3 ? 0 : 1
    const i=a+offset, k=b+offset
    face([at(i,0.41),at(k,0.41),at(k,0.30),at(i,0.30)],sand)
  }
  for (const d of [-1,1]) for (const side of [-1,1]) {
    face([[x-0.36*side,y-0.39*d,0.067],[x-0.36*side,y-0.32*d,0.067],
      [x-0.16*side,y-0.12*d,0.067],[x-0.16*side,y-0.19*d,0.067]],buff)
  }
}

function wall(f, fit) {
  const { length:w,box } = f
  panel(f,0,-0.63,w,3.8,0,ashlar)
  panel(f,0,8.61,w,11.8,0,ashlar)
  let l=0
  for (const x of fit.arches) {
    panel(f,l,3.8,x-0.95,8.61,0,ashlar)
    fan(f,x)
    l=x+0.95
  }
  panel(f,l,3.8,w,8.61,0,ashlar)
  // Thin bed joints and alternating end blocks stop at the loggia and arched reveals.
  for (let i=1; i<30; i++) {
    const y=0.52*i, stop = y>11.8 ? 4.14 : y>3.8 && y<8.6 ? 6.61 : w/2
    for (const a of [0,w-stop]) panel(f,a,y,a+stop,y+0.014,0.011,0xb58a60)
    for (let j = 0; j < 15; j++) {
      const x = 0.44 + (j + (i%2)*0.5) * 1.35
      if (x+1.33 > stop && x < w-stop) continue
      const color = [0xc09a70,0xc29569,0xd0a374,0xc69969,0xc69866][(i*3 + j*7 + i*j)%5]
      panel(f,x,y-0.495,x+1.33,y-0.012,0.006,color)
    }
    for (const x of [0,w-0.39]) {
      panel(f,x,y-0.48,x+0.39,y,0.024,i%2 ? limestone : buff)
      panel(f,x,y-0.52,x+0.39,y-0.48,0.021,joint)
    }
  }
  for (const x of fit.screens) screen(f,x)
  lettering(f,'JEWISH CENTER OF BRIGHTON BEACH',10.79,8.81,0.065,11.98,0.44,0x756857,1.03,0)
  box(17.12,2.79,0,19.79,3.47,0.42,bronze)
  panel(f,17.16,-0.29,19.74,2.84,0.09,reveal)
  panel(f,17.64,0,19.34,2.69,0.115,door)
  panel(f,17.78,0.23,19.19,2.53,0.131,pane,9.375)
  box(17.81,0.84,0.14,17.92,1.11,0.21,coping)
  panel(f,19.99,1.24,21.19,2.79,0.09,bronze)
  panel(f,20.07,1.35,21.1,2.71,0.12,pane,9.375)
}

function lamp(f, x) {
  const { box } = f, z=7.56
  shaft(f,x,z,2.16,2.49,0.275,0.12,bronze)
  shaft(f,x,z,2.49,4.15,0.107,0.08,bronze)
  shaft(f,x,z,4.15,4.37,0.082,0.21,bronze)
  box(x-0.4,4.23,z-0.047,x+0.4,4.32,z+0.047,bronze)
  for (const i of [-1,0,1]) {
    const cx=x+i*0.369, cy=i ? 4.53 : 4.62
    for (let j=-2; j<2; j++) {
      const v=k => Math.sin(k*Math.PI/4)*0.182
      const r=k => Math.max(0.015,Math.cos(k*Math.PI/4)*0.182)
      shaft(f,cx,z,cy+v(j),cy+v(j+1),r(j),r(j+1),0xfff1ce,8)
    }
  }
}

function grille(f) {
  const { box, face } = f, z=7.76
  for (let i=0; i<=80; i++) {
    const x=5.58+i*0.13
    box(x-0.013,0.52,z-0.014,x+0.013,2.02,z+0.014,coping)
  }
  for (let i=0; i<20; i++) {
    const x=5.84+i*0.52
    const at=(t,r) => [x+r*Math.cos(t*Math.PI/8),1.992+r*Math.sin(t*Math.PI/8),z+0.024]
    for (let j=0; j<8; j++) face([at(j,0.236),at(j,0.26),at(j+1,0.26),at(j+1,0.236)],coping)
  }
  for (const y of [0.69,1.04,1.84,2]) box(5.47,y,7.73,16.09,y+0.032,7.79,sand)
  for (let i=0; i<=5; i++) {
    const x=5.58+i*2.08
    box(x-0.052,0.53,7.68,x+0.052,2.27,7.82,buff)
  }
}

function stair(f) {
  const { face, box }=f
  function slope(x,r,z,end,y,h,color) {
    const section = dx => [[x+dx,y,z],[x+dx,h,end],[x+dx,h+r,end],[x+dx,y+r,z]]
    const a=section(-r), b=section(r)
    face(a,color)
    face(b,color)
    face([a[3],b[3],b[2],a[2]],color)
    face([a[0],b[0],b[1],a[1]],color)
  }
  box(5,-0.2,-0.3,16.57,3.82,1.06,tread)
  for (const [z,steps,y] of [[1.06,12,3.82],[4.98,8,1.87]]) {
    const end=z+steps*0.313
    for (let i=0; i<steps; i++) {
      const pos=z+i*0.313, top=y-i*0.1625
      box(5.26,-0.22,pos,16.31,top,pos+0.313,tread)
      box(5.26,top-0.036,pos+0.26,16.31,top+0.007,pos+0.329,coping)
      for (const x of [5,16.57]) box(x-0.31,-0.23,pos,x+0.31,top+0.7,pos+0.313,limestone)
    }
    for (const x of [5,16.57]) slope(x,0.34,z,end,y+0.63,y+0.63-steps*0.1625,limestone)
    for (const x of [8.92,12.64]) {
      for (const h of [0.54,1]) slope(x,0.031,z,end,y+h,y+h-steps*0.1625,pale)
      for (let i=0; i<=steps; i+=4) {
        const p=z+i*0.313, h=y-i*0.1625
        box(x-0.024,h-0.155,p-0.023,x+0.024,h+1.02,p+0.023,pale)
      }
    }
  }
  // Both levels turn horizontally at the top landing and bridge the half landing.
  for (const x of [8.92,12.64]) {
    for (const rise of [0.54,1]) {
      for (const [z,end,y] of [[0,1.06,3.82],[4.816,4.98,1.87]]) {
        box(x-0.031,y+rise,z,x+0.031,y+rise+0.031,end,pale)
      }
    }
  }
  box(5,-0.28,4.814,16.57,1.87,4.98,tread)
  box(5,-0.24,7.484,16.57,0.57,8.03,tread)
  for (let i=0; i<3; i++) {
    const z=8.03+i*0.32
    box(4.53,-0.26,z,17.05,0.426-i*0.159,z+0.32,limestone)
  }
  for (const x of [5,16.57]) {
    box(x-0.315,-0.25,0,x+0.315,4.66,1.07,limestone)
    box(x-0.35,4.58,0,x+0.35,4.8,1.09,tread)
    box(x-0.32,-0.22,4.81,x+0.32,2.75,4.99,limestone)
    box(x-0.44,-0.21,7.11,x+0.44,2.11,8.04,limestone)
    box(x-0.48,2.11,7.06,x+0.48,2.24,8.09,tread)
    lamp(f,x)
  }
  grille(f)
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  shell(f,spec.fit.patches)
  penthouse(f)
  wall(f,spec.fit)
  loggia(f)
  stair(f)
}
