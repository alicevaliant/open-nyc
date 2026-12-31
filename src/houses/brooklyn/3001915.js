import earcut from 'earcut'
import { archHead } from '../../kit/arches.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { rowFrame } from '../../row-frame.js'

// 129 Pierrepont. Local x toward Clinton, d inland; rowFrame uses z = −d.
const slate = 0x615d58, flashing = 0x555451

function roof({ face, box }, fit) {
  const { hip, crown, eave } = fit
  const [a, b, c, e, f, g, h, i] = hip
  const ring = y => {
    const l = (y - a) / b, r = (y - c) / e
    const z = -(y - f) / g, back = -(y - h) / i
    return [[l,y,z], [r,y,z], [r,y,back], [l,y,back]]
  }
  // Stop the west skirt at the lightwell. The inner slope stays continuous.
  const skirt = ring(39.9), shoulder = ring(a + 1.56 * b), top = ring(crown)
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4
    const slope = (p, q) => face([p[j], p[k], q[k], q[j]], slate, 5, [1,0.78,0.72,0.9][j])
    slope(shoulder, top)
    if (j !== 3) {
      slope(skirt, shoulder)
      face([skirt[j], skirt[k], [skirt[k][0],eave,skirt[k][2]], [skirt[j][0],eave,skirt[j][2]]], flashing)
    }
  }
  const [x,y] = skirt[0], t = shoulder[0][1]
  for (const [j,z] of [[0,-15.2], [3,-29.15]]) {
    const l = [x,y,z], r = [1.56,t,z]
    face([skirt[j],l,r,shoulder[j]],slate,5,0.9)
    face([l,r,[1.56,eave,z],[x,eave,z]],flashing)
    face([l,skirt[j],[x,eave,skirt[j][2]],[x,eave,z]],flashing)
  }
  face([[1.56,eave,-15.2],[1.56,t,-15.2],[1.56,t,-29.15],[1.56,eave,-29.15]],flashing)
  face(top, flashing, 5)
  for (const [l,front,r,back,height] of fit.projections) {
    box(l,eave,-back,r,height-0.16,-front,brick)
    box(l-0.06,height-0.16,-back-0.06,r+0.06,height,-front+0.06,flashing,5)
  }
}

function shell(batch, spec) {
  const { ring, fit } = spec
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  const [a,b] = ring, dx = b[0]-a[0], dz = b[1]-a[1]
  const scale = front.length/(dx*dx+dz*dz)
  const plan = ring.map(([x,z]) => [((x-a[0])*dx+(z-a[1])*dz)*scale,
    ((z-a[1])*dx-(x-a[0])*dz)*scale])
  const triangles = earcut(plan.flat())
  const at = i => [plan[i][0], fit.eave, plan[i][1]]
  for (let j=0; j<triangles.length; j+=3) front.face(triangles.slice(j,j+3).map(at), flashing, 5)
  for (let j=0; j<ring.length; j++) {
    const next = (j+1)%ring.length
    front.face([at(j), at(next), [plan[next][0],-0.48,plan[next][1]],
      [plan[j][0],-0.48,plan[j][1]]], brick, 0, j ? 0.87 : 1)
  }
  roof(front, fit)
  return front
}

const brick = 0xb7a698, stone = 0xe7dace, cream = 0xf4e7d8, shade = 0xb7a796
const metal = 0x383739, glass = 0x516371, bronze = 0x413b39

function elevation(frame, axes, front) {
  const { face, box, length:w } = frame
  function panel(l,b,r,t,z,c,kind=0) {
    face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], c, kind)
  }
  // Rings in the wall plane with a shaded reveal along the inner curve.
  function arc(x,y,r,z,width,c,angle=Math.PI/2,back=z-0.16) {
    const pt = (i,a,d) => [x + a*Math.sin(i*angle/8), y + a*Math.cos(i*angle/8), d]
    for (let i=-8;i<8;i++) {
      face([pt(i,r,z),pt(i+1,r,z),pt(i+1,r+width,z),pt(i,r+width,z)], c)
      face([pt(i,r,z),pt(i+1,r,z),pt(i+1,r,back),pt(i,r,back)], shade)
    }
  }
  function arch(x, entry, z) {
    const r = entry ? 1.82 : 1.06, head = entry ? 7.64 : front && x < 6 ? 7.66 : 7.46
    const y = head-r, sill = entry ? 0.06 : 3.38
    panel(x-r,sill,x+r,y,z,entry ? metal : glass,9.375)
    const point = i => [x + r*Math.cos(i*Math.PI/16), y + r*Math.sin(i*Math.PI/16), z]
    for (let i=0;i<16;i++) face([[x,y,z], point(i), point(i+1)],glass,9.375)
    panel(x-0.047,sill,x+0.047,head,z+0.035,bronze)
    for (const h of [y,y-0.94]) panel(x-r,h-0.06,x+r,h+0.065,z+0.08,metal)
    if (!entry) {
      // The round-headed windows have a second, inset arch above the transom.
      archHead(frame,{x,spring:y,radius:r-0.29,segments:12},({band}) => {
        band(0,z+0.064,0.09,z+0.064,bronze)
        band(0.19,z+0.05,0.29,z+0.05,metal)
      })
      sashFrame(frame,x-r,sill,x+r,y,{stiles:[0.1,z+0.05,metal]})
    }
    const depth = entry ? 0.19 : 0.37
    arc(x,y,r,z+depth,0.18,cream,Math.PI/2,z+0.03)
    arc(x,y,r+0.2,z+0.13,0.12,shade)
    for (const side of [-1,1]) {
      const u = x+side*(r+0.095)
      box(u-0.095,sill,z,u+0.095,y,z+depth,cream)
      box(u-0.16,y-0.14,z,u+0.16,y+0.03,z+depth+0.04,stone)
      panel(x+side*r*0.58-0.026,sill,x+side*r*0.58+0.026,y,z+0.042,metal)
    }
    if (entry) {
      for (let i=0;i<17;i++) {
        const p = (a,radius) => [x+Math.cos(a*Math.PI/17)*radius,y+Math.sin(a*Math.PI/17)*radius,z+0.16]
        face([p(i,r+0.35),p(i+0.94,r+0.35),p(i+0.94,r+0.81),p(i,r+0.81)],cream)
      }
      panel(x-r,0,x+r,2.81,z+0.074,bronze)
      for (let i=-2;i<2;i++) {
        const l=x+i*r/2
        panel(l+0.08,0.77,l+r/2-0.08,2.61,z+0.086,glass,9.375)
      }
    } else box(x-r-0.24,sill-0.14,z,x+r+0.24,sill,z+depth+0.06,stone)
  }
  function towerLight(x,b,t,bowed,upper=false) {
    const r = 1.02, mid = (b+t)/2
    panel(x-r-0.18,b-0.08,x+r+0.18,t+0.12,0.08,metal)
    panel(x-r,b,x+r,t,0.10,glass,9.375)
    panel(x-0.05,b,x+0.05,t,0.13,metal)
    panel(x-r,mid-0.51,x+r,mid+0.5,0.14,bronze)
    panel(x-r+0.1,mid-0.38,x+r-0.1,mid+0.37,0.16,0x5b5350)
    sashFrame(frame,x-r,b,x+r,t,{rails:[0.09,0.15,metal], at:[b+0.69,t-0.69]})
    // Deep, pale jambs with a second, narrower order carrying the hood.
    for (const s of [-1,1]) {
      const u = x+s*1.43
      box(u-0.30,b-0.12,0.03,u+0.30,t+0.42,0.46,stone)
      panel(u-0.12,b,u+0.12,t,0.48,cream)
      box(u-0.37,t-0.13,0.03,u+0.37,t+0.5,0.61,cream)
    }
    if (upper) {
      trimBands(frame,x,x,[[t+0.12,t+0.4,1.28,0.03,0.35,shade],[t+0.4,t+0.65,1.35,0.03,0.53,cream]])
    } else if (bowed) {
      trimBands(frame,x,x,[[t+0.16,t+0.57,1.8,0.03,0.62,shade],[t+0.57,t+0.83,2.26,0.03,0.86,cream]])
      const y = t-1.27, angle = 0.79
      const p = a => [x + 2.97*Math.sin(a), y + 2.97*Math.cos(a), 0.43]
      for (let j=-6;j<6;j++) face([[x,t+0.82,0.43],p(j*angle/6),p((j+1)*angle/6)],shade)
      arc(x,y,3.09,0.92,0.17,cream,angle,0.41)
      arc(x,y,2.97,0.69,0.12,stone,angle,0.41)
    } else {
      trimBands(frame,x,x,[[t+0.16,t+0.8,1.8,0.03,0.5,stone],
        [t+0.8,t+1.19,1.98,0.03,0.72,shade],[t+1.19,t+1.46,2.27,0.03,1.04,cream]])
    }
  }
  function balcony(x,r,y,z) {
    box(x-r,y-0.28,z,x+r,y,z+1.12,stone)
    box(x-r-0.07,y-0.06,z+0.86,x+r+0.07,y+0.12,z+1.19,cream)
    box(x-r,y+0.83,z+0.91,x+r,y+0.99,z+1.16,cream)
    panel(x-r,y+0.12,x+r,y+0.83,z+1,shade)
    const n=Math.round(r*7)
    for(let j=0;j<=n;j++) {
      const u=x-r+2*r*j/n
      panel(u-0.074,y+0.12,u+0.074,y+0.84,z+1.1,stone)
      panel(u-0.105,y+0.51,u+0.105,y+0.67,z+1.11,cream)
    }
    for (const s of [-1,1]) {
      const u=x+s*(r-0.12)
      box(u-0.14,y,z,u+0.14,y+0.98,z+1.12,stone)
      box(u-0.17,y-0.57,z,u+0.17,y-0.25,z+0.97,shade)
      box(u-0.2,y-0.83,z,u+0.2,y-0.55,z+0.59,stone)
    }
  }

  // Rusticated podium and a darker skirt. The entrance bay advances out of the lower wall.
  box(0,-0.4,-0.04,w,38.35,0.035,stone)
  box(0,0,-0.04,w,1.1,0.095,shade)
  box(0,2.78,0,w,2.99,0.21,shade)
  if (front) box(8.05,0,0,16.22,9.78,0.69,stone)
  for (let i=0;i<13;i++) {
    const y=3.12+0.49*i
    panel(0,y,w,y+0.06,0.068,shade)
    if (front) {
      panel(8.05,y,16.22,y+0.06,0.7,shade)
      // One corner stone turns onto Clinton; alternate the long face.
      if (i<12) box(w-(i%2 ? 0.54 : 1.03),y+0.06,i%2 ? -1.03 : -0.54,w+0.18,y+0.49,0.18,stone)
    }
  }
  for (const [x,r] of front ? [[4.05,3.05],[20.4,3.17]] : [[3.24,2.49],[9.8,2.05],[18.66,2.72],[27,4.3]]) {
    panel(x-r,0.12,x+r,2.78,0.12,glass,9.375)
    for(let i=-2;i<=2;i++) {
      const u=x+i*r/2.1
      panel(u-0.068,0.12,u+0.068,2.78,0.16,stone)
    }
  }
  for (const [y,h,d,c] of [[9.13,0.21,0.29,shade],[9.34,0.33,0.41,stone],[9.67,0.11,0.55,cream],
    [25.6,0.22,0.54,shade],[25.82,0.47,0.66,stone],[26.29,0.16,0.82,cream],
    [35.92,0.18,0.26,cream],[37.43,0.24,0.54,shade],[37.67,0.33,0.88,stone],
    [38,0.25,1.14,shade],[38.25,0.25,1.28,cream]]) {
    box(-d,y,0,w+d,y+h,d,c)
  }
  for (let x=0.2;x<w-0.15;x+=0.78) box(x-0.095,37.2,0,x+0.095,37.65,0.74,stone)
  for (let i=0;i<axes.length;i++) {
    const x=axes[i], center=i===(axes.length-1)/2, outer=!i||i===axes.length-1
    arch(front && center ? 11.95 : x,front && center,front && center ? 0.74 : 0.082)
    towerLight(x,10.7,15.65,front||outer)
    towerLight(x,17.72,22.37,false)
    towerLight(x,24.29,28.78,false,true)
    panel(x-1.01,30.07,x+1.01,31.64,0.12,shade)
    panel(x-0.84,30.22,x+0.84,31.5,0.135,stone)
    for (const s of [-1,1]) {
      const u=x+s*1.43
      box(u-0.3,29.16,0.03,u+0.3,32.48,0.46,stone)
    }
    trimBands(frame,x,x,[[31.66,32.48,1.8,0.03,0.51,stone],
      [32.48,32.81,1.96,0.03,0.71,shade],[32.81,33.13,2.22,0.03,0.99,cream]])
    if (center||outer) balcony(x,center ? 2.9 : 2.02,9.96,front && center ? 0.66 : 0.03)
    if (front && center) balcony(x,1.67,26.36,0.03)
  }
  if (front) for (const x of [8.16,16.21]) {
    for (const b of [11.24,17.74,23.98,27.03]) {
      panel(x-0.7,b,x+0.7,b+1.93,0.079,glass,9.375)
      panel(x-0.7,b+0.73,x+0.7,b+0.81,0.11,bronze)
      box(x-0.79,b-0.13,0,x+0.79,b,0.18,cream)
    }
  }
  // Shallow panels below the modillions, not an additional row of lights.
  const n=front?6:8
  for (let i=0;i<n;i++) {
    const x=w*(i+0.5)/n
    box(x-1.33,36.23,0,x+1.33,37.3,0.21,cream)
    panel(x-1.06,36.37,x+1.06,37.14,0.23,stone)
    face([[x-0.48,36.73,0.25],[x,36.38,0.25],[x+0.48,36.73,0.25],[x,37.08,0.25]],shade)
  }
}

export function draw(batch,spec) {
  const front = shell(batch,spec)
  const side = rowFrame(batch,spec.ring[1],spec.ring[2],-0.68)
  elevation(front,spec.fit.pierrepont,true)
  elevation(side,spec.fit.clinton,false)
}
