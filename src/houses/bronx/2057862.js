import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { archHead } from '../../kit/arches.js'
import { sashFrame } from '../../kit/sash.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'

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

// The stone returns continue around the points. Space the joints by angle,
// not x: the first stone at each spring would otherwise swallow most of the arc.
function surround({ face },a,r,y,h,peak,tint,door) {
  const wide = door ? 0.29 : 0.21
  const courses = door ? [y,0.53,0.81,1.04,1.26,1.59,1.78,2.03,h] : [y,2.03,2.32,h]
  for (const s of [-1,1]) {
    const edge = a+s*r, lip = edge+s*0.04, end = edge+s*wide
    face([[edge,y,0.021],[lip,y,0.13],[lip,h,0.13],[edge,h,0.021]],joint,0,0.8)
    for (let i=1;i<courses.length;i++) {
      const b=courses[i-1], t=courses[i]-0.013
      const bed = (lo,hi,color) => face([[lip,lo,0.13],[end,lo,0],[end,hi,0],[lip,hi,0.13]],color)
      bed(b,t,mix[(i*3+s)%7])
      bed(t,courses[i],joint)
    }
  }
  const blocks = door ? 11 : 7
  const curve = (i,t,z) => {
    const angle = (1-Math.abs(i/blocks-1))*Math.acos(0.49)
    const dx = Math.sign(i-blocks)*(Math.cos(angle)-0.49)/0.51
    return [a+(r+t)*dx,h+(peak+t-h)*Math.sin(angle)/Math.sqrt(1-0.49**2),z]
  }
  function section(u,v,color) {
    face([[a,h,0.021],curve(u,0,0.021),curve(v,0,0.021)],tint)
    face([curve(u,0,0.021),curve(v,0,0.021),curve(v,0.04,0.13),curve(u,0.04,0.13)],joint,0,0.7)
    face([curve(u,0.04,0.13),curve(v,0.04,0.13),curve(v,wide,0),curve(u,wide,0)],color)
  }
  for (let i=0;i<blocks*2;i+=2) {
    const stone = i===blocks-1 ? pale : mix[(i+2)%7]
    if (i) section(i-0.07,i+0.07,joint)
    section(i ? i+0.07 : 0,i+1,stone)
    section(i+1,i+2===blocks*2 ? i+2 : i+1.93,stone)
  }
}

function gate(f,a,r,h,top) {
  const { box } = f
  box(a-0.71,0,0,a+0.71,0.16,0.71,joint)
  box(a-0.69,0.16,0,a+0.69,0.32,0.46,ash)
  for (const s of [-1,1]) {
    // Unequal recessed panels, with the meeting rail behind the middle gate rail.
    const e=a+s*0.31, l=e-0.238, right=e+0.238
    box(e-0.294,0.32,0.021,e+0.294,h-0.05,0.059,0x493932)
    sashFrame(f,e-0.294,0.32,e+0.294,h-0.05,{stiles:[0.056,0.059,0.081,wood]})
    trimBands(f,l,right,[[0.32,0.43],[1.23,1.35],[1.97,h-0.05]].map(([b,t])=>[b,t,0,0.059,0.081,wood]))
    const pin = a+s*0.72, hinge = a+s*0.59
    for (const b of [0.55,1.82]) {
      box(pin-0.027,b-0.05,0,pin+0.027,b+0.05,0.15,charcoal)
      box(Math.min(hinge,pin),b-0.013,0.105,Math.max(hinge,pin),b+0.013,0.143,iron)
    }
  }
  box(a+0.056,1.25,0.081,a+0.113,1.304,0.15,bronze)
  // The grille restarts above the lintel. A small loop and two shallow
  // arches show through behind its closer uprights, not a third rail.
  box(a-r,2.31,0.021,a+r,h,0.08,joint)
  trimBands(f,a-0.49,a+0.49,[[2.41,2.51,0,0.021,0.049,ash],[2.52,2.555,0,0.021,0.059,iron]])
  roundel(f,{x:a,y:2.73,segments:16},({band}) => band(0.102,0.076,0.125,0.076,iron))
  for (const s of [-1,1]) {
    archHead(f,{x:a+s*0.29,spring:2.56,radius:0.205,rise:0.145,segments:8},
      ({band}) => band(0,0.078,0.021,0.078,iron))
    for (let i=0;i<6;i++) {
      const d=0.022+i*0.104, c=a+s*d
      box(c-0.016,h,0.068,c+0.016,top(d),0.109,iron)
    }
  }
}

function opening(f,a,door) {
  const y=door ? 0.32 : 1.72, r=door ? 0.635 : 0.31
  const h=door ? 2.36 : 2.61, peak=door ? 3.06 : 3.03
  // Run the uprights into the reveal, not just to the edge of the glass.
  const top = d => h+(peak-h+0.03)*Math.sqrt((1-(0.49+0.51*Math.abs(d)/(r+0.03))**2)/(1-0.49**2))
  const tint = door ? charcoal : 0x2f3a3f
  f.box(a-r,y,0,a+r,h,0.021,tint,door ? 0 : 9.375)
  surround(f,a,r,y,h,peak,tint,door)
  if (door) gate(f,a,r,h,top)
  else f.box(a-0.445,1.59,0,a+0.445,y,0.196,pale)
  bars(f,{x:a,count:9,first:-4,pitch:r*0.239},(i,c)=>[
    [door && i===4 ? 0.025 : 0.015,y,door ? h : top(c-a),0.084,0.116,iron],
  ])
  const rails = door ? [0.43,0.89,1.34,1.81,2.25,2.36] : [1.89,2.6]
  trimBands(f,a-r,a+r,rails.map(b => [b,b+0.032,0,0.11,0.135,iron]))
}

function wheel(f) {
  function point(i,r) {
    const a=i*Math.PI/24
    return [x+r*Math.cos(a),4.65+r*Math.sin(a),0.12]
  }
  roundel(f,{x,y:4.65,segments:48},({disc,band},i) => {
    disc(0.28,0.025,charcoal)
    band(0.28,0.025,0.31,0.12,joint)
    band(0.31,0.12,0.51,0.06,mix[Math.floor(i/3)%7])
    band(0.215,0.114,0.234,0.12,iron)
    disc(0.038,0.123,charcoal)
    band(0.038,0.123,0.053,0.13,pale)
    if (i%4===0) f.face([point(i-1.7,0.04),point(i+1.7,0.04),point(i+0.32,0.298),point(i-0.32,0.298)],pale)
  })
  f.box(x-0.25,3.73,0,x+0.25,4.04,0.113,joint)
  bars(f,{x,count:5,pitch:0.09,first:-2},[
    [0.026,3.77,4.04,0.113,0.164,pale], [0.039,3.8,3.89,0.164,0.188,ash],
  ])
}

function bell({ face, box }) {
  trimBands({ box },x,x,[
    [5.38,5.5,0.6,-0.41,0.13,pale], [5.5,5.72,0.51,-0.42,0.08,ash],
  ])
  for (const s of [-1,1]) {
    const a = x+s*0.365
    box(a-0.094,5.72,-0.35,a+0.094,6.73,0.05,mix[3])
    const bearing = x+s*0.25
    box(bearing-0.025,6.225,-0.21,bearing+0.025,6.32,-0.05,iron)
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
  // The axle crosses the uprights. There is sky between the cap and arch.
  box(x-0.49,6.27,-0.15,x+0.49,6.3,-0.11,charcoal)
  box(x-0.2,6.255,-0.22,x+0.2,6.3,-0.04,iron)
  // Bell lip and clapper are clear of both stone uprights.
  const profile = [[5.92,0.019],[5.97,0.029],[5.99,0.185],[6.028,0.179],[6.08,0.126],[6.26,0.104],[6.3,0.155],[6.365,0.072],[6.385,0.022]]
  const q = (i,j) => {
    const [h,r]=profile[j], a=i*Math.PI/10
    return [x+r*Math.cos(a),h,-0.13+r*Math.sin(a)]
  }
  for (let i=0;i<20;i++) {
    for (let j=1;j<profile.length;j++) {
      face([q(i,j-1),q(i+1,j-1),q(i+1,j),q(i,j)],j===2 ? charcoal : iron,0,0.87+0.24*Math.cos(i*Math.PI/10))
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
