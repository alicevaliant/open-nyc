import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'

const wall = 0xd3cbb8, trim = 0xece1cf, sand = 0xc2b49d, shadow = 0x756e65
const glass = 0x394853, pane = 0x495867, sash = 0x333235, roof = 0x867e74
const grade = -0.68

function panel({ face }, l,y,r,h,z,color,kind=0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function light(f,x,y,w,h,pair=true,z=0.02) {
  const a=x-w/2,b=x+w/2
  panel(f,a-0.09,y-0.09,b+0.09,y+h+0.12,z,shadow)
  panel(f,a,y,b,y+h,z+0.025,pair ? glass : pane,9.375)
  if (pair) panel(f,x-0.12,y,x+0.12,y+h,z+0.06,wall)
  panel(f,a,y+h*0.6,b,y+h*0.6+0.09,z+0.05,sash)
  panel(f,a-0.2,y-0.16,b+0.2,y-0.04,z+0.09,trim)
}

// The triple lights in the high Gothic end bay differ from the round arcade.
function arch(f,x,base,h,r,pointed=false) {
  const spring = h - (pointed ? 1.25 : 0.87)*r
  panel(f,x-r,base,x+r,spring,0.066,glass,9.375)
  const pt=(i,d,z)=>{
    const t=i*Math.PI/10
    const y=pointed?Math.sin(t)*(1.25-0.42*Math.abs(Math.cos(t))):0.87*Math.sin(t)
    return [x+(r+d)*Math.cos(t),spring+(r+d)*y,z]
  }
  for (let i=0;i<10;i++) {
    f.face([[x,spring,0.066],pt(i,0,0.066),pt(i+1,0,0.066)],glass,9.375)
    f.face([pt(i,0,0.066),pt(i,0,0.36),pt(i+1,0,0.36),pt(i+1,0,0.066)],shadow)
    f.face([pt(i,0,0.36),pt(i,0.27,0.36),pt(i+1,0.27,0.36),pt(i+1,0,0.36)],trim)
  }
  for (const d of [-1,1]) {
    const u=x+d*(r+0.135)
    f.box(u-0.135,base,0,u+0.135,spring,0.36,trim)
    const a=x+d*r*0.345
    panel(f,a-0.08,base,a+0.08,h-r*0.27,0.124,pointed?trim:sash)
  }
  for (let y=base+1.18;y<spring;y+=1.43) panel(f,x-r,y,x+r,y+0.1,0.117,sash)
}

function hood(f,x,y,rounded) {
  const n=rounded?8:2
  const pt=(i,h,z)=>[x+4.34*(i/n-0.5),y+h+(rounded?Math.sin(i*Math.PI/n):i===1?1:0)*1.08,z]
  for(let i=0;i<n;i++) {
    for(const [a,b,z,c] of [[0,0.32,0.46,shadow],[0.32,0.53,0.65,trim]]) {
      f.face([pt(i,a,z),pt(i+1,a,z),pt(i+1,b,z),pt(i,b,z)],c)
    }
    f.face([pt(i,0,0),pt(i+1,0,0),pt(i+1,0,0.46),pt(i,0,0.46)],sand)
  }
  for (const d of [-1,1]) {
    const u=x+d*1.83
    f.box(u-0.12,y-2.43,0,u+0.12,y+0.03,0.32,trim)
    f.box(u-0.19,y-0.21,0,u+0.19,y,0.53,sand)
  }
}

function ledge(f,x,y) {
  f.box(x-1.97,y-0.31,0,x+1.97,y-0.07,0.64,shadow)
  f.box(x-2.08,y-0.08,0,x+2.08,y+0.12,0.72,trim)
  for (let i=-3;i<=3;i++) panel(f,x+i*0.5-0.085,y+0.12,x+i*0.5+0.085,y+0.68,0.66,sand)
  panel(f,x-1.95,y+0.68,x+1.95,y+0.8,0.68,trim)
}

function middle(f,centers) {
  const line=centers.slice(0,1).concat(centers.slice(1,-1).filter((_,i)=>i%2===1),centers.slice(-1))
  for (const y of [22.3,26.23,30.14,34.24,38.12,42.07,45.98,49.88,53.79,57.85,61.69,65.57,69.26]) {
    for (const x of centers) light(f,x,y,2.86,2.5)
    for (const x of [2.08,9.67,67.86,77.41]) light(f,x,y,1.24,2.5,false)
  }
  for (const x of line) {
    const end=x===line[0] || x===line.at(-1)
    for (const y of [30.11,34.14,49.87,53.79]) ledge(f,x,y)
    if (end) {
      hood(f,x,36.73,true)
      hood(f,x,60.26,false)
    } else {
      hood(f,x,28.3,true)
      hood(f,x,40.23,true)
      hood(f,x,63.67,false)
      ledge(f,x,37.93)
      ledge(f,x,57.64)
    }
  }
  for (const y of [33.46,57.08]) {
    f.box(-0.08,y-0.28,0,f.length+0.08,y,0.37,shadow)
    f.box(-0.12,y,0,f.length+0.12,y+0.15,0.48,trim)
  }
}

function band(f,y,h,d,color) {
  f.box(-0.04,y,0,f.length+0.04,y+h,d,color)
}

function arcade(f,centers) {
  for (const x of centers.slice(1,-1)) {
    arch(f,x,0.32,4.81,1.79)
    arch(f,x,6.32,15.1,1.53)
    light(f,x,16.45,3.24,2.39)
    arch(f,x,74.35,81.23,1.75)
    for (const d of [-1,1]) {
      const u=x+d*2.13
      f.box(u-0.12,5.69,0,u+0.12,16.63,0.34,sand)
      f.box(u-0.17,73.97,0,u+0.17,81.35,0.42,trim)
      f.box(u-0.16,66.56,0,u+0.16,72.68,0.37,sand)
      f.box(u-0.25,66.18,0,u+0.25,67.1,0.56,trim)
    }
  }
  for (const x of [centers[0],centers.at(-1)]) {
    arch(f,x,0.12,4.61,1.74)
    light(f,x,6.08,3.05,3.37)
    arch(f,x,10.56,20.34,1.95,true)
    hood(f,x,21.28,false)
    arch(f,x,75.14,85.21,2.06)
    ledge(f,x,5.24)
    ledge(f,x,10.08)
    ledge(f,x,74.42)
    for(const d of [-1,1]) {
      const u=x+d*2.58
      f.box(u-0.16,0,0,u+0.16,21.65,0.51,sand)
      f.box(u-0.26,73.28,0,u+0.26,85.22,0.54,trim)
    }
  }
  for (const x of [2.08,9.67,67.86,77.41]) {
    arch(f,x,1,3.49,0.62,true)
    for(const y of [6.34,11.82,16.49,75.21,79.28]) light(f,x,y,1.25,3.15,false)
  }
  for(const [y,h,d,c] of [[0,0.36,0.26,sand],[5,0.6,0.61,trim],[72.56,0.51,0.79,shadow],[73.07,0.41,1.14,trim],[73.48,0.32,0.91,shadow],[73.8,0.4,1.22,trim]]) band(f,y,h,d,c)
  for(const [l,r] of [[0,3.15],[9.09,69.53],[75.45,f.length]]) {
    for (const y of [15.61,19.92,21.17,82.34]) {
      f.box(l,y-0.17,0,r,y+0.29,0.42,shadow)
      f.box(l,y+0.29,0,r,y+0.55,0.61,trim)
    }
    for(let x=l+0.43;x<r;x+=0.76) {
      panel(f,x-0.16,19.73,x+0.16,20.32,0.53,sand)
      panel(f,x-0.19,15.61,x+0.19,16.01,0.47,sand)
    }
  }
}

export function draw(batch,spec) {
  const { ring }=spec, unit=TILE/4096
  const f=rowFrame(batch,ring[0],ring[1],grade)
  panel(f,0,-0.58,f.length,86-grade,0,wall)
  // Return faces outside the measured plane retain procedural divisions.
  const cap=ring.map(([x,z])=>batch.vertex(x*unit,86,z*unit,roof,1,5))
  for(let i=1;i<ring.length-1;i++) batch.indices.push(cap[0],cap[i],cap[i+1])
  for(let i=1;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length]
    const length=Math.hypot(a[0]-b[0],a[1]-b[1])*unit
    const { left, bays, code }=wallPlan(length,86,1,i===1?12:0,22,1905)
    const vertex=([x,z],y,u)=>batch.vertex(x*unit,y,z*unit,wall,y<0?0.7:0.89,code,u)
    batch.quad(vertex(a,-1.26,left),vertex(b,-1.26,left+bays),vertex(b,86,left+bays),vertex(a,86,left))
  }
  // Low central raised strip only. The octagonal tower is a separate map stack.
  f.box(10.21,86.6,-11.5,47.43,89.39,-7.95,roof,5)
  const centers=[6.05,...Array.from({length:11},(_,i)=>13.44+4.97*i),72.52]
  arcade(f,centers)
  middle(f,centers)
}
