import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const unit = TILE / 4096, grade = -0.68
const stone = 0xc6b29c, edge = 0xe4d1b7, shade = 0x95836f, reveal = 0x6f6157
const bronze = 0x45342a, gold = 0xc1a068, dark = 0x252329, glass = 0x30353d

// Retain the lot's ordinary 'other' wall recipe outside the court. Keep the
// phase of the complete map wall on both sides of the photographed section.
function ordinary(m,a,b,from=0,to) {
  const dx=(b[0]-a[0])*unit, dz=(b[1]-a[1])*unit, span=Math.hypot(dx,dz)
  const plan=wallPlan(span,8,1,1,14,1926,undefined,'other')
  const sun=(dz*0.86+dx*0.51)/span
  const light=0.74+0.25*Math.max(0,sun)+0.09*sun
  const v = (x,y) => m.vertex(a[0]*unit+dx*x/span,y,a[1]*unit+dz*x/span,
    0xc4c4b5,y<0 ? light*0.75 : light,plan.code,plan.left+plan.bays*(1-x/span))
  const end = to ?? span
  m.quad(v(end,-2),v(from,-2),v(from,8),v(end,8))
}

function podium(m,ring,{face},fit) {
  const [a,b,c,d]=ring, top=8-grade
  const w=Math.hypot(b[0]-a[0],b[1]-a[1])
  const along=(x,z) => [((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))*unit/w,
    ((z-a[1])*(b[0]-a[0])-(x-a[0])*(b[1]-a[1]))*unit/w]
  const [fl,fr,rr,rl]=ring.map(p=>along(...p))
  // Edges below the existing H-plan MVT part, 1449198562. No new upper walls.
  const l=[19.65,0], r=[44.97,0], left=along(5636,-10287), right=along(5686,-10260)
  ordinary(m,a,b,0,l[0]); ordinary(m,a,b,r[0]); ordinary(m,b,c); ordinary(m,c,d); ordinary(m,d,a)
  const p=([x,z],y)=>[x,y,z]
  const cap=(points,h)=>face(points.map(t=>p(t,h)),0xd7cec0)
  cap([fl,l,left,rl],top)
  cap([r,fr,rr,right],top)
  cap([rl,left,right,rr],top)
  cap([l,r,right,left],fit.court)
  for(const [a,b] of [[l,left],[left,right],[right,r]])
    face([p(a,fit.court),p(b,fit.court),p(b,top),p(a,top)],stone)
}

export function draw(m,{ring,fit}) {
  const frame=rowFrame(m,ring[0],ring[1],grade)
  const {face,box}=frame
  podium(m,ring,frame,fit)
  const panel=(l,y,r,h,z,c,kind=0)=>face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],c,kind)
  const ledge=(l,y,r,h,z,c)=>box(l,y,-0.01,r,h,z,c)
  const rod=([x,y,z],[u,v,t],a,c)=>{
    face([[x-a,y,z],[x+a,y,z],[u+a,v,t],[u-a,v,t]],c)
    face([[x,y,z-a],[x,y,z+a],[u,v,t+a],[u,v,t-a]],c)
  }
  box(28.6,fit.court,-22,39.6,fit.pad,-13.5,0xbab1a1)
  box(26.6,fit.court,-4.6,41.8,fit.front,-0.76,0xbab1a1)
  box(26.6,5.62,-0.76,41.8,fit.front,-0.34,0xbab1a1)
  const left=19.65, right=44.97, l=26.2, r=41.8
  for(const [a,b] of [[left,l],[r,right]]) {
    panel(a,-1.32,b,5.32,0,stone)
    ledge(a,-0.18,b,1.02,0.08,shade)
    ledge(a,1.02,b,1.1,0.12,edge)
    for(const t of [1.12,2.12,3.12,4.12,5.12]) panel(a,t,b,t+0.015,0.015,shade)
  }
  // The barred light is visible only in the short right-hand return.
  panel(42.78,3.11,43.63,4.4,0.026,dark)
  for(let x=42.8;x<43.64;x+=0.16) ledge(x,3.11,x+0.027,4.4,0.084,bronze)
  for(let y=3.14;y<4.4;y+=0.28) ledge(42.78,y,43.63,y+0.027,0.1,bronze)

  function pier(a,b) {
    panel(a,-1.32,b,5.32,0,shade)
    for(let i=-2;i<10;i++) {
      const low=i*0.55
      ledge(a,low,b,low+0.506,0.135,stone)
      ledge(a,low,b,low+0.047,0.15,edge)
    }
  }
  function lantern(x,y,z) {
    box(x-0.12,y,z-0.12,x+0.12,y+0.43,z+0.12,0xffdf9e,9.25)
    for(const t of [y-0.07,y+0.43]) box(x-0.16,t,z-0.16,x+0.16,t+0.07,z+0.16,bronze)
    for(const dx of [-0.12,0.1]) for(const dz of [-0.12,0.1])
      box(x+dx,y,z+dz,x+dx+0.02,y+0.43,z+dz+0.02,bronze)
  }
  const radius=1.31, spring=4.3, z=-0.71
  let start=l
  for(const x of fit.centres) {
    const u=x-radius, v=x+radius
    pier(start,u); start=v
    for(const t of [u,v]) face([[t,0,0.14],[t,spring,0.14],[t,spring,z],[t,0,z]],reveal)
    box(u,-1.32,z,v,0.075,0.15,shade)
    panel(u,0.075,v,spring,z,glass,9.375)
    for(let i=-2;i<=2;i++) {
      const t=x+i*0.635
      box(t-0.037,0.075,z,t+0.037,2.91,z+0.09,bronze)
    }
    for(const t of [0.1,0.39,2.84,3.02,4.16]) box(u,t,z,v,t+0.084,z+0.1,bronze)
    for(const t of [x-0.1,x+0.1]) box(t-0.02,0.87,z,t+0.02,1.43,z+0.17,gold)
    const arc=(i,r,d)=>[x-r*Math.cos(i*Math.PI/24),spring+r*Math.sin(i*Math.PI/24),d]
    for(let i=0;i<24;i++) {
      const a=arc(i,radius,0.14),b=arc(i+1,radius,0.14)
      face([a,b,[b[0],6.65,0.14],[a[0],6.65,0.14]],stone)
      face([a,b,arc(i+1,radius,z),arc(i,radius,z)],reveal)
      face([[x,spring,z],arc(i,radius,z),arc(i+1,radius,z)],glass,9.375)
      face([a,b,arc(i+1,radius+0.076,0.17),arc(i,radius+0.076,0.17)],bronze)
      if(i%2===1) rod([x,spring,z+0.04],arc(i,radius,z+0.04),0.025,dark)
      if(i%3===0 && i>0) {
        const t=Math.PI*i/24
        const end=Math.min(2.13,2.22/Math.sin(t),1.9/Math.abs(Math.cos(t)))
        rod(arc(i,radius+0.08,0.165),arc(i,end,0.165),0.024,shade)
      }
    }
    box(x-0.029,3.15,-0.22,x+0.029,3.63,-0.16,bronze)
    for(const t of [x-0.22,x+0.22]) lantern(t,2.8,-0.14)
    box(x-0.32,3.2,-0.18,x+0.32,3.24,-0.12,bronze)
  }
  pier(start,r)
  for(const x of [27.45,40.55]) {
    ledge(x-0.08,3.75,x+0.08,3.83,0.65,bronze)
    lantern(x,3.83,0.53)
    ledge(x-0.035,4.31,x+0.035,4.57,0.54,gold)
  }
  // Balustrade on the central block; solid flanks terminate at the retained wings.
  box(left,5.62,-0.34,right,7.59,-0.02,stone)
  for(const [a,b] of [[left,l],[r,right]]) box(a,5.32,-0.34,b,5.62,-0.02,stone)
  box(l,5.32,-0.76,r,5.62,-0.73,reveal)
  for(const [a,b] of [[left,l],[r,right]]) box(a,7.59,-0.34,b,8.42,0.02,stone)
  for(const [y,h,t,c] of [[6.46,6.56,0.21,shade],[6.56,6.68,0.29,edge],
    [7.23,7.39,0.32,shade],[7.39,7.57,0.42,edge],[8.41,fit.parapet,0.26,edge]])
    box(left,y,-0.37,right,h,t,c)
  const step=(r-l)/6
  for(let i=0;i<=6;i++) {
    const x=l+i*step
    box(x-0.17,7.57,-0.26,x+0.17,8.45,0.18,stone)
    if(i===6) break
    for(let j=0;j<6;j++) {
      const t=x+0.18+(j+0.5)*(step-0.36)/6
      for(const [y,h,s] of [[7.57,7.75,0.117],[7.75,8.11,0.072],[8.11,8.24,0.118],[8.24,8.41,0.076]])
        box(t-s,y,-s,t+s,h,s,edge)
    }
  }
  // Cantilever, two tie pairs and coffered soffit. No lettering.
  const height=fit.canopy
  box(27.6,3.46,0,40.4,height,4,bronze)
  for(const y of [3.42,3.51,3.94,4]) box(27.57,y,0,40.43,y+0.038,4.035,gold)
  for(let i=0;i<32;i++) {
    const x=27.8+0.4*i
    box(x-0.126,3.62,4,x+0.126,3.84,4.017,gold)
    panel(x-0.088,3.66,x+0.088,3.8,4.023,dark)
  }
  for(let i=0;i<10;i++) for(let j=0;j<3;j++) {
    const x=27.68+1.27*i,d=0.16+1.26*j
    box(x,3.447,d,x+1.17,3.46,d+1.16,edge)
  }
  for(const x of [31.65,36.35]) {
    ledge(x-0.25,5.59,x+0.25,5.98,0.23,dark)
    for(const dx of [-0.07,0.07]) rod([x+dx,5.81,0.24],[x+dx,4,3.85],0.032,bronze)
  }
}
