import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// The square tower is a separate map part. This podium continues below it.
export function draw(m, spec) {
  const { ring, fit } = spec
  const { face, box, length } = rowFrame(m, ring[0], ring[1], -1.05)
  const unit = TILE / 4096
  const u = (ring[1][0] - ring[0][0]) * unit / length
  const v = (ring[1][1] - ring[0][1]) * unit / length
  const plan = ring.map(([x, z]) => {
    const a = (x - ring[0][0]) * unit, b = (z - ring[0][1]) * unit
    return [a * u + b * v, b * u - a * v]
  })
  const brick = 0x956856, edge = 0x764c3e, top = 0x8e8279
  const frame = 0x302a26, shadow = 0x221c19, coping = 0xd7cbb9
  function slab(points, base, height) {
    const cap = points.map(([x,z]) => [x,height,z])
    const tris = earcut(points.flat())
    for (let i = 0; i < tris.length; i += 3)
      face([cap[tris[i]], cap[tris[i+1]], cap[tris[i+2]]], top)
    points.forEach(([x,z],i) => {
      const j = (i+1) % points.length, [r,s] = points[j]
      face([[x,base,z],[r,base,s],cap[j],cap[i]], brick, 0, .94 + .06 * Math.sign(r-x))
    })
  }
  slab(plan, -1.05, 2.8)
  slab([plan[0],plan[1],plan[2],plan[39]], 2.8, fit.roof)
  slab([plan[36],plan[37],[-4.22,-64.7],[-26.72,-64.7]], 2.8, 11.17)
  slab([plan[6],[85.3,-18.85],plan[24],plan[25],plan[4],plan[5]], 2.8, 11.31)
  slab([plan[28],plan[29],plan[30],plan[31],[9.83,-75.45],[48.69,-75.45]], 2.8, 3.82)
  box(20,3.82,-84.15,48.6,14.79,-75.5,brick)

  // On the plaza-facing wing only: broad brick field above a low recessed band.
  const w = length
  const panel = (a,b,c,d,z,tint,kind=0) =>
    face([[a,b,z],[c,b,z],[c,d,z],[a,d,z]], tint, kind)
  box(0,2.36,-.19,w,7.85,.26,brick)
  box(0,7.42,-13.38,.36,7.85,0,brick)
  box(w-.36,7.42,-13.38,w,7.85,0,brick)
  box(-.05,7.81,-.23,w+.05,7.97,.32,coping)
  box(-.05,7.81,-13.39,.42,7.97,-.23,coping)
  box(w-.42,7.81,-13.39,w+.05,7.97,-.23,coping)
  // Represent the fine horizontal masonry texture at a coarser pitch.
  for (let i = 0; i < 31; i++) {
    const y = 2.41 + .175 * i
    panel(0,y,w,y+.055,.276,0x8d6150)
    const start = i%2 === 0 ? .16 : .54
    for (let j = 0; start + j * .76 + .76 < w; j++) {
      const x = start + j * .76
      const tint = [brick,0x986958,0x926654,0x996b58,0x946555][(j*7+i*i+3*i)%5]
      panel(x,y+.056,x+.718,y+.174,.276,tint)
    }
  }
  box(0,-.6,-.03,w,.16,.32,top)
  const posts = fit.posts
  for (let j = 1; j < posts.length; j++) {
    const l = posts[j-1]+.12, r = posts[j]-.12
    panel(l,.16,r,1.65,.03,shadow)
    box(l,1.65,-.06,r,2.36,.145,0x826040)
    box(l,1.55,-.02,r,1.67,.19,frame)
    const count = Math.round((r-l)/1.32)
    for (let i = 0; i < count; i++) {
      const x = l + i*(r-l)/count, end = l + (i+1)*(r-l)/count
      panel(x+.046,.24,end-.046,1.5,.065,0x263639,9.375)
      box(x,.16,.06,x+.06,1.55,.15,frame)
      for (let k = 1; k < 5; k++) {
        const bar = x + (end-x)*k/5
        panel(bar-.024,.16,bar+.024,1.55,.116,0x302d29)
      }
    }
    panel(l,.79,r,.845,.154,frame)
  }
  box(0,-.6,-.16,posts[0],2.38,.25,brick)
  box(posts.at(-1),-.6,-.16,w,2.38,.25,brick)
  for (const x of posts) box(x-.12,0,-.13,x+.12,2.4,.31,edge)
  for (const x of fit.highBoxes) {
    box(x-.35,6.93,.27,x+.35,7.54,.46,edge)
    box(x-.3,7.02,.45,x+.3,7.53,.59,0xc9af83)
    box(x-.034,7.02,.585,x+.034,7.53,.61,0x917044)
  }
  // Right return seen almost edge-on in the photograph.
  const side = rowFrame(m,ring[1],ring[2],-1.05)
  for (const x of [3.15,9.74]) {
    side.box(x-2.94,.12,0,x+2.94,2.39,.055,edge)
    side.box(x-2.82,.18,.05,x+2.82,1.58,.086,frame)
    side.box(x-2.82,1.58,.05,x+2.82,2.32,.14,0x826040)
    side.box(x-.31,6.97,0,x+.31,7.53,.31,0xc9af83)
  }
}
