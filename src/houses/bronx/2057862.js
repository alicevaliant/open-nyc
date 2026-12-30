import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// Lisanti Chapel, East 215th Street. Outward is north of the nave.
const ash = 0x968f83, joint = 0x746f67, pale = 0xbdb5a8, charcoal = 0x34302d
const iron = 0x9e9a91, wood = 0x594335, slate = 0x675f59, bronze = 0x83715a
const mix = [0x9e998f,0x928e87,0xaaa69b,0xa19e96,0x8d887e,0x9f9789,0x999389]
const x = 2.36

function nave({ face, box, length: w },ring) {
  const [a,b,c,d] = ring, k = TILE/4096
  const u = (b[0]-a[0])*k/w, v = (b[1]-a[1])*k/w
  function local([i,j],h) {
    const s = (i-a[0])*k, t = (j-a[1])*k
    return [s*u+t*v,h,t*u-s*v]
  }
  const l = local(d,4.32), r = local(c,4.49), ridge = [2.56,6.23,-8.08]
  face([l,r,local(c,-1.36),local(d,-1.36)],ash,0,0.7)
  face([l,r,ridge],ash,0,0.8)
  for (const [edge,p,q] of [[0,l,d],[w,r,c]]) {
    const e=[edge,4.11,0], m=[edge+(p[0]-edge)*0.12,4.17,-0.95]
    face([[edge,-1.36,0],e,p,local(q,-1.36)],ash,0,0.83)
    // Fall away from the open bellcote before joining the laser ridge.
    face([e,[x,5.68,0],[2.5,6.16,-0.95],m],slate,5)
    face([m,[2.5,6.16,-0.95],ridge,p],slate,5)
  }
  box(0,-1.36,-0.13,w,4.11,-0.048,0x868176)
  face([[0,4.11,-0.048],[w,4.11,-0.048],[x,5.68,-0.048]],ash)
  // The rubble changes course height at the sills. Break joints across courses.
  const beds = [0,0.23,0.53,0.81,1.04,1.26,1.59,1.78,2.03,2.32,2.53,2.79,3.13,3.36,3.66,3.88,4.11,4.3,4.55,4.82,5.05,5.3,5.6]
  const rake = y => Math.max(0,y-4.11)*1.49
  for (let i=1;i<beds.length;i++) {
    const low = beds[i-1], high = beds[i]-0.013
    let a = rake(low), end = w-a
    for (let j=0;a<end;j++) {
      let b = a+0.42+0.093*((j*3+5*i)%5)
      if (b>end-0.27) b=end
      const t = Math.max(a,rake(high)), q = Math.min(b,w-rake(high))
      if (q>t+0.018) face([[a,low,0],[b-0.012,low,0],[q-0.012,high,0],[t,high,0]],mix[(3*i+5*j)%7])
      a=b
    }
  }
  box(-0.03,4.04,0,w+0.03,4.14,0.086,pale)
  for (const s of [-1,1]) {
    const e=x+2.34*s, a=x+0.5*s
    face([[e,4.14,0.04],[a,5.44,0.04],[a,5.6,0.04],[e,4.23,0.04]],pale)
    face([[e,4.23,0.04],[a,5.6,0.04],[a,5.6,-0.25],[e,4.23,-0.25]],slate)
    box(x+0.86*s-0.3,4.44,0,x+0.86*s+0.3,4.86,0.035,0xafa99e)
  }
}

function opening({ face, box },a,door) {
  const y=door ? 0.32 : 1.72, r=door ? 0.635 : 0.31
  const h=door ? 2.36 : 2.61, peak=door ? 3.06 : 3.03
  const top = q => Math.sqrt(Math.max(0,1-(0.49+0.51*Math.abs(q))**2))/Math.sqrt(1-0.49**2)
  const curve = (q,t,z) => [a+(r+t)*q,h+(peak+t-h)*top(q),z]
  const tint = door ? charcoal : 0x2f3a3f
  box(a-r,y,0,a+r,h,0.021,tint,door ? 0 : 9.375)
  for (let i=0;i<18;i++) {
    const u=i/9-1, v=(i+1)/9-1
    face([[a,h,0.021],curve(u,0,0.021),curve(v,0,0.021)],tint)
    face([curve(u,0,0.021),curve(v,0,0.021),curve(v,0.04,0.13),curve(u,0.04,0.13)],joint)
    const t = (door ? 0.29 : 0.21)+(i===8 || i===9 ? 0.045 : 0)
    face([curve(u,0.04,0.13),curve(v,0.04,0.13),curve(v,t,0.071),curve(u,t,0.071)],mix[(i+2)%7])
  }
  if (door) {
    box(a-0.71,0,0,a+0.71,0.16,0.71,joint)
    box(a-0.69,0.16,0,a+0.69,0.32,0.46,ash)
    for (const s of [-1,1]) {
      const e=a+s*0.31
      box(e-0.294,y,0.021,e+0.294,h-0.069,0.046,wood)
      for (const b of [0.45,1.45]) box(e-0.23,b,0.046,e+0.23,b+0.8,0.059,0x493932)
      box(a+s*0.048-0.02,1.13,0.046,a+s*0.048+0.02,1.24,0.15,bronze)
    }
    box(a-r,2.28,0.021,a+r,h,0.08,ash)
    for (const b of [2.43,2.5,2.57]) box(a-0.51,b,0.02,a+0.51,b+0.025,0.061,iron)
  } else {
    box(a-0.445,1.59,0,a+0.445,y,0.196,pale)
  }
  // Widely spaced door bars below the tighter grille over the lintel.
  const bars = 8
  for (let i=0;i<=bars;i++) {
    const q = (2*i/bars-1)*0.955, c=a+r*q
    box(c-0.013,y,0.084,c+0.013,h+(peak-h)*top(q),0.116,iron)
    if (door && i<bars) {
      const e = c+r*0.119
      box(e-0.01,h,0.078,e+0.01,h+(peak-h)*top(q+0.119),0.107,iron)
    }
  }
  for (const b of door ? [0.43,0.9,1.35,1.79,2.25,2.36] : [1.89,2.6]) {
    box(a-r,b,0.11,a+r,b+0.032,0.135,iron)
  }
}

function wheel({ face, box }) {
  function point(i,r,z) {
    const a=i*Math.PI/24
    return [x+r*Math.cos(a),4.65+r*Math.sin(a),z]
  }
  for (let i=0;i<48;i++) {
    face([point(0,0,0.025),point(i,0.28,0.025),point(i+1,0.28,0.025)],charcoal)
    face([point(i,0.28,0.025),point(i+1,0.28,0.025),point(i+1,0.31,0.12),point(i,0.31,0.12)],joint)
    face([point(i,0.31,0.12),point(i+1,0.31,0.12),point(i+1,0.51,0.06),point(i,0.51,0.06)],mix[Math.floor(i/3)%7])
    face([point(0,0,0.123),point(i,0.053,0.123),point(i+1,0.053,0.123)],iron)
    if (i%4===0) face([point(i-1.7,0.04,0.12),point(i+1.7,0.04,0.12),point(i+0.32,0.298,0.12),point(i-0.32,0.298,0.12)],pale)
  }
  box(x-0.25,3.73,0,x+0.25,4.04,0.113,joint)
  for (let i=-2;i<=2;i++) {
    const a=x+i*0.09
    box(a-0.026,3.77,0.113,a+0.026,4.04,0.164,pale)
    box(a-0.039,3.8,0.164,a+0.039,3.89,0.188,ash)
  }
}

function bell({ face, box }) {
  box(x-0.6,5.38,-0.41,x+0.6,5.5,0.13,pale)
  box(x-0.51,5.5,-0.42,x+0.51,5.72,0.08,ash)
  for (const s of [-1,1]) {
    const a = x+s*0.365
    box(a-0.094,5.72,-0.35,a+0.094,6.73,0.05,mix[3])
  }
  const arc = (i,t,z) => {
    const a=i*Math.PI/16
    return [x+(0.271+0.188*t)*Math.cos(a),6.51+0.22*t+(0.16+0.01*t)*Math.sin(a),z]
  }
  for (let i=0;i<16;i++) {
    const panel = (t,z,T,Z,c) => face([arc(i,t,z),arc(i+1,t,z),arc(i+1,T,Z),arc(i,T,Z)],c)
    panel(0,0.05,1,0.05,mix[Math.floor(i/3)])
    panel(0,-0.35,1,-0.35,ash)
    panel(0,-0.35,0,0.05,joint)
    panel(1,-0.35,1,0.05,pale)
  }
  box(x-0.28,6.27,-0.168,x+0.28,6.31,-0.119,charcoal)
  box(x-0.033,6.28,-0.16,x+0.033,6.69,-0.1,iron)
  // Bell lip and clapper are clear of both stone uprights.
  const profile = [[5.92,0.019],[5.97,0.029],[5.99,0.185],[6.028,0.179],[6.08,0.126],[6.25,0.104],[6.28,0.15],[6.35,0.064],[6.37,0.022]]
  const q = (i,j) => {
    const [h,r]=profile[j], a=i*Math.PI/10
    return [x+r*Math.cos(a),h,-0.13+r*Math.sin(a)]
  }
  for (let i=0;i<20;i++) {
    for (let j=1;j<profile.length;j++) {
      face([q(i,j-1),q(i+1,j-1),q(i+1,j),q(i,j)],j===2 ? charcoal : bronze,0,0.87+0.24*Math.cos(i*Math.PI/10))
    }
  }
  box(x-0.035,6.87,-0.133,x+0.035,7.96,-0.063,charcoal)
  box(x-0.36,7.623,-0.126,x+0.36,7.677,-0.085,charcoal)
  for (const y of [7.1,7.52,7.88]) box(x-0.062,y,-0.122,x+0.062,y+0.026,-0.09,charcoal)
  for (const s of [-1,1]) {
    const a=x+s*0.29
    box(a-0.013,7.59,-0.122,a+0.013,7.71,-0.09,charcoal)
    face([[x,7.8,-0.08],[x+s*0.17,7.65,-0.08],[x+s*0.134,7.65,-0.08],[x,7.772,-0.08]],charcoal)
    face([[x,7.46,-0.08],[x+s*0.17,7.65,-0.08],[x+s*0.134,7.65,-0.08],[x,7.504,-0.08]],charcoal)
  }
}

export function draw(batch,{ ring }) {
  const f=rowFrame(batch,ring[0],ring[1],-0.68)
  nave(f,ring)
  opening(f,0.865,false)
  opening(f,x,true)
  opening(f,3.865,false)
  wheel(f)
  bell(f)
}
