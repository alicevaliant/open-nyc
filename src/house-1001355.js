import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const wall = 0xa15540, terra = 0xc27552, lip = 0xdf956f, inset = 0x70382f
const iron = 0x343744, edge = 0x62616a, coal = 0x222430

// Two separate drops in the laser profile: the street court over the portal
// and a much deeper, enclosed shaft. Follow the tapered side lot lines.
function decks(f, ring) {
  const [a, b, c, d] = ring
  const unit = TILE / 4096, u = (b[0]-a[0])*unit/f.length, v = (b[1]-a[1])*unit/f.length
  function local([x,z]) {
    return [(u*(x-a[0])+v*(z-a[1]))*unit, (v*(x-a[0])-u*(z-a[1]))*unit]
  }
  const [lx,ld] = local(d), [rx,rd] = local(c)
  const left = z => [lx*z/ld,z], right = z => [f.length+(rx-f.length)*z/rd,z]
  const rear = x => [x,ld+(x-lx)*(rd-ld)/(rx-lx)]
  function slab(points, height) {
    const top = points.map(([x,z])=>[x,height,-z])
    f.face(top, 0x756c65, 5)
    for (let i=0;i<4;i++) {
      const a = top[i], b = top[(i+1)%4]
      const near = points[i][1]===0 && points[(i+1)%4][1]===0
      f.face([a,b,[b[0],-1.2,b[2]],[a[0],-1.2,a[2]]],wall,0,near ? 1 : 0.86)
    }
  }
  slab([left(0),[21.6,0],[21.6,6.1],left(6.1)],49.55)
  slab([[21.6,0],[27.6,0],[27.6,6.1],[21.6,6.1]],16.55)
  slab([[27.6,0],right(0),right(6.1),[27.6,6.1]],50.06)
  slab([left(6.1),[29,6.1],[29,12],left(12)],49.54)
  slab([[29,6.1],right(6.1),right(7.6),[29,7.6]],50.06)
  slab([[29,7.6],right(7.6),right(12),[29,12]],47.24)
  slab([left(12),[25,12],rear(25),[lx,ld]],48.73)
  slab([[25,12],[29,12],[29,21],[25,21]],11.56)
  slab([[25,21],[29,21],rear(29),rear(25)],49.54)
  slab([[29,12],[33,12],rear(33),rear(29)],50.89)
  slab([[33,12],right(12),right(20),[33,20]],48.17)
  slab([[33,20],right(20),[rx,rd],rear(33)],47.27)
  f.box(11.7,49.48,-10.6,17.1,52.43,-3.6,0x8a7869)
}

function panel(f,l,y,r,h,z,color,kind=0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function gable(f,x,y,w,h,z,c) {
  f.face([[x-w,y,z],[x+w,y,z],[x,y+h,z]],c)
  f.face([[x-w*.76,y+.06,z+.02],[x+w*.76,y+.06,z+.02],[x,y+h*.79,z+.02]],inset)
}

function bay(f,x,openings,i) {
  panel(f,x-2.32,.14,x+2.32,4.45,.07,coal)
  for (let j=-1;j<=1;j++) {
    const m=x+j*1.44
    panel(f,m-.67,.28,m+.67,3.75,.09,0x334354,9.375)
    panel(f,m-.67,3.82,m+.67,4.28,.09,0x506273,9.375)
  }
  gable(f,x,10.24,2.33,.92,.49,edge)
  for (const [j,[y,h]] of openings.entries()) {
    const metal = j===0, w = metal ? .75 : .61
    for (const s of [-1,1]) {
      const mid = x+s*1.01
      panel(f,mid-w-.13,y-.12,mid+w+.13,h+.1,.05,metal ? coal : inset)
      panel(f,mid-w,y,mid+w,h,.085,[0x394052,0x526070,0x383743,0x454c5d][(i+j+s+1)%4],9.375)
      panel(f,mid-w,y+(h-y)*.53,mid+w,y+(h-y)*.53+.085,.13,edge)
      if(j===9) {
        for (const side of [-1,1]) {
          f.face([[mid,h,.15],[mid+side*w,h,.15],[mid+side*w,h-.44,.15]],terra)
        }
      }
    }
    f.box(x-1.94,y-.2,0,x+1.94,y,.34,metal?edge:terra)
    f.box(x-.19,y,.015,x+.19,h,.23,metal?edge:terra)
    f.box(x-1.9,h,.015,x+1.9,h+.135,.25,metal?edge:terra)
    for (const s of [-1,1]) {
      const p=x+s*1.79
      panel(f,p-.06,y,p+.06,h,.14,metal?edge:lip)
    }
    if(j===2 || j===6) gable(f,x,h+.04,1.9,.77,.38,lip)
    if(j===1 || j===4 || j===5 || j===8) {
      for(let k=-3;k<=3;k++) panel(f,x+k*.47-.11,h+.29,x+k*.47+.11,h+.59,.16,lip)
    }
  }
  gable(f,x,48.95,2.1,1.6,.33,terra)
  f.box(x-.13,50.03,-.18,x+.13,51.12,.2,terra)
}

function arcade(f,l,r,centers,openings) {
  for(const [y,h,z,c] of [[-1.15,11.45,.04,iron],[4.43,6.17,.22,iron],[6.09,6.26,.39,edge],
    [10.06,10.26,.52,edge],[11.27,11.54,.4,iron],[19.23,19.55,.31,terra],
    [23.1,23.46,.29,terra],[35,35.38,.36,terra],[39.11,39.49,.4,inset],
    [39.83,40.26,.85,terra],[40.26,40.4,.92,lip],[47.47,48.85,.29,terra],[48.82,49.09,.44,lip]]) {
    f.box(l,y,-.09,r,h,z,c)
  }
  for(let i=0;i<=centers.length;i++) {
    const x = !i ? l+.49 : i===centers.length ? r-.49 : (centers[i]+centers[i-1])/2
    for(const [y,h,z,w,c] of [[-.8,11.65,.52,.48,iron],[11.5,35.3,.42,.48,terra],
      [35.3,39.97,.5,.55,terra],[40.3,49.85,.39,.42,terra],[34.3,35.76,.69,.67,inset],
      [48.86,50.08,.46,.56,lip]]) f.box(x-w,y,-.07,x+w,h,z,c)
    panel(f,x-.29,.6,x+.29,10.92,.55,edge)
    panel(f,x-.16,11.78,x+.16,34.15,.46,wall)
    for (const k of [-1,1]) {
      f.box(x+k*.29-.045,11.78,.41,x+k*.29+.045,19.13,.49,lip)
      panel(f,x+k*.29-.045,20.11,x+k*.29+.045,34.11,.44,lip)
    }
    for(const y of [15.1,19.18,34.77,38.73,47.8]) panel(f,x-.33,y,x+.33,y+.35,.71,lip)
  }
  for(let x=l+.35;x<r-.2;x+=.77) f.box(x-.16,39.15,.34,x+.16,39.87,.78,lip)
  centers.forEach((x,i)=>bay(f,x,openings,i))
}

// Turn the pilaster around the acute corner, carrying the iron base,
// terracotta ribs, capitals and narrowing stack above the parapet.
function spindle(f) {
  const profile=[[-1,.91],[5.8,.91],[6.25,1.09],[6.6,.93],[11.12,.93],[11.47,1.04],
    [11.65,.94],[18.58,.94],[18.84,1.14],[19.16,1.14],[19.54,.9],[21,1.04],[21.23,.89],
    [34,.89],[34.71,1.17],[35.48,1.17],[35.8,.88],[39.61,.88],[40,1.28],[40.36,1.28],
    [40.48,.79],[45,.79],[45.35,.88],[45.66,.76],[49.53,.76],[49.88,.93],[50.29,.71],
    [51.03,.52],[51.26,.67],[51.64,.41],[52.13,.3],[52.66,.06]]
  function point([h,r],i) {
    const a=i*Math.PI/8
    return [.34+r*Math.cos(a),h,-.37+r*Math.sin(a)]
  }
  for(let i=0;i<16;i++) for(let j=1;j<profile.length;j++) {
    const a=profile[j-1], b=profile[j], base=b[0]<=11.47, band=b[1]>=1
    const c=base ? band ? edge : iron : band ? lip : terra
    f.face([point(a,i),point(a,i+1),point(b,i+1),point(b,i)],c,0,
      j===7 && i%2===0 ? .65 : .91+.16*Math.sin(i*Math.PI/8))
  }
}

export function draw(batch,{ring,fit}) {
  const f=rowFrame(batch,ring[0],ring[1],-.68)
  const park=rowFrame(batch,ring[3],ring[0],-.68)
  decks(f,ring)
  arcade(park,0,park.length,fit.parkCenters,fit.openings)
  arcade(f,0,21.6,fit.beekCenters.slice(0,3),fit.openings)
  arcade(f,27.6,f.length,fit.beekCenters.slice(3),fit.openings)
  f.box(21.6,-1,0,27.6,15.06,.15,iron)
  for (let i=0;i<4;i++) {
    const x=22.65+1.31*i
    panel(f,x-.57,.25,x+.57,4.55,.21,0x22293b,9.375)
    panel(f,x-.57,5.23,x+.57,14.27,.21,coal)
  }
  gable(f,24.6,14.76,3.15,1.91,.56,edge)
  spindle(f)
}
