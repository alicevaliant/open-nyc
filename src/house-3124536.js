import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const brick = 0xa15b47, stone = 0xe5d3b8, dark = 0x383638, slate = 0x655f61
const bonds = [0xa1503c, 0x974c38, 0xad5740, 0x944735, 0x9f503a, 0x8b4535]

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], color, kind)
}

// The north edge of the sorting floor steps down again at the service wing.
function mass(f, plan, height) {
  const cap = plan.map(([x,d]) => [x,height,-d])
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3)
    f.face(indices.slice(i,i+3).map(j => cap[j]), slate, 5)
  for (let i = 0; i < plan.length; i++) {
    const [x,d] = plan[i], [u,v] = plan[(i+1)%plan.length]
    f.face([[x,-1.45,-d],[u,-1.45,-v],[u,height,-v],[x,height,-d]], brick)
  }
}

function roof(f) {
  const { box, face } = f
  const a = 6.75, b = f.length, depth = 10.52
  box(a,-1.47,-depth,b,8.04,0,brick)
  for (const x of [a,b]) face([[x,8,-depth],[x,11.56,-5.26],[x,8,0]], brick)
  for (const d of [0,depth]) {
    const e = d ? -depth-0.15 : 0.15
    face([[a-0.08,7.98,e],[b+0.08,7.98,e],[b+0.08,11.57,-5.26],[a-0.08,11.57,-5.26]],slate,5)
    box(a-0.09,7.88,e-0.1,b+0.09,8.035,e+0.08,dark)
  }
  box(a,11.5,-5.37,b,11.62,-5.15,slate)
  for (const x of [7.5,26.19]) {
    box(x-0.72,9.2,-6.28,x+0.72,12.62,-3.96,brick)
    box(x-0.76,12.59,-6.31,x+0.76,12.73,-3.93,stone)
    box(x-0.74,10.49,-6.3,x+0.74,10.8,-3.92,stone)
  }
  // Separate high patch on the lower north roof.
  box(3.05,5.16,-6.98,5.46,7.85,-3.36,brick)
}

function window(f,x,upper) {
  const r = upper ? 0.7 : 0.75, b = upper ? 5.61 : 1.22, t = upper ? 7.32 : 3.86
  const l = x-r, h = x+r, mid = (t+b)/2
  panel(f,l-0.055,b-0.025,h+0.055,t+0.065,0.048,0x392d2a)
  panel(f,l+0.04,b+0.04,h-0.04,t-0.04,0.064,upper ? 0x7a8b91 : 0x55585b,9.25)
  for (const u of [l,h]) f.box(u-0.04,b,0.04,u+0.04,t,0.126,dark)
  for (let i = 1; i < 5; i++) {
    const u = l+i*2*r/5
    panel(f,u-0.016,b,u+0.016,t,0.088,dark)
  }
  const rows = upper ? 4 : 6
  for (let i = 0; i <= rows; i++) {
    const y = b+i*(t-b)/rows, w = i===rows/2 ? 0.041 : 0.018
    panel(f,l,y-w,h,y+w,0.103,dark)
  }
  f.box(l-0.16,t+0.045,0,h+0.16,t+0.36,0.115,stone)
  if (!upper) {
    f.box(l-0.095,b-0.12,-0.04,h+0.095,b,0.19,stone)
    for (let i = 1; i < 14; i++) {
      const u = l+i*2*r/14
      panel(f,u-0.013,b,u+0.013,t,0.151,0x242328)
    }
    for (const y of [mid-0.44,mid+0.44]) f.box(l,y,0.115,h,y+0.045,0.18,dark)
  }
}

function portal(f) {
  const {box,face} = f, x = 18.55
  panel(f,x-1.27,-0.34,x+1.27,4.1,0.047,0x2b2320)
  panel(f,x-0.85,0,x+0.85,2.89,0.066,0x604c40)
  for (let y=0.15; y<2.91; y+=0.102) panel(f,x-0.85,y,x+0.85,y+0.025,0.091,0x41332e)
  for (const k of [-1,1]) {
    const u = x+k*1.35
    box(u-0.246,-1.4,-0.01,u+0.246,3.91,0.48,stone)
    for (const y of [0.04,3.79,3.91]) box(u-0.3,y,0,u+0.3,y+0.081,0.56,stone)
    box(x+k*0.93-0.054,0,0.05,x+k*0.93+0.054,3.83,0.14,0x756351)
  }
  box(x-1.57,3.96,0,x+1.57,4.69,0.46,stone)
  for (const y of [4.14,4.63]) box(x-1.68,y,0,x+1.68,y+0.095,0.56,0xd4c09f)
  box(x-1.92,4.7,-0.02,x+1.92,4.84,0.73,stone)
  face([[x-1.92,4.82,0.48],[x+1.92,4.82,0.48],[x,5.61,0.48]],stone)
  for (const k of [-1,1]) {
    const u = x+1.92*k
    face([[u,4.82,0.66],[x,5.61,0.66],[x,5.61,0],[u,4.82,0]],dark)
    face([[u,4.82,0.66],[x,5.61,0.66],[x,5.48,0.66],[u,4.69,0.66]],stone)
    face([[x+k*1.46,4.84,0.52],[x,5.43,0.52],[x,5.34,0.52],[x+k*1.26,4.84,0.52]],0x8e7a65)
  }
}

export function draw(batch, {ring}) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  const {box,length} = f
  mass(f, [[0,0],[6.75,0],[6.75,10.52],[26.73,10.52],[26.271,32.063],[-4.84,31.51],[-4.84,10.5],[-0.395,10.559]],5.19)
  mass(f,[[-4.84,10.5],[-4.84,31.51],[-9.441,31.425],[-9.548,10.429]],3.81)
  roof(f)
  // Coarse two-course modules preserve the bond and pale mortar at street scale.
  panel(f,6.75,0,length,7.85,0.011,0xc38e77)
  for (let j=0; j<46; j++) {
    const y = j*0.17
    for (let i=0; i<53; i++) {
      const x = 6.75+i*0.395-(j%2)*0.197
      if (x<length-0.017) panel(f,Math.max(6.75,x),y,Math.min(length,x+0.376),y+0.151,0.025,bonds[(i*17+j*j+3*i*j)%bonds.length])
    }
  }
  for (const [y,t] of [[5.39,5.61],[7.67,7.89]]) box(6.72,y,-0.04,length+0.03,t,0.156,stone)
  for (const x of [7.18,26.49]) box(x-0.046,-0.69,0.032,x+0.046,7.92,0.23,dark)
  for (const x of [8.75,11.8,15.05,18.4,21.57,24.68]) {
    window(f,x,true)
    if (x!==18.4) window(f,x,false)
  }
  for (const x of [10.26,13.39,22.92]) {
    box(x-0.048,4.68,0,x+0.048,5.26,0.32,dark)
    box(x-0.108,4.73,0.26,x+0.108,5.08,0.43,0x96856d)
    box(x-0.151,5.08,0.2,x+0.151,5.14,0.49,dark)
  }
  portal(f)
}
