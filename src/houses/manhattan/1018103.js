import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0x975f4e, base = 0x754739, shadow = 0x533830
const stone = 0xd3bda5, shade = 0xa48b77, pale = 0xe1d2bb
const slate = 0x79828e, copper = 0x8ab1a3, verde = 0x4a7069
const sash = 0x29282a, glass = 0x32434b

// The facets flare from a suspended foot into two broad stone collars.
function oriel({ face }, x) {
  const plan = [[-1.31, 0], [-0.55, 1.08], [0.55, 1.08], [1.31, 0]]
  for (let i = 0; i < 3; i++) {
    const [a, b] = plan[i], [c, d] = plan[i + 1]
    const p = (t, h, s) => [x + (a + t * (c - a)) * s, h, (b + t * (d - b)) * s]
    function skin(y, h, s, top, color, l = 0, r = 1, kind = 0) {
      face([p(l,y,s), p(r,y,s), p(r,h,top), p(l,h,top)], color, kind, [0.75,1,0.89][i])
    }
    skin(7.78,8.34,0.03,1.12,shade)
    skin(8.34,8.47,1.12,1.12,stone)
    skin(8.47,9,1.12,1,shade)
    skin(9,13.28,1,1,brick)
    skin(9.46,12.85,1.015,1.015,stone,0.2,0.8)
    skin(9.72,12.57,1.03,1.03,sash,0.24,0.76)
    skin(9.79,12.5,1.045,1.045,glass,0.3,0.7,9.375)
    skin(13.28,13.61,1,1.12,shade)
    skin(13.61,13.87,1.12,1.12,stone)
    skin(13.87,14.04,1.12,1,shade)
    skin(14.04,14.18,1,1,pale)
    face([p(0,14.18,1), p(1,14.18,1), [x,14.55,0]], shade)
  }
}

function triple(f, x) {
  dividedLight(f,x-1.53,9.72,x+1.53,12.83,0.035,glass,{
    trim: stone, bars: [{ columns: 3, half: 0.082, z: 0.064 }],
  })
  panel(f,x-1.6,11.78,x+1.6,11.93,0.078,stone)
  for (const y of [9.55,12.83]) f.box(x-1.65,y,0,x+1.65,y+0.19,0.135,stone)
}

function slit(f, x) {
  panel(f,x-0.48,2.72,x+0.48,6.07,0.036,sash)
  panel(f,x-0.34,2.94,x+0.34,5.87,0.06,glass,9.375)
  f.box(x-0.56,2.72,0,x+0.56,3.04,0.135,stone)
  panel(f,x-0.54,5.74,x+0.54,6.44,0.27,shade)
}

function dormer(f, x, single = false) {
  dividedLight(f,x-1.36,20.21,x+1.36,21.99,0.1,glass,{
    trim: copper, bars: [{ columns: 2, half: 0.075, z: 0.18 }],
  })
  f.box(x-1.61,21.98,0,x+1.61,22.14,0.31,verde)
  f.face([[x-1.61,22.14,0.14],[x+1.61,22.14,0.14],[x,22.94,0.14]],verde)
  for (const dir of [-1,1]) {
    const a = x + dir * 1.64
    f.face([[a,22.09,0.29],[x,22.83,0.29],[x,23,0.29],[a,22.26,0.29]],copper)
  }
  for (const u of single ? [x] : [x-1.34,x+1.34]) {
    panel(f,u-0.82,23.16,u+0.82,25,0.078,copper)
    panel(f,u-0.63,23.34,u+0.63,25,0.098,glass,9.375)
    panel(f,u-0.63,23.82,u+0.63,23.9,0.123,sash)
    archHead(f,{ x: u, spring: 25, radius: 0.63, rise: 0.83, segments: 10 },s => {
      s.fan(0.098,glass,9.375)
      s.band(0,0.098,0.19,0.19,copper)
      s.band(0.19,0.19,0.19,0,verde)
    })
    panel(f,u-0.11,25.73,u+0.11,26.15,0.21,copper)
  }
}

function portal(f,x) {
  panel(f,x-4.38,0,x+4.38,6.54,0.33,brick)
  for (const dir of [-1,1]) {
    const u = x + dir * 4.12
    f.box(u-0.26,0,0,u+0.26,6,0.49,stone)
  }
  panel(f,x-3.76,0,x+3.76,3.65,0.37,sash)
  for (let j = -5; j <= 5; j++) panel(f,x+j*0.68-0.3,0,x+j*0.68+0.3,3.61,0.392,0x4c504d)
  archHead(f,{ x, spring: 3.65, radius: 3.76, rise: 1.21, segments: 18 },s => {
    s.fan(0.39,sash)
    s.band(0,0.39,0.21,0.48,shade)
  })
  archHead(f,{ x, spring: 6, radius: 3.86, rise: 1.6, segments: 22 },s => {
    s.band(0,0.47,0.31,0.53,shade)
    s.band(0.31,0.53,0.83,0.55,stone)
    s.band(0.83,0.55,0.83,0,shade)
  })
  f.box(x-0.39,4.58,0.43,x+0.39,7.98,0.59,pale)
}

function courses(f) {
  const w = f.length
  corniceBands(f,0,w,2.43,[[2.53,0,0.15,shade],[2.74,0,0.18,stone]])
  corniceBands(f,0,w,5.94,[[6.09,0,0.26,shade],[6.47,0,0.22,stone],[6.56,0,0.27,pale]])
  corniceBands(f,0,w,15.65,[[15.86,0,0.18,shade],[16.03,0,0.28,stone],[16.18,0,0.19,shade]])
  corniceBands(f,0,w,18.31,[[18.59,0,0.49,shadow],[18.89,0,0.54,brick],[19.08,0,0.57,shade],[20.2,0,0.32,brick]])
  const n = Math.round(w / 1.39)
  for (let i = 0; i < n; i++) {
    const x = w * (i+0.5) / n
    f.box(x-0.18,16.12,0,x+0.18,17.87,0.29,shade)
    f.box(x-0.31,17.74,0,x+0.31,18.35,0.43,stone)
    f.box(x-0.21,16.46,0.29,x+0.21,17.76,0.39,stone)
  }
  f.box(0,26.98,0,w,27.25,0.31,verde)
  for (const a of [0,w-0.42]) panel(f,a,20.2,a+0.42,27,0.04,copper)
}

export function draw(batch, { ring }) {
  const frame = i => rowFrame(batch,ring[i],ring[(i+1)%ring.length],-0.68)
  const roof = rowFrame(batch,ring[0],ring[5],-0.68)
  const unit = TILE / 4096, dx = ring[5][0] - ring[0][0], dz = ring[5][1] - ring[0][1]
  const outline = ring.map(([x,z]) => {
    x -= ring[0][0]
    z -= ring[0][1]
    const s = unit / Math.hypot(dx,dz)
    return [(x*dx+z*dz)*s,(z*dx-x*dz)*s]
  })
  roofCap(roof,outline,27.25,0x665e58)
  roof.box(12,27.24,-28.74,46.8,29.27,-11.8,0x74675d)
  for (const i of ring.keys()) {
    const f = frame(i)
    panel(f,0,-1.32,f.length,2.54,0,base)
    panel(f,0,2.54,f.length,20.1,0,brick)
    panel(f,0,20.1,f.length,27.25,0,slate)
    if (i !== 10 && f.length > 3) courses(f)
  }
  for (const i of [0,4]) {
    const f = frame(i), x = f.length / 2
    panel(f,x-1.38,8.32,x+1.38,14.36,0.055,stone)
    for (const a of [0.28,f.length-2.41]) {
      panel(f,a,6.57,a+2.13,15.64,0.03,brick,0,0.88)
      for (let j = 0; j < 18; j++) panel(f,a,6.71+j*0.5,a+2.13,6.77+j*0.5,0.055,shadow)
    }
    panel(f,x-0.51,2.74,x+0.51,5.94,0.03,stone)
    panel(f,x-0.09,3.2,x+0.09,5.55,0.05,sash)
    dormer(f,x)
  }
  const front = frame(2), center = front.length / 2
  for (let i = -2; i <= 2; i++) oriel(front,center+7.1*i)
  for (const i of [-1.5,-0.5,0.5,1.5]) {
    const x = center + i*7.1
    triple(front,x)
    dormer(front,x)
  }
  for (const d of [-1,1]) {
    for (const off of [5.8,9.1,12.4,15.7]) slit(front,center+d*off)
    dormer(front,center+d*16.49,true)
  }
  panel(front,center-4.1,14.45,center+4.1,15.29,0.07,stone)
  portal(front,center)

  // The map breaks the E 25th return into two nearly aligned walls.
  const west = frame(11), east = frame(12)
  for (const x of [2.88,12.36]) {
    triple(west,x)
    dormer(west,x,x < 4)
  }
  for (const x of [3.37,10.06]) {
    triple(east,x)
    dormer(east,x,x > 8)
  }
  for (const x of [2.26,4.06,10.38,13.66]) slit(west,x)
  for (const x of [2.28,5.52,9.36,10.72]) slit(east,x)
  oriel(east,0.04)
}
