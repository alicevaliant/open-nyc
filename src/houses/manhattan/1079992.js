import { rowFrame } from '../../row-frame.js'
import { twoCenteredLancet } from '../../kit/two-centered-lancet.js'

const stone = 0x978b7c, trim = 0xd3b7a4, cap = 0xead2ba, sand = 0xbe9f90
const shadow = 0x63524c, iron = 0x352f2e, lead = 0x92aba6, glass = 0x26393c

// A two-centred pointed arch. Run a reveal back from its rim; the recessed
// field in the side bays is plaster, not glazing.
function lancet({ face, box }, x, sill, spring, top, radius, band, depth, field) {
  const { points, radius: arcRadius } = twoCenteredLancet({
    halfSpan: radius, rise: top - spring, segments: 10, spacing: 'angle',
  })
  const recess = depth * 0.25
  const rect = (l, b, r, t, z, col) => face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], col)
  rect(x-radius, sill, x+radius, spring, recess, field)
  for (const sign of [-1, 1]) {
    const j = x + sign * radius
    const edge = j + sign * band
    box(Math.min(j, edge), sill, 0, Math.max(j, edge), spring, depth, sand)
    box(j - band, spring - 0.1, 0, j + band, spring + 0.06, depth + 0.07, trim)
    // Keep the cathedral’s rim wider at the spring line and raised at the cusp.
    const p = (i, b, z) => {
      const [dx, dy] = points[i]
      return [x + sign * dx * (1 + b / radius), spring + dy * (1 + b / arcRadius), z]
    }
    for (let i = 0; i < points.length - 1; i++) {
      const next = i + 1
      face([[x,spring,recess],p(i,0,recess),p(next,0,recess)], field)
      face([p(i,0,recess),p(i,0,depth),p(next,0,depth),p(next,0,recess)], shadow)
      face([p(i,0,depth),p(i,band,depth),p(next,band,depth),p(next,0,depth)], i % 3 ? trim : cap)
      face([p(i,band,depth),p(i,band,0),p(next,band,0),p(next,band,depth)], sand)
    }
  }
  box(x-radius-band,sill-0.18,0,x+radius+band,sill,depth+0.06,trim)
}

function rose({face}, x, y, r, z, rim) {
  const p = (a, f, t = z) => [x+r*f*Math.cos(a*Math.PI/16), y+r*f*Math.sin(a*Math.PI/16), t]
  for (let i=0; i<32; i++) {
    face([[x,y,z],p(i,0.83),p(i+1,0.83)], i%4 ? glass : 0x425556)
    face([p(i,0.83),p(i,1),p(i+1,1),p(i+1,0.83)],rim)
    if (!(i%4)) {
      face([p(i,0.2,z+0.02),p(i,0.86,z+0.02),p(i+0.44,0.86,z+0.02),p(i+1.6,0.2,z+0.02)],lead)
      face([[x,y,z+0.03],p(i,0.23,z+0.03),p(i+4,0.23,z+0.03)],cap)
    }
  }
}

export function draw(m, spec) {
  const [a,b,c,d,e] = spec.ring
  const f = rowFrame(m,a,b,-0.68), { face,box,length:w } = f
  const mid = w / 2
  const { eave, ridge } = spec.fit
  const gable = (x) => ridge - Math.abs(x-mid)*(ridge-eave)/mid
  // The separate corner belfry and small side volumes stay in the tile.
  for (const [l,r] of [[b,c],[d,e],[e,a]]) {
    const side = rowFrame(m,l,r,-0.68)
    side.face([[0,-1,0],[side.length,-1,0],[side.length,eave,0],[0,eave,0]], stone, -1, 0.83)
    side.box(0,eave-0.4,0,side.length,eave,0.24,trim)
    if (l === b) {
      // Only the first return bay is legible in the photograph.
      lancet(side, 3.43, 3.58, 11.63, 13.66, 1.38, 0.24, 0.36, iron)
      for (const cx of [2.82,4.04]) {
        lancet(side,cx,3.8,11.08,11.93,0.51,0.08,0.41,glass)
        for (let i=1;i<=7;i++) side.box(cx-0.5,3.8+i*0.94,0.11,cx+0.5,3.87+i*0.94,0.17,shadow)
      }
      rose(side,3.43,12.31,0.65,0.21,sand)
      side.box(0,8.84,0,1.81,9.1,0.3,trim)
      side.box(5.05,8.84,0,side.length,9.1,0.3,trim)
      side.box(0,3.35,0,side.length,3.57,0.26,trim)
    }
  }
  const depth = 46.79962, drift = 0.41364
  for (const [q,z] of [[0,0],[drift,-depth]]) {
    face([[q,-1,z],[q+w,-1,z],[q+w,eave,z],[q,eave,z]],stone,-1)
    face([[q,eave,z],[q+w,eave,z],[q+mid,ridge,z]],stone,-1)
  }
  for (const x of [0,w]) {
    face([[x,eave,0],[mid,ridge,0],[mid+drift,ridge,-depth],[x+drift,eave,-depth]],0x675e5b,5)
    for (const [lo,hi,z,col] of [[-0.94,-0.66,0.23,shadow],[-0.66,-0.23,0.36,trim],[-0.23,0.07,0.49,cap]]) {
      const p = (t,h,s) => [t,gable(t)+h,s]
      face([p(x,lo,z),p(mid,lo,z),p(mid,hi,z),p(x,hi,z)],col)
      face([p(x,hi,0),p(mid,hi,0),p(mid,hi,z),p(x,hi,z)],sand)
    }
    for (let i=1; i<29; i++) {
      const t = mid + (x-mid)*i/29
      box(t-0.1,gable(t)-1.04,0,t+0.1,gable(t)-0.72,0.28,sand)
    }
    const sign = x ? 1 : -1
    const bay = mid + sign*8.44
    lancet(f,bay,3.56,6.52,8.38,1.27,0.27,0.37,sand)
    lancet(f,bay,9.12,11.78,13.7,1.27,0.27,0.37,sand)
    for (const t of [mid+sign*4.94,mid+sign*(mid-0.81)]) {
      box(t-0.55,-0.25,0,t+0.55,gable(t)-1.32,0.38,trim)
      box(t-0.28,2.17,0.38,t+0.28,gable(t)-1.54,0.397,stone,-1)
    }
    box(Math.min(x,mid+sign*4.39),8.84,0,Math.max(x,mid+sign*4.39),9.1,0.51,trim)
  }
  box(0,0,0,w,1.97,0.15,shadow)
  box(0,1.97,0,w,2.14,0.28,cap)
  lancet(f,mid,7.34,12.92,17.33,2.61,0.49,0.58,iron)
  for (const x of [mid-1.56,mid,mid+1.56]) {
    lancet(f,x,7.55,12.1,13.34,0.69,0.1,0.66,glass)
    for (let i=1; i<=5; i++) box(x-0.69,7.55+i*0.8,0.18,x+0.69,7.61+i*0.8,0.25,lead)
  }
  rose(f,mid,14.49,1.25,0.35,lead)
  rose(f,mid,21,1.3,0.17,trim)
  box(mid-0.09,17.6,0,mid+0.09,19.08,0.45,cap)
  box(mid-0.47,18.45,0.02,mid+0.47,18.6,0.46,cap)
  // Paired leaves below a dark transom. The low rail returns along the stair.
  lancet(f,mid,2.23,5.13,6.92,1.37,0.46,0.73,iron)
  for (const side of [-1,1]) {
    const x = mid + side*0.62
    box(x-0.6,2.16,0.19,x+0.6,5.08,0.28,0x67262a)
    box(x-0.51,2.5,0.28,x+0.51,4.9,0.33,0x843236)
    box(mid+side*2.39-0.4,0,0,mid+side*2.39+0.4,7.15,0.66,trim)
    const post = mid+side*1.93
    for (let i=0; i<12; i++) {
      const z = 3.84-i*0.26, h = 1.17+i*0.185
      box(post-0.03,0,z-0.05,post+0.03,h,z+0.05,iron)
      box(post-0.07,h-0.08,z-0.24,post+0.07,h,z+0.04,iron)
    }
    const a = side < 0 ? 0 : mid+2.1, b = side < 0 ? mid-2.1 : w
    for (const h of [0.4,1.84,2.07]) box(a,h,1.2,b,h+0.075,1.28,iron)
    for (let x=a; x<=b; x+=0.23) box(x,0,1.21,x+0.043,2.17,1.26,iron)
  }
  for (let i=0;i<12;i++) box(mid-1.89,i*0.185,0.3,mid+1.89,(i+1)*0.185,3.88-i*0.26, i%2 ? sand : trim)
}
