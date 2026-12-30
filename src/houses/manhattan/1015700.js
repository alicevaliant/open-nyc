import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'

const ashlar = 0xd8d3c9, edge = 0xf0eadd, shade = 0xa99f91, bed = 0xb5afa6
const dark = 0x29282a, iron = 0x464546, slate = 0x69737b

function shell(f, fit) {
  const { length: w, face } = f
  const { roof, slope, offset, depth, eave, peak, axis } = fit
  const plan = [[0, 0], [w, 0], [w + offset, -depth], [offset, -depth]]
  const rim = roofCap(f, plan, (_, z) => roof + slope * z, 0x766f69)
  for (let i = 1; i < 4; i++) {
    const a = rim[i], b = rim[(i + 1) % 4]
    face([[a[0], -0.65, a[2]], [b[0], -0.65, b[2]], b, a], 0xa99785)
  }
  // Shallow rake carried by the wide ribs. A second rake frames the panels below it.
  for (const [l, r, a, b] of [[0, axis, eave, peak], [axis, w, peak, eave]]) {
    const strip = (d, h, z, color) => face([[l,a-d,z],[r,b-d,z],[r,b-h,z],[l,a-h,z]], color)
    strip(0.87, 0.06, 0, ashlar)
    strip(0.06, 0, 0, iron)
    face([[l,a,0],[r,b,0],[r,b,-0.31],[l,a,-0.31]], slate, 5)
    face([[l,a,-0.31],[r,b,-0.31],[r,roof-0.01,-0.31],[l,roof-0.01,-0.31]], bed)
    face([[l,a-0.87,0],[r,b-0.87,0],[r,b-0.87,-0.14],[l,a-0.87,-0.14]], shade)
  }
  for (const x of [0, w]) face([[x,roof,0],[x,eave,0],[x,eave,-0.31],[x,roof-0.01,-0.31]], bed)
}

function upper(f, { centers, axis, eave, peak }) {
  const { length: w, face, box } = f
  const lintel = x => peak - 0.87 - Math.abs(x - axis) * (peak - eave) / (x < axis ? axis : w - axis)
  const rib = (l, r, z) => {
    const a = lintel(l), b = lintel(r)
    for (let y = 6.3; y < a && y < b; y += 0.55) {
      panel(f, l, y, r, y+0.014, z+0.012, bed)
    }
    face([[l,5.75,z],[r,5.75,z],[r,b,z],[l,a,z]], ashlar)
    for (const [x,y] of [[l,a],[r,b]]) face([[x,5.75,z],[x,y,z],[x,y,-0.14],[x,5.75,-0.14]], bed)
  }
  const cap = (l, r, y) => face([[l,y,-0.14],[r,y,-0.14],[r,lintel(r),-0.14],[l,lintel(l),-0.14]], ashlar)
  rib(0, 0.74, 0)
  rib(w-0.74, w, 0)
  for (const [l, r] of [[0.74, 2.14], [13.12, w-0.74]]) {
    cap(l, r, 5.75)
    const x = (l + r) / 2
    for (const y of [7.41, 10.98]) {
      panel(f, x-0.43, y, x+0.43, y+0.55, -0.12, dark)
      for (let j = 0; j <= 5; j++) panel(f, x-0.44, y+j*0.104, x+0.44, y+j*0.104+0.036, -0.08, edge)
    }
  }
  let left = 2.14
  for (const [i,x] of centers.entries()) {
    const l = x - 0.54, r = x + 0.54
    if (left < axis && axis < l) {
      rib(left, axis, 0)
      rib(axis, l, 0)
    } else rib(left, l, i % 2 ? -0.105 : 0)
    left = r
    cap(l, r, 11.47)
    panel(f, l, 7.84, r, 9.51, -0.14, ashlar)
    for (const y of [8.39, 8.94]) panel(f, l, y, r, y+0.017, -0.13, bed)
    for (const [y,h,color] of [[5.75,7.84, i < 3 ? 0x677078 : 0x414f57], [9.51,11.47, i < 4 ? 0x8c9da6 : 0x657e89]]) {
      face([[l,y,-0.14],[r,y,-0.14],[r,y,-0.31],[l,y,-0.31]], edge)
      face([[l,h,-0.14],[r,h,-0.14],[r,h,-0.31],[l,h,-0.31]], shade)
      for (const a of [l,r]) face([[a,y,-0.14],[a,h,-0.14],[a,h,-0.31],[a,y,-0.31]], shade)
      panel(f, l, y, r, h, -0.31, dark)
      dividedLight(f, l+0.05, y+0.05, r-0.05, h-0.09, -0.29, color, {
        trim: dark, edges: false, bars: [{ rows: 2, z: -0.265, half: 0.033 }],
      })
    }
  }
  rib(left, 13.12, 0)
  box(0, 5.49, -0.31, w, 5.64, 0.18, bed)
  box(0, 5.64, -0.31, w, 5.75, 0.27, edge)
}

// Retain the existing street unit. Its frame can reach 4.26 m above grade.
// Only sweep the crown above it: each radius ends at the same cut height.
function portal(f, { axis: x, spring }) {
  const { box, face } = f
  const cut = 4.29
  box(x-2.35, -0.65, -0.31, x+2.35, 5.49, 0, ashlar)
  const profile = [
    [1.17,0.01], [1.17,0.2,shade], [1.22,0.15,bed], [1.28,0.15,ashlar], [1.31,0.24,edge],
    [1.48,0.24,ashlar], [1.52,0.13,shade], [1.61,0.11,bed], [1.84,0.2,ashlar],
    [1.89,0.27,edge], [1.94,0.12,shade], [2.19,0.12,ashlar], [2.23,0.18,edge],
    [2.28,0.11,bed], [2.35,0.1,edge], [2.35,0,shade],
  ]
  const point = ([r,z], t) => {
    const angle = Math.acos((cut-spring)/r) * t
    return [x+r*Math.sin(angle), spring+r*Math.cos(angle), z]
  }
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j-1], b = profile[j]
    for (let i = -12; i < 12; i++) {
      const l = i/12, r = (i+1)/12
      face([point(a,l),point(a,r),point(b,r),point(b,l)], b[2])
    }
    for (const t of [-1,1]) {
      const p = point(a,t), q = point(b,t)
      if (Math.abs(p[0]-q[0]) > 0.001) face([p,q,[q[0],cut,0],[p[0],cut,0]], shade)
    }
  }
  const key = z => [[x-0.14,4.29,z],[x+0.14,4.29,z],[x+0.3,5.45,z],[x-0.3,5.45,z]]
  const front = key(0.39), back = key(0.08)
  face(front, edge)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([front[i],front[j],back[j],back[i]], bed)
  }
  face([[x-0.08,4.32,0.4],[x+0.08,4.32,0.4],[x+0.19,5.33,0.4],[x-0.19,5.33,0.4]], ashlar)
  box(x-0.31, 5.36, 0.12, x+0.31, 5.46, 0.42, edge)

}

function screens(f, { axis }) {
  const { box, length: w } = f
  for (const [l,r] of [[0.48,axis-2.35],[axis+2.35,w-0.59]]) {
    box(l, -0.65, -0.32, r, 5.49, -0.22, dark)
    dividedLight(f, l+0.12, 2.53, r-0.12, 4.98, -0.19, 0x514e48, {
      trim: dark, edges: false, bars: [{ columns: 3, z: -0.15, half: 0.05 }],
    })
    panel(f, l+0.08, 0, r-0.08, 2.51, -0.06, slate)
    for (let i = 1; i < 40; i++) {
      const y = i*0.126
      panel(f, l+0.08, y, r-0.08, y+0.035, -0.03, iron)
    }
    box(l, 5.03, -0.26, r, 5.37, 0.42, iron)
    box(l, 5.28, 0.39, r, 5.37, 0.45, slate)
  }
  box(0, -0.65, -0.32, 0.48, 5.49, 0, bed)
  box(w-0.59, -0.65, -0.32, w, 5.49, 0, bed)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, fit)
  upper(f, fit)
  portal(f, fit)
  screens(f, fit)
}
