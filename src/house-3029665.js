import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const stone = 0xc9b9a8, edge = 0xe1d4c5, joint = 0xb3a594, shadow = 0x867768
const iron = 0x343534, dark = 0x242725, glass = 0x4b5d65, roof = 0x817e73
const brass = 0xc39949, gold = 0xf3ce73, granite = 0xa7a299
const slabs = [0xd2c4b4, 0xd5c6b9, 0xcbbcab, 0xdacdc1, 0xd4c5b4, 0xd1c0b0, 0xe0d4c9]

function panel({face},l,b,r,t,z,c,kind=0) {
  face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,kind)
}

// Shell divided at the roof breaks, not made into one tall extrusion. Use
// the mapped arc except for a short straight chord at the door opening.
function body(f,p,{hall,wing,round,back,crown}) {
  const {face} = f
  const at = ([x,z],h) => [x,h,z]
  function wall(a,b,base,top,c=stone) {
    face([at(a,base),at(b,base),at(b,top),at(a,top)],c)
  }
  function volume(poly,b,t,omit=0) {
    const tri = earcut(poly.flat())
    for (let j=0;j<tri.length;j+=3) face(tri.slice(j,j+3).map(i=>at(poly[i],t)),roof,5)
    for (let j=omit;j<poly.length;j++) wall(poly[j],poly[(j+1)%poly.length],b,t)
  }
  const mix = ([x,z],[X,Z],k) => [x+k*(X-x),z+k*(Z-z)]
  const L = mix(p[35],p[36],0.5), R = mix(p[2],p[3],0.52)
  const a = [-22.2,-12.1], b = [22.2,-13.9]
  const end = mix(p[4],p[5],0.862)
  volume([p[34],p[35],L,a,p[31],p[32],p[33]],-0.95,wing,2)
  volume([R,p[3],p[4],end,p[18],p[19],b],-0.95,wing,2)
  volume([end,...p.slice(5,19)],-0.95,round)
  volume(p.slice(19,32),-0.95,back)
  volume([a,b,p[19],p[31]],-0.95,hall)
  const arc = [L,p[36],p[37],[-5.13,0.56],[5.13,0.56],p[1],p[2],R]
  volume([...arc,b,a],-0.95,hall,7)
  // The high crest is a thin upstand across the middle and deepens at both ends.
  const lip = [0,1,2,3,4,5,6,7].map(i=>[arc[i][0],arc[i][1]-0.63])
  volume([a,L,lip[0],lip[1],[-10.1,-1.3],[-17.5,-12.1]],hall,23.76)
  volume([b,[16.2,-13.9],[9.5,-1.9],lip[6],lip[7],R],hall,23.81)
  volume([...arc,...lip.reverse()],hall,crown,7)

  function course(A,B,l,r,lo,hi,offset,color,kind=0) {
    const z = x => A[1]+(B[1]-A[1])*(x-A[0])/(B[0]-A[0])+offset
    face([[l,lo,z(l)],[r,lo,z(r)],[r,hi,z(r)],[l,hi,z(l)]],color,kind)
  }
  function cladding(A,B,l,r,base,top) {
    course(A,B,l,r,base,top,0,joint)
    let i = 0
    for (let y=base;y<top-0.02;y+=1.145,i++) {
      const h = Math.min(y+1.131,top)
      for (let j=0,x=l; x<r-0.03; j++) {
        const X = Math.min(r,x+(i%2===1 && !j?1.19:2.48))
        course(A,B,x+0.006,X-0.006,y,h,0.019,slabs[(i*3+j*2+Math.abs(Math.floor(l)))%slabs.length])
        x=X
      }
    }
  }
  for (let i=0;i<7;i++) {
    const A = arc[i], B = arc[i+1]
    cladding(A,B,A[0],B[0],i===3?16.15:-0.85,crown)
    course(A,B,A[0],B[0],crown-0.45,crown-0.37,0.047,shadow)
    course(A,B,A[0],B[0],crown-0.37,crown,0.064,edge)
  }
  for (const [A,M,B,X] of [[p[34],p[35],L,-18.25],[R,p[3],p[4],18.23]]) {
    const l=X-1.05,r=X+1.05
    cladding(A,M,A[0],l,-0.85,wing)
    cladding(M,B,r,B[0],-0.85,wing)
    for (const [P,Q,u,v,x] of [[A,M,l,M[0],l],[M,B,M[0],r,r]]) {
      const z = x => P[1]+(Q[1]-P[1])*(x-P[0])/(Q[0]-P[0])
      cladding(P,Q,u,v,-0.85,2.51)
      cladding(P,Q,u,v,14.86,wing)
      course(P,Q,u,v,2.51,14.86,-0.23,glass,9.375)
      wall([x,z(x)-0.23],[x,z(x)+0.02],2.51,14.86,shadow)
      course(P,Q,x-0.04,x+0.04,2.51,14.86,-0.19,iron)
      for (const y of [2.51,14.86]) {
        face([[u,y,z(u)-0.23],[v,y,z(v)-0.23],[v,y,z(v)+0.02],[u,y,z(u)+0.02]],shadow)
      }
      for (let i=0;i<=5;i++) {
        const y=2.51+i*2.45
        course(P,Q,u,v,y,y+0.1,-0.18,iron)
      }
      course(P,Q,P[0],Q[0],wing-0.36,wing-0.26,0.058,shadow)
      course(P,Q,P[0],Q[0],wing-0.25,wing,0.095,edge)
    }
  }
}

function pier({face},cx) {
  const point = (j,y,r=0.86) => [cx+r*Math.cos(j*Math.PI/12),y,-0.27+r*Math.sin(j*Math.PI/12)]
  for (let j=0;j<24;j++) {
    const strip = (b,t,r,c) => face([point(j,b,r),point(j+1,b,r),point(j+1,t,r),point(j,t,r)],c,0,0.88+0.17*Math.sin((j+0.5)*Math.PI/12))
    strip(1,15.87,0.86,edge)
    strip(1,1.23,0.9,brass)
    strip(15.77,15.97,0.87,gold)
    if (j>=12) continue
    // Abstract gilding, not a tracing of the relief figures.
    for (let i=0;i<6;i++) {
      const y = 1.36+2.38*i
      if ((j+2*i)%6<2) {
        face([point(j,y+0.28,0.877),point(j+1,y,0.877),point(j+2,y+1.49,0.877),point(j+0.6,y+1.72,0.877)],j%2?gold:brass)
      }
      if ((j+i)%4===1) strip(y+1.76,y+2.15,0.88,gold)
    }
  }
}

function screen(f,x,y,i) {
  const {face} = f
  const plate = (w,h,z,c) => panel(f,x-w,y-h,x+w,y+h,z,c)
  plate(0.975,0.745,-1.38,iron)
  plate(0.842,0.647,-1.345,0x4a4e4a)
  plate(0.728,0.56,-1.31,dark)
  for (const s of [-1,1]) {
    for (const d of [-0.4,0,0.4]) {
      const X=x+s*0.875
      panel(f,X-0.045,y+d-0.045,X+0.045,y+d+0.045,-1.294,shadow)
    }
  }
  const outline = (pts,c,z) => face(pts.map(([a,b])=>[x+a,y+b,z]),c)
  const diamond = (a,b,w,h,c) => outline([[a-w,b],[a,b-h],[a+w,b],[a,b+h]],c,-1.248)
  if (i%3===0) {
    outline([[-0.45,-0.08],[0,-0.22],[0,0.24],[-0.45,0.35]],brass,-1.27)
    outline([[0,-0.22],[0.45,-0.08],[0.45,0.35],[0,0.24]],gold,-1.27)
    diamond(0,-0.23,0.13,0.16,gold)
  } else {
    outline([[-0.23,-0.32],[0.23,-0.32],[0.14,0.16],[-0.14,0.16]],brass,-1.27)
    diamond(0,0.28,0.124,0.145,gold)
    for (const s of [-1,1]) diamond(s*0.18,0.026,i%3===1?0.17:0.26,0.11,gold)
    diamond(0,-0.05,0.065,0.25,gold)
  }
}

function portal(f) {
  const {box,face} = f
  panel(f,-5.13,-0.85,5.13,16.15,-1.66,shadow)
  box(-5.14,15.95,-1.67,5.14,16.15,0.56,shadow)
  for (const s of [-1,1]) {
    const x=s*5.13
    face([[x,0,-1.66],[x,0,0.56],[x,16.15,0.56],[x,16.15,-1.66]],joint)
    pier(f,s*4.2)
  }
  panel(f,-3.34,1,3.34,14.94,-1.59,dark)
  for (const x of [-3.24,-1.08,1.08,3.24]) box(x-0.096,1,-1.56,x+0.096,14.75,-1.14,iron)
  for (const y of [2.83,11.46,14.63]) box(-3.28,y,-1.55,3.28,y+0.136,-1.16,iron)
  for (let i=0;i<3;i++) {
    const x=(i-1)*2.16
    panel(f,x-0.895,11.69,x+0.895,14.55,-1.52,glass,9.375)
    for (let j=0;j<5;j++) screen(f,x,4+j*1.6,i+j*2)
    for (const s of [-1,1]) {
      const d=x+0.485*s
      box(d-0.463,1,-1.56,d+0.463,2.84,-1.445,iron)
      panel(f,d-0.38,1.19,d+0.38,2.72,-1.425,0x273535,9.375)
      box(d-0.41,1.91,-1.42,d+0.41,1.96,-1.32,joint)
    }
  }
  for (const x of [-1.08,1.08]) {
    for (let i=0;i<12;i++) {
      const a=Math.PI*i/6
      const at=(t,r)=>[x+r*Math.cos(t),11.75+r*Math.sin(t),-1.057]
      face([at(a,0),at(a,0.51),at(a+0.26,0.3),at(a+0.524,0.51)],i%2?brass:gold)
    }
  }
  lettering(f,'BROOKLYN PUBLIC LIBRARY',0,16.52,0.63,10.16,0.665,iron,0.7,0)
}

function approach(f,h) {
  const {box,face} = f
  box(-9.95,-0.85,-1.7,9.95,h,6.48,granite)
  for (let i=0;i<7;i++) {
    const w=8.64+i*0.12, y=h*(7-i)/7, z=6.48+i*0.41
    box(-w,-0.66,z,w,y,z+0.41,granite)
    box(-w,y-0.05,z+0.35,w,y,z+0.44,0xc6c0b4)
  }
  for (const s of [-1,1]) {
    const x=s*10.17
    box(x-0.8,-0.75,2,x+0.8,1.63,8.68,shadow)
    box(x-0.86,1.63,1.97,x+0.86,1.78,8.71,granite)
    for (const X of [s*5.74,s*8.42]) {
      for (const z of [6.34,7.62,9.3]) {
        const y=0.94+(9.3-z)*0.34
        box(X-0.034,y-1.05,z-0.034,X+0.034,y,z+0.034,iron)
      }
      for (const a of [0.034,-0.034]) {
        face([[X+a,1.94,6.28],[X+a,0.91,9.34],[X+a,0.98,9.34],[X+a,2.01,6.28]],iron)
      }
      face([[X-0.034,2.01,6.28],[X-0.034,0.98,9.34],[X+0.034,0.98,9.34],[X+0.034,2.01,6.28]],iron)
    }
  }
}

export function draw(batch,{ring,fit}) {
  const a=ring[34], b=ring[4]
  const frame=rowFrame(batch,a,b,-0.68)
  const dx=b[0]-a[0], dz=b[1]-a[1], scale=frame.length/(dx*dx+dz*dz)
  const mid=frame.length/2
  const plan=ring.map(([x,z])=>[
    ((x-a[0])*dx+(z-a[1])*dz)*scale-mid,
    ((z-a[1])*dx-(x-a[0])*dz)*scale+7.91,
  ])
  const f={
    face: (points,...args)=>frame.face(points.map(([x,y,z])=>[x+mid,y,z-7.91]),...args),
    box: (l,b,z,r,t,Z,...args)=>frame.box(l+mid,b,z-7.91,r+mid,t,Z-7.91,...args),
  }
  body(f,plan,fit)
  portal(f)
  approach(f,fit.landing)
}
