import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0x817b77, trim = 0xb4aca0, joint = 0x716a64, coping = 0x9b978b
const reveal = 0x544f48, roof = 0x6a7376, iron = 0x323432, bronze = 0x69553c
const glazing = 0x42565d, sash = 0xd3cab8, wood = 0x432e22, center = 8.375
// Axis, sill and apex elevations, half span, detail type.
const left = [2.61, 2.03, 5.02, 0.84, 'tracery']
const right = [14.07, 2.36, 5.3, 0.77, 'tracery']
const portal = [8.17, 0.97, 5.23, 0.99, 'entry']
const slits = [[5.4, 2.16, 3.43, 0.18], [10.55, 2.35, 3.66, 0.15]]
const upper = [[7.45, 7.41, 10.49, 0.41], [9.02, 7.35, 10.59, 0.39]]
const belfry = [[6.95, 13.56, 15.53, 0.32, 'bell'], [8.38, 13.54, 15.75, 0.42, 'bell'],
  [9.81, 13.54, 15.5, 0.32, 'bell']]

function panel({ face }, l, y, r, h, z, c, kind = 0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], c, kind)
}

function bell(f, x, h, r, z) {
  const { box, face } = f
  const w = r*0.73
  for (const y of [h - 1.4, h - 0.64]) box(x-r,y,z-0.12,x+r,y+0.065,z+0.12,iron)
  box(x-0.043,h-1.47,z-0.04,x+0.043,h-0.49,z+0.04,iron)
  for (let i = 0; i < 12; i++) {
    const pt = (j, a, y) => [x+w*a*Math.cos(j*Math.PI/6),h+y,z+w*a*Math.sin(j*Math.PI/6)]
    for (const [a,b,c,d] of [[0.28,-0.67,0.58,-0.8],[0.58,-0.8,0.68,-1.05],[0.68,-1.05,1,-1.21]])
      face([pt(i,a,b),pt(i+1,a,b),pt(i+1,c,d),pt(i,c,d)], bronze,0,0.9+0.14*Math.sin(i*Math.PI/6))
  }
}

function opening(f, [x,y,h,r,type], z) {
  const { box, face } = f
  const spring = h - 1.46*r, l = x-r, e = x+r
  const depth = type === 'bell' ? 1.1 : type === 'entry' ? 0.62 : 0.23
  const back = z-depth, band = type === 'entry' ? 0.28 : type === 'bell' ? 0.056 : 0.092
  const protrude = z + (type === 'entry' ? 0.14 : 0.055)
  for (const [a,b] of [[l-band,l],[e,e+band]]) box(a,y,back,b,spring,protrude,trim)
  box(l-band,y-0.09,back,e+band,y,protrude+0.036,trim)
  const n = 16
  // Two arcs meeting at the crown. Keep the bell openings clear through the screen.
  function point(i, extra, d) {
    const t = i*2/n - 1
    const rise = Math.sqrt(Math.max(0,1-Math.abs(t)**1.42))
    return [x+(r+extra)*t,spring+(h-spring+extra)*rise,d]
  }
  for (let i = 0; i < n; i++) {
    const a = point(i,0,z), b = point(i+1,0,z)
    const infill = [a,b]
    if (i+1 !== n/2) infill.push([b[0],h,z])
    if (i !== n/2) infill.push([a[0],h,z])
    face(infill,stone)
    if (type === 'bell') face(infill.map(([u,v]) => [u,v,back]),stone)
    face([point(i,0,back),point(i+1,0,back),point(i+1,0,protrude),point(i,0,protrude)],reveal)
    face([point(i,0,protrude),point(i+1,0,protrude),point(i+1,band,protrude),point(i,band,protrude)],i%3 ? trim : coping)
    face([point(i,band,z),point(i+1,band,z),point(i+1,band,protrude),point(i,band,protrude)],coping)
    if (type !== 'bell') face([[x,spring,back],point(i,0,back),point(i+1,0,back)],glazing,9.375)
  }
  if (type === 'bell') return bell(f,x,h,r,z-0.43)
  if (type === 'entry') {
    panel(f,l,y,e,spring,back,wood)
    box(l,spring-0.1,back,e,spring,back+0.1,iron)
    for (const u of [l,x,e-0.068]) box(u,y,back,u+0.068,spring,back+0.1,iron)
    for (const u of [l,x]) {
      for (const a of [y+0.14,y+1.03]) box(u+0.14,a,back,u+r-0.09,a+0.73,back+0.035,0x61402d)
      box(u+(u===l ? 0.77 : 0.15),y+0.89,back,u+(u===l ? 0.81 : 0.19),y+1.23,back+0.13,bronze)
    }
    for (let i = 0; i < 6; i++) box(l-0.56,-0.57,z-0.08,e+0.56,y*(6-i)/6,z+0.53+i*0.287,coping)
  } else {
    panel(f,l,y,e,spring,back,glazing,9.375)
    for (let i = 1; i <= 3; i++) {
      const v = y+(spring-y)*i/3
      panel(f,l,v-0.046,e,v,back+0.039,sash)
    }
    if (type === 'tracery') {
      box(x-0.036,y,back,x+0.036,h-0.047,back+0.068,sash)
      for (const u of [x-r/2,x+r/2]) box(u-0.027,spring,back,u+0.027,spring+0.75*(h-spring),back+0.05,sash)
    }
  }
}

function masonry(f, a, b, floor, top, z, lights, through = false) {
  const levels = [...new Set([floor,top,...lights.flatMap(([,y,h]) => [y,h])])].sort((u,v) => u-v)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i-1], h = levels[i]
    const ends = [a,b,...lights.filter(([,p,q]) => p <= y && q >= h).flatMap(([x,,,r]) => [x-r,x+r])].sort((u,v) => u-v)
    for (let j = 0; j < ends.length; j += 2) {
      const l = ends[j], e = ends[j+1]
      if (through) f.box(l,y,z-1.1,e,h,z,stone)
      else panel(f,l,y,e,h,z,stone)
      for (let n = Math.ceil((y+0.015)/0.245); n*0.245 < h; n++) {
        const t = n*0.245
        panel(f,l,t-0.014,e,t,z+0.009,joint)
        for (let u = a+(n%3)*0.28; u < e-0.02; u+=0.84) {
          if (u > l && t+0.23 < h) panel(f,u,t,u+0.014,t+0.23,z+0.009,joint)
        }
      }
    }
  }
  for (const light of lights) opening(f,light,z)
}

function facade(f) {
  const { box, face, length: w } = f
  const a = 4.67, b = 12.08, z = 0.68
  masonry(f,0,a,-1.5,6.75,0,[left])
  masonry(f,b,w,-1.5,6.75,0,[right])
  for (const [x,e] of [[0,a],[w,b]]) {
    const height = 13.09 - 6.34*Math.abs(center-e)/center
    face([[x,6.75,0],[e,6.75,0],[e,height,0]],stone)
    face([[x,6.75,0.15],[e,height,0.15],[e,height+0.14,0.15],[x,6.89,0.15]],trim)
    const l = Math.min(x,e), r = Math.max(x,e)
    box(l,1.37,-0.05,r,1.47,0.09,coping)
  }
  masonry(f,a,b,-1.5,13.13,z,[...slits,portal,...upper])
  masonry(f,a,b,13.13,16.36,z,belfry,true)
  for (const x of [a,b]) face([[x,-1.5,-0.42],[x,-1.5,z],[x,13.13,z],[x,13.13,-0.42]],stone)
  panel(f,a,9.9,b,13.13,-0.42,stone)
  for (const y of [6.89,13.1,16.28]) box(a-0.11,y,-0.53,b+0.11,y+0.13,z+0.14,coping)
  for (const [l,r,y,h] of [[5.98,10.77,16.36,17.37],[7.5,9.25,17.37,18.1]]) {
    box(l,y,-0.42,r,h,z,stone)
    box(l-0.07,h-0.093,-0.51,r+0.07,h+0.039,z+0.1,coping)
  }
  for (const d of [-0.42,z]) face([[7.5,18.1,d],[center,18.94,d],[9.25,18.1,d]],stone)
  for (const x of [7.5,9.25]) face([[x,18.1,-0.42],[x,18.1,z],[center,18.94,z],[center,18.94,-0.42]],coping,5)
  box(center-0.085,18.86,0.05,center+0.085,21.04,0.23,iron)
  box(center-0.54,20.36,0.05,center+0.54,20.53,0.23,iron)
  for (const x of [4.01,12.49,15.47]) {
    box(x-0.038,-0.51,0.42,x+0.038,3.17,0.5,iron)
    box(x-0.115,3.17,0.36,x+0.115,3.52,0.57,0xc2b187)
    box(x-0.16,3.52,0.31,x+0.16,3.6,0.62,iron)
    box(x-0.058,3.6,0.4,x+0.058,3.72,0.53,iron)
  }
}

function roofscape(f, plan) {
  const { face, box } = f
  const at = ([x,z],y) => [x,y,z]
  const peak = [8.21,13.09,-36.47]
  const flat = (ids, y) => {
    const points = ids.map(i => plan[i])
    const indices = earcut(points.flat())
    for (let j = 0; j < indices.length; j += 3)
      face(indices.slice(j,j+3).map(k => at(points[k],y)),roof,5)
  }
  for (let i = 1; i < plan.length; i++) {
    const a = plan[i], b = plan[(i+1)%plan.length]
    const top = i >= 5 && i <= 11 ? 1.61 : i >= 3 && i <= 13 ? 5.96 : 6.75
    face([at(a,-1.5),at(b,-1.5),at(b,top),at(a,top)], stone,0,0.83)
  }
  // The nave tapers along the actual returns. Both roof axes meet at the crossing.
  for (const [i,j,k,m] of [[0,15,14,13],[1,2,3,4]]) {
    const a = at(plan[i],6.75), b = at(plan[j],6.75)
    face([a,b,peak,[center,13.09,0]],roof,5)
    const lip = i ? 0.04 : -0.04
    face([[a[0]+lip,6.58,0],[b[0]+lip,6.58,b[2]],[b[0]+lip,6.75,b[2]],[a[0]+lip,6.75,0]],trim)
    const edge = at(plan[k],6.75), far = at(plan[m],5.96)
    const onEdge = (d, y) => {
      const t = (-d-edge[2])/(far[2]-edge[2])
      return [edge[0]+(far[0]-edge[0])*t,y,-d]
    }
    const high = onEdge(36.47,13.13), valley = onEdge(42.5,6.75)
    const low = onEdge(42.5,5.96), hip = onEdge(47,7.88)
    face([edge,high,peak,b],roof,5)
    face([edge,high,valley],stone)
    face([edge,valley,low,at(plan[k],5.96)],stone)
    face([valley,high,peak,[peak[0],6.75,-42.5]],roof,5)
    face([valley,low,[8.21,5.96,-42.5],[8.21,6.75,-42.5]],stone)
    face([low,far,hip],stone)
    face([low,hip,[8.21,7.88,-47],[8.21,5.96,-42.5]],roof,5)
    const rear = at(plan[i ? 5 : 12],5.96)
    face([hip,far,rear,[8.21,7.88,-47]],roof,5)
  }
  face([at(plan[5],5.96),at(plan[12],5.96),[8.21,7.88,-47]],roof,5)
  face([at(plan[5],1.61),at(plan[12],1.61),at(plan[12],5.96),at(plan[5],5.96)],stone)
  flat([5,6,7,8,9,10,11,12],1.61)
  // Three dormers visible on the right slope; returns at matching depths opposite.
  for (const d of [9.32,17.1,24.92]) {
    for (const [x,s] of [[2.29,1],[14.01,-1]]) {
      const join = x+s*3.55
      const ridge = [x,10.89,-d]
      for (const end of [1.48,-1.48]) {
        const edge = [x,9.86,-d+end]
        face([edge,ridge,[join,10.89,-d],[join,9.86,-d+end]],coping,5)
        face([edge,[join,9.86,-d+end],[join,7.97,-d+end],[x,7.97,-d+end]],stone)
      }
      face([[x,9.86,-d-1.48],ridge,[x,9.86,-d+1.48]],trim)
      face([[x,7.97,-d-1.48],[x,9.86,-d-1.48],[x,9.86,-d+1.48],[x,7.97,-d+1.48]],stone)
      const t = x-0.032*s
      face([[t,9,-d-0.85],[t,9.9,-d-0.85],[t,9.9,-d+0.85],[t,9,-d+0.85]],glazing,9.375)
    }
  }
  // A second high cluster at the back, beyond the transverse ridge.
  box(1.84,6.29,-50.42,5.18,15.44,-47.92,stone)
  box(1.76,15.44,-50.5,5.26,15.68,-47.84,coping,5)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  const dx = ring[1][0]-ring[0][0], dz = ring[1][1]-ring[0][1]
  const scale = TILE / 4096 / Math.hypot(dx,dz)
  const plan = ring.map(([x,z]) => {
    const u = x-ring[0][0], v = z-ring[0][1]
    return [(u*dx+v*dz)*scale, (v*dx-u*dz)*scale]
  })
  roofscape(f,plan)
  facade(f)
}
