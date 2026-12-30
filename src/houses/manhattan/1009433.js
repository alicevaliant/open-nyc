import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0xab7962, buff = 0xcdab84, stone = 0xe0c49c, joint = 0x896653
const wood = 0x482e24, bronze = 0x443733, slate = 0x605956, glass = 0x37404a

// Sill and head controls from bottom to attic. Each angled cheek of a
// projecting pair carries one sash, including its own sill and lintel.
const levels = [[4.99,6.79],[8.17,9.99],[11.34,13.07],[14.4,16.23],
  [17.48,19.26],[20.41,22.11],[23.45,24.66]]
function sash(f, x, i, surround) {
  const [y,h] = levels[i], l = x - .48, r = x + .48
  const { box } = f
  box(l-.065,y-.02,.002,r+.065,h+.06,.067,wood)
  dividedLight(f,l,y,r,h,.071,glass,{
    trim: wood, bars: [{ rows:2, half:.035, z:.08 }],
  })
  if (surround) for (const a of [l-.15,r+.06]) box(a,y-.04,.003,a+.09,h+.06,.112,buff)
  box(l-.155,y-.105,.001,r+.155,y,.165,stone)
  box(l-.155,h+.04,.001,r+.155,h+.21,.14,surround ? stone : buff)
  if (!i) {
    box(l-.21,h+.21,.002,r+.21,h+.31,.19,buff)
    box(x-.105,h+.15,.09,x+.105,h+.53,.235,stone)
  }
}

function bow(f,x,frame) {
  const { face } = f
  for (const side of [-1,1]) {
    const p = (s,y,z) => [x+s,y,.51-side*s*.32+z]
    const cheek = frame(x,.51,side)
    const a = Math.min(0,1.5*side), b = a+1.5
    function course(y,h,z,color) {
      face([p(a,y,z),p(b,y,z),p(b,h,z),p(a,h,z)],color)
      for (const t of [y,h]) face([p(a,t,-.01),p(a,t,z),p(b,t,z),p(b,t,-.01)],color)
      const end = 1.5*side
      face([p(end,y,-.03),p(end,h,-.03),p(end,h,z),p(end,y,z)],color)
    }
    course(4.35,22.88,-.001,brick)
    course(4.36,4.86,.045,buff)
    course(4.43,4.75,.055,joint)
    course(4.81,4.91,.17,stone)
    course(7.69,7.93,.14,buff)
    course(22.79,23.02,.2,stone)
    course(23.02,23.12,.24,bronze)
    for (let i=0;i<6;i++) sash(cheek,side*.625,i,true)
  }
}

function entrance(f) {
  // Leave both ground-floor shops to the independent street layer.
  const { box, length:w } = f, x = w/2-.42
  box(x-1.18,.04,0,x+1.18,3.96,.07,wood)
  dividedLight(f,x-.79,.72,x+.79,3.22,.09,glass,{
    trim:wood,bars:[{columns:2,half:.05,z:.12}],
  })
  for (let i=0;i<4;i++) box(x-.98,.15*i,.06,x+.98,.15*(i+1),1.17-.24*i,bronze)
  for (const dx of [-1.18,-.88,.88,1.18]) {
    const a = x+dx
    box(a-.145,0,.14,a+.145,.72,.76,bronze)
    box(a-.106,.72,.26,a+.106,3.58,.64,stone)
    box(a-.145,3.58,.2,a+.145,3.8,.72,buff)
  }
  corniceBands(f,x-1.39,x+1.39,3.8,[[3.97,0,.84,stone],[4.4,0,.68,buff],[4.55,0,.91,stone]])
  for (let i=-4;i<=4;i++) box(x+i*.26-.07,4.55,.35,x+i*.26+.07,4.84,.53,bronze)
  box(x-1.29,4.84,.31,x+1.29,4.9,.56,bronze)
}

export function draw(batch,{ring}) {
  const [a,b] = ring
  const f = rowFrame(batch,a,b,-.68), {length:w,face,box} = f
  const dx=b[0]-a[0], dz=b[1]-a[1], k=w/(dx*dx+dz*dz)
  const outline = ring.map(([x,z])=>[k*((x-a[0])*dx+(z-a[1])*dz),k*((z-a[1])*dx-(x-a[0])*dz)])
  const rim = roofCap(f,outline,26.56,slate)
  rim.forEach((p,i)=>{
    const q = rim[(i+1)%rim.length]
    face([[p[0],-.5,p[2]],[q[0],-.5,q[2]],q,p],brick)
  })
  // Approximate envelopes of the stepped central and rear high returns.
  box(5.46,26.54,-14,11.26,29.68,-10.36,joint)
  box(6.96,26.54,-11,10,29.58,-8.66,joint)
  box(3.2,26.54,-22.85,13.53,29.66,-13.82,joint)
  box(5.09,29.64,-22.45,11.83,30.9,-14.1,slate)
  box(7.03,29.61,-16.97,9.74,33.39,-11.02,buff)
  panel(f,0,3.88,w,7.91,.005,joint)
  for (let i=0;i<10;i++) box(0,3.93+i*.39,.004,w,4.282+i*.39,.034,0xb08768)
  corniceBands(f,0,w,7.7,[[7.84,0,.19,buff],[7.98,0,.28,stone]])
  box(0,22.83,0,w,23.06,.24,buff)
  for (let i=0;i<levels.length;i++) {
    for (const x of [4.51,6.12,w-6.12,w-4.51]) sash(f,x,i,i===6)
    for (const s of [-1,1]) {
      sash(f,w/2+s*.615,i,true)
      if (i===6) {
        sash(f,w/2+s*6.49-.615,i,true)
        sash(f,w/2+s*6.49+.615,i,true)
      }
    }
  }
  // Put the opening frames normal to each facet, not the whole street.
  const at = (x,z) => [a[0]+(dx*x-dz*z)/w,a[1]+(dz*x+dx*z)/w]
  const frame = (x,z,s) => rowFrame(batch,at(x,z),at(x+1,z-.32*s),-.68)
  bow(f,2.125,frame)
  bow(f,w-2.125,frame)
  entrance(f)
  corniceBands(f,-.06,w+.06,25.55,[[25.81,0,.27,joint],[26.09,0,.48,bronze],
    [26.92,-.53,.39,wood],[27.18,-.53,1.02,bronze],[27.45,-.53,1.17,slate]])
  for (let j=0;j<30;j++) {
    const x=w*(j+.5)/30
    box(x-.09,26.22,.38,x+.09,26.92,.9,slate)
  }
}
