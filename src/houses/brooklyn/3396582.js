import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { roofCap } from '../../kit/roofs.js'
import { cappedSteps } from '../../kit/entrances.js'
import { corniceBands } from '../../kit/cornice.js'

const stone = 0xcfb9a7, trim = 0xeadac2, shade = 0x997e6d, base = 0xb19b8e
const slate = 0x756d68, dark = 0x302d30, glass = 0x38424b, metal = 0x54463e

function light(f, x, y, h, r, z, color = glass) {
  const spring = h - r
  panel(f, x-r, y, x+r, spring, z, color, 9.375)
  for (const i of [-1, 1]) {
    const k = x+i*(r+0.085)
    f.box(k-0.085, y, z-0.1, k+0.085, spring, z+0.17, trim)
  }
  archHead(f, { x, spring, radius: r, segments: 16 }, a => {
    a.fan(z, color, 9.375)
    a.band(0, z, 0, z+0.17, shade)
    a.band(0, z+0.17, 0.17, z+0.17, trim)
  })
  f.box(x-r-0.2,y-0.11,z-0.08,x+r+0.2,y,z+0.19,trim)
  if (color === glass) {
    for (let i=1; i<=3; i++) {
      const b = y+(spring-y)*i/3
      panel(f,x-r,b-0.04,x+r,b+0.04,z+0.025,metal)
    }
    panel(f,x-0.035,y,x+0.035,h,z+0.03,metal)
  }
}

function rose({ face }, x, y) {
  const p = (i,r,z) => [x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24),z]
  for (let i=0; i<48; i++) {
    face([[x,y,0.08],p(i,1.8,0.08),p(i+1,1.8,0.08)],glass,9.375)
    for (const [a,b,z,d,c] of [[1.74,1.93,0.16,0.14,shade],[1.7,1.74,0.28,0.16,base],
      [1.60,1.70,0.28,0.28,trim],[0.32,0.42,0.22,0.22,trim]]) {
      face([p(i,a,z),p(i,b,d),p(i+1,b,d),p(i+1,a,z)],c)
    }
    if (i%3) continue
    const a=p(i,1.54,0.2), b=p(i+1.5,0.95,0.2)
    for (const t of [-1,1]) {
      face([p(i,0.38,0.2),p(i+t,0.4,0.2),p(i+t*1.5,0.95,0.2),p(i+t*0.96,0.95,0.2)],stone)
    }
    face([a,p(i+0.55,1.59,0.2),b,p(i+1,0.95,0.2)],trim)
    face([b,p(i+2.45,1.59,0.2),p(i+3,1.54,0.2),p(i+2,0.95,0.2)],trim)
  }
}

// The open stages share one vertical axis; return the arches around the shaft.
function campanile({ box, face }) {
  const x=3.95, z=-2.32
  function slab(r,b,h,color) { box(x-r,b,z-r,x+r,h,z+r,color) }
  slab(3.05,-1.3,18.15,stone)
  slab(3.22,9.43,9.6,shade)
  slab(3.35,9.6,9.96,trim)
  for (const h of [6.8,7.27,7.74,8.21,8.68,9.15,17.33]) slab(3.095,h,h+0.055,base)
  for (const [r,b,h,w] of [[2.68,18.3,25.25,1.06],[2.22,25.25,30.5,0.86],
    [1.69,30.5,33.65,0.69],[1.38,33.65,37.4,0.62]]) {
    slab(r+0.49,b-0.36,b-0.22,shade)
    slab(r+0.62,b-0.22,b,trim)
    slab(r,b,b+0.53,stone)
    for (const [u,v] of [[1,0],[0,-1],[-1,0],[0,1]]) {
      const side = wall(u,v,r)
      if (b===18.3) {
        const lower=wall(u,v,3.05)
        light(lower,0,11.2,16.8,0.99,0.04)
        for (const t of [-2.62,2.62]) lower.box(t-0.2,10,0,t+0.2,17.9,0.15,trim)
      }
      const spring=h-w-0.77
      for (const t of [-1,1]) {
        const a=Math.min(t*r,t*w), c=Math.max(t*r,t*w)
        panel(side,a,b,c,h,0,stone)
        panel(side,a,b,c,h,-0.32,shade)
        const m=t*(r-0.31)
        panel(side,m-0.15,b,m+0.15,h,0.04,trim)
        side.face([[t*w,b,0],[t*w,b,-0.32],[t*w,spring,-0.32],[t*w,spring,0]],shade)
      }
      archHead(side,{x:0,spring,radius:w,segments:14},a=>{
        a.spandrel(h,stone)
        a.band(0,0,0,-0.32,shade)
        a.band(0,0.07,0.14,0.07,trim)
      })
      for (const t of [-1,-0.5,0,0.5,1]) panel(side,t*w-0.035,b+0.5,t*w+0.035,b+0.99,0.05,trim)
      panel(side,-w,b+0.96,w,b+1.06,0.07,trim)
    }
  }
  function wall(u,v,r) {
    const at=(a,d)=>[x+u*a-v*(r+d),z+v*a+u*(r+d)]
    return {
      face(points,c,k){face(points.map(([a,y,d])=>{ const [i,j]=at(a,d);return [i,y,j] }),c,k)},
      box(l,b,d,t,h,e,c){const [a,i]=at(l,d),[q,j]=at(t,e);box(Math.min(a,q),b,Math.min(i,j),Math.max(a,q),h,Math.max(i,j),c)},
    }
  }
  slab(1.62,37.25,37.55,trim)
  slab(1.25,37.55,37.82,slate)
  for (const i of [-1,1]) for (const j of [-1,1]) {
    face([[x+i*1.25,37.82,z+j*1.25],[x-j*1.25,37.82,z+i*1.25],[x,39.35,z]],shade)
  }
  slab(0.28,38.95,39.6,metal)
  slab(0.13,39.6,43.1,metal)
  box(x-0.87,42.1,z-0.12,x+0.87,42.34,z+0.12,metal)
}

export function draw(batch, { ring }) {
  const [a,b]=ring, f=rowFrame(batch,a,b,-0.68), { box, face }=f
  const dx=b[0]-a[0], dz=b[1]-a[1], s=f.length/(dx*dx+dz*dz)
  const plan=ring.map(([x,z])=>[((x-a[0])*dx+(z-a[1])*dz)*s,((z-a[1])*dx-(x-a[0])*dz)*s])
  const rim=roofCap(f,plan,9.9,slate)
  for (let i=0; i<rim.length; i++) {
    const [x,y,z]=rim[i], [u,v,d]=rim[(i+1)%rim.length]
    face([[x,-1.35,z],[u,-1.35,d],[u,v,d],[x,y,z]],stone)
  }
  function gable(l,r,y,h,z,d) {
    const x=(l+r)/2
    for (const k of [z,d]) face([[l,y,k],[r,y,k],[x,h,k]],stone)
    for (const u of [l,r]) face([[u,y,z],[x,h,z],[x,h,d],[u,y,d]],slate,5)
  }
  box(9.8,9.85,-49,27.6,16.27,-0.15,stone)
  gable(9.8,27.6,16.27,21.38,-49,-0.15)
  box(9.5,9.84,-6.85,27.85,18.5,0,stone)
  gable(9.5,27.85,18.5,21.7,-6.85,0)
  box(16.55,18.51,-3.45,21.13,24.6,0.15,stone)
  gable(16.55,21.13,24.6,25.5,-3.45,0.15)
  light(f,18.84,20.7,24.27,1.15,0.19,shade)
  for (const [l,r,y,h] of [[9.15,28.2,18.3,21.52],[16.35,21.33,24.5,25.45]]) {
    for (const u of [l,r]) {
      const x=(l+r)/2
      face([[u,y,0.45],[x,h,0.45],[x,h+0.26,0.45],[u,y+0.26,0.45]],trim)
      face([[u,y,0.45],[x,h,0.45],[x,h,0],[u,y,0]],shade)
    }
  }
  campanile(f)
  corniceBands(f,7.03,37.7,9.48,[[9.58,-0.12,0.3,shade],[9.8,-0.12,0.42,stone],[10.04,-0.12,0.62,trim]])
  box(7,-1.3,-0.12,37.7,1.6,0.13,base)
  for (const x of [9.93,14.06,23.31,27.46]) {
    box(x-0.29,1.6,-0.1,x+0.29,17.65,0.19,stone)
    for (const y of [1.62,7.68,10.1,16.96]) box(x-0.39,y,0,x+0.39,y+0.22,0.31,trim)
  }
  for (const x of [12,25.58]) {
    light(f,x,2.85,6.1,0.55,0.07)
    light(f,x,11.51,15.99,0.63,0.06)
  }
  rose(f,18.85,13.81)
  for (const x of [14.95,18.62,22.21]) {
    const w=x===18.62?1.22:0.86
    panel(f,x-w,2.14,x+w,6.24,0.07,dark)
    for (const dx of [-w-0.1,0,w+0.1]) box(x+dx-0.08,2.14,0,x+dx+0.08,6.36,0.22,dx?trim:metal)
    box(x-w-0.36,6.24,0,x+w+0.36,6.5,0.35,trim)
  }
  for (const x of [16.88,20.36]) {
    box(x-0.26,2.14,0,x+0.26,8.14,0.62,trim)
    for (const y of [2.14,7.72]) box(x-0.4,y,0,x+0.4,y+0.41,0.78,stone)
  }
  archHead(f,{x:18.62,spring:7.67,radius:1.92,segments:24},a=>{
    a.fan(0.29,shade); a.band(0,0.29,0,0.78,base); a.band(0,0.78,0.23,0.78,trim)
  })
  corniceBands(f,7.1,30,7.68,[[7.8,-0.08,0.3,shade],[7.97,-0.08,0.48,trim]])
  for (const [x,z] of [[3.95,0.73],[33.78,0.13]]) {
    panel(f,x-0.84,0,x+0.84,3.42,z+0.08,dark)
    for (const i of [-1,1]) {
      box(x+i-0.16,0,z-0.12,x+i+0.16,3.54,z+0.39,trim)
      box(x+i-0.26,2.92,z-0.12,x+i+0.26,3.21,z+0.5,shade)
    }
    box(x-1.42,3.42,z-0.12,x+1.42,3.65,z+0.56,trim)
    if (x<7) {
      light(f,x,3.82,6.08,0.58,z+0.06,shade)
      gable(x-1.32,x+1.32,6.12,6.68,z,z+0.32)
    } else gable(x-1.44,x+1.44,3.65,4.44,z,z+0.57)
  }
  box(11.55,-1.3,0,25.75,2.14,2,base)
  cappedSteps(f,{start:2,height:2.14,risers:13,run:0.34,bottom:-1.3,thickness:0.06,nosing:0.04,
    body:[12.6,24.7,base],tread:[12.56,24.74,trim]})
  for (const x of [12.6,16.6,20.7,24.7]) {
    for (let i=0;i<=4;i++) {
      const y=2.14*(1-i/4), z=2+1.02*i
      box(x-0.045,y-0.1,z-0.045,x+0.045,y+0.98,z+0.045,metal)
    }
    for (const t of [0.45,0.94]) face([[x,2.14+t,2],[x,t,6.08],[x,t+0.07,6.08],[x,2.21+t,2]],metal)
  }
}
