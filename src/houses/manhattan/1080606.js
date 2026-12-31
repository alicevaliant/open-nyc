import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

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

function south(f) {
  const { box, length } = f
  // Axis, sash width, spandrel plane, glass, central slot. The inner files read
  // as channels even between lights; the outer pair are punched openings.
  const bays = [
    [2.34, 1.25, 0, 0x647782],
    [4.48, 1.14, -0.15, 0x475766],
    [6.72, 0.91, -0.32, 0x423e3b, true],
    [9.33, 1.18, -0.15, 0x4f606b],
    [11.73, 1.25, 0, 0x6e808b],
  ]
  const base = 19.64, top = 87.55
  panel(f, 0, -0.6, length, base, 0, stone)
  let edge = 0
  for (const [axis, width, plane, tint, slot] of bays) {
    const z = slot ? -0.51 : -0.285
    const l = axis - width / 2, r = axis + width / 2
    const left = slot ? 6.10 : l, right = slot ? 7.45 : r
    const spandrel = slot ? 0x68574b : plane ? 0xaa9276 : stone
    panel(f, edge, base, left, top, 0, stone)
    if (plane) rectReveal(f, left, base, right, top, { to: plane, color: shadow })
    if (slot) {
      panel(f, left, base, l, top, plane, metal)
      panel(f, r, base, right, top, plane, metal)
    }
    let below = base
    for (let i = 0; i < 19; i++) {
      const y = 20.09 + 3.57 * i, h = y + 1.95
      panel(f, l, below, r, y, plane, spandrel)
      rectReveal(f, l, y, r, h, {
        from: plane, to: z, color: shadow, light: [1.15, 0.82, 0.5, 0.7],
      })
      panel(f, l, y, r, h, z, tint, 9.375)
      sashFrame(f, l, y, r, h, {
        stiles: [0.055, z + 0.02, metal],
        // Only the outer pair have clear enough meeting rails to model in relief.
        rails: plane ? [0.09, z + 0.06, metal] : [0.09, z, z + 0.06, metal],
        at: [y + 1.08],
      })
      panel(f, l, y + 1.71, r, h, z + 0.04, metal)
      box(l, y - 0.11, z, r, y, plane + 0.07, plane ? shadow : limestone)
      below = h
    }
    panel(f, l, below, r, top, plane, spandrel)
    edge = right
  }
  panel(f, edge, base, length, top, 0, stone)
  panel(f, 0, top, length, 89.4, 0, stone)
  box(0,deck,-0.35,length,89.4,-0.01,stone)
  box(0,88.3,-0.06,length,88.54,0.09,limestone)
  box(0,89.3,-0.38,length,89.47,0.14,limestone)
  // Narrow fluted piers frame the outer files, the two centre ribs break the coping.
  for (const x of [1.46,3.38,10.51,12.7]) {
    box(x-0.16,18,-0.02,x+0.16,87.05,0.18,stone)
    box(x-0.21,87.03,-0.02,x+0.21,87.29,0.24,limestone)
    panel(f,x-0.08,18,x+0.08,87,0.2,0xd6c6af)
  }
  // The centre closes above the top sash and steps up between the fins.
  box(6.08, top, -0.23, 7.47, 89.84, 0.38, limestone)
  // Turn outwards around the projecting key, including its exposed top.
  panel(f, 6.20, 88.15, 7.35, 90.31, 0.65, 0xe4d5bc)
  rectReveal(f, 6.20, 88.15, 7.35, 90.31, {
    from: 0.26, to: 0.65, color: limestone, light: [0.82, 0.84, 1.05, 0.75],
  })
  f.face([[6.20,89.84,0.26],[6.20,90.31,0.26],[7.35,90.31,0.26],[7.35,89.84,0.26]], shadow)
  for (const x of [5.61,7.94]) {
    box(x-0.49,18,0,x+0.49,89.84,0.47,limestone)
    box(x-0.28,18,0.46,x+0.28,90.03,0.72,0xe4d5bc)
    box(x-0.12,18,0.68,x+0.12,90.03,0.81,limestone)
    for (let k=0; k<18; k++) {
      const y = 22.7+3.57*k
      panel(f,x-0.47,y,x+0.47,y+0.043,0.48,stone)
      panel(f,x-0.28,y,x+0.28,y+0.043,0.73,stone)
      panel(f,x-0.12,y,x+0.12,y+0.043,0.82,stone)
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
