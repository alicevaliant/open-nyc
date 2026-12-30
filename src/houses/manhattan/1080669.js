import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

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

// Local depth zero is the face of the brickwork. Cut real reveals in the
// two visible planes, using a common pitch but different stacks.
function elevation(face, width, stacks, wall, coolers = []) {
  const plane = (l,b,r,t,z,color,kind=0) =>
    face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],color,kind)
  let top = 53.95
  for (let i=0; i<12; i++) {
    const y = 52.65 - i*2.6, b = y-0.74, t = y+0.74
    plane(0,t,width,top,0,wall)
    top = b
    let start = 0
    for (const [j,[x,w]] of stacks.entries()) {
      const l = x-w/2, r = x+w/2
      plane(start,b,l,t,0,wall)
      start = r
      for (const a of [l,r]) face([[a,b,0],[a,t,0],[a,t,-0.18],[a,b,-0.18]],reveal)
      face([[l,t,0],[r,t,0],[r,t,-0.18],[l,t,-0.18]],frame)
      face([[l,b,0.085],[r,b,0.085],[r,b,-0.18],[l,b,-0.18]],metal)
      plane(l-0.04,b-0.08,r+0.04,b,0.085,metal)
      plane(l,b,r,t,-0.18,frame)
      plane(l+0.067,b+0.06,r-0.067,t-0.075,-0.165,glass[(i*5+j)%3],9.375)
      plane(l,y-0.025,r,y+0.025,-0.12,metal)
      if (w>1.4) plane(x-0.047,b,x+0.047,t,-0.1,metal)
      if (coolers[i]?.includes(j)) {
        const a = w>1.4 ? l+0.08 : x-0.35
        face([[a,b+0.4,-0.15],[a+0.7,b+0.4,-0.15],[a+0.7,b+0.4,0.32],[a,b+0.4,0.32]],metal)
        plane(a,b,a+0.7,b+0.4,0.32,metal)
        plane(a+0.1,b+0.08,a+0.6,b+0.32,0.33,0x676766)
        for (const s of [a,a+0.7]) face([[s,b,-0.15],[s,b,0.32],[s,b+0.4,0.32],[s,b+0.4,-0.15]],shade)
      }
    }
    plane(start,b,width,t,0,wall)
  }
  plane(0,22.42,width,top,0,wall)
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
  elevation(south,r-l,[[2.36,1.01],[4.63,0.98],[8.06,1.78],[11.98,1.78],[15.54,1],[17.79,1]],brick,
    [[2],[0,2,3],[1,2,5],[3],[3,5],[],[3,5],[],[],[5]])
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
