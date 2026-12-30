import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// East 89th: the first edge spans only the nave. Positive z is toward the curb.
const ash = 0x948b80, pale = 0xc2bbae, dark = 0x69635f, cap = 0xaca69a
const slate = 0x424c53, glass = 0x283347, iron = 0x222327

function church(f, ring, ridge) {
  const { face, length: w } = f, [a, b] = ring, m = TILE / 4096
  const u = m * (b[0] - a[0]) / w, v = m * (b[1] - a[1]) / w
  const [A,B,C,D,E,F,G,H,I,J,K,L,M,N] = ring.map(([x,z]) => {
    const dx = m * (x-a[0]), dz = m * (z-a[1])
    return [dx*u+dz*v, dz*u-dx*v]
  })
  function across(p, q, x) {
    return [x, p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0])]
  }
  const at = ([x,z],y) => [x,y,z]
  function wall(p,q,h,t=h,lo=-1.1,tint=ash) {
    face([at(p,lo),at(q,lo),at(q,t),at(p,h)],tint)
  }
  function slope(p,q,r,s,h,t) {
    face([at(p,h),at(q,t),at(r,t),at(s,h)],slate,5)
    wall(p,q,h,t); wall(s,r,h,t,-1.1,dark)
  }
  const spine = [4.27,0], back = (x) => across(H,G,x)
  slope(A,spine,back(4.27),back(0),12.06,ridge)
  slope(spine,B,back(w),back(4.27),ridge,12.33)
  wall(A,back(0),12.06); wall(B,back(w),12.33)
  // Single-pitch roofs flanking the clerestory, then a second western ridge.
  slope(M,N,back(0),H,6.66,8.39); wall(M,I,6.66); wall(I,H,6.66)
  slope(B,[F[0],0],G,back(w),8.58,6.5); wall(F,G,6.5)
  wall(B,C,8.58); wall(C,D,8.58); wall(D,E,8.58)
  face([at(B,8.58),at(C,8.58),at(D,8.58),at([D[0],0],8.58)],slate)
  const peak = -6.91, p = across(K,L,peak), q = across(J,I,peak)
  slope(K,p,q,J,8.84,11.06); slope(p,L,I,q,11.06,7.02)
  wall(K,J,8.84); wall(L,I,7.02)
}

export function draw(batch, {ring, fit}) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, face, length: w } = f
  church(f, ring, fit.ridge)
  // A pointed opening and its stepped archivolt, on either visible plane.
  function lancet(x,lo,hi,half,rise,z,fill,trim,side=false) {
    const spring = hi-rise
    const p = (a,h,d) => side ? [-d,h,a] : [a,h,d]
    const kind = fill === glass ? 9.375 : 0
    const point = (i,t,d) => {
      const a = i/6-1
      return p(x+a*(half+t),spring+(rise+t)*(1-Math.abs(a))**0.67,d)
    }
    face([p(x-half,lo,z),p(x+half,lo,z),p(x+half,spring,z),p(x-half,spring,z)],fill,kind)
    for (let i=0;i<12;i++) {
      face([p(x,spring,z),point(i,0,z),point(i+1,0,z)],fill,kind)
      face([point(i,0,z),point(i+1,0,z),point(i+1,0,z+trim),point(i,0,z+trim)],dark)
      face([point(i,0,z+trim),point(i+1,0,z+trim),point(i+1,trim,z+trim),point(i,trim,z+trim)],pale)
      face([point(i,trim,z+trim),point(i+1,trim,z+trim),point(i+1,trim,z-0.06),point(i,trim,z-0.06)],ash)
    }
    for (const s of [-1,1]) {
      const a=x+s*half, b=a+s*trim
      face([p(a,lo,z),p(a,spring,z),p(a,spring,z+trim),p(a,lo,z+trim)],dark)
      face([p(a,lo,z+trim),p(a,spring,z+trim),p(b,spring,z+trim),p(b,lo,z+trim)],cap)
      face([p(b,lo,z+trim),p(b,spring,z+trim),p(b,spring,z-0.06),p(b,lo,z-0.06)],ash)
    }
    if (side) box(-z-trim-0.05,lo-0.085,x-half-trim,-z+0.06,lo,x+half+trim,pale)
    else box(x-half-trim,lo-0.085,z-0.06,x+half+trim,lo,z+trim+0.05,pale)
  }
  function ringlet(x,y,z,r,t) {
    const p = (i,h) => [x+h*Math.cos(Math.PI*i/10),y+h*Math.sin(Math.PI*i/10),z]
    for (let i=0;i<20;i++) face([p(i,r),p(i+1,r),p(i+1,r+t),p(i,r+t)],pale)
  }
  function pinnacle(x,z,base,top,r) {
    const shaft = base + (top-base)*0.47
    const p = (i,h,t) => [x+t*Math.cos(Math.PI*i/4),h,z+t*Math.sin(Math.PI*i/4)]
    for (let i=0;i<8;i++) {
      const bright = (i%2) ? pale : cap
      face([p(i,base,r),p(i+1,base,r),p(i+1,shaft,r),p(i,shaft,r)],bright)
      face([p(i,shaft,r*1.21),p(i+1,shaft,r*1.21),[x,top,z]],bright)
    }
    box(x-r,shaft-0.118,z-r,x+r,shaft,z+r,dark)
    box(x-0.042,top-0.12,z-0.042,x+0.042,top+0.2,z+0.042,slate)
  }
  function coping(x,span,lo,hi,z,depth,thickness) {
    for (const a of [x-span,x+span]) {
      const p = [a,lo,z], q = [x,hi,z], r = [x,hi+thickness,z], s = [a,lo+thickness,z]
      const back = ([u,v]) => [u,v,z-depth]
      face([p,q,r,s],pale)
      face([r,s,back(s),back(r)],cap)
      face([p,q,back(q),back(p)],dark)
    }
  }
  // Nave: two sloping copings and the cross above the tracery.
  coping(4.26,4.26,12.06,18.04,0.25,0.44,0.21)
  coping(4.26,3.71,11.86,17.1,0.15,0.16,0.12)
  box(4.18,18,-0.09,4.34,19.39,0.11,dark)
  box(3.85,18.94,-0.09,4.67,19.12,0.11,dark)
  for (const x of [0.18,w-0.1]) {
    box(x-0.411,-0.77,-0.33,x+0.411,6.5,0.72,ash)
    box(x-0.364,6.5,-0.33,x+0.364,12.74,0.54,cap)
    for (const h of [1.09,6.39,11.2,12.65]) box(x-0.456,h,-0.39,x+0.456,h+0.14,h<7 ? 0.81 : 0.63,pale)
    pinnacle(x,0.16,12.7,16.54,0.356)
  }
  // Warm and cool rectangular blocks alternate up the nave beside the great light.
  const tones = [0x958d83, 0x877e74, 0x9b9288, 0x928b82, 0xa79f92]
  for (let row=0; row<10; row++) {
    const lo = 6.55+row*0.51
    for (const [l,r] of [[0.56,2.26],[5.76,7.82]]) {
      const joint = l+(r-l)*(row%2 ? 0.32 : 0.63)
      for (const [a,b] of [[l,joint],[joint,r]]) {
        face([[a,lo,0.012],[b,lo,0.012],[b,lo+0.494,0.012],[a,lo+0.494,0.012]],
          tones[(row*3+Math.floor(a*2))%tones.length])
      }
    }
  }
  const axis = 4.01
  lancet(axis,6.55,13.01,1.414,2.61,0.042,glass,0.32)
  for (const x of [axis-0.46,axis+0.46]) box(x-0.035,6.55,0.04,x+0.035,11.36,0.143,cap)
  for (const y of [7.83,8.92,10.12]) box(axis-1.35,y,0.048,axis+1.35,y+0.047,0.098,ash)
  for (const x of [axis-0.92,axis,axis+0.92]) {
    ringlet(x,10.47,0.18,0.414,0.049)
  }
  for (const x of [axis-0.46,axis+0.46]) ringlet(x,11.24,0.18,0.36,0.05)
  ringlet(axis,12.03,0.18,0.31,0.059)
  box(-0.19,6.38,0,w,6.53,0.24,cap)
  // Clerestory lit from the west. A lower gabled door projects under the great light.
  for (let j=0;j<10;j++) {
    for (const shift of [-0.38,0.38]) lancet(-1.63-j*2.45+shift,8.46,11.48,0.288,0.83,0.04,glass,0.071,true)
  }
  lancet(-2.02,1.56,5.64,0.93,1.37,-1.33,glass,0.12)
  for (let i=0;i<8;i++) box(2.66,-0.14,2.54,5.96,0.185*(i+1),5.24-i*0.309,cap)
  box(2.43,-0.23,0,6.11,4.83,2.63,ash)
  for (const z of [0.01,2.63]) face([[2.43,4.83,z],[6.11,4.83,z],[4.27,7.56,z]],ash)
  for (const x of [2.43,6.11]) {
    face([[x,4.83,0],[4.27,7.56,0],[4.27,7.56,2.63],[x,4.83,2.63]],slate,5)
    for (let i=0;i<2;i++) {
      const a=x+Math.sign(4.27-x)*(0.22+0.21*i)
      box(a-0.079,0.84,2.61,a+0.079,4.27,2.98,cap)
      box(a-0.113,4.15,2.61,a+0.113,4.34,3.04,pale)
    }
  }
  coping(4.27,1.97,4.74,7.61,2.87,0.32,0.17)
  lancet(4.27,1.46,5.95,1.06,1.73,2.66,0x322519,0.284)
  box(4.225,1.46,2.654,4.315,4.56,2.71,dark)
  ringlet(4.27,6.69,2.77,0.221,0.054)
  box(4.2,7.68,2.64,4.33,8.45,2.81,dark)
  box(4.01,8.11,2.64,4.52,8.24,2.81,dark)

  // Eastern tower. The laser bands are at 20.2, 26.3 and 31.45 m.
  const left = 8.93, right = 12.58, mid = (left+right)/2
  const back = 0.06, front = 4.41, center = (front+back)/2
  box(left,-0.92,back,right,fit.belfry,front,ash)
  for (const y of [0.87,6.74,13.45,20.2,26.31,fit.belfry-0.134]) {
    box(left-0.12,y-0.18,back-0.12,right+0.12,y,front+0.12,dark)
    box(left-0.23,y,back-0.23,right+0.23,y+0.134,front+0.23,pale)
  }
  for (const x of [left,right]) {
    for (const z of [back,front]) {
      for (const [lo,hi,r] of [[-1,6.89,0.57],[6.89,13.6,0.432],[13.6,20.3,0.321],[20.3,26.3,0.262],[26.3,31.58,0.231]]) {
        box(x-r,lo,z-r,x+r,hi,z+r,cap)
        box(x-r-0.05,hi-0.166,z-r-0.05,x+r+0.05,hi,z+r+0.05,pale)
      }
      for (let i=0; i<8; i++) {
        const h = 7.14 + i*0.745
        box(x-0.435,h,z-0.435,x+0.435,h+0.733,z+0.435,tones[(i+Math.floor(z))%tones.length])
      }
      pinnacle(x,z,31.48,x===left && z===back ? 36.72 : z===back ? 34.75 : 34.1,0.282)
    }
  }
  for (const side of [false,true]) {
    const a = side ? center : mid, z = side ? -left+0.035 : front+0.035
    lancet(a,1.1,5.78,side ? 0.96 : 0.66,1.54,z,0x251f1c,0.22,side)
    for (const s of [-1,1]) {
      lancet(a+s*0.352,8.23,11.66,0.195,0.407,z,glass,0.1,side)
      lancet(a+s*0.362,21.06,23.34,0.243,0.612,z,iron,0.085,side)
    }
    lancet(a,14.58,17.55,0.283,0.628,z,glass,0.085,side)
    lancet(a,27.09,30.02,0.65,0.96,z,iron,0.14,side)
    for (let i=0;i<10;i++) {
      const h = 27.18+i*0.191
      if (side) box(left-0.112,h,a-0.61,left-0.024,h+0.042,a+0.61,slate)
      else box(a-0.61,h,front+0.02,a+0.61,h+0.042,front+0.106,slate)
    }
    for (let i=0;i<16;i++) {
      const p = (j,d) => side ? [-z-d,24.75+0.67*Math.sin(j*Math.PI/8),a+0.59*Math.cos(j*Math.PI/8)] : [a+0.59*Math.cos(j*Math.PI/8),24.75+0.67*Math.sin(j*Math.PI/8),z+d]
      face([p(i,0),p(i+1,0),p(i+1,0.126),p(i,0.126)],dark)
      face([p(i,0),p(i+1,0),side ? [-z,24.75,a] : [a,24.75,z]],cap)
    }
  }
  for (const z of [back,front]) box(left,32.28,z-0.062,right,32.385,z+0.062,pale)
  for (const x of [left,right]) box(x-0.062,32.28,back,x+0.062,32.385,front,pale)
  for (const side of [false,true]) {
    for (let i=0;i<6;i++) {
      const p = (j,h) => side ? [left-0.046,h,back+(i+j)*(front-back)/6] : [left+(i+j)*(right-left)/6,h,front+0.04]
      for (const s of [0,1]) face([p(s,31.5),p(1-s,32.28),p(1-s,32.39),p(s,31.61)],pale)
    }
  }
  // The two rails stop short of the entry stair.
  for (const [a,b] of [[-3.8,2.51],[6.06,12.55]]) {
    box(a,-0.43,4.92,b,0.61,5.17,dark)
    for (const h of [0.91,1.91]) box(a,h,5.017,b,h+0.048,5.071,iron)
    for (let x=a+0.03;x<b;x+=0.179) box(x-0.017,0.61,5.023,x+0.017,2.12,5.061,iron)
  }
}
