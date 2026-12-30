import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const brick = 0xa25e52, reveal = 0x673e38, trim = 0x523431
const iron = 0x29242a, copper = 0x9c6147, rim = 0x814431
const grade = -0.68

// Preserve generic masonry at the street shops and on the unseen faces.
function generic(batch, a, b, top) {
  const unit = TILE / 4096
  const length = Math.hypot(a[0]-b[0], a[1]-b[1]) * unit
  const { left, bays, code } = wallPlan(length, 15, 1, 9, 5, 1849)
  const vertex = ([x, z], h, u) => batch.vertex(x*unit, h, z*unit, brick, 0.9, code, u)
  batch.quad(vertex(a, -2, left), vertex(b, -2, left+bays),
    vertex(b, top+grade, left+bays), vertex(a, top+grade, left))
}

function elevation(frame, bays, levels, nose) {
  const { face, box, length } = frame
  function rectangle(l, y, r, h, z, c, kind = 0) {
    face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], c, kind)
  }
  for (const [level, [base, head]] of levels.entries()) {
    let left = 0
    const low = level ? levels[level-1][1] : 3.45
    for (const [i, x] of bays.entries()) {
      // The near pair is interrupted by the landing door and solid brick
      // behind the stair. Do not repeat the top row through that panel.
      if (!nose && !level && i === 19) continue
      const entry = !nose && level === 1 && i === 20
      const shop = !nose && !level && (i === 17 || i === 18)
      const y = entry ? 6.08 : shop ? 4.35 : base
      const w = nose ? 0.55 : 0.48, l = x-w, r = x+w
      rectangle(left,low,l,head,0,brick)
      rectangle(l,low,r,y,0,brick)
      left = r
      // Full opening in the wall, shadowed outer jambs, recessed pair of
      // panes and the sash meeting rail set slightly forward of the glass.
      const hole = [[l,y],[r,y],[r,head],[l,head]]
      for (let j=0; j<4; j++) {
        const a = hole[j], b = hole[(j+1)%4]
        face([[...a,0],[...b,0],[...b,-0.17],[...a,-0.17]], reveal)
      }
      rectangle(l,y,r,head,-0.17,iron)
      if (!entry) {
        const mid = y+0.52*(head-y)
        rectangle(l+0.07,y+0.07,r-0.07,mid-0.025,-0.15,0x424757,9.375)
        rectangle(l+0.07,mid+0.025,r-0.07,head-0.07,-0.135,0x657282,9.375)
        box(l-0.086,y-0.087,-0.145,r+0.086,y,0.13,trim)
      }
      box(l-0.07,head,-0.065,r+0.07,head+0.14,0.058,entry ? rim : trim)
    }
    rectangle(left,low,length,head,0,brick)
  }
  rectangle(0,levels.at(-1)[1],length,14.19,0,brick)

  // Projecting paneled cornice. Three coffers between the deeper consoles.
  box(0,14.03,-0.01,length,14.11,0.13,rim)
  box(0,14.16,-0.05,length,14.91,0.17,rim)
  box(-0.05,14.87,-0.05,length+0.05,15.04,0.26,trim)
  box(-0.1,15.03,-0.05,length+0.1,15.31,0.45,copper)
  box(-0.14,15.31,-0.05,length+0.14,15.45,0.5,rim)
  const count = nose ? 1 : 18, span = (length-0.3)/count
  for (let i=0; i<=count; i++) {
    const x = 0.15+i*span
    box(x-0.1,14.11,0.12,x+0.1,14.9,0.32,copper)
    box(x-0.14,14.72,0.21,x+0.14,15.04,0.47,rim)
    if (i === count) continue
    for (let j=0; j<3; j++) {
      const c = x+(j+0.5)*span/3, w = span/6-0.11
      rectangle(c-w,14.27,c+w,14.69,0.188,trim)
      rectangle(c-w+0.04,14.32,c+w-0.04,14.64,0.202,copper)
    }
  }
}

function escape({ box, face }) {
  function deck(l,r,y) {
    box(l,y-0.12,0,r,y,1.03,iron)
    box(l,y+0.77,0.98,r,y+0.815,1.025,iron)
    for (let x=l; x<r; x+=0.23) box(x,y,0.99,x+0.027,y+0.78,1.02,iron)
    for (const x of [l,r]) {
      box(x-0.025,y+0.77,0,x+0.025,y+0.82,1.03,iron)
      box(x-0.025,y,0.98,x+0.025,y+0.79,1.03,iron)
      face([[x,y-0.74,0],[x,y-0.66,0],[x,y-0.1,0.92],[x,y-0.18,0.92]],iron)
    }
  }
  deck(47.58,51.26,11.8)
  deck(47.58,51.26,9.0)
  deck(48.55,51.35,6.06)
  for (const x of [49.06,49.54]) box(x,6.05,1.03,x+0.04,12.49,1.08,iron)
  for (let i=0; i<19; i++) box(49.09,6.38+i*0.31,1.04,49.55,6.41+i*0.31,1.07,iron)
  // Stop the flight above the existing sign and awning volume. No new
  // sidewalk columns or street-level access claimed from the photograph.
  box(44.9,4.32,0,46.1,4.46,1.02,iron)
  for (let i=0; i<10; i++) {
    const x = 46.1+i*0.245, y = 4.46+(i+1)*0.16
    box(x,y-0.07,0.04,x+0.245,y,1.02,iron)
    box(x,y,0.97,x+0.03,y+0.75,1.01,iron)
  }
  for (const z of [0.08,1.01]) {
    face([[46.1,4.34,z],[48.55,5.94,z],[48.55,6.14,z],[46.1,4.54,z]],iron)
    face([[46.1,5.28,z],[48.55,6.88,z],[48.55,6.94,z],[46.1,5.34,z]],iron)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const [a,b,c] = ring
  const hudson = rowFrame(batch, a, b, grade), tip = rowFrame(batch, b, c, grade)
  const unit = TILE/4096, u = unit*(b[0]-a[0])/hudson.length, v = unit*(b[1]-a[1])/hudson.length
  const [height, sx, sd] = fit.roof
  const roof = ring.map(([X,Z]) => {
    const dx = (X-a[0])*unit, dz = (Z-a[1])*unit
    const x = u*dx+v*dz, d = v*dx-u*dz
    return [x,height+sx*x+sd*d,-d]
  })
  hudson.face(roof,0x827972)
  for (let i=0; i<4; i++) {
    const j = (i+1)%4
    generic(batch,ring[i],ring[j],i<2 ? 3.45 : fit.coping)
    if (i < 2) {
      const p = roof[i], q = roof[j]
      const top = ([x,,z]) => [x,fit.coping,z]
      hudson.face([p,q,top(q),top(p)],reveal)
    }
  }
  elevation(hudson,fit.bays,fit.openings,false)
  elevation(tip,[tip.length/2],fit.openings,true)
  escape(hudson)
}
