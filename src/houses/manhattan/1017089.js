import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0xa47d69, clay = 0xbd9379, recess = 0x6e493f, stone = 0xaaa39e
const metal = 0x302e31, glass = 0x465459, reveal = 0x49332d

function crest(f, x, y) {
  for (const side of [-1, 1]) {
    const dx = side * 0.78
    f.face([[x, y, .25], [x + dx, y, .25], [x, y + .44, .25]], clay)
  }
  for (const [r, d, color] of [[.31, .27, recess], [.19, .30, clay]]) {
    const at = i => [x + r * Math.cos(i * Math.PI / 5), y + .32 + r * Math.sin(i * Math.PI / 5), d]
    for (let i = 0; i < 10; i++) f.face([[x, y + .32, d], at(i), at(i+1)], color)
  }
}

function elevation(f, avenue) {
  const w = f.length, n = avenue ? 5 : 18, step = w / n
  // Nine large bays on 34th. On Madison the narrow central opening takes one axis.
  f.box(0, 0, -.01, w, 13.8, .16, stone)
  f.box(0, 13.68, .14, w, 13.93, .34, stone)
  for (let i = 0; i < n;) {
    const portal = i === 2
    const span = avenue && portal ? 1 : 2
    const l = step * i + .36, r = step * (i + span) - .36
    f.box(l, .05, .16, r, 12.73, .19, metal)
    if (portal) {
      panel(f, l+.2, .14, r-.2, 9.1, .21, 0x231f23)
      for (const x of [l+.22, (l+r)/2, r-.22]) f.box(x-.05, .12, .2, x+.05, 9.1, .28, 0x866a49)
    }
    for (const [y,h] of [[.44,4.35],[4.67,8.7],[9.31,12.52]]) {
      if (portal && y < 9) continue
      panel(f, l+.07, y, r-.07, h, .215, glass, 9.375)
      for (const x of [l+.74,r-.74]) f.box(x-.048,y,.21,x+.048,h,.31,metal)
    }
    for (const x of [l,r]) f.box(x-.064,.1,.16,x+.064,12.82,.37,metal)
    for (const y of [.32,8.87,12.59]) f.box(l,y,.19,r,y+.14,.32,metal)
    i += span
  }
  for (let i = 0; i < n; i++) {
    const x = step * (i + .5), a = step * .3
    f.box(i * step + .02, 14, 0, i * step + .27, 61.2, .21, clay)
    // Horizontal chequers interrupt the vertical strips at the first crest band.
    for (let j = 0; j < 9; j++) {
      const h = 14.46 + j * .285
      panel(f, x - a - .36, h, x - a - .12, h + .105, .24, recess)
      panel(f, x + a + .12, h, x + a + .36, h + .105, .24, recess)
    }
    for (let k = 0; k < 13; k++) {
      const y = 14.42 + 3.6 * k
      panel(f,x-a-.11,y-.11,x+a+.11,y+2.42,.106,recess)
      dividedLight(f, x-a, y, x+a, y+2.29, .122, glass, {
        trim: reveal, bars: [{rows:2,z:.14,half:.045},{columns:1,z:.15,half:.05}]
      })
      panel(f,x-a-.15,y-.17,x+a+.15,y-.04,.235,clay)
      if (k === 0 || k === 11) {
        f.box(x-a-.1,y+2.33,.12,x+a+.1,y+2.48,.29,recess)
        crest(f, x, y + 2.48)
        for (const s of [-1, 1]) {
          panel(f, x + s*.49 - .085, y+2.48, x + s*.49 + .085, y+2.65, .27, recess)
        }
      }
    }
  }
  f.box(0,60.88,0,w,61.3,.44,clay)
  f.box(0,61.3,0,w,61.49,.52,recess)
}

export function draw(m, {ring}) {
  const frame = i => rowFrame(m,ring[i],ring[(i+1)%ring.length],-.68)
  const f = frame(0), [ox,oz] = ring[0], dx = ring[1][0]-ox, dz = ring[1][1]-oz
  const scale = f.length / (dx*dx+dz*dz)
  const plan = ring.map(([x,z]) => [((x-ox)*dx+(z-oz)*dz)*scale, ((z-oz)*dx-(x-ox)*dz)*scale])
  roofCap(f,plan,73.55,0x837b74)
  for(let i=0;i<ring.length;i++) {
    const wall = frame(i)
    // The generated seam copy shares much of the east wing. Keep a distinct facing plane.
    wall.box(0, -1.32, -.04, wall.length, 73.55, i < 2 ? .075 : .015, brick)
    if(i < 2) elevation(wall,i===1)
  }
}
