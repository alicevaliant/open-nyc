import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { traceryBar } from '../../kit/rake.js'
import { rectReveal } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'

const brick = 0xc09471, brown = 0x987459, reveal = 0x66493c, frame = 0x383a42
const concrete = 0xd4b994, cream = 0xf4ead3, stone = 0xa29482, dark = 0x27313c
const white = 0xfaf6ec, silver = 0xb4b8bb, wood = 0x583333, roof = 0x928d84
const middle = 17.71
const mix = (a, b, t) => a + (b - a) * t

// Feet of the front wall follow five chords. Offset trim and apertures
// from each segment instead of stacking them on a single straight wall.
function facade(face, plan) {
  function depth(x) {
    let i = 1
    while (i < 5 && x > plan[i][0]) i++
    const [a, d] = plan[i - 1], [b, e] = plan[i]
    return mix(d, e, (x - a) / (b - a))
  }
  const point = (x, y, t) => [x, y, t - depth(x)]
  function panel(l, r, y, h, t, c, k = 0) {
    const split = plan.slice(1, 5).find(([x]) => x > l && x < r)
    if (split) {
      panel(l, split[0], y, h, t, c, k)
      panel(split[0], r, y, h, t, c, k)
      return
    }
    face([point(l,y,t), point(r,y,t), point(r,h,t), point(l,h,t)], c, k)
  }
  // Only the two outer ends need caps. The changes of direction
  // within a slab share an edge, not an extra pair of end faces.
  function slab(l, r, y, h, back, front, c) {
    for (const a of [l,r]) {
      face([point(a,y,back), point(a,y,front), point(a,h,front), point(a,h,back)], c, 0, 0.84)
    }
    strip(l, r, y, h, back, front, c)
  }
  function strip(l, r, y, h, back, front, c) {
    const split = plan.slice(1, 5).find(([x]) => x > l && x < r)
    if (split) {
      strip(l, split[0], y, h, back, front, c)
      strip(split[0], r, y, h, back, front, c)
      return
    }
    panel(l, r, y, h, front, c)
    for (const a of [y,h]) {
      face([point(l,a,back),point(l,a,front),point(r,a,front),point(r,a,back)], c, 0, a === h ? 1.09 : 0.65)
    }
  }
  // Each sight light and each grille fits within a single chord.
  const wall = { face: (pts, c, k, light) => face(pts.map(p => point(...p)), c, k, light) }
  function leaf(center, sign) {
    const slot = center + sign*0.28
    const l = slot-0.073, r = slot+0.073
    const a = center + (sign < 0 ? -0.97 : 0.03)
    panel(a,l,0.94,3.36,-0.76,wood)
    panel(r,a+0.94,0.94,3.36,-0.76,wood)
    panel(l,r,0.94,1.67,-0.76,wood)
    panel(l,r,3.06,3.36,-0.76,wood)
    rectReveal(wall,l,1.67,r,3.06,{ from: -0.76, to: -0.81, color: reveal })
    panel(l,r,1.67,3.06,-0.81,0x151723,9.375)
    const pull = center + sign*0.1
    slab(pull-0.02,pull+0.02,1.79,1.97,-0.76,-0.69,stone)
  }
  function screen(x) {
    const l = x-0.92, r = x+0.92
    rectReveal(wall,l,0.94,r,3.43,{ to: -0.18, color: reveal })
    panel(l,r,0.94,3.43,-0.18,dark)
    slab(l,r,0.94,1.16,-0.18,0.08,0xa4aaa5)
    // The wide center has one crossbar, the narrower sides have two.
    // Suggest the smaller irregular cells with short diagonal chords.
    for (const a of [l+0.035,x-0.46,x+0.46,r-0.035]) {
      slab(a-0.032,a+0.032,1.16,3.43,-0.12,0.16,concrete)
    }
    slab(x-0.43,x+0.43,2.24,2.31,-0.09,0.15,concrete)
    for (const a of [l+0.065,x+0.49]) {
      for (const y of [1.88,2.64]) slab(a,a+0.365,y,y+0.058,-0.09,0.15,concrete)
    }
    for (let i = -2; i <= 2; i++) {
      const a = x + i*0.29
      slab(a-0.024,a+0.024,1.16,3.43,-0.06,0.11,cream)
    }
    for (let i = 0; i < 6; i++) {
      const a = x + (i-3)*0.29
      for (let j = 0; j < 8; j++) {
        const y = 1.16 + j*0.28, offset = (i+j)%2 ? 0.17 : 0.02
        traceryBar(wall,[a,y+offset],[a+0.29,y+0.22-offset],0.056,0.08,cream,
          { back: -0.04, shade: stone })
      }
    }
  }
  function portal(l,r) {
    const center = (l+r)/2
    slab(l,r,-0.69,0.94,-0.94,0.14,stone)
    slab(l,r,3.43,3.88,-0.92,0.03,brick)
    for (const a of [l,r]) {
      face([point(a,0.94,-0.93),point(a,0.94,0),point(a,3.43,0),point(a,3.43,-0.93)],reveal)
    }
    const doors = center + (l > middle ? -0.32 : 0)
    for (const [a,b] of [[l,doors-0.97],[doors+0.97,r]]) {
      panel(a,b,0.94,3.43,-0.92,dark,9.375)
      for (let i = 1; i < 4; i++) {
        const x = mix(a,b,i/4)
        slab(x-0.035,x+0.035,0.94,3.43,-0.92,-0.85,frame)
      }
      for (const y of [1,2.08]) panel(a,b,y,y+0.07,-0.84,frame)
    }
    for (const x of [doors-1,doors,doors+1]) slab(x-0.03,x+0.03,0.94,3.36,-0.92,-0.76,frame)
    slab(doors-1.03,doors+1.03,3.36,3.43,-0.92,-0.75,frame)
    for (const sign of [-1,1]) leaf(doors,sign)
    slab(l,r,-0.7,0.94,0.14,0.68,stone)
    for (let i = 0; i < 5; i++) {
      const d = 0.68 + i*0.3
      const y = 0.79-i*0.155
      slab(center-1.94,center+1.94,-0.65,y-0.045,d,d+0.3,0x796f64)
      slab(center-1.94,center+1.94,y-0.045,y,d,d+0.33,0xbcae98)
    }
    for (const sign of [-1,1]) {
      const a = center + sign*1.36
      for (const [t,y] of [[0.78,0.79],[2.03,0.17]]) slab(a-0.032,a+0.032,y,y+0.89,t-0.03,t+0.03,silver)
      const rail = (x, y, t) => point(a+x,y,t)
      for (const x of [-0.032,0.032]) {
        face([rail(x,1.62,0.74),rail(x,1.68,0.74),rail(x,1.06,2.07),rail(x,1,2.07)],cream)
      }
      face([rail(-0.032,1.68,0.74),rail(0.032,1.68,0.74),rail(0.032,1.06,2.07),rail(-0.032,1.06,2.07)],cream)
    }
  }
  const end = plan[5][0]
  for (const [l, r] of [[0,5.22],[26.62,end]]) {
    panel(l,r,-0.7,3.87,0,brick,brickFace)
    panel(l,r,0.02,0.32,0.02,brown)
  }
  portal(5.22,12)
  portal(20.5,26.62)
  slab(12,20.5,-0.67,0.82,0,1.04,0x857f70)
  slab(12,20.5,0.82,0.94,0,1.08,0xb5af9f)
  const left = 13.58, right = 18.71
  for (const [l,r] of [[12,left-0.92],[left+0.92,right-0.92],[right+0.92,20.5]]) {
    panel(l,r,0.94,3.43,0,brick,brickFace)
  }
  screen(left)
  screen(right)
  slab(15.96,16.13,1.33,3.16,0,0.32,cream)
  slab(15.58,16.51,2.49,2.66,0.26,0.38,cream)
  slab(0,end,3.43,3.86,-0.01,0.41,concrete)
  slab(0,end,3.86,3.93,-0.13,0.44,cream)
  panel(0,end,3.55,3.59,0.43,brown)
}

// x is measured from the northern tip along the Soundview chord.
// d increases into the building. The nave narrows to meet a second,
// higher roof; do not continue the lower arch all the way to the rear.
function vaults({ face, box }, plan) {
  const nave = (u, d) => 10.43 - 0.007*u + 0.099*d - 0.0174*u*u
  const upper = (u, d) => 11.38 + 0.004*u + 0.2*d + 0.0019*u*u
  const lip = (u) => -3.44 + 0.0246*u*u
  const sill = (u) => 4.78 + 0.0076*u*u
  // The light feet of the mullions stop on a shallow arc, well
  // below the shadowed heads. The sill rises faster toward the ends.
  const shoe = (u) => 6.57 - 0.004*u*u
  const back = plan.slice(12, 19).reverse()
  const a = back[0][0], b = back.at(-1)[0]
  function edge(x) {
    let i = 1
    while (i < back.length-1 && x > back[i][0]) i++
    const [l,d] = back[i-1], [r,e] = back[i]
    return mix(d,e,(x-l)/(r-l))
  }
  const breakAt = x => Math.min(15.2 + 0.063*(x-middle)**2, edge(x)-0.34)
  const glass = [0x314763,0x2d435c,0x344b63,0x273e58,0x3f5771]
  const pieces = 30
  const sections = Array.from({ length: pieces+1 }, (_,i) => {
    const x = middle + mix(-16.3,16.3,i/pieces), u = x-middle
    const r = mix(a,b,i/pieces), v = r-middle
    const d = lip(u), e = breakAt(r), f = edge(r)
    const lower = (t) => {
      const w = mix(u,v,t), z = mix(d,e,t)
      return [middle+w,nave(w,z),-z]
    }
    const higher = (t) => {
      const z = mix(e,f,t)
      return [r,upper(v,z),-z]
    }
    const h = nave(u,d)
    const p = (y,t=0) => [x,y,t-d]
    const q = (y,t=0) => [r,y,t-e]
    if (i > 3 && i < pieces-3) {
      box(x-0.055,sill(u)-0.07,-d-0.09,x+0.055,h-0.55,-d+0.14,0x657181)
      box(x-0.054,sill(u)-0.02,-d+0.13,x+0.054,shoe(u),-d+0.21,white)
    }
    box(r-0.045,10.8,-e-0.12,r+0.045,upper(v,e)-0.26,-e+0.09,silver)
    return { p, q, lower, higher, h, s: sill(u), u, v }
  })
  for (let i=0;i<pieces;i++) {
    const L = sections[i], R = sections[i+1]
    const front = (lo,hi,t,c,k) => face([L.p(lo(L),t),R.p(lo(R),t),R.p(hi(R),t),L.p(hi(L),t)],c,k)
    if (i < 3 || i >= pieces-3) {
      front(() => 3.83, s => s.h-0.33,0,brick,brickFace)
    } else {
      front(() => 3.83,s => s.s,0,brick,brickFace)
      front(s => s.s,s => s.h-0.58,0,glass[i%5],9.375)
      front(s => s.s-0.1,s => s.s+0.05,0.08,cream)
      if (i > 3 && i < pieces-4) {
        const rail = s => mix(s.s,shoe(s.u),0.7)
        front(rail,s => rail(s)+0.05,0.09,silver)
      }
      front(s => mix(s.s,s.h,0.63),s => mix(s.s,s.h,0.63)+0.043,0.08,frame)
      front(s => s.h-0.62,s => s.h-0.33,0.16,0x706c68)
      face([L.p(L.h-0.62),R.p(R.h-0.62),R.p(R.h-0.62,0.16),L.p(L.h-0.62,0.16)],stone,0,0.68)
    }
    front(s => s.h-0.36,s => s.h+0.04,0.37,white)
    for (const t of [-0.36,0.04]) {
      face([L.p(L.h+t),R.p(R.h+t),R.p(R.h+t,0.37),L.p(L.h+t,0.37)],t>0 ? cream : stone)
    }
    for (const fn of ['lower','higher']) {
      for (let j=0;j<10;j++) {
        const t = j/10, s = (j+1)/10
        const l = L[fn], r = R[fn]
        face([l(t),r(t),r(s),l(s)],roof,5)
        if (i===0 || i===pieces-1) {
          const top = i===0 ? l : r
          const base = t => { const [x,,z] = top(t); return [x,3.84,z] }
          face([base(t),base(s),top(s),top(t)],brown)
        }
      }
    }
    const topL = L.higher(0)[1], topR = R.higher(0)[1]
    face([L.lower(1),R.lower(1),R.q(topR),L.q(topL)],glass[(i+2)%5],9.375)
    face([L.q(topL-0.31,0.14),R.q(topR-0.31,0.14),R.q(topR,0.14),L.q(topL,0.14)],cream)
    const l = L.higher(1), r = R.higher(1)
    face([[l[0],3.84,l[2]],[r[0],3.84,r[2]],r,l],brown)
    // Low metal rail follows the back arc above the pale cap.
    const rail = (p,y) => [p[0],p[1]+y,p[2]]
    face([rail(l,0.46),rail(r,0.46),rail(r,0.51),rail(l,0.51)],silver)
    box(l[0]-0.022,l[1]-0.12,l[2]-0.025,l[0]+0.022,l[1]+0.5,l[2]+0.025,silver)
  }
  for (const x of [a,b]) {
    const d = edge(x)
    box(x-0.33,3.83,-d,x+0.33,17.04,-d+1.2,concrete)
    box(x-0.42,16.86,-d-0.06,x+0.42,17.14,-d+1.25,cream)
  }
  // The cross is scaled from the photograph, not a laser peak.
  box(17.58,15.91,-24.18,17.86,25.04,-23.9,white)
  box(15.52,22.82,-24.16,19.92,23.1,-23.92,white)
}

export function draw(batch, spec) {
  const [a,,,,,b] = spec.ring
  const f = rowFrame(batch,a,b,-0.68)
  const scale = (TILE/4096)**2/f.length
  const u = (b[0]-a[0])*scale, v = (b[1]-a[1])*scale
  const plan = spec.ring.map(([x,z]) => [(x-a[0])*u+(z-a[1])*v, (x-a[0])*v-(z-a[1])*u])
  const cap = plan.map(([x,d]) => [x,3.86,-d])
  const index = earcut(plan.flat())
  for (let i=0;i<index.length;i+=3) f.face(index.slice(i,i+3).map(j => cap[j]),roof,5)
  for (let i=5;i<plan.length;i++) {
    const j = (i+1)%plan.length
    const [x,d] = plan[i], [y,e] = plan[j]
    f.face([[x,-0.7,-d],[y,-0.7,-e],cap[j],cap[i]],brown)
  }
  facade(f.face,plan)
  vaults(f,plan)
}
