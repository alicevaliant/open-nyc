import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const stone = 0xd1c5af, light = 0xebe1cd, brick = 0xbdb4a5, relief = 0xa39885
const dark = 0x554f46, bronze = 0x393a39, pane = 0x526474

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,h,z],[x-w/2,h,z]], color, kind)
}

function ring(f,x,y,a,b,z,color,full = false) {
  const p = (r,i) => [x+r*Math.cos(i*Math.PI/16),y+r*Math.sin(i*Math.PI/16),z]
  for (let i=0; i<(full?32:16); i++) {
    if (a===0) f.face([p(0,i),p(b,i),p(b,i+1)],color)
    else f.face([p(a,i),p(b,i),p(b,i+1),p(a,i+1)],color)
  }
}

function column(f,x,b,t,r,z) {
  const p = (i,y,w) => [x+w*Math.cos(Math.PI*i/6),y,z+w*Math.sin(Math.PI*i/6)]
  for (let i=0;i<12;i++) {
    f.face([p(i,b,r),p(i+1,b,r),p(i+1,t,r*0.85),p(i,t,r*0.85)],
      stone,0,0.87+0.17*Math.cos((i-3.5)*Math.PI/6))
  }
  for(const [y,w,h,c] of [[b-0.63,1.18,0.64,stone],[b,1.11,0.2,light],[t-0.21,1,0.21,relief],[t,1.24,0.29,light]]) {
    f.box(x-w*r,y,z-r,x+w*r,y+h,z+r,c)
  }
}

function arch(f,x,s,w,b,z) {
  panel(f,x,b,2*w,s,z,bronze)
  panel(f,x,b+0.13,2*w-0.19,s,z+0.025,pane,9.375)
  ring(f,x,s,0,w,z,0x75848a)
  for (const r of [0.3,0.56,0.89,1]) ring(f,x,s,w*r-0.083,w*r,z+0.075,bronze)
  for(let i=1;i<8;i++) {
    const p = (r,d) => [x+r*Math.cos(i*Math.PI/8+d),s+r*Math.sin(i*Math.PI/8+d),z+0.069]
    f.face([p(w*0.3,0),p(w,-0.015),p(w,0.015)],bronze)
  }
  ring(f,x,s,w,w+0.21,z+0.108,relief)
  ring(f,x,s,w+0.21,w+0.39,z+0.165,light)
  f.face([[x-0.18,s+w,z+0.19],[x+0.18,s+w,z+0.19],[x+0.36,s+w+0.72,z+0.19],[x-0.36,s+w+0.72,z+0.19]],stone)
  for(let i=-3;i<=3;i++)panel(f,x+w*i/3,b,i%2?0.094:0.054,s+0.04,z+0.11,bronze)
  for(let i=1;i<=4;i++) {
    const y=b+(s-b)*i/4
    panel(f,x,y-0.11,2*w,y+0.035,z+0.13,bronze)
  }
}

function balcony(f,x) {
  arch(f,x,15.48,2.24,10.53,0.048)
  panel(f,x,8.35,1.93,12.14,0.23,stone)
  panel(f,x,8.35,1.28,11.23,0.25,dark)
  panel(f,x,8.4,1.07,11.03,0.27,0x263037,9.375)
  for(const u of [x-0.87,x+0.67]) {
    f.box(u,8.35,0.12,u+0.2,11.79,0.47,light)
    f.box(u-0.09,11.38,0.1,u+0.29,11.61,0.53,relief)
  }
  f.box(x-1.18,11.8,0.03,x+1.18,12.02,0.67,light)
  const p = (d,z) => [[x-1.19,12+d,z],[x+1.19,12+d,z],[x,12.66+d,z]]
  f.face(p(0,0.47),relief)
  f.face([[x-0.83,12.06,0.48],[x+0.83,12.06,0.48],[x,12.53,0.48]],dark)
  panel(f,x,11.38,1.23,11.71,0.37,relief)
  for(let i=-3;i<=3;i++)panel(f,x+i*0.16,11.52,0.086,11.72,0.4,light)
  for(const side of [0,1])f.face([p(0,0.53)[side],p(0.17,0.53)[side],p(0.17,0.53)[2],p(0,0.53)[2]],light)
  f.box(x-2.36,8.01,0,x+2.36,8.35,1.67,stone)
  for(let i=0;i<=28;i++)panel(f,x+(i-14)*0.16,8.35,0.032,9.54,1.51,bronze)
  for(const y of [8.44,9.37,9.51]) f.box(x-2.28,y,1.46,x+2.28,y+0.052,1.56,bronze)
  for(const u of [x-2.26,x+2.26])f.box(u,9.51,0,u+0.05,9.57,1.55,bronze)
}

function stack(f,x,b,t,w,z,sections) {
  panel(f,x,b,w,t,z,bronze)
  panel(f,x,b+0.21,w-0.25,t-0.19,z+0.048,b>30?0x83919d:0x55636a,9.375)
  for(let i=1;i<sections;i++)panel(f,x+w*(i/sections-0.5),b,0.105,t,z+0.098,bronze)
  for(const h of [0.37,0.76]) panel(f,x,b+h*(t-b),w,b+h*(t-b)+0.106,z+0.12,bronze)
  f.box(x-w/2-0.12,b-0.24,z-0.08,x+w/2+0.12,b,z+0.2,relief)
}

function elevation(f,fit) {
  const w=f.length
  for (const x of fit.axes) {
    balcony(f,x)
    stack(f,x,22.76,26.53,2.71,0.07,2)
    f.box(x-2,26.7,0,x+2,27.18,0.48,stone)
    f.box(x-2.24,27.18,0,x+2.24,27.43,0.72,light)
    for(const u of [x-1.84,x+1.6])f.box(u,26.05,0,u+0.24,26.7,0.31,relief)
    for(let i=0;i<6;i++)stack(f,x,fit.rows[i],fit.rows[i+1]-0.37,4.42,0.086,3)
    for(const u of [x-2.52,x+2.33])f.box(u,27.43,0,u+0.19,54.38,0.23,stone)
    arch(f,x,60.72,2.11,56.1,0.055)
  }
  for (const x of [0,w/3,2*w/3,w]) {
    for (const sign of [-1,1]) {
      if (x===0 && sign<0 || x===w && sign>0)continue
      const u=x+sign*0.82
      column(f,u,9.04,18.49,0.565,0.79)
      column(f,u,56.27,64.47,0.48,0.58)
      f.box(u-0.44,20.07,0.18,u+0.44,20.69,0.97,relief)
      f.box(u-0.52,20.69,0.12,u+0.52,20.97,1.19,stone)
      f.box(u-0.15,23.67,0.01,u+0.15,53.8,0.19,stone)
    }
    panel(f,x,22.65,2.74,23.27,0.15,light)
    f.box(x-1.36,23.3,0.05,x+1.36,23.44,0.23,stone)
    ring(f,x,23.1,0,0.82,0.227,stone,true)
    ring(f,x,23.1,0.69,0.82,0.261,relief,true)
    ring(f,x,23.1,0.84,0.97,0.297,light)
    for(let i=0;i<5;i++)panel(f,x,51.03+i*0.56,0.22+i*0.31,51.44+i*0.56,0.22,relief)
  }
  for(let i=0;i<71;i++) {
    const u=(i+0.5)*w/71
    for(const h of [21.04,65.66])f.box(u-0.079,h,0.64,u+0.079,h+0.24,1.02,stone)
  }
}

function courses(f) {
  for(const [y,h,d,c] of [[6.93,0.17,0.57,relief],[7.1,0.81,0.5,stone],[7.91,0.44,1.47,stone],
    [18.73,0.3,1.56,light],[19.03,0.56,1.18,stone],[19.59,0.24,1.31,relief],
    [19.83,1.47,0.86,stone],[21.3,0.45,1.43,light],[21.75,0.4,1.12,stone],
    [54.36,0.55,0.56,relief],[54.91,0.63,1.04,light],[64.75,0.41,1.23,light],
    [65.16,0.78,0.85,relief],[65.94,0.42,1.41,light],[66.36,1,0.61,stone]]) {
    f.box(0,y,-0.035,f.length,y+h,d,c)
  }
  for(let i=0;i<12;i++)panel(f,f.length/2,0.55*i,f.length,0.55*i+0.04,0.025,relief)
}

function shoulder(f,fit) {
  const x=f.length/2
  stack(f,x,14.54,16.18,2.42,0.06,2)
  f.box(x-1.45,16.2,0,x+1.45,16.45,0.21,light)
  for(const u of [0.45,f.length-0.68])f.box(u,8.35,0,u+0.23,18.73,0.12,stone)
  stack(f,x,22.64,26.57,2.5,0.058,2)
  for(let i=0;i<6;i++)stack(f,x,fit.rows[i],fit.rows[i+1]-0.51,2.74,0.08,2)
  stack(f,x,56.93,62.88,2.93,0.082,2)
  f.box(x-1.89,63,0,x+1.89,63.46,0.42,stone)
}

export function draw(batch,{ring,fit}) {
  const f=rowFrame(batch,ring[0],ring[1],-0.68)
  const unit=TILE/4096, u=(ring[1][0]-ring[0][0])*unit/f.length, v=(ring[1][1]-ring[0][1])*unit/f.length
  const plan=ring.map(([x,z])=>{
    x-=ring[0][0]; z-=ring[0][1]
    return [(x*u+z*v)*unit,(z*u-x*v)*unit]
  })
  function solid(points,b,h,color) {
    const at=([x,z],y)=>[x,y,z]
    const tri=earcut(points.flat())
    for(let i=0;i<tri.length;i+=3)f.face(tri.slice(i,i+3).map(j=>at(points[j],h)),0x837d75,5)
    points.forEach((p,i)=>{
      const q=points[(i+1)%points.length]
      f.face([at(p,b),at(q,b),at(q,h),at(p,h)],color)
    })
  }
  solid(plan,-0.35,fit.roof[0],brick)
  solid([[-5.32,-1.1],[28.31,-1.1],...plan.slice(4,10)],fit.roof[0],fit.roof[1],relief)
  solid([[-4.6,-2.48],[25.64,-2.48],[25.64,-25.34],...plan.slice(5,9),[-4.6,-25.34]],fit.roof[1],fit.roof[2],brick)
  for(const [l,z,r,d,h] of fit.uppers)f.box(l,fit.roof[1],z,r,h,d,0x89837d,5)
  courses(f)
  elevation(f,fit)
  for(const i of [2,10]) {
    const wing=rowFrame(batch,ring[i],ring[i+1],-0.68)
    courses(wing)
    shoulder(wing,fit)
  }
}
