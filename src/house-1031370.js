import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x974a42, stone = 0xe5d8c1, shade = 0xb0997f, iron = 0x393738
const returns = 0x59483e, crown = 0x454547

function panel({ face }, l, b, r, t, d, c, kind = 0) {
  face([[l,b,d],[r,b,d],[r,t,d],[l,t,d]], c, kind)
}

// The projecting bays have a peaked or segmental hood at the fourth floor;
// the keystones and stepped white heads resume above the taller fifth-floor trim.
function hood(f, x, rounded) {
  const { face, box } = f, n = rounded ? 10 : 2
  const arch = (i, h, d) => {
    const u = 2 * i / n - 1
    return [x + u * 1.57, 13.84 + h + 0.57 * (rounded ? Math.sqrt(1 - u*u) : 1 - Math.abs(u)), d]
  }
  for (let i = 0; i < n; i++) {
    face([arch(i,0,0.49),arch(i+1,0,0.49),arch(i+1,0.15,0.49),arch(i,0.15,0.49)],stone)
    face([arch(i,0.15,0),arch(i+1,0.15,0),arch(i+1,0.15,0.49),arch(i,0.15,0.49)],shade)
    face([arch(i,0,0.17),arch(i+1,0,0.17),[x,13.79,0.17]],shade)
  }
  box(x-1.51,13.55,-0.01,x+1.51,13.84,0.41,stone)
  for (const u of [x-1.25,x+1.02]) {
    box(u,10.77,0,u+0.23,13.58,0.28,stone)
    box(u-0.09,13.21,0,u+0.32,13.53,0.36,shade)
    box(u-0.19,10.02,0,u+0.42,10.68,0.59,stone)
    box(u-0.05,8.97,0,u+0.28,10,0.39,shade)
    box(u-0.04,36,0,u+0.28,39.54,0.29,stone)
    for (const y of [36.1,37.38,38.98]) box(u-0.13,y,0,u+0.36,y+0.42,0.53,shade)
    box(u,41.12,0,u+0.27,42.7,0.46,shade)
  }
  box(x-1.69,10.58,-0.01,x+1.69,10.83,0.68,stone)
}

function opening(f, x, width, b, t, floor, entrance) {
  const { face } = f, l = x-width/2, r = x+width/2, pair = width > 1.3
  const z = floor ? -0.19 : -0.36
  for (const a of [l,r]) face([[a,b,z],[a,t,z],[a,t,0],[a,b,0]],returns)
  face([[l,t,0],[r,t,0],[r,t,z],[l,t,z]],returns)
  if (entrance) {
    panel(f,l,b,r,t,z,0x29292b)
    for (const u of [x-0.64,x+0.64]) panel(f,u-0.51,b+0.28,u+0.51,2.84,z+0.02,0x404043,9.375)
    panel(f,l,3.03,r,t,z+0.02,returns)
    face([[l,b,z],[r,b,z],[r,b,0],[l,b,0]],shade)
    return
  }
  face([[l,b,z],[r,b,z],[r,b,0.14],[l,b,0.14]],stone)
  panel(f,l-0.05,b-0.11,r+0.05,b,0.14,shade)
  panel(f,l,b,r,t,z,floor < 3 ? 0x45494c : 0x596878,9.375)
  const rail = b + 0.55*(t-b)
  panel(f,l,rail,r,rail+0.09,z+0.028,iron)
  if (pair) panel(f,x-0.06,b,x+0.06,t,z+0.045,iron)
  if (floor < 3 || floor > 9) return
  if (pair) {
    panel(f,l-0.36,t,r+0.36,t+0.25,0.1,stone)
    for (const a of [l-0.36,r+0.09]) panel(f,a,floor === 4 ? b : t-0.33,a+0.27,t,0.1,stone)
  }
  face([[x-0.09,t,0.13],[x+0.09,t,0.13],[x+0.19,t+0.54,0.21],[x-0.19,t+0.54,0.21]],stone)
}

function street(f, bays, levels, side) {
  const { length: w, box } = f
  let y = -0.56
  for (const [floor,[b,t,h]] of levels.entries()) {
    const c = floor <= 2 || floor === 10 ? stone : brick
    let edge = 0
    for (const [x,span] of bays) {
      const entrance = side && !floor && x === 22.45
      const width = entrance ? 2.96 : span, sill = entrance ? 0.02 : b
      const l = x-width/2, r = x+width/2
      panel(f,edge,y,l,h,0,c)
      panel(f,l,y,r,sill,0,c)
      panel(f,l,t,r,h,0,c)
      if ((floor === 2 || floor === 10) && l-edge > 1.4) {
        for (let j = 0; j < 3; j++) {
          const base = b+0.69*j
          panel(f,edge+0.33,base,l-0.33,base+0.31,0.018,brick)
        }
      }
      opening(f,x,width,sill,t,floor,entrance)
      edge = r
    }
    panel(f,edge,y,w,h,0,c)
    y = h
  }
  // Courses wrap the street corner, not the courtyard.
  for (const [h,t,d] of [[4.2,4.52,0.23],[6.64,6.97,0.18],[7.1,7.4,0.39],
    [10,10.23,0.49],[10.23,10.61,0.32],[10.61,10.79,0.45],[13.53,13.84,0.065],
    [31.95,32.28,0.082],[35.15,35.36,0.15],[35.64,35.98,0.34],[38.82,39.01,0.23],
    [39.39,39.65,0.63],[39.65,39.83,0.74]]) box(0,h,-0.02,w,t,d,stone)
  for (const l of [0,w-1.17]) {
    panel(f,l,10.8,l+1.17,39.39,0.03,stone)
    for (let i = 0; i < 25; i++) panel(f,l === 0 ? 1.17 : l-0.24,10.8+i,l === 0 ? 1.41 : l,11.29+i,0.03,stone)
  }
  for (let i = 0; i < w-0.4; i+=0.53) box(i,39.03,-0.01,i+0.25,39.39,0.42,shade)
  box(0,41.99,-0.06,w,42.41,0.43,crown)
  box(0,42.41,-0.09,w,43.97,0.7,crown)
  box(0,43.97,-0.19,w,44.2,0.79,iron)
  for (const [x,width] of bays) {
    if (width <= 1.3) continue
    hood(f,x,Math.abs(x-w/2)<2)
    box(x-1.54,42.37,0.64,x+1.54,44.14,0.94,crown)
  }
  for (const [l,r] of side ? [[0,20.97],[23.93,w]] : [[0,w]]) box(l,0,-0.01,r,0.44,0.13,shade)
  if (side) {
    // Only the dark head of the canopy can be read through the branches.
    box(18.24,3.76,-0.01,25.73,4.22,1.31,iron)
    box(18.12,4.22,-0.02,25.85,4.43,1.41,crown)
  } else {
    for (const [b] of levels.slice(3,10)) panel(f,17.68,b+0.37,18.09,b+1.65,0.021,returns)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m,ring[0],ring[1],-0.68)
  street(f,fit.park,fit.levels,false)
  street(rowFrame(m,ring.at(-1),ring[0],-0.68),fit.cross,fit.levels,true)
  const unit = TILE/4096, [a,b] = ring, u = (b[0]-a[0])*unit/f.length, v = (b[1]-a[1])*unit/f.length
  const plan = ring.map(([i,j]) => {
    const x = (i-a[0])*unit, z = (j-a[1])*unit
    return [x*u+z*v,z*u-x*v]
  })
  const at = (i,h) => [plan[i][0],h,plan[i][1]]
  for (let i = 1; i < plan.length-1; i++) {
    f.face([at(i,-0.56),at(i+1,-0.56),at(i+1,43.39),at(i,43.39)],0x95634f)
  }
  const cap = earcut(plan.flat())
  for (let i=0;i<cap.length;i+=3) f.face(cap.slice(i,i+3).map(j=>at(j,43.39)),0x8f887d,5)
  for (const [l,r,d,e,h] of fit.blocks) f.box(l,43.36,-e,r,h,-d,0x897c71,5)
}
