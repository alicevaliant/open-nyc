import { rowFrame } from './row-frame.js'

const stone = 0xc6bba8, cool = 0xb1a998, shade = 0x847b70, light = 0xe0d0b6
const reveal = 0x71675d, glass = 0x332f35, lead = 0x504c4d, slate = 0x686868
const tau = Math.PI * 2

function rect(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
}

// Two tapered arcs meet at the apex. Parameter t runs from impost to apex.
function point(x, y, r, rise, z, sign, t) {
  return [x + sign * r * (1 - 0.2 * t - 0.8 * t * t), y + rise * (1.26 * t - 0.26 * t * t), z]
}

function arch(f, x, y, r, rise, z, R, H, Z, color, n = 10) {
  for (const s of [-1,1]) {
    const a = i => point(x,y,r,rise,z,s,i/n), b = i => point(x,y,R,H,Z,s,i/n)
    for (let i = 0; i < n; i++) f.face([a(i), a(i+1), b(i+1), b(i)], color)
  }
}

function ring(f, x, y, r, w, z, color, n = 16, stretch = 1) {
  const p = (i,d) => [x + d * Math.cos(i*tau/n), y + stretch * d * Math.sin(i*tau/n), z]
  for (let i = 0; i < n; i++) f.face([p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w)], color)
}

function tracery(f, x, y, r, z, count) {
  ring(f,x,y,r,r*0.06,z,light,28)
  ring(f,x,y,r*0.478,r*0.041,z,stone,24)
  const petal = (a,b,t) => [x + r*(Math.cos(a)*0.696 + Math.cos(b)*t), y + r*(Math.sin(a)*0.696 + Math.sin(b)*t), z+0.01]
  for (let j=0; j<count; j++) {
    const a = j*tau/count
    for (let i=0; i<12; i++) {
      const p = (k,t) => petal(a,k*tau/12,t)
      f.face([p(i,0.225),p(i+1,0.225),p(i+1,0.184),p(i,0.184)], light)
    }
  }
}

function greatWindow(f, x) {
  const { box, face } = f
  const sill = 7.49, spring = 15.49
  // Dark setback below the sill: scaffolding and a tree obscure the entrance.
  box(0,-0.62,-1.41,8.71,24,-1.27,cool)
  box(0,-0.61,-1.32,8.71,sill,-0.88,shade)
  box(0,sill-0.31,-0.94,8.71,sill,-0.53,stone)
  rect(f,x-3.01,sill,x+3.01,spring,-1.219,glass,9.25)
  for (const s of [-1,1]) {
    const side = x + s * 4.463
    const jamb = x + s * 3.82
    box(Math.min(side,jamb),-0.61,-1.37,Math.max(side,jamb),spring,0,stone)
    for (let i = 0; i < 12; i++) {
      const a = point(x,spring,3.82,5.91,0,s,i/12), b = point(x,spring,3.82,5.91,0,s,(i+1)/12)
      face([a,b,[side,b[1],0],[side,a[1],0]], i%3===0 ? 0xc0b4a3 : stone)
      const g = t => point(x,spring,3.01,4.75,-1.219,s,t/12)
      face([[x,spring,-1.219],g(i),g(i+1)],glass,9.25)
    }
  }
  box(-0.124,21.4,-1.36,8.824,23.94,0,stone)
  box(-0.09,23.91,-1.38,8.78,24.08,0.135,cool)
  // Several concentric mouldings run down the two splayed jambs.
  const steps = [[3.01,4.75,-1.19],[3.06,4.83,-0.99],[3.11,4.91,-1.03],
    [3.22,5.06,-0.81],[3.25,5.12,-0.68],[3.3,5.21,-0.77],[3.47,5.45,-0.43],
    [3.52,5.52,-0.32],[3.59,5.61,-0.36],[3.75,5.84,0.05],[3.82,5.91,0]]
  for (let i = 1; i < steps.length; i++) {
    const [r,h,z] = steps[i-1], [R,H,Z] = steps[i]
    const color = Z < z ? reveal : i%3===1 ? light : cool
    arch(f,x,spring,r,h,z,R,H,Z,color,12)
    for (const s of [-1,1]) face([[x+s*r,sill,z],[x+s*R,sill,Z],[x+s*R,spring,Z],[x+s*r,spring,z]],color)
  }
  tracery(f,x,18.16,1.61,-1.031,10)
  for (const s of [-1,1]) {
    tracery(f,x+2.132*s,17.104,0.625,-1.045,6)
    ring(f,x+1.533*s,16.341,0.37,0.072,-1.007,light,12)
    ring(f,x+2.506*s,16.026,0.32,0.07,-1.004,stone,12)
  }
  for (let i=0; i<=5; i++) {
    const u=x-2.96+1.184*i
    box(u-0.091,sill,-1.26,u+0.091,15.45,-0.982,cool)
    box(u-0.037,sill,-1.003,u+0.037,15.67,-0.932,light)
    if (i===5) break
    arch(f,u+0.592,15.27,0.49,1.092,-0.983,0.608,1.306,-0.976,light,6)
    arch(f,u+0.592,15.19,0.358,0.729,-0.99,0.399,0.84,-0.977,stone,5)
    for (let j = 1; j < 6; j++) rect(f,u+0.09,sill+j*1.29,u+1.094,sill+j*1.29+0.028,-1.168,lead)
  }
}

function pyramid(f, x, z, w, d, y, h, color) {
  const p = [[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d]]
  for (let i=0; i<4; i++) f.face([p[i],p[(i+1)%4],[x,h,z]],color,5,[0.78,0.9,1.06,0.82][i])
}

function tower(f,x,z,w,north) {
  const {box,face}=f
  box(x-w,-0.64,-2.63,x+w,26.68,z-0.27,stone)
  box(x-w+0.234,26.67,-1.54,x+w-0.234,27.45,z-0.39,cool)
  box(x-1.09,27.43,-1.053,x+1.09,27.82,1.05,shade)
  pyramid(f,x,0,1.154,1.16,27.81,28.77,slate)
  for (const s of [-1,1]) {
    // Projecting corner piers step inward just below the stone crown.
    const a=x+s*(w-0.35)
    box(a-0.342,-0.63,-1.93,a+0.342,25.96,z,stone)
    box(a-0.295,25.96,-1.41,a+0.295,26.69,z-0.137,cool)
    box(a-0.372,25.89,z-0.364,a+0.372,26.0,z+0.066,light)
    const b=x+s*0.788, r=0.333, y=23.42
    rect(f,b-r,18.75,b+r,y,z-0.238,glass)
    for (let j = 0; j < 10; j++) {
      const a = t => [b+r*Math.cos(t*Math.PI/10),y+r*Math.sin(t*Math.PI/10),z-0.238]
      face([[b,y,z-0.238],a(j),a(j+1)],glass)
    }
    for (let i=0; i<9; i++) {
      ring(f,b,19.04+i*0.512,0.258,0.053,z-0.162,light,11,1.055)
      ring(f,b+(i%2?1:-1)*0.079,19.1+i*0.512,0.136,0.041,z-0.155,cool,8)
    }
    arch(f,b,23.4,r,0.37,z-0.141,0.432,0.49,z-0.097,cool,6)
    for (const k of [-1,1]) box(b+k*0.384-0.052,18.69,z-0.281,b+k*0.384+0.052,23.42,z-0.115,light)
    box(b-0.408,17.41,z-0.295,b+0.408,18.75,z-0.12,cool)
    for (const i of [0,1]) {
      const u=b-0.4+0.4*i
      face([[u,18.75,z-0.086],[u+0.405,18.75,z-0.086],[u+0.201,17.34,z+0.082]],shade)
    }
  }
  box(x-0.356,-0.62,z-0.42,x+0.356,27.53,z+0.116,stone)
  box(x-0.25,18.65,z+0.063,x+0.25,27.91,z+0.203,cool)
  if (north) {
    // The projecting tabernacle is visible on this tower only.
    box(x-0.32,14.52,z+0.11,x+0.32,17.57,z+0.427,reveal)
    for (const s of [-1,1]) box(x+s*0.214-0.041,14.51,z+0.35,x+s*0.214+0.041,17.94,z+0.558,light)
    box(x-0.128,14.32,z+0.38,x+0.128,17.94,z+0.535,cool)
    for (const y of [14.64,17.26]) box(x-0.37,y,z+0.071,x+0.37,y+0.102,z+0.612,stone)
    pyramid(f,x,z+0.32,0.326,0.312,17.48,18.86,stone)
  } else {
    box(x-0.205,11.63,z+0.09,x+0.205,12.83,z+0.193,light)
    rect(f,x-0.103,11.8,x+0.103,12.68,z+0.201,lead)
  }
}

function lateral(f,x) {
  const {box,face}=f, spring=16.9, bottom=9.51
  rect(f,x-2.18,bottom,x+2.18,spring,0.037,glass,9.25)
  for (const s of [-1,1]) {
    const p=i => point(x,spring,2.18,3.04,0.037,s,i/9)
    for (let i=0; i<9; i++) face([[x,spring,0.037],p(i),p(i+1)],glass,9.25)
  }
  for (const [r,h,z,R,H,Z,color] of [[2.18,3.04,0.042,2.26,3.14,0.161,shade],
    [2.26,3.14,0.161,2.35,3.26,0.24,light],[2.35,3.26,0.24,2.44,3.38,0.113,cool]]) {
    arch(f,x,spring,r,h,z,R,H,Z,color,9)
    for (const s of [-1,1]) face([[x+s*r,bottom,z],[x+s*R,bottom,Z],[x+s*R,spring,Z],[x+s*r,spring,z]],color)
  }
  for (let i=0; i<=4; i++) {
    const l=x-2.16+i*1.08
    box(l-0.066,bottom,0.032,l+0.066,16.47,0.176,stone)
    if (i<4) arch(f,l+0.54,16.4,0.476,0.89,0.122,0.546,1.026,0.167,light,5)
  }
  tracery(f,x,18.49,1.047,0.091,8)
  for (const s of [-1,1]) ring(f,x+s*1.389,17.61,0.448,0.073,0.113,light,13)
  for (let i=1; i<5; i++) rect(f,x-2.18,bottom+1.41*i,x+2.18,bottom+1.41*i+0.054,0.067,lead)
  box(x-2.48,bottom-0.15,-0.056,x+2.48,bottom,0.245,cool)
}

function buttress(f,x,h,w,depth) {
  const {box,face}=f
  box(x-w,-0.59,-0.06,x+w,h-0.92,depth,stone)
  box(x-w-0.066,h-1.14,0,x+w+0.066,h-0.92,depth+0.078,cool)
  const a = [x-w,h-0.92,depth], b=[x+w,h-0.92,depth], l=[x-w,h,-0.05], r=[x+w,h,-0.05]
  face([a,b,r,l],shade)
  face([a,l,[x-w,h-0.92,-0.05]],cool)
  face([b,r,[x+w,h-0.92,-0.05]],cool)
  for (const s of [-1,1]) {
    const u=x+s*(w-0.04)
    box(u-0.065,6.7,depth-0.067,u+0.065,h-1.05,depth+0.053,cool)
  }
}

function northWall(f) {
  const { box, length:w }=f
  box(0,-0.62,-0.61,w,23.48,0,stone)
  box(0,23.48,-0.654,w,23.63,0.071,cool)
  box(0,22.72,-0.18,w,22.91,0.064,light)
  // Staggered ashlar joints kept off the window plane.
  for (let i=0; i<41; i++) {
    const y=6.77+0.386*i
    rect(f,0,y,w,y+0.012,0.009,0xb4a998)
    for (let j=0; j<7; j++) {
      const u=(i*11.21+j*6.1)%43.55
      rect(f,u,y+0.014,u+1.17,y+0.369,0.013,(i+j)%2 ? 0xbfb5a3 : 0xcfc2af)
    }
  }
  for (const d of [19.38,27.75,36.12]) lateral(f,46.64-d)
  for (const d of [8.37,15.98,24.46,32.86,41.42]) buttress(f,46.64-d,19.18,0.385,0.64)
  for (const d of [2,4.14,6.48]) {
    buttress(f,46.64-d,22.71,0.519,0.747)
    buttress(f,46.64-d,19.52,0.329,1.01)
    box(46.64-d-0.28,22.67,-0.272,46.64-d+0.28,23.72,0.352,cool)
  }
  rect(f,w-1.057,8.87,w-0.831,10.28,0.049,lead)
}

function nave(f) {
  const {box,face}=f
  box(-4.854,-0.66,-46.7,13.18,22.72,-1.31,cool)
  box(-5.27,-0.64,-1.865,-3.737,23.76,-1.246,stone)
  box(12.68,-0.62,-46.666,13.33,23.29,-1.11,stone)
  // The longitudinal section is much higher than both side decks.
  const section=[[-1.49,22.68],[-1.49,24.52],[1.73,25.65],[4.6,26.15],[6.29,26.15],[9.08,25.48],[10.98,24.47],[10.98,22.68]]
  for (let i=0; i<section.length-1; i++) {
    const a=section[i], b=section[i+1]
    face([[...a,-1.34],[...b,-1.34],[...b,-62.6],[...a,-62.6]],slate,5,0.96-i*0.043)
    for (const z of [-1.34,-62.6]) face([[...a,z],[...b,z],[4.73,22.66,z]],cool)
  }
  const c=4.35
  face([[-0.08,23.88,-1.19],[8.77,23.88,-1.19],[c,27.73,-1.19]],stone)
  for (const s of [-1,1]) {
    const x=c+s*4.45
    face([[c,27.73,-1.19],[x,23.88,-1.19],[x,23.88,-3.2],[c,27.73,-3.2]],slate,5)
    face([[c,27.73,-1.15],[x,23.88,-1.15],[x,23.61,-1.15],[c,27.46,-1.15]],shade)
    const u=c+s*1.84
    box(u-0.145,24.01,-1.31,u+0.145,24.88,-0.13,stone)
    pyramid(f,u,-0.72,0.167,0.605,24.88,25.21,cool)
  }
  face([[-0.08,23.86,-3.2],[8.77,23.86,-3.2],[c,27.73,-3.2]],stone)
  box(c-0.197,27.25,-1.59,c+0.197,28.54,-1.02,cool)
  box(c-0.54,27.53,-1.63,c+0.54,27.87,-1.09,stone)
}

function wings(f) {
  const {face,box}=f
  function band(l,r,z,L,R,Z,h) {
    const p=[[l,h,z],[r,h,z],[R,h,Z],[L,h,Z]]
    face(p,slate,5)
    for (let i=0; i<4; i++) {
      const a=p[i], b=p[(i+1)%4]
      face([a,b,[b[0],-0.647,b[2]],[a[0],-0.647,a[2]]],cool)
    }
  }
  // Low south aisle, middle rise, then two taller levels around the back.
  band(13.11,23.668,-0.825,13.11,23.89,-11.74,5.33)
  band(13.11,23.89,-11.74,13.11,24.42,-37.66,9.08)
  band(13.11,24.42,-37.66,13.11,24.59,-46.65,4.86)
  band(10.86,24.59,-46.65,10.86,24.813,-57.346,20.56)
  band(-6.097,-1.28,-46.64,-5.91,-1.28,-63.017,10.01)
  band(-1.5,10.966,-46.62,-1.5,10.966,-62.57,22.69)
  band(10.86,20.154,-57.342,10.86,20.021,-62.485,24.14)
  box(10.92,20.47,-51.98,15.58,25.99,-49.39,shade)
}

export function draw(m,{ring}) {
  const f=rowFrame(m,ring[0],ring[1],-0.68)
  nave(f)
  wings(f)
  northWall(rowFrame(m,ring[12],ring[13],-0.68))
  greatWindow(f,4.35)
  tower(f,-1.974,1.56,1.876,true)
  tower(f,10.78,1.94,2.041,false)
}
