import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'

const brick = 0xd7b18a, cream = 0xf3dfbb, ochre = 0xc58e66, rust = 0x995943
const bronze = 0x634139, shade = 0x312437, lead = 0x282032, gold = 0xd2a471
const blue = 0x344a8a, indigo = 0x202f61

// Carry the two measured nave slopes into the shallow transverse front roof.
function shell(f, ring) {
  const [a, b] = ring, dx = b[0]-a[0], dz = b[1]-a[1]
  const unit = f.length / (dx*dx + dz*dz)
  const corners = ring.map(([x,z]) => [((x-a[0])*dx+(z-a[1])*dz)*unit, ((z-a[1])*dx-(x-a[0])*dz)*unit])
  function point(t, h, d) {
    const edge = (i) => (1-d)*((1-t)*corners[0][i]+t*corners[1][i]) + d*((1-t)*corners[3][i]+t*corners[2][i])
    return [edge(0), h, edge(1)]
  }
  function span(t, h, u, k) {
    for (const d of [0,1]) f.face([point(t,-1.5,d),point(u,-1.5,d),point(u,k,d),point(t,h,d)],brick)
    f.face([point(t,h,0),point(u,k,0),point(u,k,1),point(t,h,1)],0x75605c,5)
  }
  span(0,11.84,.478,21.06)
  span(.478,21.06,.522,21.06)
  span(.522,21.06,1,11.84)
  for (const t of [0,1]) {
    f.face([point(t,-1.5,0),point(t,-1.5,1),point(t,11.84,1),point(t,11.84,0)],brick)
    for (const [d,h,e,k] of [[0,16.1,.09,18.05],[.09,18.05,.17,16.1]]) {
      f.face([point(t,11.84,d),point(t,11.84,e),point(t,k,e),point(t,h,d)],ochre)
      f.face([point(0,h,d),point(1,h,d),point(1,k,e),point(0,k,e)],0x987262,5)
    }
  }
  for (const d of [-.00052,.17]) f.face([point(0,11.84,d),point(1,11.84,d),point(1,16.1,d),point(0,16.1,d)],d > 0 ? ochre : brick)
}

function wheel(f, x, y, radius, z, color, bands, segments = 24) {
  roundel(f, { x, y, segments }, ({ disc, band }) => {
    let r = radius, depth = z
    disc(r, depth, color)
    for (const [next, front, tint] of bands) {
      band(r, depth, next, front, tint)
      r = next
      depth = front
    }
  })
}

// Circular glazing and stepped reveals. Different centres allow for the high
// outer hood and deep upper soffit seen above the nearly round rose.
function roseHood(f, x, y) {
  const bands = [
    [2.27,.1,gold],[2.39,.28,bronze],[2.49,.28,cream],
    [2.95,.4,rust,.34],[3.04,.45,cream,.38],[3.27,.54,ochre,.54],
    [3.45,.54,cream,.64],[3.53,.07,bronze,.68],
  ]
  const n = 60
  for (let i = 0; i < n; i++) {
    function pair(r, depth, lift = 0) {
      return [i,i+1].map(j => {
        const a = j*2*Math.PI/n
        return [x+r*Math.cos(a), y+lift+r*Math.sin(a), depth]
      })
    }
    let [a,b] = pair(2.19,.06)
    f.face([[x,y,.06],a,b],lead)
    for (const [r,depth,tint,lift] of bands) {
      const [c,d] = pair(r,depth,lift)
      f.face([a,b,d,c],tint)
      a=c; b=d
    }
  }
}

function rose(f, x, y) {
  roseHood(f,x,y)
  for (let i=0; i<12; i++) {
    const a = i*Math.PI/6, b = a+Math.PI/12
    const cx = x + 1.72*Math.cos(a), cy = y + 1.72*Math.sin(a)
    wheel(f,cx,cy,.39,.085,indigo,[[.432,.115,bronze],[.464,.13,gold]],18)
    for (let k=0; k<5; k++) {
      const t = 2*k*Math.PI/5
      wheel(f,cx+.207*Math.cos(t),cy+.207*Math.sin(t),.125,.102,blue,[],8)
    }
    wheel(f,cx,cy,.138,.12,blue,[[.163,.14,shade]],10)
    const ray = (r,w) => [x+r*Math.cos(a)-w*Math.sin(a),y+r*Math.sin(a)+w*Math.cos(a),.115]
    f.face([ray(.26,-.023),ray(1.3,-.04),ray(1.3,.04),ray(.26,.023)],gold)
    wheel(f,x+1.066*Math.cos(b),y+1.066*Math.sin(b),.222,.088,blue,[[.256,.14,gold]],12)
  }
  wheel(f,x,y,.245,.128,blue,[[.295,.158,cream]])
}

function light(f,x,y,spring,r,z) {
  panel(f,x-r,y,x+r,spring,z,indigo)
  archHead(f,{x,spring,radius:r,segments:10},s=>{
    s.fan(z,indigo)
    s.band(0,z,.07,z+.085,bronze)
    s.band(.07,z+.085,.14,z+.085,cream)
    s.band(.14,z+.085,.18,z+.015,rust)
  })
  for (const side of [-1,1]) {
    const c=x+side*(r+.06)
    panel(f,c-.06,y,c+.06,spring,z+.04,bronze)
    f.box(c-.105,spring-.12,z,c+.105,spring,z+.14,gold)
  }
  panel(f,x-r,y+.51,x+r,y+.55,z+.016,lead)
}

function tower(f,x,z,base,top) {
  f.box(x-.4,base,z-.84,x+.4,top-.36,z,brick)
  f.box(x-.45,top-.48,z-.9,x+.45,top-.32,z+.065,cream)
  light(f,x,top-1.4,top-.92,.155,z+.018)
  for (const i of [0,1,2]) {
    const r=.32-.078*i
    f.box(x-r,top-.32+.12*i,z-.42-r,x+r,top-.2+.12*i,z-.42+r,ochre)
  }
}

export function draw(batch,spec) {
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-.68)
  const m=f.length/2
  shell(f,spec.ring)
  // Shallow false gable above the nave, with two rakes of miniature arches.
  for (const side of [-1,1]) {
    const at = (offset) => m + side*offset
    const p = (offset,y,z) => [at(offset),y,z]
    f.face([p(0,16,.023),p(4.28,16,.023),p(4.28,17.98,.023),p(0,22.18,.023)],brick)
    f.face([p(0,22.18,.023),p(4.28,17.98,.023),p(4.28,17.98,-.69),p(0,22.18,-.69)],cream)
    f.face([p(0,22.18,-.69),p(4.28,17.98,-.69),p(4.28,16,-.69),p(0,16,-.69)],ochre)
    f.face([p(4.28,16,.023),p(4.28,17.98,.023),p(4.28,17.98,-.69),p(4.28,16,-.69)],ochre)
    for (let i=0;i<5;i++) {
      const j=.77+.56*i
      light(f,at(j),20.54-j,21.26-j,.156,.04)
    }
    rakeBands(f, [at(0), 20.44], [at(3.62), 16.67], [
      [0, -.18, .32, bronze], [-.18, -.38, .32, cream], [-.38, -.51, .32, rust],
    ])
    for (let i=0; i<13; i++) {
      const j=.18+.26*i, h=19.98-1.04*j
      f.box(at(j)-.073,h-.18,.05,at(j)+.073,h,.39,bronze)
    }
    tower(f,at(7.66),.24,15.89,19.46)
    tower(f,at(3.98),.24,15.89,19.12)
    tower(f,at(7.54),-3.23,15.3,19.3)
    for (const offset of [7.68,4.03]) {
      const x=at(offset)
      f.box(x-.42,0,-.015,x+.42,16.32,.27,brick)
      for (const y of [8.42,9.78,11.33,13.72,16.08]) f.box(x-.49,y,0,x+.49,y+.14,.36,bronze)
    }
    const l=at(5.76)-2, r=l+4
    trimBands(f, l, r, [
      [11.11, 11.11+.21, 0, 0, .25, rust], [11.32, 11.32+.16, 0, 0, .39, cream],
      [15.81, 15.81+.19, 0, 0, .25, bronze], [16, 16+.16, 0, 0, .28, cream],
    ])
    for (let i=0; i<13; i++) {
      const c=at(4.59+.2*i)
      f.box(c-.054,11.16,.25,c+.054,11.28,.32,ochre)
      f.box(c-.054,15.86,.25,c+.054,15.975,.32,ochre)
    }
    const x=at(5.77)
    for (const t of [-1,1]) {
      light(f,x+t*.54,8.41,9.61,.29,.065)
      light(f,x+t*.275,11.48,12.91,.224,.045)
    }
    wheel(f,x,13.98,.83,.11,lead,[[.98,.22,bronze],[1.07,.22,cream],[1.16,.04,ochre]])
    for (let i=0;i<6;i++) wheel(f,x+.51*Math.cos(i*Math.PI/3),13.98+.51*Math.sin(i*Math.PI/3),.22,.132,blue,[],10)
    wheel(f,x,13.98,.32,.14,blue,[[.39,.16,gold]])
    const col=at(2.91)
    f.box(col-.09,8.4,0,col+.09,11.07,.38,rust)
    for (const y of [8.54,10.86]) f.box(col-.22,y,0,col+.22,y+.16,.44,gold)
    // Only the round heads survive the lower crop; continue their axes
    // as subdued blind recesses, without specifying doors or a stair.
    for (const [offset,rad] of [[.89,.625],[5.77,.77]]) {
      const axis=at(offset)
      panel(f,axis-rad,.35,axis+rad,6.48,.05,ochre)
      panel(f,axis-rad+.11,.42,axis+rad-.11,5.64,.08,brick)
      wheel(f,axis,6.48,rad,.106,lead,[[rad+.1,.23,bronze],[rad+.21,.23,cream],[rad+.27,.06,ochre]])
    }
    wheel(f,at(2.51),6.16,.3,.064,shade,[[.39,.156,cream],[.52,.03,rust]])
  }
  trimBands(f, 0, f.length, [
    [0, .34, 0, -.02, .21, bronze], [5.51, 5.51+.13, 0, -.02, .19, ochre],
    [8.01, 8.01+.19, 0, -.02, .29, rust], [8.2, 8.2+.18, 0, -.02, .4, cream],
  ])
  for (let i=-2;i<=2;i++) light(f,m+i,8.38,9.58,.31,.05)
  rose(f,m,12.87)
  wheel(f,m,18.02,.426,.117,indigo,[[.51,.19,bronze],[.64,.23,cream],[.71,.04,rust]])
  tower(f,m,.14,20.52,23.86)
}
