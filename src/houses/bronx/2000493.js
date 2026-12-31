import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { archHead } from '../../kit/arches.js'
import { sweptRail, turned } from '../../kit/profiles.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'

const brick = 0xa25741, band = 0x884431, shade = 0x582e29, orange = 0xb96a4b
const buff = 0xddc9a6, slate = 0x555055, blue = 0x425c68, copper = 0x54877f
const dark = 0x282429, glass = 0x31414b, iron = 0x333034

// Cut the outline at the fitted ridge so each roof half lies in one plane.
function nave(f, ring) {
  const [a, b] = ring, scale = f.length / Math.hypot(b[0]-a[0], b[1]-a[1]) ** 2
  const u = (b[0]-a[0])*scale, v = (b[1]-a[1])*scale
  const plan = ring.map(([x,z]) => [(x-a[0])*u + (z-a[1])*v, (z-a[1])*u - (x-a[0])*v])
  const offset = ([x,z]) => x - 6.177 - 0.014*z
  const height = (x,z) => 14.43 - 0.966 * Math.abs(offset([x,z]))
  const halves = [[], []], rim = []
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i], q = plan[(i+1)%plan.length]
    rim.push(p)
    halves[Number(offset(p)>0)].push(p)
    if (offset(p)*offset(q) < 0) {
      const t = offset(p)/(offset(p)-offset(q))
      const peak = p.map((n,j) => n + (q[j]-n)*t)
      rim.push(peak)
      for (const half of halves) half.push(peak)
    }
  }
  for (const half of halves) roofCap(f, half, height, slate)
  for (let i = 0; i < rim.length; i++) {
    const [x,z] = rim[i], [r,d] = rim[(i+1)%rim.length]
    f.face([[x,-1.4,z],[r,-1.4,d],[r,height(r,d),d],[x,height(x,z),z]], brick)
  }
}

function disc(f, x, y, z, r, color, segments = 16) {
  roundel(f,{x,y,segments},({disc}) => disc(r,z,color))
}

function cross(f, x, y, z) {
  f.box(x-.18,y,z-.15,x+.18,y+.19,z+.15,copper)
  f.box(x-.066,y+.17,z-.055,x+.066,y+1.06,z+.055,copper)
  f.box(x-.32,y+.67,z-.045,x+.32,y+.79,z+.045,copper)
}

function flower(f, x, y, z, r, n) {
  disc(f,x,y,z,r,buff,24)
  for (let i=0; i<n; i++) {
    const a = 2*Math.PI*i/n
    disc(f,x+.6*r*Math.sin(a),y+.6*r*Math.cos(a),z+.008,r*(n===4?.28:.195),glass,10)
  }
  disc(f,x,y,z+.01,r*.23,glass,10)
}

// Profile depth follows the wall: side doors, roundels and belfries stand
// proud of the recessed three-portal centre.
function opening(f, x, base, y, r, z, type) {
  const door = type === 'entry' || type === 'side'
  const l = x-r, h = x+r, thick = door ? .26 : .14
  panel(f,l,base,h,y,z+.024,door ? blue : glass,door ? 0 : 9.375)
  archHead(f,{x,spring:y,radius:r,segments:16},({fan,band:rim}) => {
    fan(z+.024,type === 'entry' ? 0x254e51 : door ? dark : glass)
    rim(0,z+.024,.04,z+.07,buff)
    rim(.04,z+.07,.04,z+.105,shade)
    rim(.04,z+.105,thick,z+.105,band)
    rim(thick,z+.105,thick+.035,z+.14,orange)
    rim(thick+.035,z+.14,thick+.06,z+.012,shade)
  })
  for (const s of [-1,1]) {
    const p = x+s*(r+thick/2)
    f.box(p-thick/2,base,z-.01,p+thick/2,y,z+.105,brick)
    panel(f,x+s*r-.025,base,x+s*r+.025,y,z+.112,buff)
    f.box(p-thick/2-.05,y-.08,z,p+thick/2+.05,y,z+.134,band)
  }
  if (door) {
    panel(f,x-.015,base,x+.015,y,z+.04,dark)
    for (const s of [-1,1]) f.box(x+s*.082-.022,base+.81,z+.021,x+s*.082+.022,base+1.05,z+.079,iron)
    panel(f,l,y-.06,h,y+.04,z+.052,buff)
    if (type === 'entry') {
      for (let i=1;i<=7;i++) {
        const angle = Math.PI*i/8
        disc(f,x+.77*r*Math.cos(angle),y+.77*r*Math.sin(angle),z+.05,.128,i%2 ? 0x9a4b43 : 0x477b96,8)
      }
    }
    flower(f,x,y+.43*r,z+.06,.43*r,4)
    for (const s of [-1,1]) disc(f,x+s*.62*r,y+.28*r,z+.06,.195*r,buff)
  } else {
    flower(f,x,y+.27*r,z+.044,.57*r,4)
    panel(f,x-.031,base,x+.031,y,z+.064,buff)
    for (const t of [base+.59,y-.31,y-.078]) panel(f,l,t,h,t+.047,z+.066,buff)
    for (const s of [-1,1]) archHead(f,{x:x+s*r/2,spring:y-.27,radius:r/2-.022,segments:8},({band}) => band(0,z+.055,.046,z+.055,buff))
  }
}

// The left tower shows the paired vents again on its inner face. Reflect
// this arrangement across the gable for the obscured right return.
function belfry(f,x,z,half) {
  // The brick around the upper roundel sits back between two narrow piers.
  for (const s of [-1,1]) {
    const p = x+s*(half-.15)
    f.box(p-.15,12.9,z,p+.15,17.3,z+.085,brick)
    f.box(p-.18,12.81,z,p+.18,12.9,z+.115,band)
  }
  f.box(x-half,17.3,z,x+half,17.67,z+.085,brick)
  f.box(x-half+.3,17.19,z,x+half-.3,17.3,z+.06,shade)
  bars(f,{x,count:5,pitch:(half-.19)/2,first:-2},[[.072,17.53,17.97,z+.08,z+.26,copper]])

  const l = x-.55, h = x+.55, base = 10.63, spring = 12.59, enamel = 0x89b8c1
  panel(f,l,base,h,spring,z+.012,dark)
  archHead(f,{x,spring,radius:.55,rise:.79,segments:12},({fan,band:rim}) => {
    fan(z+.012,enamel)
    rim(0,z+.012,0,z+.13,shade)
    rim(0,z+.13,.22,z+.13,band)
    rim(.22,z+.13,.25,z,shade)
  })
  for (const p of [l,h]) {
    const q = p < x ? p-.22 : p+.22
    f.face([[p,base,z],[p,spring,z],[p,spring,z+.13],[p,base,z+.13]],shade)
    panel(f,Math.min(p,q),base,Math.max(p,q),spring,z+.13,brick)
    f.face([[q,base,z],[q,spring,z],[q,spring,z+.13],[q,base,z+.13]],band)
  }
  for (let i=0;i<7;i++) {
    const y = base+.28*i
    f.face([[l,y,z+.095],[h,y,z+.095],[h,y+.21,z+.018],[l,y+.21,z+.018]],enamel)
  }
  roundel(f,{x,y:15.44,segments:20},({disc,band:rim}) => {
    disc(.46,z+.012,dark)
    rim(.46,z+.012,.46,z+.09,buff)
    rim(.46,z+.09,.87,z+.09,band)
    rim(.87,z+.09,.9,z,shade)
  })
  for (const dy of [-.24,-.08,.08,.24]) {
    const w = Math.sqrt(.46**2-dy**2)
    panel(f,x-w,15.41+dy,x+w,15.47+dy,z+.055,0xadc3b4)
  }
}

function tower(f,x,inward) {
  const l = x-1.31, r = x+1.31
  f.box(l,-1.4,-2.8,r,18,.44,brick)
  f.box(l,-.53,.43,r,.94,.485,blue)
  opening(f,x,0,2.2,.684,.5,'side')
  opening(f,x,6.68,8.83,.52,.44,'window')
  belfry(f,x,.44,1.31)
  const edge = x + 1.31*inward
  const side = {
    face: (points,...args) => f.face(points.map(([u,y,d]) =>
      [edge+inward*d,y,-1.18-inward*u]),...args),
    box: (a,b,back,c,d,front,color) => inward > 0
      ? f.box(edge+back,b,-1.18-c,edge+front,d,-1.18-a,color)
      : f.box(edge-front,b,-1.18+a,edge-back,d,-1.18+c,color),
  }
  belfry(side,0,0,1.62)
  disc(f,x,4.76,.47,.85,shade,24)
  disc(f,x,4.76,.49,.793,band,24)
  disc(f,x,4.76,.502,.49,dark,24)
  flower(f,x,4.76,.515,.435,4)
  trimBands(f,l,r,[[6.54,buff],[10.51,band],[17.67,shade],[17.92,copper]].map(([y,c]) =>
    [y,y+.123,.064,-2.85,.634,c]))
  const p = [[l,18,-2.8],[l,18,.44],[r,18,.44],[r,18,-2.8]]
  for (let i=0;i<4;i++) f.face([p[i],p[(i+1)%4],[x,19.57,-1.18]],copper,5)
  cross(f,x,19.54,-1.18)
}

// Split each exposed tread and riser across the three dark runs. The
// solid cheek walls close the ends; the landing supplies the top riser.
function stair(f,x) {
  f.box(x-4.42,-.5,-.1,x+4.42,1.08,.95,orange)
  const edges = [-4.1,-3.45,-2.77,-.34,.34,2.77,3.45,4.1]
  for (let i=1;i<=5;i++) {
    const z = .95 + i*.277, y = 1.08 - .18*i
    for (let j=1;j<edges.length;j++) {
      const a = x+edges[j-1], b = x+edges[j], stripe = j%2 === 0
      panel(f,a,i===5 ? -.5 : y-.18,b,y-.035,z,stripe ? dark : orange)
      const cap = stripe ? 0x414345 : 0xc37a56
      panel(f,a,y-.035,b,y,z,cap)
      f.face([[a,y,z],[b,y,z],[b,y,z-.277],[a,y,z-.277]],cap)
    }
  }
  for (const s of [-1,1]) {
    const p = x+s*4.32
    f.box(p-.22,-.45,.48,p+.22,1.15,2.39,blue)
    f.box(p-.25,1.15,.47,p+.25,1.59,2.4,buff)
    const pier = x+s*1.555
    f.box(pier-.49,1.08,0,pier+.49,1.89,.42,blue)
    turned(f,pier,.68,{segments:8,color:buff,profile:[
      [1.08,.21],[1.16,.18],[1.22,.085],[1.29,.085],
      [1.36,.16],[1.58,.21],[1.64,.235],[1.64,.155],[1.45,.13],
    ]})
    for (const dx of [.9,3.8]) {
      const rail = x+s*dx
      sweptRail(f,rail,{
        path:[[.53,1.89],[.84,1.89],[2.22,.99]],
        section:[[-.021,0,iron],[.021,0,iron],[.021,-.045,iron],[-.021,-.045,iron]],
      })
      for (const [z,y] of [[.84,1.08],[2.22,.18]]) f.box(rail-.023,y,z-.023,rail+.023,y+.81,z+.023,iron)
    }
  }
}

export function draw(batch,spec) {
  const f = rowFrame(batch,...spec.ring.slice(0,2),-.68), x = f.length/2
  nave(f,spec.ring)
  tower(f,1.31,1)
  tower(f,f.length-1.31,-1)
  // Raised gable screen, separate from the lower laser ridge behind it.
  for (const s of [-1,1]) {
    const l = x+s*4.85
    f.face([[x,6,.014],[l,6,.014],[l,10.81,.014],[x,15.51,.014]],brick)
    f.face([[x,15.51,.014],[l,10.81,.014],[l,10.81,-.31],[x,15.51,-.31]],slate)
    f.face([[x,15.51,-.31],[l,10.81,-.31],[l,6,-.31],[x,6,-.31]],brick)
    rakeBands(f,[x,15.51],[l,10.81],[[0,-.13,.057,buff]])
  }
  cross(f,x,15.49,-.12)
  disc(f,x,11.96,.053,1.49,shade,36)
  disc(f,x,11.96,.067,1.42,band,36)
  disc(f,x,11.96,.082,1.12,dark,36)
  flower(f,x,11.96,.101,1.035,8)
  trimBands(f,2.56,f.length-2.56,[
    [5.91,6.1,0,-.05,.14,band], [6.1,6.18,0,-.05,.17,buff],
    [6.18,6.51,0,-.05,.15,brick], [6.51,6.67,0,-.05,.24,buff], [8.75,8.83,0,-.05,.06,band],
  ])
  for (let i=-2;i<=2;i++) opening(f,x+i*1.55,6.67,8.84,.488,.023,'window')
  for (let i=-1;i<=1;i++) opening(f,x+i*3.11,1.08,3.51,.945,.02,'entry')
  stair(f,x)
}
