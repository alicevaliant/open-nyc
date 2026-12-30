import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

// 1350B Broadway: central south panel only. Keep the lower wing, the two
// mechanical blocks starting at map y=91 and all stepped shoulders on the tile.
const grade = -0.68, deck = 88.15
const stone = 0xcbb79e, limestone = 0xf2e6cf, shadow = 0x81705e
const metal = 0x3e3935, roof = 0x847e77

function mass(m, ring, floor, top, core) {
  const scale = TILE / 4096
  const triangles = earcut(ring.flat()).reverse()
  const ids = ring.map(([x,z]) => m.vertex(x*scale, top + grade, z*scale, roof, 1, 0))
  for (const i of triangles) m.indices.push(ids[i])
  for (let i = core ? 1 : 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i+1)%ring.length]
    const length = Math.hypot(a[0]-b[0],a[1]-b[1])*scale
    const plan = wallPlan(length,top + grade,1,0,24,1928,'side')
    const vertex = ([x,z], y, u) => m.vertex(x*scale, y+grade, z*scale, stone, 1,
      core ? plan.code : 0, u)
    const u = plan.left, v = u+plan.bays
    m.quad(vertex(a,floor,u),vertex(b,floor,v),vertex(b,top,v),vertex(a,top,u))
  }
}

function south({ box, face, length }) {
  const panel = (l,y,r,h,z,color,kind=0) => face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
  const axes = [2.34,4.48,6.72,9.33,11.73]
  const widths = [1.25,1.14,0.91,1.18,1.25]
  const tint = [0x647782,0x475766,0x423e3b,0x4f606b,0x6e808b]
  // The darkest central strip sits further back between the pale fins.
  function light(k,y,h) {
    const x = axes[k], w = widths[k]/2, l = x-w, r = x+w
    const z = k === 2 ? -0.51 : -0.285
    panel(l,y,r,h,z,tint[k],9.375)
    face([[l,y,0],[l,h,0],[l,h,z],[l,y,z]],shadow)
    face([[r,h,0],[r,y,0],[r,y,z],[r,h,z]],shadow)
    face([[l,h,0],[r,h,0],[r,h,z],[l,h,z]],metal)
    face([[r,y,0],[l,y,0],[l,y,z],[r,y,z]],limestone)
    panel(l,y+1.08,r,y+1.17,z+0.06,metal)
    panel(l,y+1.71,r,h,z+0.04,metal)
    for (const edge of [l,r]) panel(edge-0.04,y,edge+0.04,h,z+0.02,metal)
    box(l-0.05,y-0.11,z,r+0.05,y,0.071,k === 2 ? shadow : limestone)
  }
  panel(0,-0.6,length,19.64,0,stone)
  let below = 19.64
  for (let i=0; i<19; i++) {
    const y = 20.09 + 3.57*i, h = y+1.95
    panel(0,below,length,y,0,stone)
    panel(6.06,below,7.45,y,0.026,metal)
    let edge = 0
    for (let j=0; j<axes.length; j++) {
      const x = axes[j], w = widths[j]/2
      panel(edge,y,x-w,h,0,stone)
      light(j,y,h)
      edge = x+w
    }
    panel(edge,y,length,h,0,stone)
    below = h
  }
  panel(0,below,length,89.4,0,stone)
  box(0,deck,-0.35,length,89.4,-0.01,stone)
  box(0,88.3,-0.06,length,88.54,0.09,limestone)
  box(0,89.3,-0.38,length,89.47,0.14,limestone)
  // Narrow fluted piers frame the outer files, the two centre ribs break the coping.
  for (const x of [1.46,3.38,10.51,12.7]) {
    box(x-0.16,18,-0.02,x+0.16,87.05,0.18,stone)
    box(x-0.21,87.03,-0.02,x+0.21,87.29,0.24,limestone)
    panel(x-0.08,18,x+0.08,87,0.2,0xd6c6af)
  }
  for (const x of [5.61,7.94]) {
    box(x-0.49,18,-0.23,x+0.49,89.84,0.47,limestone)
    box(x-0.28,18,0.46,x+0.28,90.31,0.72,0xe4d5bc)
    box(x-0.12,18,0.68,x+0.12,90.31,0.81,limestone)
    for (let k=0; k<18; k++) {
      const y = 22.7+3.57*k
      panel(x-0.47,y,x+0.47,y+0.043,0.82,shadow)
    }
  }
}

export function draw(m,{ ring }) {
  mass(m,ring,-0.6,deck,true)
  // Continue the core up to the retained map bases only under their exact rings.
  mass(m,[[3084,-9113],[3072,-9090],[3085,-9083],[3098,-9105]],deck,91-grade,false)
  mass(m,[[3075,-9139],[3073,-9120],[3098,-9105],[3109,-9125],[3079,-9142]],deck,91-grade,false)
  south(rowFrame(m,ring[0],ring[1],grade))
}
