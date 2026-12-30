import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { cappedSteps } from '../../kit/entrances.js'

const iron = 0x29272c, gold = 0xb79054, dark = 0x211e24, glass = 0x474756
const sage = 0xb3b19b, pale = 0xd9d6c7, sill = 0x968972, white = 0xf1ece2
const brown = 0xb47760, joint = 0x985f50, tile = 0xa14539

function shell(f, [a, b, , rear], { step, main, wing }) {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const dx = (rear[0] - a[0]) * TILE / 4096, dz = (rear[1] - a[1]) * TILE / 4096
  const depth = dx * Math.sin(angle) - dz * Math.cos(angle)
  const drift = (dx * Math.cos(angle) + dz * Math.sin(angle)) / depth
  const { box, face, length: w } = f
  function course(start, end, [height, slope], low) {
    const l = start * drift, r = end * drift
    const rim = roofCap(f, [[l, -start], [w+l, -start], [w+r, -end], [r, -end]],
      (_, z) => height - slope * z, 0x686469)
    for (let i = 0; i < 4; i++) {
      if (low && !i) continue
      const p = rim[i], q = rim[(i+1)%4]
      const base = i === 2 && !low ? wing[0] + wing[1] * step : -0.58
      face([[p[0],base,p[2]], [q[0],base,q[2]], q, p], brown)
    }
  }
  course(0, step, main, false)
  course(step, depth, wing, true)
  box(0, 19.33, -0.32, w, 20.34, 0.06, brown)
  box(0, 20.34, -0.36, w, 20.44, 0.14, sill)
  box(-0.16, 18.44, -13.6, 1.61, 21.81, -11.42, brown)
  box(-0.18, 21.81, -13.62, 1.63, 21.92, -11.4, 0x736b68)
}

function light(f, x, y, height, radius, z, rows) {
  const { box } = f
  const a = x - radius, b = x + radius, h = y + height
  box(a-.08, y-.08, 0, b+.08, h+.08, z, dark)
  dividedLight(f, a, y, b, h, z+.006, glass, { trim: white,
    bars: [{ columns: 1, z: z+.025, half: .05 }, { rows, z: z+.03, half: .038 }] })
  box(a-.12, y-.15, z-.03, b+.12, y-.04, z+.124, sill)
  if (y > 7) archHead(f, { x, spring:h+.055, radius:radius+.08, rise:.11, segments:10 }, s => {
    s.fan(z+.005, sill)
    s.band(0, z+.008, .035, z+.01, joint)
  })
}

function gate(f, x, radius, bottom, spring, rise, z, closed) {
  const { box } = f
  panel(f, x-radius, bottom, x+radius, spring, z, dark)
  archHead(f, { x, radius, spring, rise, segments:20 }, s => {
    s.fan(z, closed ? 0x928f7f : dark)
    s.band(0, z, 0, z+.12, sill)
    s.band(0, z+.12, .04, z+.12, closed ? pale : iron)
  })
  for (const sign of [-1,1]) {
    const j = x + sign*radius
    box(j-.024, bottom, z, j+.024, spring, z+.12, iron)
  }
  for (let i=-6; i<=6; i++) {
    const t = i/7, u = x + t*radius
    box(u-.012, bottom, z, u+.012, spring + (closed ? 0 : rise*Math.sqrt(1-t*t)), z+.04, iron)
  }
  for (const y of [bottom+.07, (bottom+spring)/2, spring-.08])
    box(x-radius,y,z+.04,x+radius,y+.065,z+.076,iron)
  if (closed) {
    box(x-.025, bottom, z+.035, x+.025, spring, z+.084, iron)
    box(x+.025,1.07,z+.08,x+.088,1.14,z+.15,gold)
  }
}

// The exposed flight runs across, not out from, the wall. A grille fills
// the quadrant beneath it. Sweep the curved soffit to the tread undersides.
function flight(f) {
  const { face, box } = f
  const start = 2.48, end = 5.88, landing = 2.76, foot = .54
  const slope = (foot-landing)/(end-start-.92)
  const height = x => landing + Math.min(0, (x-start-.92)*slope)
  const arch = x => 2.3 * Math.sqrt(Math.max(0, 1-((x-start)/2.47)**2))
  const point = (x,y) => [x, y, 1.52]
  function strip(l,r,a,b,c,d,color) {
    face([point(l,a),point(r,b),point(r,d),point(l,c)],color)
  }
  for (let i=0;i<24;i++) {
    const l = start+2.47*i/24, r = start+2.47*(i+1)/24
    strip(l,r,arch(l),arch(r),arch(l)+.05,arch(r)+.05,pale)
    strip(l,r,arch(l)+.05,arch(r)+.05,height(l)-.08,height(r)-.08,sage)
    panel(f,l,0,r,2.32,1.32,dark)
    if (i%2) box(l-.013,0,1.34,l+.013,arch(l),1.39,iron)
  }
  box(start,-.56,.16,4.95,0,1.51,sill)
  strip(4.95,end,-.56,-.56,height(4.95)-.08,foot-.08,sage)
  box(4.95,-.56,.16,end,foot-.08,1.51,sage)
  box(start,2.33,.1,start+.92,landing-.08,1.51,sage)
  box(start,landing-.08,.1,start+.92,landing,1.57,sill)
  for (let i=0;i<12;i++) {
    const l=start+.92+i*2.48/12, r=l+2.48/12
    box(l,height(r)-.14,.1,r,height(l)-.06,1.51,sage)
    box(l,height(l)-.06,.1,r+.03,height(l),1.59,pale)
  }
  for (let i=0;i<=24;i++) {
    const x=start+i*(end-start)/24, y=height(x)
    box(x-.014,y-.04,1.47,x+.014,y+.9,1.51,iron)
  }
  for (const [l,r] of [[start,start+.92],[start+.92,end]]) {
    const a=height(l)+.9, b=Math.max(foot,height(r))+.9
    face([[l,a,1.54],[r,b,1.54],[r,b+.047,1.54],[l,a+.047,1.54]],iron)
  }
  box(end,-.56,.12,7.2,foot,1.51,sill)
  cappedSteps(f,{ start:1.51,height:foot,risers:3,run:.25,bottom:-.56,thickness:.072,nosing:.03,
    body:[end,7.2,sill],tread:[end-.035,7.24,pale] })
  for (let i=0;i<=8;i++) box(7.16,foot,.15+.165*i,7.19,1.47,.18+.165*i,iron)
  box(7.14,1.44,.15,7.21,1.5,1.54,iron)
}

function awning({ face, box }, left, right, out) {
  const point = (x,z,lift=0) => [x,7.49-.31*z+lift,z]
  box(left,7.32-.31*out,.02,right,7.49-.31*out,out,0x66544b)
  face([point(left,out),point(right,out),point(right,0),point(left,0)],tile)
  const n=Math.round((right-left)/.18)
  for (let i=0;i<n;i++) {
    const x=left+(right-left)*i/n
    face([point(x,out),point(x+.04,out,.045),point(x+.04,0,.045),point(x,0)],0xd07155)
    face([point(x+.04,out,.045),point(x+.08,out),point(x+.08,0),point(x+.04,0,.045)],0x83322e)
  }
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -.68)
  const { box, length:w } = f
  shell(f,spec.ring,spec.fit)
  for (let i=0;i<14;i++) box(.015,7.74+.84*i,0,w-.015,7.76+.84*i,.014,joint)
  for (const x of [1.52,3.77,6.08]) {
    light(f,x,8.01,2.08,.52,.082,2)
    light(f,x,11.52,2,.52,.082,2)
    light(f,x,15.1,1.89,.52,.082,2)
  }
  box(0,-.55,0,w,7.2,.17,sage)
  for (const x of [3.82,6.1]) light(f,x,3.32,2.48,.54,.21,3)
  gate(f,6.04,.73,.52,1.47,.7,.183,false)
  box(.045,-.56,.14,2.48,3.74,1.48,sage)
  box(.045,3.74,.14,2.48,6.76,1.48,pale)
  box(.42,-.56,1.47,2.04,.01,1.62,sill)
  gate(f,1.23,.76,.01,2.31,.91,1.49,true)
  for (const [l,r] of [[.05,.49],[1.98,2.48]]) box(l,2.24,1.47,r,2.32,1.57,sill)
  box(.02,3.7,1.46,2.5,3.79,1.62,white)
  light(f,1.24,3.97,1.64,.39,1.51,1)
  for (const x of [.62,1.86]) {
    box(x-.07,3.68,1.48,x+.07,5.91,1.55,0xc1bead)
    box(x-.15,3.63,1.47,x+.15,3.73,1.61,pale)
  }
  box(.46,5.71,1.47,2.02,5.84,1.63,white)
  flight(f)
  awning(f,0,2.49,1.85)
  awning(f,2.49,w,1.01)
}
