import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'

// East 104th Street. The photograph only reaches the upper slab, above the wings.
const brick = 0x926754, shade = 0x624a41, metal = 0xc2c2b8, tar = 0x655e5b
const frame = 0x302e30, reveal = 0x493533, glass = [0x4c5961, 0x6c7479, 0x33414b]

// Retain ordinary generated bays on unobserved podium walls rather than
// continuing the tower pattern to grade or placing a guessed entrance.
function podium(batch, ring) {
  const points = ring.map(p => p.map(v => v * TILE / 4096))
  for (let i = 0; i < points.length; i++) {
    const [x,z] = points[i], [X,Z] = points[(i+1)%points.length]
    const length = Math.hypot(X-x,Z-z)
    const { left, bays, code } = wallPlan(length,22.42,1,0)
    const light = 0.86 + 0.12 * (X-x) / length
    batch.quad(
      batch.vertex(x,-1.09,z,brick,0.72,code,left),
      batch.vertex(X,-1.09,Z,brick,0.72,code,left+bays),
      batch.vertex(X,21.74,Z,brick,light,code,left+bays),
      batch.vertex(x,21.74,z,brick,light,code,left),
    )
  }
  const roof = points.map(([x,z]) => batch.vertex(x,21.74,z,tar,1,5))
  for (const i of earcut(points.flat())) batch.indices.push(roof[i])
}

// Read across the eight south lights, counting each half of the center pairs.
// Rows run down from the cap. The bright cases alternate sides of the mullions.
const cases = [[4], [1,3,5], [2,3], [5,8], [6], [4], [5,8], [6,8], [], [8]]

function windowCase(f, x, b) {
  const l = x-0.35, r = x+0.35, t = b+0.5
  // The sill supports the inner part; the outboard underside shows from below.
  f.face([[l,b,0.085],[r,b,0.085],[r,b,0.32],[l,b,0.32]],metal,0,0.66)
  f.face([[l,t,-0.14],[r,t,-0.14],[r,t,0.32],[l,t,0.32]],metal)
  for (const s of [l,r]) f.face([[s,b,-0.14],[s,b,0.32],[s,t,0.32],[s,t,-0.14]],shade)
  panel(f,l,b,r,t,0.32,metal)
  panel(f,l+0.1,b+0.09,r-0.1,t-0.09,0.33,0x676766)
}

function southSash(f, l, b, r, t, tint, row, first) {
  const x = (l+r)/2, y = (b+t)/2
  rectReveal(f,l-0.04,b-0.08,r+0.04,b,{from:0.085,to:0,color:metal,light:[0.58,0.82,1,0.74]})
  panel(f,l-0.04,b-0.08,r+0.04,b,0.085,metal)

  // Lower light steps out under the meeting rail. Return both lips to the sash.
  panel(f,l+0.067,b+0.06,r-0.067,y-0.04,-0.14,glass[2],9.375)
  panel(f,l+0.067,y+0.04,r-0.067,t-0.075,-0.165,tint,9.375)
  panel(f,l,y-0.04,r,y+0.04,-0.12,metal)
  for (const h of [y-0.04,y+0.04]) f.face([[l,h,-0.18],[r,h,-0.18],[r,h,-0.12],[l,h,-0.12]],frame)

  const pair = r-l > 1.4
  if (pair) {
    panel(f,x-0.047,b,x+0.047,t,-0.1,metal)
    for (const a of [x-0.047,x+0.047]) f.face([[a,b,-0.18],[a,t,-0.18],[a,t,-0.1],[a,b,-0.1]],frame)
  }
  if (cases[row]?.includes(first)) windowCase(f,pair ? (l+x)/2 : x,b)
  if (pair && cases[row]?.includes(first+1)) windowCase(f,(x+r)/2,b)
}

// Local depth zero is the face of the brickwork. Cut real reveals in the
// two visible planes, using a common pitch but different stacks.
function elevation(face, width, stacks, wall) {
  const f = { face }
  let top = 53.95
  for (let i=0; i<12; i++) {
    const y = 52.65 - i*2.6, b = y-0.74, t = y+0.74
    panel(f,0,t,width,top,0,wall)
    top = b
    let start = 0
    for (const [j,[x,w,first]] of stacks.entries()) {
      const l = x-w/2, r = x+w/2
      panel(f,start,b,l,t,0,wall)
      start = r
      for (const a of [l,r]) face([[a,b,0],[a,t,0],[a,t,-0.18],[a,b,-0.18]],reveal)
      face([[l,t,0],[r,t,0],[r,t,-0.18],[l,t,-0.18]],frame)
      panel(f,l,b,r,t,-0.18,frame)
      const tint = glass[(i*5+j)%3]
      if (first) {
        face([[l,b,0],[r,b,0],[r,b,-0.18],[l,b,-0.18]],metal)
        southSash(f,l,b,r,t,tint,i,first)
      } else {
        face([[l,b,0.085],[r,b,0.085],[r,b,-0.18],[l,b,-0.18]],metal)
        panel(f,l-0.04,b-0.08,r+0.04,b,0.085,metal)
        panel(f,l+0.067,b+0.06,r-0.067,t-0.075,-0.165,tint,9.375)
        panel(f,l,y-0.025,r,y+0.025,-0.12,metal)
      }
    }
    panel(f,start,b,width,t,0,wall)
  }
  panel(f,0,22.42,width,top,0,wall)
}

function crown({box}) {
  // Set back above the fenced deck: two dark levels and the open pale frame.
  box(18.4,53.58,-20.4,24.05,59.16,-16.5,shade)
  box(18.1,53.58,-16.6,24.1,60.45,-8.45,shade)
  box(18.08,60.45,-16.6,24.14,61.48,-8.41,brick)
  for (const x of [18.52,21.68]) {
    box(x,58.72,-8.47,x+1.91,59.17,-8.39,frame)
    box(x-0.1,58.59,-8.47,x+2.03,58.72,-8.32,metal)
    box(x-0.1,59.17,-8.47,x+2.03,59.46,-8.32,metal)
  }
  for (const z of [-15.9,-12.4,-9.4]) for (const x of [18.85,21.15,23.36])
    box(x,61.48,z,x+0.38,65.18,z+0.6,metal)
  box(18.62,65.02,-16.32,24.14,65.32,-8.65,metal)
}

export function draw(batch,spec) {
  podium(batch,spec.ring)
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  const {box,face,length:w} = f
  box(0,22.4,-0.25,w,22.57,0.06,shade)
  box(0,2.91,-0.02,w,3.11,4.02,tar)
  box(0,3.02,3.99,w,3.18,4.05,metal)
  box(14.16,22.41,-30.46,28.16,45.9,-27.1,shade)
  const l = 11.29, r = 31.68, front = -2.45, back = -27.33
  face([[l,22.42,front],[l,53.95,front],[l,53.95,back],[l,22.42,back]],shade)
  face([[l,22.42,back],[r,22.42,back],[r,53.95,back],[l,53.95,back]],brick)
  const south = (p,...args) => face(p.map(([x,y,z])=>[l+x,y,front+z]),...args)
  const east = (p,...args) => face(p.map(([x,y,z])=>[r+z,y,front-x]),...args)
  // Center, opening width and first light. Only the south face resolves the sashes.
  elevation(south,r-l,[[2.36,1.01,1],[4.63,0.98,2],[8.06,1.78,3],[11.98,1.78,5],[15.54,1,7],[17.79,1,8]],brick)
  elevation(east,front-back,[[3.7,1.12],[8.5,1.4],[12.9,1.38],[17.2,1.34],[21.85,1.07]],0xac8168)
  box(l,53.46,back,r,53.6,front,tar)
  for (const z of [back,front]) box(l-0.08,53.82,z-0.11,r+0.08,53.98,z+0.11,frame)
  for (const x of [l,r]) box(x-0.1,53.82,back,x+0.1,53.98,front,frame)
  for (let i=0; i<=18; i++) {
    const x=l+0.42+i*1.08
    box(x,53.59,front-0.49,x+0.058,55.16,front-0.42,metal)
  }
  for (const y of [54.03,54.58,55.13]) box(l+0.4,y,front-0.52,r-0.42,y+0.043,front-0.4,metal)
  crown(f)
}
