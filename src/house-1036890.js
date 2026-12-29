import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const brick = 0x886053, dark = 0x553931, stone = 0xd6c6b2, metal = 0x322b2c
const sash = 0x514445, pane = 0x75939b, soffit = 0x967e6f
const grade = -0.68, deck = 48.5, cap = 49.55

// Keep the tile's bay phase and colour on the lower storey and unstudied walls.
// The two retail edges are 0 and 18; the returns meet other map parts.
function base(m, a, b, i, w, height) {
  const retail = i === 0 || i === 18
  const plan = wallPlan(w,49,1,retail ? 1 : 0,17,1922,undefined,'retail')
  const blind = [1,2,4,5,6,14,16,19,20,21].includes(i)
  const code = blind ? 1 + (4096 + Math.round(plan.code*65536)%4096)/65536 : plan.code
  const sun = ((b[1]-a[1])*0.86 + (b[0]-a[0])*0.51)*TILE/(4096*w)
  const light = 0.74 + 0.25*Math.max(0,sun) + 0.09*sun
  const p = ([x,z], y, u) => m.vertex(x*TILE/4096, y, z*TILE/4096, 0x806c61,
    light*(0.75 + (y+2)/204), code, u)
  const l = plan.left, r = l + plan.bays
  m.quad(p(b,-2,l),p(a,-2,r),p(a,height+grade,r),p(b,height+grade,l))
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function windowBay(f, l, y, r, h, vent) {
  const mid = (y+h)/2
  const rim = [[l,y],[r,y],[r,h],[l,h]]
  for (let i=0; i<4; i++) {
    const a = rim[i], b = rim[(i+1)%4]
    f.face([[...a,0],[...b,0],[...b,-0.18],[...a,-0.18]],dark,0,i===2 ? 0.58 : 0.86)
  }
  panel(f,l,y,r,h,-0.18,metal)
  panel(f,l+0.07,y+0.07,r-0.07,h-0.08,-0.15,pane,9.375)
  panel(f,l+0.03,mid-0.045,r-0.03,mid+0.045,-0.1,sash)
  f.box(l-0.06,y-0.1,-0.18,r+0.06,y,0.095,soffit)
  panel(f,l-0.06,h,r+0.06,h+0.11,0.035,dark)
  if (vent) {
    panel(f,l,y-0.47,r,y-0.1,0.02,metal)
    for (const offset of [0.22,0.34]) panel(f,l,y-offset,r,y-offset+0.035,0.04,sash)
  }
}

function elevation(f, i, start) {
  const w=f.length, strip=i===5 || i===20
  // On the returns one broad stack and a thinner light tucked into the elbow.
  let axes
  if (i===1) axes = [[3.08,1.08],[w-0.69,0.62]]
  else if (i===2) axes = [[0.72,0.62],[4.35,1.08]]
  else if (strip) axes = Array.from({length:6}, (_,j)=>[w*(j+0.5)/6,1.04])
  else axes = [[i===0 ? 2.35 : w/2, 1.18]]

  const last = i===0 || i===18 ? 12 : 13
  const first = strip ? 12 : i===1 || i===2 ? 4 : 0
  let low=start
  for (let j=first;j<=last;j++) {
    // Photo heights in the measured frame, scaled with the retained setbacks.
    const mid=(10.05+3.14*j)*0.92, y=mid-0.87, h=mid+0.87
    panel(f,0,low,w,y,0,brick)
    let edge=0
    for (const [x,width] of axes) {
      const l=x-width/2, r=x+width/2
      panel(f,edge,y,l,h,0,brick)
      windowBay(f,l,y,r,h,!strip && (i===3 || i===0 || i===7) && j!==0)
      edge=r
    }
    panel(f,edge,y,w,h,0,brick)
    low=h
  }
  panel(f,0,low,w,cap-0.2,0,brick)
  f.box(0,deck-0.05,-0.32,w,cap-0.2,-0.015,brick)
  f.box(-0.06,cap-0.2,-0.38,w+0.06,cap,0.14,stone)
  f.box(0,cap-0.32,-0.07,w,cap-0.2,0.18,dark)
  const n=Math.round(w/0.93)
  for (let j=0;j<n;j++) {
    const x=w*(j+0.5)/n
    f.box(x-0.1,48.92,-0.03,x+0.1,49.23,0.12,soffit)
    panel(f,x-0.1,48.3,x+0.1,48.56,0.03,stone)
  }
  if (strip) f.box(0,45.16,-0.1,w,45.34,0.13,stone)
}

export function draw(m,{ring}) {
  const ids=ring.map(([x,z])=>m.vertex(x*TILE/4096,deck+grade,z*TILE/4096,0x877d79,1,5))
  for (const k of earcut(ring.flat())) m.indices.push(ids[k])
  for (let i=0; i<ring.length; i++) {
    const a=ring[i], b=ring[(i+1)%ring.length], f=rowFrame(m,a,b,grade)
    const seen=[0,1,2,3,5,7,18,20].includes(i)
    const cut=i===5 || i===20 ? 42.85 : i===1 || i===2 ? 19.5 : 7.6
    base(m,a,b,i,f.length,seen ? cut : deck)
    if (seen) elevation(f,i,cut)
  }
}
