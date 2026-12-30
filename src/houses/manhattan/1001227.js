import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const ash = 0xd0c9bf, light = 0xe4e0d7, granite = 0xb2aba4, shade = 0x77706d
const bronze = 0x6c5141, dark = 0x373235, glass = 0x455462
const unit = TILE / 4096

// The shop and side walls remain on the original planes with their map UVs.
// Only the Dey and Broadway elevations change above the ground arcade.
function shell(batch, { ring, fit }) {
  for (let i = 0; i < ring.length; i++) {
    const [a,b] = ring[(i+1)%ring.length], [c,d] = ring[i]
    const dx = c-a, dz = d-b, length = Math.hypot(dx,dz)
    const sun = (-dz*.86 - dx*.51) / length
    const lit = .74 + .25*Math.max(0,sun) + .09*sun
    const { code, left, bays } = wallPlan(length*unit,114,1,i===0 || i===1 || i===5 ? 1 : 0,29,1916,null,'retail')
    // Ring edge 3 abuts the party wall (blind role rather than side).
    const top = fit.grade + (i===0 || i===5 ? fit.first : fit.ledge)
    const point = (x,z,y,u) => batch.vertex(x*unit,y,z*unit,granite,
      4+lit*(.75+.25*(y+2)/116), i===3 ? code-1/16 : code, u)
    batch.quad(point(a,b,-2,left),point(c,d,-2,left+bays),
      point(c,d,top,left+bays),point(a,b,top,left))
  }
  const top = ring.map(([x,z]) => batch.vertex(x*unit,fit.grade+fit.ledge,z*unit,0x857e77,1,5))
  for (const k of earcut(ring.flat())) batch.indices.push(top[k])
  // Terrace below the existing 114 m seams. No cap, and no duplicate upper floors.
  for (const plan of fit.supports) {
    for (let i = 0; i < plan.length; i++) {
      const { face, length } = rowFrame(batch,plan[i],plan[(i+1)%plan.length])
      const base = fit.grade + fit.ledge
      face([[0,base,0],[length,base,0],[length,114,0],[0,114,0]],shade)
    }
  }
}

function panel(face, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], color, kind)
}

// Segmented half-round shafts on either side of the paired openings.
function shaft(face, x, y, h, r) {
  const p = (i,t) => [x-r*Math.cos(i*Math.PI/5),t,.26+r*.81*Math.sin(i*Math.PI/5)]
  for (let i=0; i<5; i++) {
    face([p(i,y),p(i+1,y),p(i+1,h),p(i,h)],light,0,[.69,.86,1.04,.99,.79][i])
  }
  panel(face,x-r-.13,y-.14,x+r+.13,y+.18,.73,ash)
  panel(face,x-r-.16,h-.13,x+r+.16,h+.14,.73,light)
  panel(face,x-r-.04,h-.3,x+r+.04,h-.12,.7,shade)
}

function opening(face, x, y, h, lowest) {
  // A shallow pair below the sill, a tall double register with a bronze
  // spandrel above. The first row alone has deep garlands under the sill.
  const sill = y + (lowest ? 3.3 : 2.84), mid = sill + 3.53
  const head = h - (lowest ? 1.46 : .88)
  panel(face,x-1.78,y+.44,x+1.78,h-.45,.04,dark)
  panel(face,x-1.58,y+.6,x+1.58,head,.08,glass,9.375)
  panel(face,x-1.62,mid-.41,x+1.62,mid+.41,.115,bronze)
  panel(face,x-1.62,mid+.36,x+1.62,mid+.52,.15,dark)
  for (const t of [sill+2.37,mid+2.43]) panel(face,x-1.61,t,x+1.61,t+.1,.135,bronze)
  panel(face,x-.21,y+.43,x+.21,h-.36,.2,light)
  for (const s of [-1,1]) {
    panel(face,x+1.51*s,sill+.1,x+1.56*s,head,.16,bronze)
    const a = x+s*1.76
    face([[a,y+.44,.05],[a,h-.45,.05],[a,h-.45,.26],[a,y+.44,.26]],shade)
  }
  panel(face,x-1.8,sill-.96,x+1.8,sill,.28,ash)
  panel(face,x-1.84,sill-.14,x+1.84,sill+.06,.34,shade)
  if (lowest) {
    for (const c of [x-.9,x+.9]) {
      const p = (i,r) => [c-r*Math.cos(i*Math.PI/6),sill-.2-r*.76*Math.sin(i*Math.PI/6),.38]
      for (let i=0; i<6; i++) face([p(i,.62),p(i,.87),p(i+1,.87),p(i+1,.62)],shade)
    }
  }
}

// The paired lights on Dey break into three groups of four with an extra
// paired recess between every two groups. Broadway has a wide centre pier.
const dey = [5,10.13,15.26,20.39,27.25,35,40.3,45.6,50.9,56.7,63.7,69.1,74.5,79.9]
const broadway = [3.05,8.18,13.31,18.44,28.68,33.81,38.94,44.07]

function elevation({ face, box, length }, fit, returnWall) {
  const centers = returnWall ? dey.map(x => length-x).reverse() : broadway
  const level = i => fit.first+(fit.ledge-fit.first)*i/8
  panel(face,0,fit.first,length,fit.ledge,0,granite)
  for (let i=0; i<8; i++) {
    const y = level(i), h = level(i+1)
    for (let j=0; j<centers.length; j++) {
      const x = centers[j]
      opening(face,x,y,h,i===0)
      if (!j) continue
      const prev = centers[j-1], m = (prev+x)/2, r = (x-prev)/2-1.79
      if ((!returnWall && j===4) || (returnWall && [4,5,9,10].includes(j))) {
        box(m-r,y,.01,m+r,h,.49,ash)
        for (const edge of [m-r,m+r-.13]) panel(face,edge,y,edge+.13,h,.51,light)
      } else {
        shaft(face,m,y+.51,h-.65,.62)
      }
    }
    for (const [a,b] of [[-.18,centers[0]-1.77],[centers.at(-1)+1.77,length+.18]]) {
      box(a,y,.012,b,h,.47,ash)
      panel(face,a+.2,y+.55,b-.2,h-.52,.51,light)
    }
  }
  for (let i=0; i<=8; i++) {
    const y = level(i)
    box(-.42,y-.56,0,length+.42,y-.36,.7,granite)
    box(-.61,y-.36,0,length+.61,y-.07,.86,shade)
    box(-.81,y-.07,0,length+.81,y+.22,1.02,light)
    box(-.52,y+.22,0,length+.52,y+.53,.69,ash)
  }
  // Deepest returns nearest the parapet cluster above the open ledge.
  box(0,fit.ledge,-.76,length,110.13,-.08,ash)
  box(0,110.13,-.91,length,110.54,.07,granite)
}

export function draw(batch, spec) {
  const {ring,fit} = spec
  shell(batch,spec)
  elevation(rowFrame(batch,ring[0],ring[1],fit.grade),fit,false)
  elevation(rowFrame(batch,ring.at(-1),ring[0],fit.grade),fit,true)
}
