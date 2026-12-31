import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { rectReveal } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { frontPlan } from '../../kit/plan.js'

const brick = 0xcbbeb0, mortar = 0xb2a597, cap = 0xe1d7bf, concrete = 0xb0a99a
const iron = 0x343332, dark = 0x34383b, glass = 0x7592ab, tile = 0x61544a
const north = [
  [5.4, 19.49, 6.26, 20.29], [12.51, 19.5, 13.5, 20.56], [18, 19.81, 18.85, 20.78],
  [4.77, 22.12, 5.64, 23.11], [7.7, 22.15, 8.45, 23.19],
  [9.59, 24.12, 10.51, 25.03], [3.45, 25.05, 7.53, 25.8],
]
const west = [
  [0.57, 17.28, 4.52, 18.48], [2.02, 19.73, 4.56, 20.86],
  [0.4, 21.92, 2.11, 23.1], [3.62, 21.72, 4.41, 23.04],
]

// Full void between the abutment and pier, including a curved soffit.
function bridge(f) {
  const { face, box } = f
  const depth = -4.9
  box(0, -1.5, depth, 6.05, 15.45, 0, concrete)
  box(12.86, -1.5, depth, 17.28, 15.45, 0, concrete)
  let prev = [6.05, 9.72]
  for (let i = 1; i <= 32; i++) {
    const a = i * Math.PI / 32
    const next = [9.455 - 3.405 * Math.cos(a), 9.72 + 3.37 * Math.sin(a) ** 0.65]
    for (const z of [0, depth]) {
      face([[...prev,z], [...next,z], [next[0],15.45,z], [prev[0],15.45,z]], concrete)
    }
    face([[...prev,0], [...next,0], [...next,depth], [...prev,depth]], 0x817969, 0, 0.65)
    prev = next
  }
  box(0, 15.45, depth, f.length, 16.47, 0, 0xcfc6ab)
  for (let j = 0; j < 5; j++) {
    const z = -0.14 - j * 1.095
    let a = [17.28, 11.45]
    for (let i = 1; i <= 12; i++) {
      const t = i / 12
      const b = [17.28 + 2.57 * t * t, 11.45 + 3.68 * (2 * t - t * t)]
      for (const d of [z,z - 0.29])
        face([[...a,d], [...b,d], [b[0],15.45,d], [a[0],15.45,d]], cap)
      face([[...a,z], [...b,z], [...b,z - 0.29], [...a,z - 0.29]], concrete, 0, 0.63)
      a = b
    }
    box(19.85, 15.13, z - 0.29, f.length, 15.45, z, cap)
  }
}

// The return beyond the right-hand jamb has a much taller guard than
// the three window baskets. Its far end disappears behind the wall.
function sideBalcony(f) {
  const { box } = f
  const left = 17.65, right = 19.98, outer = -6.75, wall = -4.88
  box(left,19.17,outer,right,19.37,wall,0xb7b9ae)
  box(left,19.08,outer,right,19.17,outer+0.12,iron)
  for (const x of [left,18.8,right-0.09]) box(x,19.08,outer+0.12,x+0.09,19.17,wall,iron)
  const steel = 0x909896
  for (const y of [19.46,20.51]) {
    box(left,y,outer,right,y+0.06,outer+0.06,steel)
    for (const x of [left,right-0.06]) box(x,y,outer+0.06,x+0.06,y+0.06,wall,steel)
  }
  bars(f,{ x:left+0.03, span:right-left-0.06, count:13, divisions:12 },i =>
    i % 6 ? [[0.016,19.52,20.51,outer+0.014,outer+0.046,iron]]
      : [[0.027,19.37,20.51,outer+0.003,outer+0.057,steel]])
  for (const x of [left+0.03,right-0.03]) {
    for (let i = 1; i < 10; i++) {
      const z = outer+0.03+i*0.18
      box(x-0.016,19.52,z-0.016,x+0.016,20.51,z+0.016,iron)
    }
  }
}

// Low, open metal baskets; the narrow side lights have a meeting rail,
// but it doesn't cross the broad central pane.
function basket(f,a,y,e,h,dividers) {
  const { box } = f
  const rail = y + (h-y)*(dividers.length === 1 ? 0.4 : 0.5)
  box(a,rail-0.023,-0.13,dividers[0] ?? e,rail+0.023,-0.077,dark)
  if (dividers.length === 2) box(dividers[1],rail-0.023,-0.13,e,rail+0.023,-0.077,dark)
  const l = a-0.32, r = e-0.05, bays = dividers.length+1
  const metal = 0x87918e
  box(l,y-0.4,0,r,y-0.34,0.32,iron)
  box(l,y+0.04,0.28,r,y+0.08,0.32,metal)
  for (const x of [l,r-0.04]) box(x,y+0.04,0,x+0.04,y+0.08,0.28,metal)
  bars(f,{ x:l+0.02, span:r-l-0.04, count:bays+1, divisions:bays },[
    [0.019,y-0.34,y+0.04,0.28,0.32,metal],
    [0.019,y-0.44,y-0.4,0,0.32,iron],
  ])
}

function wall(f, l, r, top, openings, river = false) {
  const { box } = f
  const heights = [...new Set([16.47, top, ...openings.flatMap(([,b,,h]) => [b,h])])].sort((a,b) => a-b)
  for (let i = 1; i < heights.length; i++) {
    const y = heights[i-1], h = heights[i]
    const ends = [l, r, ...openings.filter(([,b,,t]) => b <= y && t >= h).flatMap(([a,,e]) => [a,e])].sort((a,b) => a-b)
    for (let j = 0; j < ends.length; j += 2) {
      const a = ends[j], e = ends[j+1]
      panel(f,a,y,e,h,0,brick)
      for (let n = Math.ceil((y + 0.008) / 0.086); n * 0.086 < h; n++) {
        const b = n * 0.086
        panel(f,a,b-0.008,e,b,0.008,n%4 ? 0xc2b5a8 : mortar)
      }
    }
  }
  for (const [a,y,e,h] of openings) {
    rectReveal(f,a,y,e,h,{ to:-0.16, color:mortar, light:[0.85,0.61,0.44,0.67] })
    panel(f,a,y,e,h,-0.16,dark)
    panel(f,a+0.058,y+0.052,e-0.058,h-0.072,-0.132,river ? glass : 0x43576a,9.375)
    const splits = river ? (e-a > 3 ? [0.12,0.25,0.71,0.85] : e-a > 2 ? [0.18,0.76] : e-a > 1 ? [0.28] : []) : [0.5]
    const dividers = splits.map(t => a + (e-a)*t)
    for (const x of dividers) box(x-0.024,y,-0.15,x+0.024,h,-0.075,iron)
    if (!river) for (const t of [0.33,0.67]) panel(f,a,y+t*(h-y),e,y+t*(h-y)+0.025,-0.099,iron)
    box(a-0.049,y-0.069,-0.15,e+0.049,y,0.064,cap)
    if (river && y > 19) basket(f,a,y,e,h,dividers)
  }
}

function parapet(f, a, b, n) {
  f.box(a,23.56,-0.29,b,24.22,0,brick)
  f.box(a,24.58,-0.29,b,24.65,0.034,cap)
  const pitch = (b-a)/(n+1)
  let last = a
  for (let i = 1; i <= n; i++) {
    f.box(last,24.22,-0.29,a+i*pitch-0.12,24.58,0,brick)
    last = a+i*pitch+0.12
  }
  f.box(last,24.22,-0.29,b,24.58,0,brick)
}

export function draw(batch, { ring }) {
  // The viewer has no cliff here. Set the foot of the pier at walk grade.
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const end = rowFrame(batch, ring[1], ring[2], -0.68)
  const { face, box, length: w } = f
  bridge(f)
  sideBalcony(f)
  box(0,16.32,-0.04,w,16.47,0.052,0x9c9587)
  wall(f,0,3.35,23.6,[])
  wall(f,3.35,12.44,25.82,north.filter(([x]) => x < 12))
  wall(f,12.44,w,23.6,north.filter(([x]) => x > 12))
  wall(end,0,end.length,23.6,west,true)
  parapet(end,0,end.length,6)
  parapet(f,12.44,w,11)
  parapet(f,0,3.35,5)
  for (const y of [16.48,18.69,21.3,23.37,23.74]) end.box(0,y,-0.06,end.length,y+0.084,0.08,cap)
  // Follow the short splayed returns of the mapped bay, not a rectangular infill.
  const plan = frontPlan(ring)
  const at = ([x,z],y) => [x,y,z]
  for (let i = 2; i < plan.length; i++) {
    const a = plan[i], b = plan[(i+1)%plan.length]
    face([at(a,16.47),at(b,16.47),at(b,23.6),at(a,23.6)],brick,0,0.84)
    face([at(a,23.6),at(b,23.6),at(b,24.59),at(a,24.59)],mortar)
  }
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i+=3) {
    const tri = ids.slice(i,i+3).map(j => plan[j])
    face(tri.map(p => at(p,23.6)),tile,5)
    face(tri.map(p => at(p,16.46)),concrete,0,0.6)
  }
  // Laser slopes intersect west of the plan centre.
  const ridge = [8.21,27.59]
  for (const [x,y] of [[3.35,25.95],[12.44,26.12]]) {
    const eave = [x,y]
    face([[...eave,0],[...ridge,0],[ridge[0],25.82,0],[x,25.82,0]],mortar)
    face([[...eave,-5.2],[...ridge,-5.2],[ridge[0],23.6,-5.2],[x,23.6,-5.2]],brick)
    face([[...eave,0],[...eave,-5.2],[x,23.6,-5.2],[x,23.6,0]],brick)
    face([[...eave,0.26],[...ridge,0.26],[...ridge,-5.36],[...eave,-5.36]],tile,5)
    face([[...eave,0.26],[...ridge,0.26],[ridge[0],27.44,0.26],[x,y-0.15,0.26]],iron)
    for (let i = 0; i < 4; i++) {
      const t = i/4, p = x + (ridge[0]-x)*t
      box(p,25.78,0,p+0.071,y+(27.59-y)*t,0.085,dark)
    }
  }
  box(8.15,25.78,0,8.26,27.49,0.085,dark)
}
