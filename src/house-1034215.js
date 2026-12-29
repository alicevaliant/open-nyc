import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// West 44th Street. Elevation study from the balcony course to the copper cornice.
const brick = 0x904f44, pier = 0x84483e, recess = 0x552f2e, stone = 0xd9cbb6
const trim = 0xf0e7d5, relief = 0x998c80, bronze = 0x393a3d, copper = 0x476865
const bays = [2.48, 6.26, 8.84, 12.76]

function panel({ face }, l, y, r, h, z, color, material = 0) {
  face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, material)
}

function plaque({ face }, x, y, r, z) {
  const p = (i, radius, depth) => [x + radius * Math.cos(i*Math.PI/10), y + radius * Math.sin(i*Math.PI/10), depth]
  for (let i=0; i<20; i++) {
    face([[x,y,z],p(i,r,z),p(i+1,r,z)], stone)
    face([p(i,r,z),p(i+1,r,z),p(i+1,r+.09,z-.07),p(i,r+.09,z-.07)], trim)
  }
}

function wall(f) {
  const { box, face, length:w } = f
  // Cut each row into the wall; the side openings drop below the projecting hoods.
  const rows = [[12.7,14.36],[15.91,17.62],[18.90,20.70],[22.08,23.92],
    [25.22,27.02],[28.32,30.08],[32.04,33.46]]
  let prev = 11.6
  for (const [i,[sill,head]] of rows.entries()) {
    panel(f,0,prev,w,sill,0,brick)
    let edge = 0
    for (const [j,x] of bays.entries()) {
      const outer = j===0 || j===3, radius = i===0 ? .55 : .61
      const l=x-radius, r=x+radius, z=i===0 ? -.41 : -.31
      panel(f,edge,sill,l,head,0,brick)
      panel(f,l,sill,r,head,z,outer ? 0x3e525b : 0x597281,9.375)
      for (const t of [l,r]) {
        face([[t,sill,z],[t,sill,0],[t,head,0],[t,head,z]],recess)
        box(t-.035,sill,z,t+.035,head,z+.085,bronze)
      }
      face([[l,head,0],[r,head,0],[r,head,z],[l,head,z]],recess)
      const mid = sill + (head-sill)*.43
      box(l,mid,z,r,mid+.085,z+.075,bronze)
      box(l-.09,sill-.09,z,r+.09,sill,.13,trim)
      if (i>=1 && i<=4 && !(i===4 && outer))
        face([[x-.14,head,.07],[x+.14,head,.07],[x+.24,head+.63,.1],[x-.24,head+.63,.1]],stone)
      if(i===5) box(l-.2,head,-.12,r+.2,head+.19,.24,trim)
      edge=r
    }
    panel(f,edge,sill,w,head,0,brick)
    prev=head
  }
  panel(f,0,prev,w,35.12,0,brick)
  for (const x of [2.48,6.26,8.84,12.76]) {
    box(x-.85,30.27,-.04,x+.85,30.46,.13,relief)
    box(x-.97,30.46,-.04,x+.97,30.64,.22,trim)
  }
  for (const x of [4.49,10.73]) box(x-.12,15.24,-.1,x+.12,31.04,.076,pier)
  for (const h of [17.62,20.70,23.92,27.02,30.08]) box(7.3,h-.05,-.04,7.8,h,.07,recess)
  for (const x of [2.48,12.76]) {
    for (const y of [14.82,28.56]) {
      for (const [dy,r,d,col] of [[-.48,1.24,.66,relief],[-.31,1.39,.81,stone],[-.12,1.51,.94,trim]])
        box(x-r,y+dy,-.1,x+r,y+dy+.18,d,col)
      for (const t of [x-1,x+1]) bracket(f,t,y-.48,.66)
    }
    face([[x-1.4,14.89,.76],[x+1.4,14.89,.76],[x,15.38,.76]],stone)
    face([[x-.85,14.94,.8],[x+.85,14.94,.8],[x,15.23,.8]],relief)
    plaque(f,x,15.4,.09,.79)
    box(x-1.21,28.62,-.06,x+1.21,29.09,.55,stone)
    box(x-1.34,29.09,-.06,x+1.34,29.22,.65,trim)
    for(let i=-3;i<=3;i++) panel(f,x+i*.29-.074,28.7,x+i*.29+.074,28.96,.56,relief)
  }
}

function bracket(f, x, h, d) {
  const { box, face }=f
  const sides = [x-.16,x+.16]
  for (const t of sides)
    face([[t,h-1,0],[t,h-.96,.22],[t,h-.21,d],[t,h,0]],relief)
  face([[sides[0],h-.96,.22],[sides[1],h-.96,.22],[sides[1],h-.21,d],[sides[0],h-.21,d]],stone)
  box(x-.17,h-.25,0,x+.17,h,d,stone)
  box(x-.21,h-.13,.11,x+.21,h,d+.05,trim)
  plaque(f,x,h-.26,.085,d+.09)
}

function balcony(f) {
  const { box, face, length:w } = f
  for (const [h,d,c] of [[11.92,.25,relief],[12.16,.43,stone],[12.34,.58,trim],[14.11,.13,relief]])
    box(0,h,-.06,w,h+.18,d,c)
  for (const x of [.84,4.22,11.1,14.52]) plaque(f,x,13.41,.39,.19)
  for (const x of [1.63,3.33,5.44,7.08,8.02,9.66,11.92,13.6]) box(x-.12,12.53,0,x+.12,14.29,.2,stone)
  for (const x of [4.83,10.53]) bracket(f,x,14.37,1.03)
  box(4.45,14.37,-.06,10.91,14.64,1.14,stone)
  box(4.33,14.64,-.1,11.03,14.76,1.21,trim)
  for (const x of [4.48,10.18]) box(x,14.76,.03,x+.71,15.43,1.11,stone)
  for (let i=0;i<5;i++) {
    const l=5.19+.998*i
    box(l-.04,14.76,.94,l+.04,15.43,1.08,stone)
    for (const s of [-1,1]) {
      const a=l+.49-.42*s, b=l+.49+.42*s
      face([[a-.08,14.76,1.06],[a+.08,14.76,1.06],[b+.08,15.43,1.06],[b-.08,15.43,1.06]],trim)
    }
  }
  box(4.4,15.43,-.04,10.96,15.57,1.17,trim)
}

function cornice(f) {
  const { box, length:w } = f
  for(const [y,h,d,col] of [[31.13,.11,.25,stone],[31.24,.23,.35,trim],[31.47,.16,.19,relief],
    [31.63,.15,.29,trim],[33.58,.17,.29,stone],[34.42,.19,1.1,bronze],[34.61,.21,1.18,copper],
    [34.82,.17,1.34,bronze],[34.99,.14,1.37,copper]])
    box(0,y,-.12,w,y+h,d,col)
  for (const x of [2.48,12.76]) plaque(f,x,31.59,.18,.51)
  for (const x of [7.12,8.23]) {
    plaque(f,x,31.21,.13,.46)
    plaque(f,x,31.94,.13,.46)
  }
  box(7.58,30.84,.08,7.77,32.34,.46,stone)
  plaque(f,7.68,31.59,.48,.57)
  for(const x of [.85,2.41,4.14,10.98,12.73,14.42]) bracket(f,x,34.42,1.01)
  for(let i=0;i<29;i++) box(.15+i*.535,34.22,.06,.36+i*.535,34.42,.96,copper)
}

export function draw(batch, { ring, fit }) {
  const [a,b,c,d]=ring, f=rowFrame(batch,a,b,-.68)
  const { face, box, length:w }=f
  const dx=b[0]-a[0], dz=b[1]-a[1], unit=TILE/4096
  const norm=unit/Math.hypot(dx,dz)
  const rear=([x,z])=>[((x-a[0])*dx+(z-a[1])*dz)*norm,((x-a[0])*dz-(z-a[1])*dx)*norm]
  const [lo,end]=rear(d), [hi]=rear(c)
  // Keep a generic masonry finish below the photo crop.
  const base=(p,h,u)=>batch.vertex(p[0]*unit,h-.68,p[1]*unit,stone,.86,1,u)
  batch.quad(base(a,-1.36,0),base(b,-1.36,w),base(b,11.6,w),base(a,11.6,0))
  let left=0, right=w, z=0, last=35.12
  for (const [deep,h] of [[.54,35.12],[1.64,42.1],[5.46,fit.terrace],[9.36,fit.step],[end,fit.roof]]) {
    const l=lo*deep/end, r=w+(hi-w)*deep/end
    if(last!==h) panel(f,left,last,right,h,z,stone)
    for(const [x,y] of [[left,l],[right,r]])
      face([[x,-1.36,z],[y,-1.36,-deep],[y,h,-deep],[x,h,z]],pier)
    face([[left,h,z],[right,h,z],[r,h,-deep],[l,h,-deep]],relief,5)
    left=l; right=r; last=h; z=-deep
  }
  panel(f,left,-1.36,right,last,z,pier)
  box(6,fit.roof,-21.5,10.62,fit.cap,-16.85,relief)
  wall(f)
  balcony(f)
  cornice(f)
}
