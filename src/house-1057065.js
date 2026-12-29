import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xc4aa87, stone = 0xd2bea1, ashlar = 0xb29e85, trim = 0xe1ccaa
const iron = 0x4b4540, shade = 0x594c41

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], color, kind)
}

function balcony(f,x,y,w) {
  const l=x-w, r=x+w
  f.box(l,y-0.14,0,r,y,0.62,trim)
  for (const u of [l+0.13,r-0.31]) f.box(u,y-0.44,0,u+0.18,y-0.14,0.44,stone)
  f.box(l,y+0.48,0.48,r,y+0.6,0.61,trim)
  for(let i=0;i<=8;i++) {
    const u=l+(r-l-0.095)*i/8
    panel(f,u,y,u+0.095,y+0.48,0.56,stone)
  }
}

function windows(f,x,levels,width,index) {
  const l=x-width/2, r=x+width/2
  for (let i=0;i<levels.length;i++) {
    const y=levels[i], t=y+(i===0?1.32:i<3?2.04:1.86)
    panel(f,l-0.08,y-0.05,r+0.08,t+0.07,0.045,0x433c36)
    panel(f,l+0.04,y+0.05,r-0.04,t-0.065,0.064,
      [0x535453,0x697680,0x687178,0x514e47,0x828886][i===0?0:(i+index)%5],9.375)
    panel(f,l,y+(t-y)*0.52,r,y+(t-y)*0.52+0.065,0.083,iron)
    panel(f,l-0.12,y-0.13,r+0.12,y,0.11,trim)
    if (i>=3) {
      panel(f,l-0.14,t,r+0.14,t+0.13,0.082,stone)
      f.face([[x-0.09,t+0.02,0.099],[x+0.09,t+0.02,0.099],[x+0.19,t+0.38,0.099],[x-0.19,t+0.38,0.099]],trim)
    }
  }
}

function finish(f,axes,levels,corner) {
  const w=f.length
  panel(f,0,0,w,8.24,0.009,stone)
  for(let i=0;i<11;i++) panel(f,0,2.08+0.52*i,w,2.32+0.52*i,0.023,ashlar)
  for(const [y,h,d,c] of [[1.7,0.4,0.08,trim],[8,0.5,0.13,ashlar],[8.5,0.13,0.18,stone],
    [21.08,0.12,0.14,shade],[21.2,0.27,0.36,trim],[27.42,0.15,0.09,stone],[31.72,0.2,0.13,iron]]) {
    f.box(0,y,-0.014,w,y+h,d,c)
  }
  axes.forEach((x,i)=>windows(f,x,levels,corner?1.06:0.91,i+Math.floor(w)))
}

// The open court is crossed only at its mouth. Return the soffit between the two stone faces.
function arch(f) {
  const w=f.length
  const p=(i,d,z)=>[w*i/20,6.24+d+0.77*Math.sin(Math.PI*i/20),z]
  for(let i=0;i<20;i++) {
    const a=p(i,0,0), b=p(i+1,0,0)
    f.face([a,b,p(i+1,0,-0.59),p(i,0,-0.59)],shade)
    f.face([a,b,[b[0],7.49,0],[a[0],7.49,0]],ashlar)
    f.face([p(i,0,0.06),p(i+1,0,0.06),p(i+1,0.33,0.06),p(i,0.33,0.06)],i%2?stone:trim)
    f.face([p(i,0,-0.59),p(i+1,0,-0.59),[b[0],7.49,-0.59],[a[0],7.49,-0.59]],ashlar)
    f.box(a[0],7.49,-0.4,a[0]+0.095,8.12,-0.07,stone)
  }
  for(const y of [7.42,8.12])f.box(0,y,-0.66,w,y+0.13,0.13,stone)
}

function escape(f,levels) {
  for (let i=2;i<10;i++) {
    const y=levels[i]-0.18
    f.box(12.01,y-0.11,0,15.65,y,1.02,iron)
    f.box(12.01,y+0.87,0.92,15.65,y+0.95,1.02,iron)
    for(let j=0;j<19;j++)panel(f,12.01+j*0.2,y,12.052+j*0.2,y+0.9,0.985,iron)
    if(i<9) for(let j=0;j<13;j++) {
      const x=12.42+j*0.185, h=y+j*(levels[i+1]-levels[i])/13
      f.box(x,h,0.22,x+0.2,h+0.058,0.85,iron)
    }
  }
}

export function draw(batch,{ring,fit}) {
  const base=rowFrame(batch,ring[0],ring[1],-0.68)
  const unit=TILE/4096, u=(ring[1][0]-ring[0][0])*unit/base.length, v=(ring[1][1]-ring[0][1])*unit/base.length
  const grid=([x,z])=>[ring[0][0]+(u*x-v*z)/unit,ring[0][1]+(v*x+u*z)/unit]
  const edge=(a,b)=>rowFrame(batch,grid(a),grid(b),-0.68)
  const plan=ring.map(([x,z])=>{
    x-=ring[0][0]; z-=ring[0][1]
    return [(x*u+z*v)*unit,(z*u-x*v)*unit]
  })
  // Facet the projected bows; keep the inner and rear light courts on the surveyed polygon.
  const outline=[...plan.slice(0,11),...fit.north,plan[16],plan[17],...fit.south]
  const roof=fit.roof, tri=earcut(outline.flat())
  const at=([x,z],h)=>[x,h,z]
  for(let i=0;i<tri.length;i+=3)base.face(tri.slice(i,i+3).map(j=>at(outline[j],roof)),0x8c8376,5)
  for(let i=0;i<outline.length;i++) {
    const a=outline[i], b=outline[(i+1)%outline.length]
    const front=i===0 || (i>=11 && i<10+fit.north.length) || i>=13+fit.north.length
    const h=front?31.83:roof
    base.face([at(a,-0.34),at(b,-0.34),at(b,h),at(a,h)],front?brick:0xac9176,0,front?1:0.87)
    if(!front)continue
    const f=edge(a,b)
    finish(f,i===0?fit.axes:[f.length/2],fit.levels,i!==0)
    if(i===0) {
      for(const x of [2.86,15.92,27.84])for(const j of [3,5,7])balcony(f,x,fit.levels[j]-0.075,1.4)
      escape(f,fit.levels)
    } else if(f.length>3)for(const j of [3,5,7])balcony(f,f.length/2,fit.levels[j]-0.075,0.89)
  }
  arch(edge(fit.north.at(-1),fit.south[0]))
  for (const [l,z,r,d,h] of fit.uppers)base.box(l,roof-0.05,z,r,h,d,0x927f6a,5)
}
