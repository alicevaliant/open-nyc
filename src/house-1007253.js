import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { panel } from './kit/panel.js'
import { corniceBands } from './kit/cornice.js'
import { dividedLight } from './kit/windows.js'
import { archHead } from './kit/arches.js'
import { roofCap } from './kit/roofs.js'

const wall = 0xc7b8a0, trim = 0xe1d4ba, ash = 0x93806b, umber = 0x605345
const brick = 0x825045, glass = 0x415565, frame = 0x2f3032, slate = 0x42434a

function shell(f, ring, blocks) {
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
  const scale = TILE / 4096 / Math.hypot(u, v)
  const plan = ring.map(([x, z]) => [((x-a[0])*u + (z-a[1])*v)*scale, ((z-a[1])*u - (x-a[0])*v)*scale])
  // Carry the valley at the notch to the long party wall.
  const end = plan[8], corner = plan[2]
  const split = [f.length + (corner[0]-f.length)*end[1]/corner[1],end[1]]
  const roof = (x,z) => 50.62 + .03*Math.max(z,end[1]) + .024*Math.max(0,end[1]-z)
  const front = roofCap(f,[plan[0],plan[1],split,plan[7],end],roof,0x797775)
  const rear = roofCap(f,[split,...plan.slice(2,8)],roof,0x797775)
  const top = [...front.slice(0,2),...rear,front[4]]
  for (let i = 1; i < top.length; i++) {
    const p = top[i], q = top[(i+1)%top.length]
    f.face([[p[0], -1, p[2]], [q[0], -1, q[2]], q, p], brick)
  }
  for (const [l, r, near, far, h] of blocks) f.box(l, 49.4, -far, r, h, -near, 0x857773)
}

// Masonry returns behind the stone plane. The single arched light shares
// the same deep reveal as the rectangular paired windows beneath it.
function opening(f, x, radius, low, sill, head, high, columns, rise = 0) {
  const l = x - radius, r = x + radius, spring = head-rise, z = -.28
  panel(f, l, low, r, sill, 0, wall)
  for (const a of [l,r]) f.face([[a,sill,0],[a,spring,0],[a,spring,z],[a,sill,z]], ash)
  f.face([[l,sill,0],[r,sill,0],[r,sill,z],[l,sill,z]], trim)
  dividedLight(f, l, sill, r, spring, z, glass, { trim: frame, bars: [
    {columns, z: -.23, half: .055}, {rows: columns === 5 ? 1 : 2, z: -.21, half: .043},
  ] })
  if (rise) {
    archHead(f, {x, spring, radius, rise, segments: 20}, s => {
      s.fan(z, glass, 9.375)
      s.band(0,z,0,0,umber)
      s.band(-.09,-.2,0,-.2,frame)
      s.band(0,.05,.2,.05,trim)
      s.spandrel(high, wall)
    })
    f.box(x-.055, spring-.05, -.25, x+.055, head, -.17, frame)
  } else {
    panel(f,l,head,r,high,0,wall)
    f.face([[l,head,0],[r,head,0],[r,head,z],[l,head,z]], umber)
  }
  f.box(l-.12,sill-.13,-.04,r+.12,sill,.15,trim)
}

function pediment({face, box}, x, y, half, rise, depth, color) {
  box(x-half,y-.14,0,x+half,y,depth,color)
  const a = [x-half,y,depth], b = [x,y+rise,depth], c = [x+half,y,depth]
  face([a,c,b], color)
  for (const p of [a,c]) {
    face([p,b,[x,y+rise,0],[p[0],y,0]], color)
    face([p,b,[x,y+rise+.1,depth],[p[0],y+.1,depth]], ash)
  }
}

export function draw(batch, {ring, fit}) {
  const f = rowFrame(batch, ring[0], ring[1], -.68)
  const {length:w, box} = f
  shell(f, ring, fit.blocks)
  const belt = (y, depth) => corniceBands(f,0,w,y,[
    [y+.11,-.01,.16,ash], [y+.28,-.01,depth*.75,wall], [y+.41,-.01,depth,trim],
  ])
  panel(f,0,-1,w,0,0,ash)
  panel(f,0,0,.91,6.25,0,wall)
  panel(f,w-.88,0,w,6.25,0,wall)
  // Preserve the street slot over a plain backing below the transom.
  panel(f,.91,0,w-.88,4.4,0,frame)
  opening(f,w/2+.015,w/2-.895,4.4,4.55,5.67,6.25,5)
  belt(5.84,.23)
  for (const [i, [sill,head]] of fit.floors.entries()) {
    const low = i ? fit.floors[i-1][1]+.43 : 6.25
    const high = i === 10 ? 50.62 : head+.43
    let last = 0
    for (const [bay,x] of fit.axes.entries()) {
      const mid = bay === 1
      const r = i === 10 ? .57 : mid ? (i === 9 ? .93 : 1.46) : i < 2 ? .68 : .61
      panel(f,last,low,x-r,high,0,wall)
      last = x+r
      opening(f,x,r,low,sill,head,high,mid && i < 10 ? 2 : 1,i === 8 && mid ? 1.26 : 0)
      if (i < 7) {
        box(x-r-.13,head,-.02,x+r+.13,head+.17,.11,ash)
        box(x-.2,head-.05,0,x+.2,head+.37,.2,trim)
      }
      if (i === 7 && !mid) pediment(f,x,38.85,1.07,.35,.33,trim)
      if (i === 10) {
        for (const sign of [-1,1]) {
          const c = x+sign*.69
          box(c-.12,sill,0,c+.12,49.28,.36,slate)
        }
        pediment(f,x,49.45,1.12,.95,.67,frame)
      }
    }
    panel(f,last,low,w,high,0,wall)
  }
  // Deep block joints at the base; tall piers tie five stacked pairs.
  for (const [a,b] of [[0,.97],[2.39,3.25],[6.39,7.22],[8.63,w]]) {
    for (let y=6.28; y<15; y+=.72) box(a,y,-.01,b,y+.68,.09,wall)
    box(a+.06,16.31,-.02,b-.06,35.3,.07,wall)
    box(a+.14,36.23,-.02,b-.14,42.38,.17,trim)
    for (const y of [15,19.58,23.8,27.86,31.66,35.25,42.35]) {
      box(a+.13,y-.18,0,b-.13,y+.12,.215,ash)
      box(a,y+.12,0,b,y+.22,.27,trim)
    }
  }
  for (const y of [11.23,15.32,35.75,45.68]) belt(y,.42)
  for (const y of [19.91,24.08,28.05,31.97,38.9]) {
    box(3.17,y,-.02,6.57,y+.18,.22,ash)
    box(3.1,y+.18,-.02,6.64,y+.25,.28,trim)
  }
  for (let j=0; j<18; j++) {
    const x = (j+.5)*w/18
    box(x-.13,42.17,0,x+.13,42.64,.39,wall)
    box(x-.16,15.76,0,x+.16,16.08,.14,trim)
  }
  belt(42.58,.67)
}
