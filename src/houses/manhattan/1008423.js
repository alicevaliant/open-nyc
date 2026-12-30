import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'

const iron = 0xe5e1d7, highlight = 0xfff9ec, shadow = 0xadaaa3, reveal = 0x868583
const sash = 0x363337, glass = 0x485968, slate = 0x516177, roof = 0x787572

function pediment(f, x, y, r, rise) {
  const peak = [x, y + rise, 0.43]
  f.face([[x-r,y,0.43], [x+r,y,0.43], peak], iron)
  for (const side of [-1, 1]) {
    const p = (u,h) => [x + side * u * r, y + rise * (1-u) + h, 0.46]
    f.face([p(0,-0.18), p(1,-0.18), p(1,-0.1), p(0,-0.1)], reveal)
    f.face([p(0,-0.1), p(1,-0.1), p(1,0.06), p(0,0.06)], highlight)
  }
  f.box(x-r,y-0.14,0,x+r,y,0.48,highlight)
}

// The shallow heads have straight crowns and rounded shoulders, not semicircles.
function opening(f, x, bottom, spring, pane) {
  const r = 0.749
  dividedLight(f, x-r, bottom, x+r, spring, 0.033, pane, {
    trim: sash, edges: false, bars: [{rows: 2, half: 0.038, z: 0.05}],
  })
  panel(f, x-r, spring, x+r, spring+0.37, 0.032, pane, 9.375)
  panel(f, x-r, bottom, x-r+0.082, spring, 0.058, sash)
  panel(f, x+r-0.082, bottom, x+r, spring, 0.058, sash)
  panel(f, x-r, bottom, x+r, bottom+0.075, 0.06, sash)
  for (const side of [-1,1]) {
    const at = (u,h,z) => [x+side*u,spring+h,z]
    f.face([at(r,bottom-spring,0.03), at(r,0,0.03), at(r,0,0.31), at(r,bottom-spring,0.31)], shadow)
    const path = [[r,0],[0.68,0.2],[0.49,0.35],[0,0.35]]
    for (let j=1; j<path.length; j++) {
      const [a,b] = path[j-1], [c,d] = path[j]
      f.face([at(a,b,0.03),at(c,d,0.03),at(c,d,0.31),at(a,b,0.31)],reveal)
      f.face([at(a,b,0.31),at(c,d,0.31),at(c,d+0.09,0.31),at(a,b+0.09,0.31)],highlight)
    }
  }
}

function arcade(f, count, step, front) {
  const span = step * count
  const levels = [0, 5.97, 10.32, 14.51, 18.55, 22.85]
  for (let k=0;k<5;k++) {
    const bottom = levels[k], top = levels[k+1], deep = k===0 || k===4
    const spring = top - (deep ? 1.38 : 0.99)
    const sill = bottom + (k ? 0.09 : 0.82)
    for (let i=0;i<=count;i++) {
      if (front && !k && i>4 && i<8) continue
      const x = step * i
      if (i<count && !(front && !k && i===4)) {
        opening(f,x+step/2,sill,spring,k ? glass : 0x62574e)
      }
      // Faceted shafts and flared capitals sit forward of the glazing.
      for (let j=0;j<5;j++) {
        const shaft = (n,h,r) => [x+r*Math.cos(n*Math.PI/5),h,0.21+r*Math.sin(n*Math.PI/5)]
        f.face([shaft(j,bottom,0.177),shaft(j+1,bottom,0.177),shaft(j+1,spring,0.152),shaft(j,spring,0.152)],iron,0,0.77+0.27*Math.sin(j*0.9))
      }
      f.box(x-0.246,spring+0.03,0,x+0.246,spring+0.13,0.365,iron)
      f.box(x-0.208,spring-0.15,0,x+0.208,spring+0.03,0.425,highlight)
      panel(f,x-0.165,spring-0.24,x+0.165,spring-0.17,0.38,reveal)
      if (!k) f.box(x-0.218,-0.08,0,x+0.218,0.89,0.44,iron)
    }
    corniceBands(f,0,span,top-(deep?0.91:0.54),[
      [top-0.32,0,0.33,iron],[top-0.19,0,0.41,reveal],[top,0,deep?0.63:0.49,highlight],
    ])
    if (deep) for (let i=0;i<count*4;i++) {
      const x=(i+0.5)*step/4
      f.box(x-0.078,top-0.52,0.31,x+0.078,top-0.185,0.565,iron)
    }
  }
  // Three principal dormer groups; the middle one has paired lights and a roundel.
  function dormer(cx, pair) {
    const r = pair ? 1.72 : 1.04, top=pair?27.69:26.83
    f.box(cx-r,22.85,-1.47,cx+r,top,0.09,iron)
    for (const x of pair ? [cx-0.78,cx+0.78] : [cx]) {
      const spring=pair?26.1:25.38, radius=pair?0.628:0.72
      dividedLight(f,x-radius,22.94,x+radius,spring,0.114,glass,{
        trim:sash,bars:[{rows:2,half:0.045,z:0.13}],
      })
      archHead(f,{x,spring,radius,segments:10},({fan,band})=>{
        fan(0.114,glass,9.375)
        band(0,0.115,0,0.26,reveal)
        band(0,0.26,0.12,0.26,highlight)
      })
    }
    for (const s of [-1,1]) {
      const x = cx+s*(r+0.66)
      f.box(x-0.66,22.85,-1,x+0.66,25.55,0.075,iron)
      panel(f,x-0.45,22.97,x+0.45,25.34,0.092,glass,9.375)
      f.box(x-0.74,25.46,-0.85,x+0.74,25.66,0.265,highlight)
    }
    pediment(f,cx,top,r+0.15,pair?1.11:0.8)
    if (pair) for (let j=0;j<16;j++) {
      const p=(i,r)=>[cx+r*Math.sin(i*Math.PI/8),top-0.08+r*Math.cos(i*Math.PI/8),0.5]
      f.face([p(j,0.44),p(j+1,0.44),p(j+1,0.57),p(j,0.57)],shadow)
    }
  }
  dormer(1.5*step,false)
  if (front) {
    dormer(6*step,true)
    dormer(10.5*step,false)
    for (const i of [3.5,8.5]) {
      const x = i*step
      f.box(x-0.75,22.85,-0.75,x+0.75,24.89,0.055,iron)
      for(const s of [-1,1]) panel(f,x+s*0.335-0.25,22.91,x+s*0.335+0.25,24.78,0.081,glass,9.375)
    }
  }
}

export function draw(batch,spec) {
  const [a,b,c] = spec.ring, f = rowFrame(batch,a,b,-0.68)
  const {box,face,length:w} = f, x = w/2
  const unit = TILE/4096, u=(b[0]-a[0])*unit/w, v=(b[1]-a[1])*unit/w
  const plan=spec.ring.map(([px,pz]) => [((px-a[0])*u+(pz-a[1])*v)*unit,((pz-a[1])*u-(px-a[0])*v)*unit])
  const attic=plan.map(([x,z],i)=>[x,i<2?-1.02:z])
  const rim=roofCap(f,attic,27.86,roof)
  for (let i=0;i<4;i++) {
    const j=(i+1)%4
    const p=(n,h)=>[plan[n][0],h,plan[n][1]]
    face([p(i,-0.48),p(j,-0.48),p(j,22.85),p(i,22.85)], i ? 0x9a7969 : iron)
    face([p(i,22.85),p(j,22.85),rim[j],rim[i]],slate)
  }
  // Two high slate end caps stand above the lower central roof.
  for(const end of [0,w-5.4]) {
    const left=end, right=end+5.4
    const cap = [[left,-1.42],[right,-1.42],[right,-7.05],[left,-7.05]]
    const top = roofCap(f,cap,29.84,roof)
    const base = cap.map(([x,z],i)=>[x,27.86,i<2?-1.02:z])
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      face([base[i],base[j],top[j],top[i]],slate)
    }
    box(left-0.09,29.63,-1.56,right+0.09,29.9,-1.12,highlight)
    for (const t of [left,right-0.21]) {
      face([[t,22.85,0.05],[t+0.21,22.85,0.05],[t+0.21,29.65,-1.29],[t,29.65,-1.29]],iron)
    }
  }
  box(5.4,27.68,-1.16,w-5.4,27.98,-0.82,iron)
  arcade(f,12,w/12,true)
  const side=rowFrame(batch,b,c,-0.68)
  panel(side,0,-0.4,w/4,22.85,0.012,iron)
  arcade(side,3,w/12,false)
  side.box(1.25,29.63,-0.35,7.05,29.895,0.205,highlight)
  side.box(5.45,22.85,-0.15,5.69,29.67,0.104,iron)

  // Only the crest: retain the independent display below, including its trim.
  pediment(f,x,6.06,2.13,1.02)
  box(x-0.48,5.91,0.38,x+0.48,6.95,0.56,iron)

  // The high cluster behind the ridge lines up with the cylindrical roof silhouette.
  box(2.56,27.83,-13,11.84,31.85,-10,roof)
  const tank=(i,r,y)=>[7.44+r*Math.cos(i*Math.PI/10),y,-11.24+r*Math.sin(i*Math.PI/10)]
  for(let i=0;i<20;i++) {
    face([tank(i,2.2,31.83),tank(i+1,2.2,31.83),tank(i+1,2.2,38.18),tank(i,2.2,38.18)],shadow,0,0.85+0.13*Math.cos(i*0.31))
    for(const y of [32.2,35.5,37.98]) face([tank(i,2.25,y),tank(i+1,2.25,y),tank(i+1,2.25,y+0.13),tank(i,2.25,y+0.13)],sash)
    face([tank(i,2.32,38.18),tank(i+1,2.32,38.18),tank(i,0,39.19)],slate)
  }
}
