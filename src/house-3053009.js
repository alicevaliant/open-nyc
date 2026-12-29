import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb88a61, russet = 0x965744, buff = 0xd8b282, sandstone = 0xba7860
const coping = 0x614339, shadow = 0x593b34, pane = 0x384552, slate = 0x945f56

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Each round head has a glass fan, a dark archivolt and a second lighter ring.
function arch(f, x, y, spring, r, deep = false) {
  const t = deep ? 0.19 : 0.095
  const p = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 8), spring + radius * Math.sin(i * Math.PI / 8), z]
  panel(f, x-r, y, x+r, spring, 0.032, deep ? 0x25262b : pane, 9.375)
  for (let i = 0; i < 8; i++) {
    f.face([[x, spring, 0.032], p(i, r, 0.032), p(i+1, r, 0.032)], pane, 9.375)
    f.face([p(i,r,0.054),p(i,r+t,0.145),p(i+1,r+t,0.145),p(i+1,r,0.054)], russet)
    f.face([p(i,r+t,0.145),p(i,r+1.46*t,0.165),p(i+1,r+1.46*t,0.165),p(i+1,r+t,0.145)], buff)
  }
  for (const a of [x-r-t, x+r]) {
    panel(f, a, y, a+t, spring, 0.115, sandstone)
    panel(f, a-0.042, spring-0.12, a+t+0.042, spring, 0.149, buff)
  }
  panel(f,x-r,spring-0.07,x+r,spring,0.062,shadow)
}

function window(f,x,y,w=1.2,h=2.35,pair=false) {
  const l=x-w/2, r=x+w/2
  panel(f,l-0.13,y-0.08,r+0.13,y+h+0.15,0.027,russet)
  panel(f,l,y,r,y+h,0.045,pane,9.375)
  panel(f,l,y+0.47*h,r,y+0.47*h+0.075,0.063,shadow)
  if (pair) f.box(x-0.074,y,0.039,x+0.074,y+h,0.15,coping)
  f.box(l-0.18,y-0.14,-0.02,r+0.18,y,0.255,sandstone)
  panel(f,l-0.17,y+h,r+0.17,y+h+0.18,0.092,buff)
}

function dormer(f, x, w, peak, double = false) {
  const l=x-w/2,r=x+w/2,h=double?17.98:17.56,z=0.2
  f.box(l,15.46,-1.54,r,h,z,coping)
  f.face([[l,h,z],[r,h,z],[x,peak,z]],russet)
  for(const e of [l,r]) {
    f.face([[e,h,z],[x,peak,z],[x,peak,-1.94],[e,h,-1.94]],slate)
    f.face([[e,h,z+0.06],[x,peak,z+0.06],[x,peak-0.19,z+0.06],[e,h-0.19,z+0.06]],shadow)
  }
  panel(f,l+0.19,15.74,r-0.19,h-0.16,0.235,pane,9.375)
  panel(f,l+0.19,16.48,r-0.19,16.57,0.26,coping)
  if(double) f.box(x-0.065,15.7,0.21,x+0.065,h,0.295,coping)
  f.box(l-0.11,h-0.105,0.17,r+0.11,h+0.075,0.38,shadow)
}

function macon(f) {
  const { box, length: w } = f
  for (const [y,t,z,color] of [[0,0.54,0.09,sandstone],[2.43,2.62,0.13,russet],[12.19,12.44,0.17,buff],[12.44,12.57,0.23,russet],[15.02,15.24,0.34,shadow],[15.24,15.55,0.45,coping]])
    if (t > 4) box(0,y,-0.02,w,t,z,color)
    else for (const [a,b] of [[0,1.62],[4.48,5.96],[10,w]]) box(a,y,-0.02,b,t,z,color)
  arch(f,3.05,0,2.45,1.15,true)
  for (const x of [2.12,3.12]) {
    panel(f,x,0.04,x+0.91,2.45,0.061,0x382929)
    panel(f,x+0.09,0.39,x+0.82,2.26,0.072,0x29272a,9.375)
  }
  box(1.72,-0.25,-0.1,4.38,0.12,0.31,sandstone)
  for (const c of [7,8.96]) {
    arch(f,c,0.86,3.08,0.77,true)
    for (let i=-3;i<=3;i++) panel(f,c+i*0.2-0.017,0.83,c+i*0.2+0.017,3.1,0.09,0x1f1d1c)
  }
  for (const x of [3.05,8]) {
    window(f,x,4.92,2.48,2.29,true)
    window(f,x,8.35,2.48,2.33,true)
    box(x-1.96,10.74,-0.01,x+1.96,11.36,0.22,sandstone)
    box(x-2,11.36,-0.01,x+2,11.47,0.27,buff)
    panel(f,x-1.31,7.49,x+1.31,8.09,0.076,russet)
    for (let i=-3;i<=3;i++) {
      const c=x+i*0.34
      f.face([[c-0.14,7.8,0.1],[c,7.94,0.1],[c+0.14,7.8,0.1],[c,7.66,0.1]],buff)
    }
    dormer(f,x,3.55,19.33,true)
  }
  for (let i=0;i<8;i++) arch(f,1.49+i*1.18,12.61,13.67,0.475)
}

function turret(f, grilled = false) {
  const { length:w, box }=f, x=w/2
  panel(f,0,0,w,15.55,0,brick)
  for (const [b,t,color] of [[0,1.12,sandstone],[1.12,1.3,buff],[2.29,2.52,russet],[4.73,4.94,coping],[11.7,11.93,buff],[14.75,15.13,shadow],[15.13,15.56,coping]])
    if (!grilled || b>4 || b<1.2) box(0,b,-0.035,w,t,t>14?0.32:0.13,color)
  if (grilled) {
    arch(f,x,1.31,3.5,0.72,true)
    for (let i=-3;i<=3;i++) panel(f,x+i*0.185-0.017,1.31,x+i*0.185+0.017,3.46,0.088,0x241f20)
    for (const l of [0,w-0.25]) for (let i=0;i<7;i++) panel(f,l,1.32+i*0.46,l+0.25,1.73+i*0.46,0.093,sandstone)
  }
  for (const a of [0,w-0.19]) panel(f,a,4.92,a+0.19,14.83,0.12,russet)
  window(f,x,5.29)
  window(f,x,8.65)
  arch(f,x,12.05,13.33,0.68)
  if (w>1.94) dormer(f,x,1.48,18.5)
}

function gable(f,x) {
  const { face, box }=f
  const a=x-3.75,b=x+3.75
  box(a,4.47,-0.12,b,17.76,0.34,russet)
  panel(f,a+0.2,4.53,b-0.2,17.72,0.36,brick)
  for(const y of [5.15,8.47,12.08,15.37,17.41]) box(a-0.09,y-0.22,0.28,b+0.09,y,0.59,sandstone)
  for (const c of [x-2.4,x-1.2,x,x+1.2,x+2.4]) {
    panel(f,c-0.47,12.27,c+0.47,13.95,0.39,pane,9.375)
    const p=i=>[c+0.47*Math.cos(i*Math.PI/6),13.95+0.47*Math.sin(i*Math.PI/6),0.39]
    for(let i=0;i<6;i++) face([[c,13.95,0.39],p(i),p(i+1)],pane,9.375)
  }
  for(const y of [5.26,8.68,15.5]) for(const c of [x-1.96,x,x+1.96]) {
    panel(f,c-0.78,y,c+0.78,y+(y>15?1.42:2.43),0.42,pane,9.375)
    box(c-0.97,y,0.39,c-0.78,y+(y>15?1.64:2.6),0.62,sandstone)
  }
  face([[a,17.76,0.34],[b,17.76,0.34],[x,21,0.34]],sandstone)
  for(const e of [a,b]) {
    face([[e,17.76,0.34],[x,21,0.34],[x,21,-4.55],[e,17.76,-4.55]],slate)
    face([[e,17.76,0.48],[x,21,0.48],[x,20.62,0.48],[e,17.38,0.48]],coping)
  }
  face([[x-1.7,18.05,0.4],[x+1.7,18.05,0.4],[x,19.6,0.4]],russet)
}

function nostrand(f) {
  // Only the architectural canopy and neutral glazing, no tenant graphics.
  const {box,face}=f
  panel(f,0,0,59,15.38,-0.012,brick)
  for (let i=0;i<20;i++) {
    const x=2.92*i+1.52
    panel(f,x-1.38,0.14,x+1.38,3.59,0.025,0x394544,9.375)
    box(x-0.045,0,-0.05,x+0.045,3.6,0.14,0x363633)
  }
  for (let i=0;i<6;i++) {
    const p=(x,j)=>[x,3.38+1.23*Math.cos(j*Math.PI/12),1.98*Math.sin(j*Math.PI/12)]
    face([p(0,i),p(59,i),p(59,i+1),p(0,i+1)],0x687264,0,1.02-i*0.075)
    for(let j=1;j<20;j++) {
      const x=j*2.92
      const seam=(a,b)=>{const [u,y,z]=p(a,b);return [u,y+0.018,z+0.024]}
      face([seam(x,i),seam(x+0.045,i),seam(x+0.045,i+1),seam(x,i+1)],0x41483f)
    }
  }
  for (const y of [4.77,11.81,15.16]) box(0,y,-0.035,59,y+0.25,0.24,y>15?coping:sandstone)
  for(const x of [5.7,8.13,18.9,21.4,27.9,30.34,36.44,38.84,50.1,52.5]) {
    window(f,x,5.31)
    window(f,x,8.59)
    arch(f,x,12.19,13.39,0.68)
  }
  for(const x of [6.92,20.1,37.64,51.3]) dormer(f,x,3.12,19,true)
  for(const x of [13.7,44.5]) gable(f,x)
}

export function draw(batch,{ring}) {
  const [[x,z],[r,t]]=ring
  const span=Math.hypot(r-x,t-z),u=(r-x)/span,v=(t-z)/span,k=TILE/4096
  const grid=(l,d)=>[x+(u*l+v*d)/k,z+(v*l-u*d)/k]
  const frame=(l,d,a,b)=>rowFrame(batch,grid(l,d),grid(a,b),-0.68)
  const f=frame(0,0,21.5,0),{face,box}=f
  // Keep all the rear light-well returns. The slate breaks inward to the main plate.
  const outline=ring.map(([a,b])=>[k*((a-x)*u+(b-z)*v),k*((a-x)*v-(b-z)*u)])
  const top=outline.map(([l,d])=>[l>20?18.9+(l-21.5)*0.31:l,18, -Math.max(2,Math.min(60.1,d))])
  for(let i=0;i<ring.length;i++) {
    const j=(i+1)%ring.length
    const p=(n,h)=>[outline[n][0],h,-outline[n][1]]
    face([p(i,-0.42),p(j,-0.42),p(j,15.38),p(i,15.38)],brick,0,i===0?1:0.89)
    face([p(i,15.38),p(j,15.38),top[j],top[i]],slate)
  }
  const tris=earcut(top.flatMap(([l,,s])=>[l,s]))
  for(let i=0;i<tris.length;i+=3) face(tris.slice(i,i+3).map(n=>top[n]),0x716865,5)
  for (const d of [16,46.4]) box(8.55,17.94,-d-3,12.6,20.75,-d+3,0x816858)
  face([[0,15.43,0],[21.48,15.43,0],[19.4,19.45,-1.84],[2.07,19.45,-1.84]],slate)
  face([[2.07,19.45,-1.84],[19.4,19.45,-1.84],[19.4,17.98,-3.5],[2.07,17.98,-3.5]],0x745653)
  macon(frame(4.95,0,16.15,0))
  nostrand(frame(21.88,1.5,21.88,60.5))
  const facets=[[0.02,0.1],[1,-0.57],[3.22,-0.57],[4.95,-0.06],[16.15,-0.06],[18.25,-0.74],[20.66,-0.74],[22.66,1.17],[22.66,4.02],[21.88,4.57]]
  for (const i of [1,2,4,5,6,7]) turret(frame(...facets[i],...facets[i+1]),i===4)
  for(const [a,b] of [[25.05,27.91],[27.91,29.64],[33.99,35.87],[35.87,37.75]]) {
    const bay=frame(22.61,a,22.61,b)
    turret(bay)
    box(21.6,4.6,-b,22.59,15.3,-a,brick)
  }
  for(const [c,d] of [[2.37,2.43],[19.22,2.52],[18.96,26.53],[18.88,35.74],[18.85,59.21],[2.11,59.46]]) {
    const p=i=>[c+3.52*Math.cos(i*Math.PI/4),15.39,-d+3.52*Math.sin(i*Math.PI/4)]
    for(let i=0;i<8;i++) face([p(i),p(i+1),[c,21.84,-d]],slate,0,0.82+0.18*Math.sin((i+0.5)*Math.PI/4))
  }
  for (const [l,d] of [[4.66,0.95],[15.35,0.95],[18.3,9.5],[18.3,20.25],[18.3,42.1],[18.3,53.55]]) {
    box(l-0.48,16.8,-d-0.6,l+0.48,20.74,-d+0.6,0x947159)
    box(l-0.61,20.67,-d-0.71,l+0.61,21.02,-d+0.71,coping)
    for (const dx of [-0.32,0,0.32]) box(l+dx-0.046,18.56,-d+0.57,l+dx+0.046,20.68,-d+0.68,buff)
  }
}
