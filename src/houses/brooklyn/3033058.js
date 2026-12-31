import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const metal = 0xe6e2d8, shadow = 0x7c8890, blue = 0x7597ac, dark = 0x283441
const stone = 0x545557, trim = 0xbec8cb, roof = 0x898785

// Seams on the silver panels do not continue across the metal mullions.
function seams(f, l, r, h, z, w) {
  for (let x = l + w; x < r; x += w) panel(f, x - 0.02, 0, x + 0.02, h, z, 0xa3abb0)
  for (let y = 1; y < h; y++) panel(f, l, y - 0.02, r, y + 0.02, z + 0.004, 0xa3abb0)
}

const sky = [0x57758b, blue, 0x587183, 0x678498]
const shaded = [0x2c3e4b, 0x394e5a, 0x324053, 0x404854]

function lights(f, l, r, b, t, z, nx, ny, frame = trim, glass = sky) {
  const w = (r - l) / nx, h = (t - b) / ny
  f.box(l, b, z - 0.04, r, t, z, dark)
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x = l + i*w, y = b + j*h
      panel(f, x+0.03, y+0.03, x+w-0.03, y+h-0.03, z+0.015,
        glass[(i+3*j)%4], 9.375)
    }
  }
  for (let i = 0; i <= nx; i++) {
    const x = l + i*w
    f.box(x-0.035,b,z,x+0.035,t,z+0.098,frame)
  }
  for (let j = 0; j <= ny; j++) {
    const y = b + j*h
    f.box(l,y-0.034,z,r,y+0.034,z+0.073,frame)
  }
}

function stonework(f, l, b, r, t) {
  f.box(l,b,0.29,r,t,1.28,stone)
  // Short courses with irregular warm and cool blocks in the dark surround.
  for (let j = 0; b + j*0.29 < t; j++) {
    const y = b + j*0.29
    for (let x = l - (j%2)*0.24, i = 0; x < r - 0.02; x += 0.49, i++) {
      panel(f, Math.max(l,x)+0.008,y,Math.min(x+0.48,r),Math.min(y+0.277,t),1.296,
        [0x626064,0x595b60,0x67676a,0x5d5c5d,0x616167][(i*2+j*j+j*3)%5])
    }
  }
}

// Parkway frontage. Local horizontal runs east from the Kingston corner.
function entrance(f) {
  f.box(5.4,-0.55,-0.45,24,26.22,0.27,0xaab5bd)
  seams(f, 5.4,24,26.2,0.285,1.04)
  lights(f,21.82,23.91,0.12,25.96,0.44,1,31,dark)
  stonework(f,5.75,-0.5,7.8,26.58)
  stonework(f,20.4,-0.5,21.72,26.58)
  // The high glass sits behind the jambs, not out on the stone face.
  stonework(f,7.8,18.9,20.4,21.3)
  stonework(f,7.8,23.15,20.4,26.58)
  let pier = 7.8
  for (let i=0; i<5; i++) {
    const l = 8.6 + 2.55*i
    stonework(f,pier,21.3,l,23.15)
    lights(f,l,l+1.6,21.3,23.15,1.015,1,1,trim)
    f.box(l,21.21,1,l+1.6,21.33,1.33,trim)
    pier = l+1.6
  }
  // Three pale inserts punctuate the narrow joint with the silver wing.
  panel(f,5.42,0,5.75,24.54,0.30,dark)
  for (const [b,t] of [[3.82,5.7],[9.5,10.9],[14.42,16]]) {
    f.box(5.43,b,0.29,5.74,t,0.35,metal)
  }
  lights(f,16.2,17.62,15.9,17.98,0.35,1,1,shadow,shaded)
  lights(f,13.77,19.3,0.06,2.7,0.38,6,1,shadow,shaded)
  lights(f,13.77,19.3,2.74,3.61,0.38,6,1,shadow,shaded)
  for (const u of [16.39,16.68]) f.box(u,0.83,0.47,u+0.045,1.45,0.61,metal)
  lights(f,13.77,19.3,5,7.9,0.38,6,1,shadow,shaded)
  lights(f,13.77,19.3,7.96,8.9,0.38,6,1,shadow,shaded)
  f.box(13.77,3.61,0.3,19.3,5,5,metal)
  // Panel joints turn the corner below the side rail.
  for (let i=1; i<5; i++) {
    const z=0.3+i*0.94
    f.box(13.75,3.61,z-0.018,13.78,5,z+0.018,shadow)
  }
  for (let i=0; i<6; i++) {
    const x = 14.69 + i*0.92
    f.box(x,3.61,5,x+0.02,5,5.012,shadow)
  }
  for (let i=0; i<=23; i++) {
    const z=0.4+i*0.198
    f.box(13.77,5,z,13.81,6.08,z+0.035,trim)
  }
  f.box(13.75,6.06,0.38,13.84,6.13,5,shadow)
  for (let i=0; i<28; i++) {
    const x=13.8+i*0.2
    f.box(x,5,4.95,x+0.038,6.08,5,trim)
  }
  f.box(13.77,6.06,4.93,19.3,6.13,5.01,shadow)
  // The suspended two-by-four light is capped and floored in folded metal.
  f.box(11,9,0.29,17.8,15.4,1.94,metal)
  for (const [b,t] of [[9,10.1],[14.3,15.4]]) f.box(11,b,1.94,17.8,t,2.05,metal)
  lights(f,11.09,17.71,10.13,14.27,2,2,4,trim,shaded)
  for (const u of [11.04,17.74]) f.box(u,9,1.94,u+0.035,15.4,2.09,trim)
  // Projecting mosaic slab: indicate changes in tone, not the image itself.
  f.box(9.8,0,0.29,12.65,10.78,1.02,shadow)
  // The silver return has three horizontal breaks, unlike the mosaic face.
  for (const [b,t] of [[0,2.8],[2.85,5.7],[5.75,8.75],[8.8,10.78]]) {
    f.box(9.74,b,0.52,9.84,t,1.06,metal)
  }
  for (let j=0; j<22; j++) {
    for (let i=0; i<7; i++) {
      const x=9.84+0.4*i, y=j*0.49
      const k=(i*i+7*j+3*j*j+2*i*j)%7
      if (y>=9 && x>=11) continue // behind the oriel
      panel(f,x,y,x+0.393,y+0.485,1.044,
        [0xa58980,0x997a72,0x79757a,0x858392,0x928582,0x726e70,0xa48e84][k])
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  const { box, face } = f
  const north = {
    face: (points,...args) => face(points.map(([d,y,z]) => [-z,y,-d]),...args),
    box: (a,b,z,c,t,Z,...args) => box(-Z,b,-c,-z,t,-a,...args),
  }
  const { west, main, high, south } = spec.fit.roofs
  function mass(l,r,d,D,h,base=-0.58) {
    box(l,base,-D,r,h-0.12,-d,metal)
    box(l,h-0.12,-D,r,h,-d,roof,5)
  }
  mass(0,f.length,0,5.42,west)
  mass(0.43,26.14,5.42,24,main)
  mass(14.9,21.67,13.3,23.68,high,main)
  mass(21.67,25.96,13.3,23.68,south,main)
  for (const z of [-23.95,-5.54]) box(0.42,main,z,26.14,26.77,z+0.09,trim)
  box(26,main,-23.9,26.14,26.77,-5.42,trim)
  box(0,west,-0.1,f.length,24.83,0.03,trim)
  seams(f,0,f.length,west,0.018,1.05)
  for (const l of [4.2,7.4]) {
    lights(f,l,l+3.03,6.99,8.84,0.092,1,1)
    lights(f,l,l+3.03,8.88,9.92,0.092,1,1)
    box(l+2.13,7,0.17,l+2.19,9.9,0.224,metal)
    box(l-0.11,6.9,0.025,l+3.14,7,0.24,trim)
  }
  // The street window and door are retained without advertising.
  lights(f,1.05,6.37,1.19,3.06,0.095,5,2)
  box(1,3.1,0.035,6.45,4,0.23,0x594045)
  lights(f,7.5,8.87,0.06,3.03,0.087,1,1)
  box(7.64,0.91,0.18,7.69,1.35,0.23,dark)
  seams(north,0,5.42,west,0.017,0.91)
  lights(north,1.85,3.5,6.8,9.6,0.093,1,1)
  north.box(1.86,8.71,0.175,3.49,8.78,0.217,trim)
  north.box(2.74,6.81,0.18,2.8,9.58,0.221,trim)
  entrance(north)
}
