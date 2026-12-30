import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xd9cdbb, trim = 0xf1e5cf, sand = 0xc2af95, joint = 0x947f6b
const iron = 0x443e38, glass = 0x526073

function shell(f, ring, fit) {
  const [a, b] = ring
  const unit = TILE / 4096, u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const roof = ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    const d = v * dx - u * dz
    return [u * dx + v * dz, fit.roof + d * fit.slope, -d]
  })
  f.face(roof, 0x897f75, 5)
  for (let i = 0; i < 4; i++) {
    const p = roof[i], q = roof[(i + 1) % 4]
    f.face([p, q, [q[0], -1.4, q[2]], [p[0], -1.4, p[2]]], i ? 0xaa9480 : stone)
  }
}

// Low segmental heads, with a separate soffit inside the stone border.
function head({face}, x, spring, radius, rise, z, color) {
  const at = (i, r, d) => [x - (radius + r) * Math.cos(i * Math.PI / 16),
    spring + (rise + r) * Math.sin(i * Math.PI / 16), d]
  for (let i = 0; i < 16; i++) {
    const p = at(i, 0, z), q = at(i + 1, 0, z)
    face([at(i, 0, 0.04), at(i + 1, 0, 0.04), [x, spring, 0.04]], color, 9.375)
    face([p, q, at(i + 1, 0, 0.04), at(i, 0, 0.04)], joint)
    face([p, q, at(i + 1, 0.15, z), at(i, 0.15, z)], i % 3 ? trim : stone)
    face([at(i, 0.15, z), at(i + 1, 0.15, z), at(i + 1, 0.15, 0), at(i, 0.15, 0)], sand)
  }
}

function crest({box,face}, x, y) {
  face([[x-0.05,y-0.08,0.276],[x+0.05,y-0.08,0.276],[x+0.15,y+0.44,0.33],[x-0.15,y+0.44,0.33]], trim)
  box(x-0.09,y+0.15,0.16,x+0.09,y+0.37,0.356,sand)
  for (const s of [-1,1]) for (let j = 0; j < 4; j++) {
    const l = x + s * (0.12 + j * 0.123), b = y + 0.31 - 0.062 * j
    box(l-0.068, b-0.08, 0.046, l+0.068, b+0.087, 0.276, j%2 ? sand : trim)
  }
}

function windows(f) {
  const {box} = f
  for (const [x,b,h,r,bar] of [
    [1.71,10,11.86,0.427,10.94], [3.45,10,11.8,0.426,10.94], [5.22,10,11.8,0.42,10.94],
    [1.81,13.64,15.12,0.365,14.31], [3.51,13.64,15.14,0.37,14.31], [5.26,13.64,15.12,0.38,14.31],
    [5.98,5.87,7.49,0.445,6.91],
  ]) {
    const l = x-r, a = x+r
    box(l,b,0.005,a,h,0.04,glass,9.375)
    for (const j of [l,a]) {
      box(j-0.04,b,0.024,j+0.04,h,0.094,iron)
      const t = j === l ? j-0.154 : j+0.114
      box(t-0.069,b,0.003,t+0.069,h,0.166,trim)
      if (b === 10) for (const y of [10.45,11.27]) box(t-0.117,y,0.02,t+0.117,y+0.29,0.2,stone)
    }
    box(l,bar,0.037,a,bar+0.063,0.113,trim)
    box(l-0.31,b-0.121,0,a+0.31,b,0.236,trim)
    if (b === 10) {
      box(l-0.24,h,0,a+0.24,h+0.22,0.206,stone)
      box(l-0.31,h+0.22,0,a+0.31,h+0.303,0.26,trim)
      crest(f,x,h+0.24)
    } else {
      const rise = b < 9 ? 0.29 : 0.095
      head(f,x,h,r,rise,0.23,glass)
      crest(f,x,h+rise+0.093)
    }
  }
}

function parapet(f) {
  const {box,length:w} = f
  for (const [b,h,z,c] of [[13.39,13.52,0.12,sand],[13.52,13.64,0.24,trim],[16.1,16.24,0.22,trim],
    [16.24,16.56,0.16,stone],[16.56,16.77,0.34,trim],[16.77,17.05,0.45,sand],
    [17.05,17.34,0.69,joint],[17.34,17.53,0.86,stone],[17.53,17.69,1.1,trim],
    [17.69,17.88,0.36,sand],[18.48,18.63,0.38,trim]]) box(0,b,-0.119,w,h,z,c)
  for (let j=0;j<48;j++) box(0.03+j*0.151,16.85,0.43,0.119+j*0.151,17.046,0.61,trim)
  for (const x of [0.46,1.004,2.63,4.38,6.13,6.74]) {
    box(x-0.116,13.64,0,x+0.116,15.78,0.107,stone)
    for (const y of [13.76,15.72]) box(x-0.166,y,0,x+0.166,y+0.079,0.167,trim)
    for (const t of [-0.162,0,0.162]) box(x+t-0.067,15.821,0,x+t+0.067,16.095,0.205,sand)
  }
  for (const x of [0,w-0.55]) box(x,17.69,-0.17,x+0.55,18.73,0.438,stone)
  for (let j=0;j<18;j++) baluster(f,0.72+j*0.344,17.88,0.2)
}

function baluster({box},x,b,z) {
  for (const [y,t,r] of [[0,0.118,0.112],[0.118,0.25,0.048],[0.25,0.427,0.102],[0.427,0.61,0.055]]) {
    box(x-r,b+y,z-r,x+r,b+t,z+r,trim)
  }
}

function curved(f) {
  // Separate curvatures for the left bow and right-hand balcony.
  function sweep(x,r,depth,b,h,z,color,kind=0) {
    const p = (t,y,a) => [x+r*t,y,depth*(1-t*t)+a]
    for (let j=0;j<24;j++) {
      const t=j/12-1, u=(j+1)/12-1
      f.face([p(t,b,z),p(u,b,z),p(u,h,z),p(t,h,z)],color,kind,0.98-0.11*t)
      for (const y of [b,h]) f.face([p(t,y,z),p(u,y,z),[x+r*u,y,0],[x+r*t,y,0]],color,0,y===h?1:0.65)
    }
  }
  // Keep existing storefront clear; the photograph does not show the full base.
  sweep(2.39,2.15,1.11,4.28,8.46,0.03,stone)
  for (const [b,h,z,c] of [[4.28,4.52,0.141,trim],[4.52,4.87,0.116,sand],
    [4.87,5.05,0.182,trim],[5.05,8.42,0.056,glass],[6.97,7.038,0.124,trim],[8.42,8.67,0.146,trim],
    [8.67,9.15,0.099,stone],[9.15,9.3,0.165,sand],[9.3,9.46,0.176,joint],[9.46,9.675,0.253,trim]]) {
    sweep(2.39,2.15,1.11,b,h,z,c,c===glass ? 9.375 : 0)
  }
  const {box}=f
  for (const t of [-0.938,-0.34,0.34,0.938]) {
    const x=2.39+2.15*t, z=1.11*(1-t*t)
    box(x-0.166,5.05,z-0.23,x+0.166,8.42,z+0.214,trim)
    for (let j=0;j<6;j++) box(x-0.193,5.12+j*0.55,z,x+0.193,5.36+j*0.55,z+0.254,sand)
  }
  for (const x of [4.9,5.36,6.61,7.05]) {
    box(x-0.117,4.56,0,x+0.117,4.99,0.424,sand)
    box(x-0.135,4.87,0,x+0.135,5.11,0.604,trim)
  }
  sweep(5.98,1.27,0.55,5.1,5.31,0.14,stone)
  sweep(5.98,1.27,0.55,5.92,6.04,0.14,trim)
  for (let j=0;j<9;j++) baluster(f,4.86+j*0.28,5.31,0.55*(1-((j-4)*0.22)**2)+0.04)
}

export function draw(batch, {ring,fit}) {
  const f=rowFrame(batch,ring[0],ring[1],-0.68)
  shell(f,ring,fit)
  windows(f)
  curved(f)
  parapet(f)
}
