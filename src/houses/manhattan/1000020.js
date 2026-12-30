import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const deck = 156.29, cap = 160.09, grade = -0.68
const pitch = 3.64, head = 153.88, rows = 30
const cutoff = head - (rows - 0.5) * pitch
const nickel = 0xc6cccf, silver = 0xe0e6e6, ink = 0x355574

// Return the unseen walls to the original glass-and-metal office plan. The
// study ring is reversed, so the map's left edge is on our right.
function generated(batch, a, b, height, exposed) {
  const scale = TILE / 4096
  const dx = (b[0] - a[0]) * scale, dz = (b[1] - a[1]) * scale
  const w = Math.hypot(dx, dz)
  const plan = wallPlan(w, 157, 2, exposed ? w : 0, 42, 1987, undefined, 'office')
  const sun = (0.86 * dz + 0.51 * dx) / w
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  function point(p, y, u) {
    const shade = light * (0.75 + 0.25 * (y + 2) / 159)
    return batch.vertex(p[0] * scale, y, p[1] * scale, 0x85afc4, 12 + shade, plan.code, u)
  }
  const l = plan.left, r = l + plan.bays
  batch.quad(point(b, -2, l), point(a, -2, r), point(a, height + grade, r), point(b, height + grade, l))
}

// The 6.35 m pale end strips read separately from the continuous blue face.
function strip({ length: w, box, face }) {
  face([[0,cutoff,0], [w,cutoff,0], [w,deck,0], [0,deck,0]], nickel)
  for (const x of [0, w - 0.16]) box(x, cutoff, 0, x + 0.16, deck, 0.105, silver)
  for (let j = 0; j < rows; j++) {
    const h = head - j * pitch
    const lo = h - 0.84, hi = h + 0.84
    face([[0.16,lo,0.02], [w-0.16,lo,0.02], [w-0.16,hi,0.02], [0.16,hi,0.02]], ink, 9.375)
    for (const y of [lo - 0.084, hi]) box(0.16, y, 0, w - 0.16, y + 0.084, 0.095, silver)
    for (let i = 1; i < 4; i++) {
      const x = w * i / 4
      face([[x,lo,0.05], [x+0.055,lo,0.05], [x+0.055,hi,0.05], [x,hi,0.05]], 0x8196a7)
    }
  }
}

// A separate, unassigned thin curved part (424557192) fronts these
// six edges at world heights 10–153. Fit only the exposed top row.
function collar({ length: w, face, box }, edge) {
  const count = [5,5,5,4,5,6][edge]
  const color = [0x45698b,0x537fa4,0x7199b6,0x638baa,0x456c8c,0x355c7d][edge]
  const y = 153 - grade
  face([[0,y,0], [w,y,0], [w,deck,0], [0,deck,0]], color, 9.375)
  for (let i = 0; i < count; i++) {
    const x = w * i / count
    box(x, y, -0.015, x + 0.075, deck, 0.092, 0x90a7bb)
  }
}

export function draw(batch, spec) {
  const ring = spec.ring
  const map = ring.map(p => p.map(x => x * TILE / 4096))
  const n = map.length
  // Intersect inset edges to keep a continuous measured rim around each bend.
  const normals = map.map(([x,z], i) => {
    const [u,v] = map[(i+1)%n], d = Math.hypot(x-u,z-v)
    return [(v-z)/d, (x-u)/d]
  })
  function vertex(i, inset, h, color, kind = 0) {
    const [x,z] = map[i], [u,v] = normals[i], [a,b] = normals[(i+n-1)%n]
    const k = inset / (1 + u*a + v*b)
    return batch.vertex(x + (u+a)*k, h + grade, z + (v+b)*k, color, 1, kind)
  }
  for (let i = 0; i < n; i++) {
    const j = (i+1)%n, a = ring[i], b = ring[j]
    const f = rowFrame(batch, a, b, grade)
    const height = i === 0 || i === 7 ? cutoff : i < 7 ? 153 - grade : deck
    generated(batch, a, b, height, i < 6 || i === 9)
    if (i === 0 || i === 7) strip(f)
    else if (i < 7) collar(f, i-1)
    const w = f.length
    f.face([[0,deck,0], [w,deck,0], [w,cap,0], [0,cap,0]], silver)
    const panels = Math.round(w/1.55)
    for (let k = 0; k < panels; k++) {
      const x = w * k / panels
      f.face([[x,deck,0.02], [x+0.04,deck,0.02], [x+0.04,cap,0.02], [x,cap,0.02]], nickel)
    }
    f.box(0, deck, -0.02, w, deck+0.18, 0.115, nickel)
    for (const [inset,h,d,t,color] of [
      [0,cap,1.3,cap,nickel], [1.3,cap,1.3,deck,0x8c9498],
      [1.3,deck,5,deck,0x797a7c], [5,deck,5,157.68,0x636a6e],
    ]) {
      batch.quad(vertex(i,inset,h,color), vertex(j,inset,h,color), vertex(j,d,t,color), vertex(i,d,t,color))
    }
    // The existing setback begins at world y=157. Only seat it on the deck.
    if (i > 0 && j) batch.indices.push(...[0,i,j].map(k => vertex(k,5,157.68,0x989793,5)))
  }
}
