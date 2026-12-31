import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

const stone = 0xdac9b6, shade = 0xab9989, frame = 0x302c2b, brick = 0xa75848

export function draw(batch, spec) {
  const [a,b] = spec.ring
  const f = rowFrame(batch,a,b,-0.68)
  const { face, box, length:w } = f
  const t = Math.atan2(b[1]-a[1],b[0]-a[0])
  const [, , c,d,e,g] = spec.ring.map(([x,z]) => {
    x -= a[0]; z -= a[1]
    return [x*Math.cos(t)+z*Math.sin(t),z*Math.cos(t)-x*Math.sin(t)].map(v=>v*TILE/4096)
  })
  function mass(plan,h,y,open=false) {
    const rim = roofCap(f,plan,h,0x898680)
    for(let i=open?1:0;i<plan.length;i++) {
      const j=(i+1)%plan.length
      face([[plan[i][0],y,plan[i][1]],[plan[j][0],y,plan[j][1]],rim[j],rim[i]],brick,0,0.85)
    }
  }
  const left = [-19.4*g[0]/g[1], -19.4]
  const right = [w-19.4*(c[0]-w)/c[1], -19.4]
  mass([[0,0],[w,0],right,left],32.5,-0.45,true)
  mass([left,right,c,d,e,g],7.2,-0.45,true)
  mass([[0,-2],[w,-2],[w,-19],[0,-19]],34.6,32.5)
  mass([[0,-6],[8,-6],[8,-18],[0,-18]],40.3,34.6)
  mass([[2,-10],[6,-10],[6,-14],[2,-14]],45,40.3)

  // Leave the upper floors schematic; the reading covers only the portal vicinity.
  const code = wallPlan(w,32.5,1,w,7,0,'blank').code
  // Cut the ground openings out of the brick plane. Keep the brick phase
  // continuous across all the strips, including the two sides of the portal.
  const point = (x,y) => batch.vertex(a[0]*TILE/4096+x*Math.cos(t),y-0.68,
    a[1]*TILE/4096+x*Math.sin(t),brick,3,code,x/2.39)
  function wall(l,y,r,h) {
    batch.quad(point(l,y),point(r,y),point(r,h),point(l,h))
  }
  wall(0,4.28,w,32.5)
  for(const y of [4.96,32.2]) box(0,y,0,w,y+0.27,0.14,stone)

  const x=15.45
  let end=0
  for(let i=-4;i<=2;i++) {
    const center=x+3.1*i
    if(!i) {
      wall(end,-0.45,x-0.69,4.28)
      wall(x-0.69,-0.45,x+0.69,0.21)
      end=x+0.69
      continue
    }
    const fit=Math.max(-1,i), y=1.1-fit*0.032, h=y+2.39-fit*0.065
    const l=center-0.635, r=center+0.635
    wall(end,-0.45,l,4.28)
    wall(l,-0.45,r,y)
    wall(l,h,r,4.28)
    end=r
    lowerSash(f,l,y,r,h,i===-1)
  }
  wall(end,-0.45,w,4.28)
  box(0,-0.42,0,x-1.57,0.48,0.06,shade)
  box(x+1.57,-0.42,0,w,0.48,0.06,shade)
  for(let j=0;j<6;j++) for(let i=-4;i<=6;i++) {
    if(!i && !j) continue
    const l=x+i*3.1-1.02, r=l+2.04, y=5.91+j*4.5, h=y+2.81
    panel(f,l-0.06,y-0.05,r+0.06,h+0.06,0.025,frame)
    dividedLight(f,l,y,r,h,0.045,0x52626d,{
      trim:frame,bars:[{columns:4,z:0.065,half:i=>i%4?0.013:0.045},
      {rows:3,z:0.071,half:0.035}],
    })
    box(l-0.11,y-0.115,0,r+0.11,y,0.16,stone)
  }

  // Landing between solid cheeks. The top step runs back to the doors.
  box(x-0.89,-0.1,0,x+0.89,0.21,1.02,shade)
  box(x-0.89,0.21,-0.52,x+0.89,0.41,0.73,stone)
  const leaf=-0.51
  const dark=0x1b1718, edge=0x54453d, brass=0x977450
  const archSection = [
    [0,leaf,0,0.055,dark],
    [0,0.055,0.045,0.24,shade],
    [0.045,0.24,0.135,0.24,stone],
    [0.135,0.24,0.15,0.19,shade],
    [0.15,0.19,0.2,0.19,stone],
    [0.2,0.19,0.21,0.016,shade],
  ]
  archHead(f,{x,spring:3.16,radius:0.69,segments:24},s=>{
    s.fan(leaf,frame)
    s.band(-0.09,leaf+0.025,-0.055,leaf+0.025,dark)
    for(const band of archSection) s.band(...band)
    s.spandrel(4.28,stone)
  })
  panel(f,x-0.69,0.41,x+0.69,3.16,leaf,frame)
  for(let i=1;i<6;i++) {
    const p=a=>[x+0.64*Math.cos(a),3.16+0.64*Math.sin(a),leaf+0.02]
    face([[x,3.16,leaf+0.02],p(i*Math.PI/6-0.03),p(i*Math.PI/6+0.03)],dark)
  }
  box(x-0.69,3.1,leaf,x+0.69,3.17,leaf+0.05,dark)
  box(x-0.013,0.42,leaf,x+0.013,3.1,leaf+0.04,dark)
  box(x-0.105,3.96,0.18,x+0.105,4.28,0.275,shade)
  for(const sign of [-1,1]) {
    const p=x+sign*0.34, cx=x+sign*1.23
    box(cx-0.34,-0.1,0,cx+0.34,0.41,0.92,shade)
    box(cx-0.35,0.41,0,cx+0.35,0.47,0.74,stone)
    box(cx-0.35,4.22,0,cx+0.35,4.28,0.74,shade)
    for(const [bottom,top] of [[0.62,1.04],[1.2,2.98]]) {
      box(p-0.244,bottom,leaf,p+0.244,top,leaf+0.03,dark)
      panel(f,p-0.215,bottom+0.032,p+0.215,top-0.032,leaf+0.034,edge)
      panel(f,p-0.182,bottom+0.065,p+0.182,top-0.065,leaf+0.042,0x211e1d)
    }
    panel(f,p-0.31,0.43,p+0.31,0.59,leaf+0.03,brass)
    for(let i=0;i<12;i++) {
      const swag=(n,dy)=>[x+sign*(0.11+0.08*n),4.26-0.22*Math.sin(n*Math.PI/12)+dy,0.2]
      face([swag(i,0),swag(i+1,0),swag(i+1,-0.055),swag(i,-0.055)],shade)
    }
    // Return the paneled wood and beveled stone into each spring point.
    const jamb=(offset,z,next,nextZ,color)=>{
      const a=x+sign*(0.69+offset), b=x+sign*(0.69+next)
      face([[a,0.41,z],[a,3.16,z],[b,3.16,nextZ],[b,0.41,nextZ]],color)
    }
    for(const band of archSection) jamb(...band)
    const j=x+sign*0.69
    box(Math.min(j,cx+sign*0.35),0.41,0,Math.max(j,cx+sign*0.35),4.28,0.016,stone)
    const inner=(u,y,v,h,d,color)=>{
      const w=j-sign*d
      face([[w,y,u],[w,y,v],[w,h,v],[w,h,u]],color)
    }
    inner(leaf+0.04,0.6,0.015,3.01,0.012,edge)
    inner(leaf+0.08,0.66,-0.025,2.95,0.02,frame)
    if(sign>0) inner(-0.2,1.59,-0.09,1.77,0.026,brass)
    // Tapered shafts with separate torus-like foot and capital rings.
    const profile=[[0.41,0.32],[0.47,0.34],[0.55,0.26],[0.59,0.29],[0.65,0.245],
      [3.96,0.209],[4,0.25],[4.09,0.24],[4.22,0.34],[4.3,0.34]]
    for(let i=0;i<16;i++) {
      const pt=(j,k)=>{
        const [y,r]=profile[j], angle=k*Math.PI/8
        return [cx+r*Math.cos(angle),y,0.37+r*Math.sin(angle)]
      }
      for(let j=1;j<profile.length;j++)
        face([pt(j-1,i),pt(j-1,i+1),pt(j,i+1),pt(j,i)],stone,0,0.9+0.13*Math.cos(i*Math.PI/8))
    }
  }
  for(const [y,h,z,color] of [[4.28,4.38,0.77,shade],[4.38,4.82,0.66,stone],
    [4.82,4.9,0.72,shade],[4.9,5,0.81,stone]]) box(x-1.68,y,0,x+1.68,h,z,color)
}

// The near window has a pale screen behind a strong three-by-four sash.
// Use the same joinery but darker glazing in the other bays.
function lowerSash(f,l,y,r,h,screen) {
  const mid=(y+h)/2-0.055
  for(const [b,t,tint] of [[y,mid,screen?0x9a9171:0x46554c],[mid,h,screen?0x756e53:0x36453c]]) {
    dividedLight(f,l,b,r,t,-0.13,tint,{
      trim:frame,edges:false,bars:[{columns:3,z:-0.107,half:0.024},{rows:2,z:-0.10,half:0.022}],
    })
  }
  if(screen) {
    // Suggest the screen with changes of glass tint rather than fine wirework.
    for(let i=1;i<10;i++) {
      const u=l+i*(r-l)/10
      panel(f,u-0.027,y,u+0.027,mid,-0.12,0xb2a784,9.375)
    }
    for(let i=1;i<=6;i++) {
      const v=mid+i*0.115
      panel(f,l,v,r,v+0.05,-0.12,0x91876c,9.375)
    }
  }
  sashFrame(f,l,y,r,h,{stiles:[0.065,-0.13,0.05,frame],rails:[0.08,-0.13,0.05,frame],
    at:[y,mid-0.04,h-0.08],inset:0.065})
  for(let i=1;i<6;i+=2) {
    const p=l+i*(r-l)/6
    panel(f,p-0.014,y,p+0.014,h,0.065,screen?0x70664f:frame)
  }
  f.box(l-0.11,y-0.115,-0.13,r+0.11,y,0.16,stone)
  f.box(l-0.1,h,0,r+0.1,h+0.28,0.11,stone)
  panel(f,l-0.04,h+0.05,r+0.04,h+0.235,0.115,shade)
  panel(f,l-0.02,h+0.08,r+0.02,h+0.21,0.12,stone)
}
