import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const ashlar = 0xdfd8c9, trim = 0xf5f1e7, shade = 0xa69e90, iron = 0x292731
const glass = 0x33404c, door = 0x842332, dark = 0x28222a

// Christopher Street. In local coordinates +z is toward the pavement.
export function draw(m, { ring, fit }) {
  const [a, b] = ring
  const { face, box, length: w } = rowFrame(m, a, b, -0.68)
  const panel = (l,y,r,h,z,c,kind=0) =>
    face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],c,kind)
  const beam = (l,y,r,h,z,c) => box(l,y,0,r,h,z,c)
  const ux = (b[0]-a[0])*TILE/4096/w, uz = (b[1]-a[1])*TILE/4096/w
  const roof = (x,z) => [x, fit.peak-fit.pitch*Math.abs(x-fit.ridgeX)-z*fit.risePerMetre,z]
  const [fl,fr,rr,rl] = ring.map(([x,z]) => roof(
    ((x-a[0])*ux+(z-a[1])*uz)*TILE/4096, ((z-a[1])*ux-(x-a[0])*uz)*TILE/4096))
  const top = roof(fit.ridgeX,0)
  const back = roof(fit.ridgeX,rl[2]+(rr[2]-rl[2])*(fit.ridgeX-rl[0])/(rr[0]-rl[0]))
  face([fl,top,back,rl],0x5a5651)
  face([top,fr,rr,back],0x6a655f)
  const base = ([x,,z]) => [x,-0.6,z]
  for (const [l,r] of [[fr,rr],[rr,back],[back,rl],[rl,fl]])
    face([base(l),base(r),r,l],0xc7bfac,0,0.84)
  face([fl,top,fr],ashlar)

  function arch(x,y,r,s,h,entry) {
    const z = entry ? -0.49 : -0.19
    const arc = (i,t,d) => [x-t*Math.cos(i*Math.PI/24),s+t*Math.sin(i*Math.PI/24),d]
    for (let i=0;i<24;i++) {
      const strip = (a,b,d,e,c) => face([arc(i,a,d),arc(i+1,a,d),arc(i+1,b,e),arc(i,b,e)],c)
      const a=arc(i,r,0), b=arc(i+1,r,0)
      face([a,b,[b[0],h,0],[a[0],h,0]],ashlar)
      strip(r,r,z,0,shade)
      face([[x,s,z],arc(i,r,z),arc(i+1,r,z)],entry ? dark : glass,entry ? 0 : 9.375)
      strip(r,r+0.13,0.07,0.07,trim)
      strip(r+0.13,r+0.27,0.07,0.15,shade)
      strip(r+0.27,r+0.35,0.15,0.15,trim)
      strip(r+0.35,r+0.35,0.15,0,shade)
    }
    for (const t of [x-r,x+r]) {
      face([[t,y,0],[t,s,0],[t,s,z],[t,y,z]],shade)
      beam(t-0.17,s-0.13,t+0.17,s+0.03,0.18,trim)
    }
    panel(x-r,y,x+r,s,z,entry ? dark : glass,entry ? 0 : 9.375)
    if (entry) {
      const open = x===fit.centres[0]
      for (const sign of [-1,1]) {
        const t = x+sign*r*(open ? 0.93 : 0.5), span = open ? 0.065 : r*0.488
        box(t-span,y,z,t+span,s,open ? -0.08 : -0.32,door)
        if (!open) {
          for (const [lo,hi] of [[1.04,1.76],[1.94,3.64]]) {
            panel(t-0.38,lo,t+0.38,hi,-0.31,0x581e26)
            panel(t-0.34,lo+0.04,t+0.34,hi-0.30,-0.3,lo>1.1 ? dark : door)
          }
          box(t-sign*0.35,1.91,-0.32,t-sign*0.35+0.04,2.21,-0.23,0xb39c69)
        }
      }
    } else {
      face([[x-r,y,0],[x+r,y,0],[x+r,y,z],[x-r,y,z]],shade)
      for (const t of [x-r-0.13,x+r]) beam(t,y,t+0.13,s,0.085,trim)
      for (const t of [s-0.74,s-0.05]) box(x-r,t,z,x+r,t+0.052,-0.09,trim)
      beam(x-r-0.22,y-0.1,x+r+0.22,y,0.16,trim)
    }
  }
  for (const [entry,y,r,s,h] of [[true,0.82,1.04,3.95,6.15],[false,6.38,0.84,8.42,9.82]]) {
    panel(0,entry ? -0.6 : 6.15,w,y,0,ashlar)
    let start=0
    for (const x of [...fit.centres,w+r]) {
      panel(start,y,x-r,h,0,ashlar)
      if (entry) {
        beam(start,3.8,x-r,3.95,0.14,trim)
        for (let t=1.2;t<3.8;t+=0.42) panel(start,t,x-r,t+0.024,0.03,shade)
      }
      if (x<w) arch(x,y,r,s,h,entry)
      start=x+r
    }
  }
  for (const t of [6.15,10.1,10.91]) {
    beam(-0.09,t-0.2,w+0.09,t-0.09,0.17,shade)
    beam(-0.18,t-0.09,w+0.18,t+0.075,0.35,trim)
  }
  box(0,9.82,-0.12,w,10.78,0.04,ashlar)
  for (let t=0;t<w-0.1;t+=0.18) beam(t,9.84,t+0.084,9.94,0.22,trim)
  for (const x of [2.05,6.16,10.99,15.02]) {
    beam(x-0.29,6.22,x+0.29,9.86,0.11,trim)
    for (let t=x-0.19;t<x+0.24;t+=0.095) panel(t,6.37,t+0.042,9.75,0.119,shade)
    beam(x-0.36,9.7,x+0.36,9.89,0.24,trim)
    beam(x-0.29,10.18,x+0.29,10.66,0.125,trim)
    beam(x-0.115,10.30,x+0.115,10.54,0.16,shade)
  }
  // Pediment, attic light and the paired masonry curls.
  const cx=8.42
  face([[1.7,10.96,0.09],[cx,14.16,0.09],[15.14,10.96,0.09]],ashlar)
  for (const sign of [-1,1]) {
    const end=cx+sign*6.72
    face([[cx,14.16,0.25],[end,10.96,0.25],[end,10.73,0.25],[cx,13.93,0.25]],trim)
    face([[cx,14.16,0.25],[end,10.96,0.25],[end,10.96,-0.36],[cx,14.16,-0.36]],shade)
    beam(cx+sign*0.93-0.085,11,cx+sign*0.93+0.085,12.49,0.26,trim)
    const curl = (i,d) => {
      const r=0.09+0.023*i+d
      return [cx+sign*(1.69+r*Math.cos(i*0.38)),11.5+r*Math.sin(i*0.38),0.22]
    }
    for(let i=0;i<19;i++) face([curl(i,0),curl(i,0.07),curl(i+1,0.07),curl(i+1,0)],shade)
  }
  beam(cx-1.67,12.42,cx+1.67,12.56,0.32,trim)
  panel(cx-0.69,11,cx+0.69,11.48,0.14,glass,9.375)
  const fan = i => [cx+0.69*Math.cos(i*Math.PI/16),11.48+0.69*Math.sin(i*Math.PI/16),0.14]
  for(let i=0;i<16;i++) face([[cx,11.48,0.14],fan(i),fan(i+1)],glass,9.375)
  for(const t of [cx-0.32,cx,cx+0.32]) beam(t,11,t+0.04,12,0.16,trim)

  const tx=8.1, tz=-2.55
  const point = (i,r,h) => [tx+r*Math.sin((i-0.5)*Math.PI/4),h,tz+r*Math.cos((i-0.5)*Math.PI/4)]
  for(let i=0;i<8;i++) {
    const tier = (r,y,s,h,c) => face([point(i,r,y),point(i+1,r,y),point(i+1,s,h),point(i,s,h)],c,0,0.91+0.08*Math.cos(i))
    tier(2.47,11.9,2.47,15,ashlar)
    tier(2.62,14.93,2.62,15.14,shade)
    tier(2.35,15.14,2.35,19.05,trim)
    const louver = (f,h,r=2.38) => point(i,r,h).map((v,k)=>v*(1-f)+point(i+1,r,h)[k]*f)
    const slat = (l,y,r,h,c,t) => face([louver(l,y,t),louver(r,y,t),louver(r,h,t),louver(l,h,t)],c)
    slat(0.13,16.16,0.87,18.48,dark)
    for (let t=16.24;t<18.48;t+=0.17) slat(0.14,t,0.86,t+0.05,shade,2.41)
    for(let j=0;j<10;j++) {
      const cap = t => louver(0.5+0.37*Math.cos(t),18.48+0.38*Math.sin(t))
      face([louver(0.5,18.48),cap(j*Math.PI/10),cap((j+1)*Math.PI/10)],dark)
    }
    tier(2.35,18.96,2.72,19.08,shade)
    tier(2.72,19.08,2.72,19.22,trim)
    tier(2.72,19.22,1.98,19.34,shade)
    tier(1.98,19.34,1.63,20.05,0xb16b4c)
    tier(1.63,20.05,0.5,20.64,0xd18c64)
    tier(0.5,20.64,0.08,22.75,0xc78658)
  }
  box(tx-0.05,22.69,tz-0.05,tx+0.05,24.12,tz+0.05,trim)
  box(tx-0.48,23.61,tz-0.05,tx+0.48,23.71,tz+0.05,trim)
  for(let i=0;i<5;i++) box(0,-0.24,0,w,0.82-i*0.164,1.2+i*0.28,shade)
  for(const [l,r] of [[0,2.57],[4.87,w]]) {
    for (let t=l;t<r;t+=0.18) box(t,0,2.38,t+0.035,2.97,2.42,iron)
    for (const t of [0.17,2.67,2.79]) box(l,t,2.37,r,t+0.042,2.44,iron)
  }
}
