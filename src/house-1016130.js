import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { panel } from './kit/panel.js'
import { archHead } from './kit/arches.js'
import { dividedLight } from './kit/windows.js'
import { corniceBands } from './kit/cornice.js'
import { roofCap } from './kit/roofs.js'

const brick = 0xa05a50, red = 0x81453c, clay = 0xc57c65
const stone = 0xcac2ac, cream = 0xede4cd, shade = 0x8b8076
const sash = 0x322f32, iron = 0x37373e, glass = 0x799099

function shell(f, ring) {
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
  const unit = TILE / 4096 / Math.hypot(u, v)
  const plan = ring.map(([x, z]) => [((x-a[0])*u+(z-a[1])*v)*unit, ((z-a[1])*u-(x-a[0])*v)*unit])
  const floor = ([x, , z]) => [x, -1.32, z]
  const wall = (p, q) => f.face([floor(p), floor(q), q, p], brick)
  let l = [0, 27.35, 0], r = [f.length, 27.35, 0]
  wall(l, r)
  // Steep street slope; short shelf before the higher, shallow main plane.
  for (const [d, y] of [[1.65, 33.96], [3.5, 33.96], [4.5, 34.994]]) {
    const side = i => [plan[i][0] - d * (plan[i === 0 ? 10 : 2][0] - plan[i][0]) / plan[i === 0 ? 10 : 2][1], y, -d]
    const p = side(0), q = side(1)
    f.face([l, r, q, p], 0x696c67, 5)
    wall(l, p)
    wall(r, q)
    l = p
    r = q
  }
  const rim = roofCap(f, [[l[0], l[2]], [r[0], r[2]], ...plan.slice(2)], (_, z) => 35.28 + 0.06355*z, 0x736e68)
  for (let i = 1; i < rim.length; i++) wall(rim[i], rim[(i+1) % rim.length])
}

function lights(f, l, y, r, h, z, columns, rows, color = glass) {
  dividedLight(f, l, y, r, h, z, color, { trim: sash, bars: [
    { columns, half: 0.052, z: z+0.02 }, { rows, half: 0.05, z: z+0.026 },
  ] })
}

function pediment({face}, x, y, r, rise, z, color, lip) {
  const a = [x-r, y, z], b = [x, y+rise, z], c = [x+r, y, z]
  const up = ([u, v]) => [u, v+0.11, z+0.08]
  face([a, b, c], color)
  for (const [p,q] of [[a,b],[b,c]]) face([p,q,up(q),up(p)], lip)
}

function portal(f) {
  // Only architectural openings and piers; leave applied storefronts separate.
  panel(f, 0, -0.3, f.length, 7.2, 0.015, stone)
  for (const [l,r,n] of [[3.98,14.35,5],[15.22,21.3,3]]) {
    panel(f, l, 0, r, 4.55, 0.035, 0x3c4847, 9.375)
    for (let i = 1; i < n; i++) {
      const x = l + i * (r - l) / n
      panel(f, x-.05, 0, x+.05, 4.55, .045, sash)
    }
    panel(f, l, 4.54, r, 6.93, 0.07, 0x343b3a)
  }
  for (const x of [0.34,3.63,14.78,21.48]) {
    f.box(x-.37, 0, 0, x+.37, 6.96, .21, stone)
    for (const y of [0, 4.39, 5.64]) f.box(x-.42, y, .18, x+.42, y+.16, .3, cream)
    for (let i=0; i<6; i++) {
      const y = .84 + i*.54
      panel(f,x-.23,y,x+.23,y+.42,.23,shade)
      panel(f,x-.15,y+.06,x+.15,y+.36,.25,stone)
    }
  }
  f.box(7.03,4.4,0,7.77,6.96,.21,stone)
  const x = 1.98
  panel(f,.73,0,3.23,3.25,.08,0x3f2c27)
  for (const l of [.84,2.05]) {
    panel(f,l,.68,l+1.07,2.96,.105,0x263030,9.375)
    f.box(l+.04,.18,.09,l+1.03,.48,.14,red)
  }
  archHead(f, { x, spring: 3.25, radius: 1.25, segments: 24 }, ({fan,band}) => {
    fan(.09, iron)
    band(0,.09,0,.26,shade)
    band(0,.26,.13,.3,cream)
    band(.13,.3,.28,.26,stone)
  })
  f.box(.15,4.72,0,3.82,4.87,.34,cream)
  f.box(.36,4.9,.04,3.6,5.74,.26,shade)
  for(let i=0;i<6;i++) f.box(.48+i*.51,5.02,.22,.84+i*.51,5.64,.3,stone)
  f.box(.12,5.74,0,3.87,5.9,.42,cream)
  pediment(f,x,5.9,1.86,.67,.32,shade,cream)
  pediment(f,x,5.94,1.33,.43,.39,stone,shade)
}

function opening(f, x, y, h, arched) {
  const l=x-1.02, r=x+1.02
  panel(f,l-.08,y-.04,r+.08,h+.04,.052,sash)
  lights(f,l,y,r,h-.82,.085,2,2)
  lights(f,l,h-.82,r,h,.09,y===13.1 && x===2.35 ? 8 : 2,1)
  f.box(l-.14,y-.11,0,r+.14,y,.22,stone)
  if (arched) {
    archHead(f, { x, spring:h, radius:1.08, rise:.21, segments:12 }, ({fan,band})=>{
      fan(.08,sash)
      band(0,.105,.44,.14,red)
      band(.44,.14,.49,.17,clay)
    })
    f.face([[x-.14,h+.24,.18],[x+.14,h+.24,.18],[x+.23,h+.71,.18],[x-.23,h+.71,.18]],stone)
  } else f.box(l-.13,h+.05,0,r+.13,h+.22,.24,stone)
}

function masonry(f) {
  corniceBands(f,0,f.length,6.94,[[7.08,0,.28,shade],[7.25,0,.41,cream],[8.06,0,.025,stone]])
  for (const y of [11.48,12.85,17.56,21.92]) {
    f.box(0,y,0,f.length,y+.12,.095,y<12 ? stone : clay)
    f.box(0,y+.12,0,f.length,y+.18,.14,y<12 ? cream : red)
  }
  for (const x of [.48,7.35,14.47,21.21]) {
    f.box(x-.46,8,.03,x+.46,25.72,.175,brick)
    for (const y of [12.12,17.56,25.06]) {
      f.box(x-.5,y,.13,x+.5,y+.76,.26,y>24 ? stone : clay)
      panel(f,x-.27,y+.12,x+.27,y+.64,.275,red)
      panel(f,x-.17,y+.21,x+.17,y+.56,.29,y>24 ? cream : clay)
    }
    for(const d of [-.29,0,.29]) f.box(x+d-.064,18.49,.14,x+d+.064,25,.24,clay)
  }
  for (const x of [2.35,5.25,9.3,12.55,16.4,19.38]) opening(f,x,7.52,11.34,false)
  for (const x of [2.35,5.25,16.4,19.38]) {
    opening(f,x,13.1,16.18,true)
    opening(f,x,17.87,20.54,true)
    opening(f,x,22.15,24.75,false)
  }
  for(const x of [8.98,10.9,12.82]) lights(f,x-.68,22.19,x+.68,24.92,.085,2,2)
  f.box(10.41,8.03,.015,11.42,11.29,.23,clay)
  for(let i=0;i<4;i++) f.box(10.57,8.2+i*.71,.22,11.26,8.74+i*.71,.29,red)
  corniceBands(f,0,f.length,25.62,[[25.94,0,.19,shade],[26.99,0,.24,0x695448],[27.14,0,.39,iron],[27.35,0,.56,shade]])
  for(let x=.27;x<21.6;x+=.45) f.box(x-.085,26.84,.23,x+.085,27.05,.39,stone)
}

function oriel(f) {
  // Flat centre light between rounded returns; carry the curve into the apron.
  const cx=10.9
  const path = []
  for (const s of [-1,1]) for(let i=0;i<=8;i++) {
    const t=(s<0 ? 8-i : i)*Math.PI/16
    path.push([s*(1.28+1.65*Math.sin(t)), 1.46*Math.cos(t)])
  }
  const point = (i,y,k) => [cx+k*path[i][0],y,k*path[i][1]]
  function skin(y,h,k,q,color,kind=0) {
    for(let i=1;i<path.length;i++) f.face([
      point(i-1,y,k),point(i,y,k),point(i,h,q),point(i-1,h,q),
    ],color,kind)
  }
  for (let i=1; i<path.length; i++) {
    f.face([point(i-1,11.52,.18),point(i,11.52,.18),[cx,11.52,0]], shade)
  }
  skin(11.52,12.04,.18,.89,stone)
  skin(12.04,12.5,.89,1.04,cream)
  for(const [y,h] of [[12.5,17.12],[17.12,21.72]]) {
    skin(y,y+.72,1.04,1.04,iron)
    skin(y+.72,y+.88,1.04,.96,sash)
    skin(y+.88,h-.28,.96,.96,glass,9.375)
    skin(h-.28,h-.12,.96,1.02,cream)
    skin(h-.12,h,1.02,1.07,stone)
    for(const a of [y+.88,y+1.98,h-1.17,h-.35]) skin(a,a+.088,.98,.98,sash)
    for(const i of [2,6,8,9,11,15]) {
      const [x,,z]=point(i,y,.98), w=i===8||i===9 ? .21 : .085
      f.box(x-w,y+.78,z-.16,x+w,h-.23,z+.16,w>.1 ? stone : sash)
      if(w>.1) f.box(x-.27,h-.52,z-.2,x+.27,h-.18,z+.24,cream)
    }
    f.box(cx-.065,y+.86,1.35,cx+.065,h-1.08,1.46,sash)
  }
  skin(21.72,22.38,1.07,1.02,iron)
  skin(22.38,22.52,1.02,1.04,sash)
  for(let i=1;i<path.length;i++) f.face([point(i-1,22.52,1.04),point(i,22.52,1.04),[cx,22.52,0]],iron)
  pediment(f,cx,22.48,2.66,.63,1.47,iron,sash)
  archHead(f,{x:cx,spring:20.57,radius:.59,rise:.48,segments:12},({band})=>band(0,1.43,.079,1.45,sash))
}

function dormers(f) {
  for(const x of [4.04,10.9,17.86]) {
    const center=x===10.9, h=center?31.75:31.13, half=center?2.24:2.08
    f.box(x-half,27.25,-1.07,x+half,h,-.04,stone)
    if(center) for(const d of [-.89,.89]) lights(f,x+d-.54,27.35,x+d+.54,29.79,.02,1,2)
    else for(const d of [-1.28,0,1.28]) lights(f,x+d-(d ? .35 : .55),27.35,x+d+(d ? .35 : .55),29.19,.02,1,2)
    f.box(x-half,h-1.14,-.06,x+half,h-.71,.08,clay)
    f.box(x-half-.12,h-.71,-1.07,x+half+.12,h-.53,.24,cream)
    f.box(x-half+.12,h-.14,-1.07,x+half-.12,h,.17,shade)
  }
}

export function draw(batch, {ring}) {
  const f = rowFrame(batch, ring[0], ring[1], -.68)
  shell(f,ring)
  portal(f)
  masonry(f)
  oriel(f)
  dormers(f)
}
