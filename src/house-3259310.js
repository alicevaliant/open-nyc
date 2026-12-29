import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], color, kind)
}

// Slice the brick field at each change of jamb so the glass can sit behind it.
function facade(m, f, [a, b], holes, top, base, brick, stone) {
  const w = f.length, unit = TILE / 4096
  const bond = wallPlan(w, top, 1, w, 0, 1920, 'blank').code
  const vertex = (x, y, low) => m.vertex(
    (a[0] + (b[0] - a[0]) * x / w) * unit, y - 0.68,
    (a[1] + (b[1] - a[1]) * x / w) * unit,
    low ? stone : brick, low ? 1 : 3, low ? 0 : bond, x / 2.39,
  )
  let y = -0.6
  const levels = new Set([base, top, ...holes.flatMap(([,s,,t]) => [s,t])])
  for (const h of [...levels].sort((p,q) => p-q)) {
    const xs = [0,w], low = h <= base
    for (const [l,s,r,t] of holes) if (s <= y && t >= h) xs.push(l,r)
    xs.sort((p,q) => p-q)
    for (let i=0; i<xs.length; i+=2) {
      const l=xs[i], r=xs[i+1]
      m.quad(vertex(l,y,low),vertex(r,y,low),vertex(r,h,low),vertex(l,h,low))
    }
    y = h
  }
}

function reveal(f, [l,b,r,t], z, color) {
  const loop = [[l,b],[r,b],[r,t],[l,t]]
  loop.forEach((p,i) => {
    const q = loop[(i+1)%4]
    f.face([[...p,0],[...q,0],[...q,z],[...p,z]], color, 0, [1.05,0.73,0.46,0.85][i])
  })
}

const brick=0xe1cda7, ashlar=0xd6c5a4, lip=0xe5d7b9, shade=0x948369
const metal=0x302b2a, oak=0x653b29, brass=0xbd9454

function sash(f, hole) {
  const [l,b,r,t,row,side] = hole, x=(l+r)/2, y=(b+t)/2
  const casement = !row && !side, frame = casement ? 0xf1ecdd : metal
  reveal(f,hole,-0.21,shade)
  panel(f,l,b,r,t,-0.21,row>=4 ? 0x526575 : 0x354654,9.375)
  for(const u of [l,r-0.064]) f.box(u,b,-0.21,u+0.064,t,-0.072,frame)
  for(const h of [b,t-0.075,y-0.045]) f.box(l,h,-0.205,r,h+0.075,-0.104,frame)
  if(!side || row<=1) f.box(x-0.045,b,-0.204,x+0.045,t,-0.071,frame)
  if(row<=1 || row===6 && !side) {
    for(const u of [x-(r-l)/4,x+(r-l)/4]) panel(f,u-0.016,b,u+0.016,t,-0.143,frame)
    for(const v of [(b+y)/2,(t+y)/2]) panel(f,l,v-0.024,r,v+0.024,-0.147,frame)
  }
  f.box(l-0.085,b-0.09,-0.025,r+0.085,b,0.117,ashlar)
  if(casement || row===6) {
    const n=Math.round((t-b)/0.33)
    for(const u of [l-0.405,r]) for(let i=0;i<n;i++) {
      const h=b+i*(t-b)/n
      f.box(u,h,0,u+0.405,h+(t-b)/n-0.026,0.115,ashlar)
    }
    for(let i=-3;i<=3;i++) {
      const p=(i-0.45)/7, q=(i+0.45)/7
      f.face([[x+p*(r-l),t,0.11],[x+q*(r-l),t,0.11],
        [x+q*(r-l+0.71),t+0.43,0.125],[x+p*(r-l+0.71),t+0.43,0.125]],i?ashlar:lip)
    }
    if(side || casement) f.box(l-0.55,t+0.43,0,r+0.55,t+0.57,0.31,lip)
  }
}

function octagon(f,x,y,r) {
  const p=(i,k,z)=>[x+k*Math.cos((i+0.5)*Math.PI/4),y+k*Math.sin((i+0.5)*Math.PI/4),z]
  for(let i=0;i<8;i++) {
    f.face([[x,y,0.06],p(i,r,0.06),p(i+1,r,0.06)],metal)
    for(const [a,b,z,c] of [[0.27,0.36,0.08,lip],[0.77,1,0.16,shade],[1,1.19,0.21,lip]])
      f.face([p(i,r*a,z),p(i,r*b,z),p(i+1,r*b,z),p(i+1,r*a,z)],c)
  }
}

function doorway(f,hole) {
  const [l,b,r,t,main]=hole, x=(l+r)/2
  reveal(f,hole,-0.36,shade)
  panel(f,l,b,r,t,-0.36,0x241f20)
  if(!main) {
    for(let i=0;i<10;i++) panel(f,l+i*0.13,0,l+i*0.13+0.035,t,-0.17,metal)
    return
  }
  for(const u of [l+0.07,x+0.016]) {
    const w=(r-l)/2-0.086
    panel(f,u,0,u+w,2.84,-0.33,oak)
    for(let i=0;i<4;i++) {
      const y=0.15+0.66*i
      f.box(u+0.075,y,-0.33,u+w-0.075,y+0.53,-0.274,0x43251e)
      panel(f,u+0.123,y+0.07,u+w-0.123,y+0.454,-0.259,oak)
    }
  }
  for(const u of [x-0.13,x+0.13]) f.box(u-0.023,0.98,-0.31,u+0.023,1.41,-0.195,brass)
  f.box(l,2.84,-0.36,r,2.97,-0.16,metal)
  for(const u of [l-0.37,r+0.07]) {
    f.box(u,3.22,0,u+0.3,3.89,0.38,shade)
    f.box(u-0.053,3.43,0.37,u+0.353,3.91,0.65,ashlar)
    f.box(u-0.084,3.82,0,u+0.384,4.03,0.78,lip)
  }
  for(const [y,h,z,c] of [[4,4.13,0.79,shade],[4.13,4.3,0.94,lip],[4.3,5.24,0.79,ashlar],[5.24,5.39,0.88,lip]])
    f.box(x-1.49,y,0,x+1.49,h,z,c)
  for(let i=-3;i<=3;i++) {
    const a=x+i*0.37
    f.face([[a-0.17,4.76,0.804],[a,4.46,0.804],[a+0.17,4.76,0.804],[a,5.06,0.804]],shade)
    f.face([[a-0.12,4.76,0.818],[a,4.55,0.818],[a+0.12,4.76,0.818],[a,4.97,0.818]],lip)
  }
  octagon(f,x,8.02,0.25)
  for(const sign of [-1,1]) {
    const u=x+0.63*sign
    f.face([[u-0.36,7.75,0.16],[u+0.36,7.75,0.16],[u,8.24,0.16]],ashlar)
  }
}

function stonework(f,doors) {
  const {box,length:w}=f
  for(let i=1;i<=6;i++) {
    const y=i*0.66
    let a=0
    for(const [l,,r,t] of doors) if(y<t) {
      panel(f,a,y,l,y+0.029,0.013,shade)
      a=r
    }
    panel(f,a,y,w,y+0.029,0.013,shade)
  }
  for(const x of [8.38,12.59]) {
    box(x-0.07,2.58,0,x+0.07,3.51,0.2,metal)
    box(x-0.14,2.74,0.18,x+0.14,3.36,0.41,metal)
    panel(f,x-0.078,2.81,x+0.078,3.28,0.418,0xe9d4a2)
  }
  for(const [b,h,n] of [[5.4,26,41],[27.1,33.3,14]]) for(let i=0;i<n;i++) {
    const y=b+(h-b)*i/n, width=i%2?0.88:1.07
    for(const x of [0,w-width]) box(x,y,0,x+width,y+(h-b)/n-0.027,0.105,ashlar)
  }
  for(const [b,h,z,c] of [[4.26,4.4,0.21,shade],[5.29,5.41,0.14,lip],[26,26.2,0.21,shade],
    [26.5,26.81,0.43,lip],[26.81,27.98,0.089,ashlar],[27.9,28.02,0.23,lip],
    [33.28,34.25,0.123,ashlar],[34.25,34.41,0.28,shade],[34.78,35.01,0.59,lip],
    [35.01,35.32,0.45,ashlar],[35.32,35.48,0.67,lip],[36.06,36.2,0.23,ashlar]]) box(0,b,0,w,h,z,c)
  for(const [y,h,n,z] of [[26.2,26.5,90,0.29],[34.41,34.78,31,0.51]]) for(let i=0;i<n;i++) {
    const x=(i+0.5)*w/n
    box(x-0.26*w/n,y,0,x+0.26*w/n,h,z,ashlar)
  }
  for(const x of [2.66,18.35]) octagon(f,x,32.38,0.59)
  for(const x of [6.28,10.48,14.67]) for(const y of [27.03,33.45]) {
    panel(f,x-0.75,y,x+0.75,y+0.51,0.14,shade)
    for(let i=-2;i<=2;i++) {
      const a=x+i*0.29
      f.face([[a-0.11,y+0.46,0.157],[a,y+0.03,0.157],[a+0.11,y+0.46,0.157]],lip)
    }
  }
}

function shell(f,ring,{main,raised,cap}) {
  const {face,box,length:w}=f, unit=TILE/4096, [a,b]=ring[0]
  const u=(ring[1][0]-a)*unit/w,v=(ring[1][1]-b)*unit/w
  const p=ring.map(([x,z])=>[unit*((x-a)*u+(z-b)*v),unit*((x-a)*v-(z-b)*u)])
  const at=(q,h)=>[q[0],h,-q[1]]
  function side(a,b,h,bottom=-0.6) {
    face([at(a,bottom),at(b,bottom),at(b,h),at(a,h)],brick,0,0.81)
  }
  function roof(points,h) { face(points.map(q=>at(q,h)),0x827f77,5) }
  const left=d=>[p[8][0]*d/p[8][1],d],backX=22.17
  const end=[backX,p[8][1]+(p[7][1]-p[8][1])*(backX-p[8][0])/(p[7][0]-p[8][0])]
  const edge=[backX,35.6], l=left(35.6), join=left(p[4][1]), step=left(p[2][1])
  roof([p[0],p[1],p[2],step],main)
  roof([step,p[2],p[3]],main)
  roof([step,p[3],p[4],join],main)
  roof([join,p[4],edge,l],main)
  for(let i=1;i<4;i++) side(p[i],p[i+1],main)
  side(p[4],edge,main);side(l,p[0],main);side(edge,l,main,23.385)
  roof([l,edge,end,p[8]],23.385)
  side(edge,end,23.385);side(end,p[8],23.385);side(p[8],l,23.385)
  roof([p[4],p[5],p[6],end],19.575);roof([p[6],p[7],end],19.575)
  for(let i=4;i<7;i++) side(p[i],p[i+1],19.575)
  side(p[7],end,19.575)
  box(0,main,-0.31,w,cap,-0.015,brick)
  for(const [x,d,r,t,h] of [[4.3,17.5,18.19,30,raised],[1,30,21.8,34.8,raised],
    [2,30.7,3.8,34.3,43.445],[16.9,4.3,20.83,7.58,38.245]]) {
    box(x,main,-t,r,h-0.14,-d,brick)
    box(x,h-0.14,-t,r,h,-d,0x827f77,5)
  }
}

export function draw(m,{ring,fit,front}) {
  const f=rowFrame(m,ring[0],ring[1],-0.68)
  const doors=[], windows=[]
  for(const [i,x] of front.centers.entries()) {
    const side=i===0||i===4, w=side?0.65:1
    doors.push([x-w,0,x+w,side?2.96:3.65,!side])
    for(const [j,[y,h]] of front.rows.entries()) {
      const r=!j&&!side?0.554:w
      const center=!j&&!side?x+0.077:x
      windows.push([center-r,y,center+r,side&&!j?7.54:side&&j===6?30.1:h,j,side])
    }
  }
  shell(f,ring,fit)
  facade(m,f,ring,[...doors,...windows],fit.cap,5.4,brick,ashlar)
  for(const hole of doors) doorway(f,hole)
  for(const hole of windows) sash(f,hole)
  stonework(f,doors)
}
