import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68
const clay = 0xb39365, light = 0xd1b68a, cap = 0xf4e3c3, roof = 0x887b6e
const rib = 0xb08754, inset = 0x846346, frame = 0x713f30, sash = 0x382e2b, iron = 0x393737
const rectangle = (l, d, r, D) => [[l,d], [r,d], [r,D], [l,D]]

// Two crossing bars with the corners filled only as far as the next setback.
function cross(l, d, r, D, a, b, c, e, inner) {
  const [L,F,R,B] = inner
  return [[L,F], [a,F], [a,d], [b,d], [b,F], [R,F], [R,c], [r,c], [r,e], [R,e],
    [R,B], [b,B], [b,D], [a,D], [a,B], [L,B], [L,e], [l,e], [l,c], [L,c]]
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
}

function stack(f, x, rows, bottom, top, vent = false) {
  // Narrow ribs run past the sill and into the next spandrel.
  panel(f,x-0.48,bottom,x+0.48,top,0.024,inset)
  for (const u of [-0.39,-0.13,0.13,0.39]) {
    f.box(x+u-0.075,bottom,0.018,x+u+0.075,top,0.068,rib)
  }
  rows.forEach((y,i) => {
    const grille = vent && i === rows.length-1
    f.box(x-0.47,y-0.91,0.045,x+0.47,y+0.91,0.098,frame)
    panel(f,x-0.411,y-0.84,x+0.411,y+0.84,0.122,grille ? iron : 0x536179,grille ? 0 : 9.375)
    f.box(x-0.445,y-0.915,0.09,x+0.445,y-0.848,0.185,sash)
    if (grille) {
      for (let k=-6;k<=6;k++) panel(f,x-0.405,y+k*0.12,x+0.405,y+k*0.12+0.04,0.139,0x605848)
    } else panel(f,x-0.408,y-0.056,x+0.408,y+0.036,0.142,sash)
  })
}

function crest(f, center, w, y) {
  for (const sign of [-1,1]) {
    const x = center+sign*(w/2-0.65)
    f.box(x-0.65,y-0.47,0,x+0.65,y+0.04,0.12,cap)
    for (let i = 0; i < 3; i++) {
      const X = center+sign*(0.45+i*0.35)
      f.box(X-0.073,y-0.81,0,X+0.073,y+0.09,0.105,iron)
    }
  }
  f.box(center-0.23,y-1,-0.62,center+0.23,y+0.51,0.17,rib)
  f.box(center-0.235,y-0.04,-0.66,center+0.235,y+0.53,0.21,cap)
}

function riverside(wall, west) {
  // In the Riverside frame the viewer's right runs toward West 103rd (-d).
  const ends = [[52,63.1],[52,60.4],[64,75.1],[75.1,80],[81.3,90.3]]
  west.forEach(([x,axes,rows],i) => {
    const f = wall([x,0],[x,-1])
    for (const d of axes) stack(f,-d,rows,...ends[i])
  })
  for (const [x,d,w,y] of [[1.85,14.4,6.8,64],[6.65,14.275,6.35,81.1],[9.15,14.25,6.3,91]]) {
    const f = wall([x,0],[x,-1])
    crest(f,-d,w,y)
    for (const t of [d-w/2,d+w/2]) f.box(-t-0.05,y-5,0,-t+0.05,y-0.46,0.085,light)
  }
  const mid = wall([6.65,0],[6.65,-1])
  for (const x of [-19.2,-9.6]) mid.box(x-0.78,76.6,0,x+0.78,77,0.075,cap)
  const top = wall([9.15,0],[9.15,-1])
  top.box(-14.55,81.1,0,-14.18,91,0.23,clay)
}

function northReturn(wall) {
  for (const [d,axes,rows,lo,hi] of [
    [20,[8.55,10.86],[63.32,66.6,69.9,73.25],61.15,76.25],
    [21.6,[14.55,16.04,18.9],[66.6,69.9,73.25],64.1,76.25],
    [19.4,[9.9,11.43],[78.1,81.55,85.25],77.1,87.5],
  ]) {
    const f = wall([0,d],[-1,d])
    for (const x of axes) stack(f,-x,rows,lo,hi,d===19.4)
    for (const x of [axes[0]-0.73,axes.at(-1)+0.73]) {
      f.box(-x-0.08,lo,0,-x+0.08,hi,0.13,rib)
      f.box(-x-0.1,hi,0,-x+0.1,hi+0.5,0.18,cap)
    }
  }
}

export function draw(batch, { ring, fit }) {
  // Local coordinates are metres right and inward from the West 103rd edge.
  const [a,b] = ring, unit = TILE/4096, span = Math.hypot(b[0]-a[0],b[1]-a[1])
  const u = (b[0]-a[0])/span, v = (b[1]-a[1])/span
  const world = ([x,d]) => [a[0]+(x*u+d*v)/unit, a[1]+(x*v-d*u)/unit]
  const wall = (p,q) => rowFrame(batch,world(p),world(q),grade)
  const base = rowFrame(batch,a,b,grade)
  const outline = ring.map(([x,z]) => [unit*((x-a[0])*u+(z-a[1])*v),unit*((x-a[0])*v-(z-a[1])*u)])

  function tier(poly, lo, hi, color, generic = false) {
    const ids = earcut(poly.flat())
    for (let i=0;i<ids.length;i+=3) {
      const corners = ids.slice(i,i+3).map(j=>[poly[j][0],hi,-poly[j][1]])
      base.face(corners,roof,5)
    }
    poly.forEach((p,i) => {
      const q = poly[(i+1)%poly.length], f = wall(p,q)
      if (!generic) {
        panel(f,0,lo,f.length,hi,0,color)
        return
      }
      // Below the crop retain procedural masonry bays, not a claimed opening survey.
      const plan = wallPlan(f.length,hi+grade,1,0,0,1929)
      const vertex = (t,h,x) => {
        const [X,Z] = world(t)
        return batch.vertex(X*unit,h+grade,Z*unit,color,1,plan.code,x)
      }
      const l = plan.left, r = l+plan.bays
      batch.quad(vertex(p,lo,l),vertex(q,lo,r),vertex(q,hi,r),vertex(p,hi,l))
    })
  }

  tier(outline,-0.8,9.28,clay,true)
  tier(rectangle(0,0.2,30.45,33.55),9.28,13.15,clay,true)
  tier(rectangle(30.45,0.2,32.55,28.55),9.28,13.15,clay,true)
  tier(rectangle(0,0.2,32.55,28.55),13.15,51.88,clay,true)
  tier(cross(1.85,2.3,30.5,26.3,11.2,21.3,9,19.65,[3.1,3.2,29.4,25.25]),51.88,55.15,clay)
  tier(cross(1.85,2.3,30.5,26.3,11.2,21.3,9,19.65,[5.25,5.2,27.95,23.3]),55.15,61,clay)
  tier(cross(1.85,2.3,30.5,26.3,12.2,20,11,17.8,[6.65,8.8,25.4,20]),61,64,clay)
  tier([[6.65,8.8],[12.2,8.8],[12.2,7],[20,7],[20,8.8],[25.4,8.8],
    [25.4,20],[20,20],[20,21.6],[12.2,21.6],[12.2,20],[6.65,20]],64,77,light)
  tier(cross(6.65,7,25.4,21.6,12.2,20,11.1,17.45,[9.15,8.8,22.85,19.4]),77,81.1,light)
  tier(rectangle(9.15,8.8,22.85,19.4),81.1,87.5,light)
  tier(cross(9.15,8.8,22.85,19.4,12.2,20,11.1,17.4,[11.1,10.8,21.2,18.35]),87.5,91,light)
  tier(rectangle(12.15,11.05,20.7,17.65),91,93.7,iron)
  tier(rectangle(13.45,11.7,19.2,16.95),93.7,96.1,iron)
  tier(rectangle(14.8,12.52,17.97,15.8),96.1,98.75,iron)
  for (const x of [14.92,16.38,17.82]) base.box(x-0.16,96,-15.93,x+0.16,98.81,-12.4,0x2b2929)

  riverside(wall,fit.west)
  northReturn(wall)
}
