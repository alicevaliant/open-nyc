import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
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
  const point=(p,y,x)=>batch.vertex(p[0]*TILE/4096,y-0.68,p[1]*TILE/4096,brick,3,code,x/2.39)
  batch.quad(point(a,-0.45,0),point(b,-0.45,w),point(b,32.5,w),point(a,32.5,0))
  box(0,-0.42,0,w,0.48,0.06,shade)
  for(const y of [4.96,32.2]) box(0,y,0,w,y+0.27,0.14,stone)
  function sash(x,y,width,height,lower) {
    const l=x-width/2,r=x+width/2,h=y+height
    panel(f,l-0.06,y-0.05,r+0.06,h+0.06,0.025,frame)
    dividedLight(f,l,y,r,h,0.045,lower?0x606455:0x52626d,{
      trim:frame,bars:[{columns:lower?8:4,z:0.065,half:i=>i%4?0.013:0.045},
      {rows:lower?2:3,z:0.071,half:0.035}],
    })
    box(l-0.11,y-0.115,0,r+0.11,y,0.16,stone)
    if(lower) {
      box(l-0.1,h+0.055,0,r+0.1,h+0.28,0.11,stone)
      panel(f,l-0.04,h+0.095,r+0.04,h+0.235,0.115,shade)
      panel(f,l-0.02,h+0.11,r+0.02,h+0.22,0.12,stone)
      for(let i=1;i<16;i+=2) {
        const p=l+i*width/16
        panel(f,p-0.007,y,p+0.007,h,0.059,0x49483c)
      }
    }
  }
  const x=15.45
  for(const i of [-4,-3,-2,-1,1,2]) {
    const fit = Math.max(-1,i)
    const y = 1.1 - fit*0.032
    sash(x+3.1*i,y,1.27,2.39-fit*0.065,true)
  }
  for(let j=0;j<6;j++) for(let i=-4;i<=6;i++) {
    if(!i && !j) continue
    sash(x+i*3.1,5.91+j*4.5,2.04,2.81,false)
  }
  box(x-1.75,-0.1,0,x+1.75,0.21,1.02,shade)
  box(x-1.75,0.21,0,x+1.75,0.41,0.73,stone)
  box(x-1.56,0.41,0,x+1.56,4.28,0.13,stone)
  archHead(f,{x,spring:3.16,radius:0.69,segments:24},s=>{
    s.fan(0.155,frame)
    s.band(0,0.155,0,0.24,shade)
    s.band(0,0.24,0.17,0.24,stone)
    s.band(0.17,0.24,0.2,0.13,shade)
    s.band(-0.09,0.18,-0.055,0.18,0x19171a)
  })
  panel(f,x-0.69,0.41,x+0.69,3.16,0.155,frame)
  const dark = 0x1b1718, edge = 0x443832
  for(let i=1;i<6;i++) {
    const p=a=>[x+0.64*Math.cos(a),3.16+0.64*Math.sin(a),0.176]
    face([[x,3.16,0.176],p(i*Math.PI/6-0.03),p(i*Math.PI/6+0.03)],dark)
  }
  box(x-0.69,3.1,0.15,x+0.69,3.17,0.2,dark)
  box(x-0.013,0.42,0.166,x+0.013,3.1,0.195,dark)
  box(x-0.105,3.96,0.24,x+0.105,4.28,0.275,shade)
  for(const sign of [-1,1]) {
    const p=x+sign*0.34, cx=x+sign*1.23
    for(const [bottom,top] of [[0.57,1.04],[1.2,2.98]]) {
      box(p-0.244,bottom,0.154,p+0.244,top,0.172,dark)
      panel(f,p-0.215,bottom+0.032,p+0.215,top-0.032,0.176,edge)
      panel(f,p-0.198,bottom+0.05,p+0.198,top-0.05,0.18,0x211e1d)
    }
    for(let i=0;i<12;i++) {
      const swag=(n,dy)=>[x+sign*(0.11+0.08*n),4.26-0.22*Math.sin(n*Math.PI/12)+dy,0.2]
      face([swag(i,0),swag(i+1,0),swag(i+1,-0.055),swag(i,-0.055)],shade)
    }
    box(x+sign*0.78-0.09,0.41,0.125,x+sign*0.78+0.09,3.16,0.24,stone)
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
