import { rowFrame } from '../../row-frame.js'

const brick = 0xb27d67, end = 0x916657, trim = 0xdfcbb0, frame = 0x373438,
  glass = 0x657d86, silver = 0xaeb8b7, rail = 0x302e2e

function tank({ box, face }) {
  const x = 17, z = -8.7
  for (const dx of [-1.25, 1.25]) for (const dz of [-1.25, 1.25]) {
    box(x+dx-0.1,47,z+dz-0.1,x+dx+0.1,57.6,z+dz+0.1,frame)
    const brace = (s, y, w) => [x + s * dx + w, y, z + dz]
    face([brace(-1,47,0),brace(-1,47,0.14),brace(1,57.6,0.14),brace(1,57.6,0)],silver)
  }
  const p = (i,r,y) => [x+r*Math.sin(i*Math.PI/10),y,z+r*Math.cos(i*Math.PI/10)]
  for (let i=0;i<20;i++) {
    const light = 0.75+0.25*Math.cos((i-3)*Math.PI/10)
    face([p(i,2.08,57.5),p(i+1,2.08,57.5),p(i+1,2.08,61.9),p(i,2.08,61.9)],silver,0,light)
    face([p(i,2.1,61.9),p(i+1,2.1,61.9),p(0,0,62.8)],0x858786,5,light)
    face([p(i,2.08,57.5),p(i+1,2.08,57.5),p(0,0,57.5)],frame)
    for (let j=0;j<8;j++) {
      const h = 57.5+j*0.615
      face([p(i,2.11,h),p(i+1,2.11,h),p(i+1,2.11,h+0.07),p(i,2.11,h+0.07)],0x666c71)
    }
  }
}

export function draw(batch, {ring,fit}) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68), {face,box,length:w} = f
  // Front to back section; the deepest part of the lot is only one storey tall.
  for (const [near,far,h] of fit.section) {
    const l = -0.0036 * near, r = w+l
    box(l,-1.4,-far,r,h-0.1,-near,brick)
    box(l,h-0.1,-far,r,h,-near,0x827871,5)
  }
  const [l,r] = fit.central
  box(l,38.78,-4.65,r,44.33,-3,brick)
  for (const [a,b,h,d] of [[0,w,19,0],[0,l,39.9,3],[r,w,39.9,3],[l,r,45.45,3],
    [0,l,45.45,4.65],[r,w,45.45,4.65]]) {
    box(a,h-1.2,-d-0.36,b,h,-d+0.012,brick)
    box(a,h-0.23,-d-0.37,b,h-0.12,0.09-d,frame)
    box(a,h-0.12,-d-0.42,b,h,0.14-d,trim)
  }
  for (const a of [l,r-0.3]) box(a,44.33,-4.65,a+0.3,45.45,-3,end)
  box(0,44.3,-15.35,2.2,47.05,-9.15,end,5)
  box(17.2,44.3,-15.35,19.6,47.03,-10.68,end,5)
  box(14.4,44.3,-10.68,19.6,47.05,-6.35,end,5)
  tank(f)

  function plane(a,b,c,d,z,color,kind=0) {
    face([[a,b,z],[c,b,z],[c,d,z],[a,d,z]],color,kind)
  }
  function sash(a,b,c,d,z,n,arch=false) {
    plane(a-0.07,b-0.06,c+0.07,d+0.06,z+0.027,frame)
    for (let j=0;j<n;j++) {
      const span=(c-a)/n, x=a+j*span
      plane(x+0.035,b+0.06,x+span-0.035,d-0.04,z+0.046,glass,9.375)
    }
    plane(a,b+0.59*(d-b),c,b+0.59*(d-b)+0.07,z+0.06,silver)
    box(a-0.09,b-0.11,z,c+0.09,b,z+0.17,trim)
    for(const x of [a-0.12,c+0.04]) box(x,b,z,x+0.08,d,z+0.11,end)
    if (!arch) {
      box(a-0.1,d,z,c+0.1,d+0.16,z+0.12,trim)
      return
    }
    const mid=(a+c)/2, rad=(c-a)/2
    const p=(i,r,dz)=>[mid+r*Math.cos(i*Math.PI/16),d+r*Math.sin(i*Math.PI/16),z+dz]
    for (let i=0;i<16;i++) {
      face([p(0,0,0.05),p(i,rad,0.05),p(i+1,rad,0.05)],glass,9.375)
      for (const [lo,hi,dz,col] of [[-0.06,0.05,0.08,frame],[0.05,0.18,0.15,i%2?end:brick]])
        face([p(i,rad+lo,dz),p(i,rad+hi,dz),p(i+1,rad+hi,dz),p(i+1,rad+lo,dz)],col)
    }
    plane(a,d-0.05,c,d+0.05,z+0.11,silver)
    plane(mid-0.045,d,mid+0.045,d+rad,z+0.12,silver)
  }
  function grille(x,y,z) {
    plane(x-0.42,y,x+0.42,y+0.47,z+0.05,trim)
    for (let i=0;i<5;i++) plane(x-0.32,y+0.08+i*0.07,x+0.32,y+0.12+i*0.07,z+0.07,end)
  }
  // Three round-headed transoms, with plain glazing below the fascia.
  for (const x of fit.archCenters) {
    sash(x-1.82,3.9,x+1.82,4.94,0,3,true)
    sash(x-1.82,0.12,x+1.82,3.14,0,3)
  }
  box(1.4,3.13,0,14.92,3.92,0.23,frame)
  for (const y of [7.85,10.55,13.25]) {
    // The third bay's head survives through foliage; repeat its pattern at the second.
    for (const x of [1.1,6.7,11.08,17.02]) {
      sash(x,y,x+2.55,y+1.85,0,3)
      box(x,y+0.86,0.16,x+2.55,y+0.93,0.23,silver)
      for (let i=0;i<=10;i++) plane(x+i*0.25,y,x+0.04+i*0.25,y+0.87,0.18,rail)
    }
    for (const x of [5.04,15.4]) grille(x,y+0.43,0)
  }
  for (const x of [2.65,6.86,12.15,17.58]) sash(x,16.18,x+1.08,17.87,0,1)
  box(6.4,18.37,0,14.6,18.55,0.35,trim)
  for (let i=0;i<8;i++) plane(6.5+i,18.55,7.43+i,19.37,0.3,glass,9.375)
  box(6.4,19.37,0.23,14.6,19.47,0.35,rail)

  for (let i=0;i<7;i++) {
    const y=20.12+i*2.76
    sash(0.94,y,i%2?2.04:3.28,y+1.74,-3,i%2?1:3)
    grille(3.3,y-0.64,-3)
  }
  for (const x of [1.1,16.72]) sash(x,40.55,x+1.06,42.39,-4.65,1)
  for (const x of [7.23,9.69,12.15]) sash(x-0.91,38.25,x+0.91,41.76,-3,2,true)

  function balcony(a,b,y,n) {
    sash(a+0.18,y,b-0.18,y+2.25,-3,n)
    box(a,y-0.26,-3,b,y,-2.07,trim)
    box(a,y-0.29,-3,b,y-0.2,-2.04,rail)
    for (const x of [a,b-0.08]) box(x,y,-3,x+0.08,y+2.52,-2.08,frame)
    for (let i=0;i<n;i++) {
      const pitch=(b-a)/n, x=a+i*pitch
      plane(x,y,x+pitch,y+2.47,-2.13,i%3?0x8ea7ad:0xb6c9c8,9.375)
      if (i%3===1) plane(x,y,x+pitch,y+0.77,-2.09,trim)
      box(x,y,-2.17,x+0.075,y+2.54,-2.02,rail)
    }
    for (const h of [0.83,2.48]) box(a,y+h,-2.19,b,y+h+0.09,-2,rail)
  }
  for (const y of fit.longDecks) {
    sash(5.5,y-2.62,14.38,y-0.56,-3,8)
    balcony(5.05,14.52,y,8)
  }
  for (const y of fit.shortDecks) {
    sash(15.26,y+2.8,19.64,y+4.83,-3,4)
    balcony(14.76,19.87,y,4)
  }
}
