import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { archHead } from '../../kit/arches.js'
import { cappedSteps } from '../../kit/entrances.js'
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
  const door = type === 'entry' || type === 'side', vent = type === 'vent'
  const l = x-r, h = x+r, thick = door ? .26 : .14
  panel(f,l,base,h,y,z+.024,door ? blue : vent ? dark : glass,door || vent ? 0 : 9.375)
  archHead(f,{x,spring:y,radius:r,segments:16},({fan,band:rim}) => {
    fan(z+.024,type === 'entry' ? 0x254e51 : door ? dark : glass)
    rim(0,z+.024,.04,z+.07,vent ? band : buff)
    rim(.04,z+.07,.04,z+.105,shade)
    rim(.04,z+.105,thick,z+.105,band)
    rim(thick,z+.105,thick+.035,z+.14,orange)
    rim(thick+.035,z+.14,thick+.06,z+.012,shade)
  })
  for (const s of [-1,1]) {
    const p = x+s*(r+thick/2)
    f.box(p-thick/2,base,z-.01,p+thick/2,y,z+.105,brick)
    panel(f,x+s*r-.025,base,x+s*r+.025,y,z+.112,vent ? band : buff)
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
  } else if (vent) {
    for (let i=0;i<8;i++) f.box(l,base+.235*i,z+.025,h,base+.235*i+.103,z+.144,0x6a969b)
  } else {
    flower(f,x,y+.27*r,z+.044,.57*r,4)
    panel(f,x-.031,base,x+.031,y,z+.064,buff)
    for (const t of [base+.59,y-.31,y-.078]) panel(f,l,t,h,t+.047,z+.066,buff)
    for (const s of [-1,1]) archHead(f,{x:x+s*r/2,spring:y-.27,radius:r/2-.022,segments:8},({band}) => band(0,z+.055,.046,z+.055,buff))
  }
}

function tower(f,x) {
  const l = x-1.31, r = x+1.31
  f.box(l,-1.4,-2.8,r,18,.44,brick)
  f.box(l,-.53,.43,r,.94,.485,blue)
  opening(f,x,0,2.2,.684,.5,'side')
  opening(f,x,6.68,8.83,.52,.44,'window')
  opening(f,x,10.64,12.49,.55,.44,'vent')
  for (const [y,rad] of [[4.76,.67],[15.09,.72]]) {
    disc(f,x,y,.47,rad+.18,shade,24)
    disc(f,x,y,.49,rad+.123,band,24)
    disc(f,x,y,.502,rad-.18,dark,24)
  }
  flower(f,x,4.76,.515,.435,4)
  for(let i=-2;i<=2;i++) {
    const w = .48-.034*i*i
    panel(f,x-w,15.06+.157*i,x+w,15.115+.157*i,.53,copper)
  }
  trimBands(f,l,r,[[6.54,buff],[10.51,band],[17.67,shade],[17.92,copper]].map(([y,c]) =>
    [y,y+.123,.064,-2.85,.634,c]))
  bars(f,{x,count:7,pitch:.376,first:-3},[[.05,17.62,17.94,.48,.682,copper]])
  const p = [[l,18,-2.8],[l,18,.44],[r,18,.44],[r,18,-2.8]]
  for (let i=0;i<4;i++) f.face([p[i],p[(i+1)%4],[x,19.57,-1.18]],copper,5)
  cross(f,x,19.54,-1.18)
}

export function draw(batch,spec) {
  const f = rowFrame(batch,...spec.ring.slice(0,2),-.68), x = f.length/2
  nave(f,spec.ring)
  tower(f,1.31)
  tower(f,f.length-1.31)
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
  f.box(x-4.42,-.5,-.1,x+4.42,1.08,.95,blue)
  cappedSteps(f,{start:.95,height:1.08,risers:6,run:.277,bottom:-.5,thickness:.039,nosing:.012,
    body:[x-4.42,x+4.42,orange],tread:[x-4.43,x+4.43,0xc37a56]})
  for (const s of [-1,1]) {
    const p = x+s*4.39
    f.box(p-.16,-.45,.48,p+.16,1.49,2.39,blue)
    f.box(p-.19,1.49,.47,p+.19,1.59,2.4,buff)
  }
  for(const i of [-1,0,1]) {
    const p = x+i*3.11
    for(const [z,y] of [[.84,1.08],[2.22,.18]]) f.box(p-.023,y,z-.023,p+.023,y+.81,z+.023,iron)
    f.face([[p,1.89,.84],[p,.99,2.22],[p,.931,2.22],[p,1.831,.84]],iron)
  }
}
