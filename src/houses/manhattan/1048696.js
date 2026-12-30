import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'

const buff = 0xd1ac79, belt = 0xad785a, relief = 0x80513f, iron = 0x402d2b
const glass = 0x536066, copper = 0x90b9a2, rib = 0x4e786a, wood = 0x633832

// A pointed head with splayed reveals. The two larger heads carry tracery.
function light(f, x, z, y, spring, r, rise, major = false) {
  const { face, box } = f
  const portal = y === 0
  panel(f, x-r, y, x+r, spring, z, portal ? wood : glass, portal ? 0 : 9.375)
  const trim = major ? 0.22 : 0.085
  const at = (t, w, d) => [x+(r+w)*t, spring+(rise+w)*Math.sqrt(1-Math.abs(t)**1.5), z+d]
  for (let i = -8; i < 8; i++) {
    const a = (w, d) => at(i/8, w, d), b = (w, d) => at((i+1)/8, w, d)
    face([a(0, 0), b(0, 0), [x, spring, z]], glass, 9.375)
    face([a(0, 0), b(0, 0), b(trim, trim), a(trim, trim)], iron)
    face([a(trim, trim), b(trim, trim), b(trim*2, 0), a(trim*2, 0)], major ? relief : belt)
  }
  for (const s of [-1, 1]) {
    const l = x+s*r, end = l+s*trim
    face([[l, y, z], [l, spring, z], [end, spring, z+trim], [end, y, z+trim]], iron)
    box(Math.min(end, end+s*trim), y, z-.05, Math.max(end, end+s*trim), spring, z+trim, major ? relief : belt)
  }
  const h = spring+rise
  face([[x-.19, h+.33, z+.075], [x+.19, h+.33, z+.075], [x, h+.03, z+.075]], relief)
  box(x-r-.07, y-.085, z-.045, x+r+.07, y, z+.13, belt)
  const bar = major || portal ? spring : y+(spring-y)*.64
  panel(f, x-r, bar-.055, x+r, bar+.055, z+.032, iron)
  if (major || portal) panel(f, x-.052, y, x+.052, spring, z+.045, iron)
  if (major) {
    const radius = r*.42
    for (const sign of [-1, 1]) {
      archHead(f, {x, spring:spring+rise*.46, radius, rise:sign*radius, segments:12}, ({band}) => {
        band(0, z+.06, .082, z+.06, wood)
      })
      archHead(f, {x:x+sign*r*.43, spring, radius:r*.4, rise:rise*.27, segments:10}, ({band}) => {
        band(0, z+.07, .072, z+.07, wood)
      })
    }
    if (!portal) panel(f, x-r, y+.92, x+r, y+1, z+.078, wood)
    else for (const s of [-1, 1]) {
      const l = x+s*r*.5
      panel(f, l-.028, 0, l+.028, spring, z+.045, iron)
      box(l-.12, 1.02, z+.04, l+.12, 1.16, z+.14, belt)
    }
  }
}

function cross({box}, x, y, z, s) {
  box(x-.06, y-.12, z-.06, x+.06, y+s, z+.06, iron)
  box(x-s*.29, y+s*.62, z-.065, x+s*.29, y+s*.62+.11, z+.065, iron)
}

// Polygonal skirts, an open lantern and the long octagonal needle.
function spires(f) {
  const {face, box} = f
  function taper(x, z, y, r, h, w, n) {
    function point(i, r, y) {
      const t = (2*i-1)*Math.PI/n
      return [x+r*Math.sin(t), y, z+r*Math.cos(t)]
    }
    for (let i = 0;i<n;i++) {
      const p = point(i, r, y), q = point(i+1, r, y), a = point(i, w, h), b = point(i+1, w, h)
      face([p, q, b, a], copper, 0, .88+.12*Math.cos(i*2*Math.PI/n))
      face([point(i, r+.018, y), point(i+.035, r+.018, y), point(i+.035, w+.018, h), point(i, w+.018, h)], rib)
    }
  }
  taper(1.26, -1.48, 16.55, 2.08, 22.6, .1, 4)
  cross(f, 1.26, 22.6, -1.48, .95)
  taper(12.23, -3.25, 18.9, 4.48, 26.5, 1.61, 4)
  taper(12.46, -3.25, 25.6, 1.78, 26.7, 1.32, 8)
  // Dark vent cheeks with projecting hoods and horizontal slats.
  for (let j = 0;j<4;j++) {
    const a = Math.PI*j/2, u = Math.cos(a), v = Math.sin(a)
    const p = (t, y, d)=>[12.23+t*u+d*v, y, -3.25+d*u-t*v]
    const rect = (l, y, r, h, d, c)=>face([p(l, y, d), p(r, y, d), p(r, h, d), p(l, h, d)], c)
    rect(-1.04, 18.91, 1.04, 21.38, 3.18, iron)
    for (const sign of [-1, 1]) face([p(sign*1.04, 18.91, 3.18), p(sign*1.04, 21.38, 3.18), p(sign*1.04, 21.38, 2.34)], rib)
    for (let k = 0;k<9;k++) rect(-1, 19.08+k*.235, 1, 19.17+k*.235, 3.21, rib)
    for (const t of [-1, 0, 1]) rect(t-.05, 18.91, t+.05, 21.38, 3.23, copper)
    const [cx, , cz]=p(0, 0, 2.55)
    taper(cx, cz, 21.38, 1.68, 23.4, .095, 4)
  }
  for (let i = 0;i<8;i++) {
    const t = (2*i+1)*Math.PI/8, x = 12.46+1.21*Math.sin(t), z = -3.25+1.21*Math.cos(t)
    box(x-.082, 26.3, z-.082, x+.082, 29.42, z+.082, iron)
  }
  box(12, 26.38, -3.7, 12.9, 28.86, -2.8, iron)
  taper(12.46, -3.25, 29.02, 1.57, 29.5, 1.57, 8)
  taper(12.46, -3.25, 29.5, 1.57, 35.8, .095, 8)
  cross(f, 12.46, 35.8, -3.25, 1.16)
}

function gable(f) {
  const {face, box}=f
  box(2.47, 11.8, -2.15, 9.44, 12.08, -.09, rib)
  face([[2.5, 12, -.24], [9.36, 12, -.24], [9.36, 17.54, -1.92], [2.5, 17.54, -1.92]], copper)
  for (let i = 0;i<14;i++) {
    const l = 2.54+i*.51
    face([[l, 12, -.22], [l+.026, 12, -.22], [l+.026, 17.54, -1.9], [l, 17.54, -1.9]], rib)
  }
  box(4.29, 12, -2.16, 7.99, 16.47, -.5, buff)
  for (const z of [-.5, -2.16]) face([[4.29, 16.47, z], [7.99, 16.47, z], [6.14, 19.15, z]], buff)
  for (const s of [-1, 1]) {
    const x = 6.14+s*1.85
    face([[x, 16.47, -.5], [6.14, 19.15, -.5], [6.14, 19.15, -2.16], [x, 16.47, -2.16]], belt)
    box(x-.097, 12, -.57, x+.097, 16.5, -.32, belt)
    for (let i = 0;i<6;i++) {
      const u = x-s*i*.308, h = 16.47+i*.447
      box(u-.091, h, -.65, u+.091, h+.28, -.28, relief)
    }
  }
  cross(f, 6.14, 19.15, -.9, .85)
  light(f, 6.14, -.46, 12.83, 14.91, .86, 1.36, true)
}

export function draw(batch, {ring}) {
  const f = rowFrame(batch, ring[0], ring[5], -.68), {face, box}=f
  const [a, b]=ring[0], u = (ring[5][0]-a)*TILE/4096/f.length, v = (ring[5][1]-b)*TILE/4096/f.length
  const p = ring.map(([x, z])=>[(u*(x-a)+v*(z-b))*TILE/4096, (u*(z-b)-v*(x-a))*TILE/4096])
  function shell(plan, h, c) {
    const edge = roofCap(f, plan, h, c)
    for (let i = 0;i<plan.length;i++) {
      const j = (i+1)%plan.length
      face([[plan[i][0], -1, plan[i][1]], [plan[j][0], -1, plan[j][1]], edge[j], edge[i]], buff)
    }
  }
  // Two planes intersect at X=7.56; keep the doglegs at the back.
  const back = [7.56-.037*30.85, -30.85], front = [7.56-.037*6, -6]
  shell([front, back, ...p.slice(11, 15)], (x, z)=>12.295+.813*(x-.037*z), rib)
  shell([front, ...p.slice(7, 11), back], (x, z)=>24.647-.821*(x-.037*z), rib)
  shell([...p.slice(4, 8), [9.25, -6.4]], 18.9, rib)
  shell([p[0], p[1], [2.58, -.2], [9.37, -.2], [9.37, -6.42], p[14], p[15]], 12, buff)
  box(-.08, 11.95, -5.96, 2.63, 16.55, .028, buff)
  box(-.07, 11.94, -5.96, 9.35, 17.54, -1.92, rib)
  box(-.14, 16.38, -1.96, 2.73, 16.56, .17, rib)
  box(9.21, 18.66, -6.57, 15.32, 18.92, .13, belt)
  box(9.14, 18.84, -6.61, 15.4, 18.99, .22, rib)
  for (const [l, r, z, top] of [[0, 2.62, .04, 16.5], [2.62, 9.33, -.19, 12], [9.33, 15.2, .01, 18.6]]) {
    for (const y of [4.36, 6.52, 8.28, 10.43, 11.9, 14.91, 16.84]) if (y<top) {
      box(l, y, z-.26, r, y+(y===11.9?.39:.17), z+.017, belt)
    }
    box(l, 8.22, z-.25, r, 8.36, z+.13, relief)
  }
  box(2.63, 7.97, -.26, 9.31, 8.22, -.15, iron)
  for (let x = 2.68;x<9.25;x+=.22) box(x, 8, -.17, x+.12, 8.22, -.079, belt)
  for (const x of [1.17, 12.33]) light(f, x, .078, 0, 2.43, x<2?.76:1.07, x<2?1:1.64)
  for (const [x, r] of [[1.17, .48], [3.24, .27], [4.58, .48], [5.99, .27], [7.5, .48], [8.82, .27], [11.62, .34], [12.91, .34]]) {
    const z = x<2 || x>10?.071:-.14
    if (x<5 || x>10) light(f, x, z, 4.42, 6.53, r, .73)
    light(f, x, z, 8.58, 10.03, r, r>.3?.74:.52)
  }
  light(f, 7.48, -.117, 0, 3, 1.65, 3.46, true)
  light(f, 1.13, .083, 13.02, 14.89, .48, .72)
  light(f, 12.33, .09, 12.49, 14.6, .99, 2.96, true)
  gable(f)
  spires(f)
}
