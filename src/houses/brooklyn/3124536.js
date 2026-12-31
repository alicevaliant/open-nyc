import earcut from 'earcut'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const brick = 0xa15b47, stone = 0xe5d3b8, dark = 0x383638, slate = 0x655f61
const bays = [8.75,11.8,15.05,18.4,21.57,24.68]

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
  box(a,-1.47,-depth,b,8.04,-0.72,brick)
  rectReveal(f,a,-1.47,b,8.04,{to:-0.72,color:brick,light:[0.56,0.83,1.06,0.74]})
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

// The fourth bay opens to grade; the other five have brick under their sills.
// Keep a common x coordinate across the piers for continuous brick courses.
function westWall(f) {
  const wall = (l,b,r,t) => panel(f,l,b,r,t,0,brick,brickFace)
  wall(6.75,3.96,f.length,5.61)
  wall(6.75,7.32,f.length,8.04)
  for (const upper of [true,false]) {
    const b = upper ? 5.61 : -1.47, t = upper ? 7.32 : 3.96
    let left = 6.75
    for (const x of bays) {
      const door = !upper && x===18.4
      const center = door ? 18.55 : x, radius = door ? 1.1 : upper ? 0.7 : 0.75
      const l = center-radius, r = center+radius
      wall(left,b,l,t)
      if (!door) {
        if (!upper) {
          wall(l,b,r,1.22)
          wall(l,3.86,r,t)
        }
        window(f,l,r,x,upper)
      }
      left = r
    }
    wall(left,b,f.length,t)
  }
}

function window(f,l,r,x,upper) {
  const b = upper ? 5.61 : 1.22, t = upper ? 7.32 : 3.86, mid = (b+t)/2
  const striped = !upper && (x===8.75 || x===15.05)
  const lowerGlass = striped ? 0x969186 : x===21.57 ? 0x4b4949 : 0xccc4ad
  const glass = upper ? (x<18 ? 0xb6c2ca : 0x97a9b6) : lowerGlass
  rectReveal(f,l,b,r,t,{to:-0.19,color:0xa27e69,light:[1.1,0.74,0.45,0.86]})
  panel(f,l+0.04,b+0.04,r-0.04,t-0.04,-0.19,glass,9.25)
  sashFrame(f,l,b,r,t,{
    stiles:[0.04,-0.19,-0.09,dark], rails:[0.084,-0.19,-0.09,dark],
    at:[b,mid-0.042,t-0.084], inset:0.04,
  })
  // Dense vertical stripes at the first and third openings, but only a
  // narrow dark break in the pale fields at the second and sixth.
  if (!upper) {
    if (striped) {
      for (let i=1; i<15; i++) {
        const u = l+i*(r-l)/15
        panel(f,u-0.023,b+0.06,u+0.023,t-0.06,-0.175,0x655f57)
      }
    } else if (x===21.57) {
      panel(f,l+0.04,b+0.06,x-0.34,t-0.06,-0.175,0xcfc7ac)
      panel(f,x+0.34,b+0.06,r-0.04,t-0.06,-0.175,0xcfc7ac)
    } else {
      panel(f,x-0.05,b+0.06,x+0.05,t-0.06,-0.175,0x716c62)
    }
    f.box(l-0.095,b-0.12,-0.04,r+0.095,b,0.19,stone)
  }
  for (let i=1; i<5; i++) {
    const u = l+i*(r-l)/5
    panel(f,u-0.03,b,u+0.03,t,-0.155,0x6b6964)
  }
  const rows = upper ? 4 : 6
  for (let i=1; i<rows; i++) {
    if (i===rows/2) continue
    const y = b+i*(t-b)/rows
    panel(f,l,y-0.028,r,y+0.028,-0.14,0x6b6964)
  }
  f.box(l-0.16,t,0,r+0.16,t+0.315,0.115,stone)
}

function portal(f) {
  const {box,face} = f, x = 18.55
  rectReveal(f,x-1.1,0,x+1.1,3.96,{to:-0.68,color:0xc9b598,light:[1,0.69,0.36,0.6]})
  panel(f,x-1.1,-1.47,x+1.1,3.96,-0.68,0x2b2320)
  panel(f,x-0.85,0,x+0.85,2.89,-0.64,0x604c40)
  for (let y=0.15; y<2.89; y+=0.102) panel(f,x-0.85,y,x+0.85,y+0.034,-0.62,0x4e3c34)
  for (const k of [-1,1]) {
    const u = x+k*1.35
    box(u-0.246,-1.4,-0.01,u+0.246,3.91,0.48,stone)
    for (const y of [0.04,3.79,3.91]) box(u-0.3,y,0,u+0.3,y+0.081,0.56,stone)
    box(x+k*0.93-0.054,0,-0.68,x+k*0.93+0.054,2.94,-0.52,0x756351)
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
  westWall(f)
  for (const [y,t] of [[5.39,5.61],[7.67,7.89]]) box(6.72,y,-0.04,length+0.03,t,0.156,stone)
  for (const x of [7.18,26.49]) box(x-0.046,-0.69,0.032,x+0.046,7.92,0.23,dark)
  for (const x of [10.26,13.39,22.92]) {
    box(x-0.048,4.68,0,x+0.048,5.26,0.32,dark)
    box(x-0.108,4.73,0.26,x+0.108,5.08,0.43,0x96856d)
    box(x-0.151,5.08,0.2,x+0.151,5.14,0.49,dark)
  }
  portal(f)
}
