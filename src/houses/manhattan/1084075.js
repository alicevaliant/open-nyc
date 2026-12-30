import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { curtainGrid } from '../../kit/curtain.js'

// Aaron Davis Hall. The inscription box looks out over Convent Avenue.
// Plan coordinates [x,d] in metres, d increasing into the performance halls.
const brick = 0x97674c, clay = 0x83583f, dark = 0x553931, cap = 0x7b7973
const steel = 0x383536, iron = 0x26262a, concrete = 0xafa08a
const point = ([x,d],h) => [x,h,-d]
const along = ([x,d],[y,e],s) => [x+s*(y-x),d+s*(e-d)]
const atDepth = (a,b,d) => along(a,b,(d-a[1])/(b[1]-a[1]))

function wall(f,p,q,b,h,c) {
  f.face([point(p,b),point(q,b),point(q,h),point(p,h)],c)
}

function mass(f,poly,bottom,top,c=brick,underside=false) {
  const h = typeof top === 'number' ? () => top : top
  const idx = earcut(poly.flat())
  for (let i=0;i<idx.length;i+=3) {
    const tri = [poly[idx[i]],poly[idx[i+1]],poly[idx[i+2]]]
    f.face(tri.map(p => point(p,h(p))),cap,5)
    if (underside) f.face(tri.map(p => point(p,bottom)),steel,0,0.78)
  }
  for (let i=0;i<poly.length;i++) {
    const p=poly[i], q=poly[(i+1)%poly.length]
    f.face([point(p,bottom),point(q,bottom),point(q,h(q)),point(p,h(p))],c,0,i%2 ? 0.86 : 1)
  }
}

function back(f,r,fit) {
  const [hall,stage,loft,upper,rear] = fit.levels
  const [a,b,c] = fit.rake
  const left = d => atDepth(r[10],r[9],d), right = d => atDepth(r[5],r[6],d)
  const edge = -7.83
  mass(f,[left(44),[edge,44],[edge,49.22],r[7],r[8],r[9]],-1.4,rear,clay)
  mass(f,[left(22.83),[edge,22.83],[edge,45.68],left(45.68)],-1.4,loft)
  mass(f,[[-19.83,44.35],[-5.44,44.35],[-5.44,55.87],[-19.83,55.87]],rear,upper)
  mass(f,[r[12],r[13],[-8,0],[-0.12,1.91],[-0.12,5.44],[edge,13.38],
    [edge,22.86],r[11],r[10]],-1.4,([x,d]) => a+b*x+c*d,clay)
  mass(f,[[edge,13.34],[-0.2,5.04],[11.13,5.04],[16.15,9.11],
    r[5],right(31.83),[edge,31.83]],-1.4,hall)
  mass(f,[[edge,31.83],right(31.83),r[6],r[7],[edge,49.22]],-1.4,stage,clay)
  // The taller returns near the edge break the outline of the fly tower.
  f.box(14.22,17.6,-33.67,15.77,27.13,-28.4,clay)
}

function curtain(batch,a,b,n,base,top,rails,head,tone) {
  const f = rowFrame(batch,a,b,-0.68), w=f.length
  curtainGrid(f, {
    bays: Array.from({ length: n + 1 }, (_, i) => w * i / n),
    levels: [top], bottom: base, z: 0,
    glass: i => i % 3 === 1 ? tone : 0x52616a,
    mullion: { half: 0.039, back: -0.035, front: 0.105, color: iron },
  })
  for (const y of rails) f.box(0,y-0.046,0,w,y+0.046,0.135,steel)
  f.box(0,top,-0.14,w,head,0.16,steel)
  f.box(0,head-0.07,-0.22,w,head+0.03,0.24,iron)
  f.box(0,base-0.14,-0.12,w,base,0.12,iron)
}

function foldedLobby(batch,f,ring,r,fit) {
  const [,,,,,level]=fit.levels
  const fin=[-13.13,-5.64]
  mass(f,[r[14],fin,[-13.44,-1.3],r[13]],-1.4,10.85)
  const top=[r[14],r[15],r[16],r[17],r[18],r[19],[-0.12,5.7],[-12,5.7],r[13]]
  mass(f,top,9.52,level,steel,true)
  mass(f,top,-1.4,3.02,clay)
  for (const [i,count,head] of [[14,3,level],[15,2,level],[16,2,level],[17,4,level],
    [18,4,10.93]]) {
    curtain(batch,ring[i],ring[i+1],count,3.03,head-0.49,[5.96,6.79,9.1],head,0x83705d)
  }
  f.box(-7.31,3.12,1.79,-4.7,5.58,2.39,steel)
  for (const x of [-7.15,-5.99]) {
    f.box(x,3.18,2.39,x+1.05,5.35,2.46,0x333e42,9.375)
    f.box(x+0.47,4.02,2.46,x+0.53,4.41,2.53,concrete)
  }
  // The exposed approach at the north end wraps around a retaining fin.
  const p=atDepth(r[13],r[12],6.5)
  mass(f,[r[13],[-13.65,2],[-20,6.5],p],-1.4,5.57)
  wall(f,p,r[13],5.58,7.44,0x34454b)
  for (let i=0;i<9;i++) {
    const t=i/9
    wall(f,along(p,r[13],t),along(p,r[13],t+0.009),5.53,7.47,steel)
  }
}

function projection(batch,f,r,ring,fit) {
  const {length:w,box}=f
  // Lettered parapet around a lower roof. The glass is behind the soffit.
  box(0,11.23,-5.06,w,15.26,0,brick)
  box(0,15.26,-0.45,w,fit.parapet,0,brick)
  for (const x of [0,w-0.29]) box(x,15.26,-5.05,x+0.29,fit.parapet,-0.45,clay)
  box(-0.01,11.13,-2.12,w+0.01,11.23,0.02,steel)
  bond(f,0,w,11.24,16.93,0.009)
  lettering(f,'AARON DAVIS HALL',4.69,12.36,0.042,7.89,0.51,iron,0.96,0)
  const left=r[19], right=r[2]
  mass(f,[left,right,r[3],r[4],r[5],[15.9,12.2],[-0.16,10.48]],5.72,6.62,steel,true)
  mass(f,[left,right,r[3],r[4],r[5],[15.9,12.2],[-0.16,10.48]],10.27,11.1,steel,true)
  mass(f,[right,r[3],r[4],r[5],[11.08,7.7]],11.09,11.47,steel)
  curtain(batch,ring[19],ring[2],9,6.67,10.27,[6.73,9.71],11.1,0x716858)
  for (const [i,n] of [[2,2],[3,7],[4,3]]) {
    curtain(batch,ring[i],ring[i+1],n,6.63,10.92,[6.75,9.79],11.47,0x907558)
  }
  // Undercroft with visible piers and a diagonal brace beneath the corner.
  mass(f,[[-0.1,3.34],[10.72,3.34],[15.97,9.15],[-0.24,10.4]],-1.4,5.72,dark)
  for (const [x,d] of [[0.26,2.15],[3.84,2.23],[10.46,2.32],[12.18,2.41],[17.32,8.13]]) {
    box(x-0.11,-0.85,-d-0.11,x+0.11,5.73,-d+0.11,steel)
  }
  const toe=[10.22,2.64], end=[12.41,2.64]
  for (const z of [-2.55,-2.87]) {
    f.face([[toe[0],2.55,z],[toe[0]+0.61,2.55,z],[end[0]+0.61,5.72,z],[end[0],5.72,z]],concrete)
  }
  f.face([[10.22,2.55,-2.55],[10.22,2.55,-2.87],[12.41,5.72,-2.87],[12.41,5.72,-2.55]],clay)
}

// Warm stretchers and recessed-looking bed joints on the broad masonry planes.
function bond(f,l,r,b,h,z) {
  const rows = Math.round((h-b)/0.125), dy = (h-b)/rows
  function patch(x,y,w,t,c) {
    f.face([[x,y,z],[x+w,y,z],[x+w,y+t,z],[x,y+t,z]],c)
  }
  for (let j=0;j<rows;j++) {
    const y=b+j*dy
    patch(l,y,r-l,0.012,0xad8064)
    for (let i=0;i<Math.floor((r-l)/0.34)-1;i++) {
      const group=(i*13+j*7+i*j*3)%19
      if (group<6) patch(l+(i+j%2/2)*0.34,y+0.013,0.321,dy-0.019,group<3 ? 0x875a43 : 0xa37255)
    }
  }
}

function court(f) {
  const { box } = f
  const fence = (l,r,z,y,h,n) => {
    for (let i=0;i<=n;i++) {
      const x=l+(r-l)*i/n
      box(x-0.016,y,z-0.017,x+0.016,h+0.16,z+0.017,iron)
    }
    for (const t of [y+0.11,h]) box(l,t,z-0.035,r,t+0.041,z+0.035,iron)
  }
  box(-13.98,-1.4,2.45,-10.01,3.1,6.54,brick)
  box(-10.01,-1.4,2.45,-6.98,3.1,6.53,clay)
  box(-6.98,-1.4,2.45,3.37,4.01,6.54,brick)
  box(-6.98,4.01,2.45,3.37,4.07,6.565,clay)
  for (const z of [6.53,6.23]) f.face([[-10.01,3.1,z],[-6.98,3.1,z],[-6.98,4.01,z]],clay)
  f.face([[-10.01,3.1,6.53],[-6.98,4.01,6.53],[-6.98,4.01,6.23],[-10.01,3.1,6.23]],brick)
  bond(f,-13.97,-10.02,0,3.09,6.548)
  bond(f,-10,-7,0,3.09,6.538)
  bond(f,-6.97,3.36,0,4,6.548)
  fence(-13.13,-7.01,6.45,3.1,4.52,28)
  fence(3.38,6.29,6.32,0.28,3.12,15)
  for (let i=0;i<12;i++) box(3.38,-0.61,1.75+i*0.38,6.29,(12-i)*0.217,2.13+i*0.38,concrete)
  for (let i=0;i<23;i++) {
    const x=-13.6+i*0.76
    box(x,0.24,6.545,x+0.074,0.37,6.57,dark)
  }
  const a=[6.29,-6.46], b=[13.71,-1.98]
  mass(f,[a,b,[13.71,3.21],[6.29,3.21]],-1.4,2.49,concrete)
  for (let i=0;i<=32;i++) {
    const [x,d]=along(a,b,i/32)
    box(x-0.017,2.49,-d-0.019,x+0.017,3.88,-d+0.019,iron)
  }
  wall(f,a,b,3.72,3.78,iron)
  wall(f,a,b,2.55,2.61,iron)
}

export function draw(batch,{ring,fit}) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  const [a,b] = ring, unit = TILE / 4096
  const u=(b[0]-a[0])*unit/f.length, v=(b[1]-a[1])*unit/f.length
  const r=ring.map(([x,z]) => {
    const i=(x-a[0])*unit, j=(z-a[1])*unit
    return [u*i+v*j,v*i-u*j]
  })
  back(f,r,fit)
  foldedLobby(batch,f,ring,r,fit)
  projection(batch,f,r,ring,fit)
  court(f)
}
