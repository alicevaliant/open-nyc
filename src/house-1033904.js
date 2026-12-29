import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const cream = 0xe5d9c7, pale = 0xf3e7d5, taupe = 0xb8a897, sand = 0xcfbea8
const brick = 0xc4ad98, buff = 0xcabbb0, brown = 0x776051, black = 0x372f2f
const sash = 0x68594e, iron = 0x363238, slate = 0x767375
const panes = [0x535768, 0x716968, 0x525463, 0x424758, 0x606875, 0x66636a]
const axes = [2.51, 5.85, 9.49, 13.41, 17.05, 20.39]
const sills = [1.38, 4.84, 8.12, 11.57, 14.66, 17.71, 20.83, 24.24]
const heads = [3.53, 6.8, 10.08, 13.43, 16.48, 19.54, 22.61, 25.99]

function panel({ face }, l,y,r,h,z,color,kind=0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function key({ face, box }, x, y, z) {
  const point=(s,t,d) => [x+s*(0.128+0.085*t), y+t*0.432, d]
  const a=point(-1,0,z), b=point(1,0,z), c=point(1,1,z+0.113), d=point(-1,1,z+0.113)
  face([a,b,c,d],sand)
  face([a,d,point(-1,1,0),point(-1,0,0)],taupe)
  face([b,c,point(1,1,0),point(1,0,0)],taupe)
  box(x-0.203,y+0.34,z-0.09,x+0.203,y+0.422,z+0.143,cream)
  face([[x-0.093,y+0.237,z+0.087],[x,y+0.094,z+0.04],[x+0.093,y+0.237,z+0.087],[x,y+0.31,z+0.103]],brown)
}

function windowBay(f,x,r,i,j) {
  const { box }=f, l=x-r, right=x+r, y=sills[i], h=heads[i]
  const narrow=j===1 || j===4, triple=(j===2 || j===3) && i>2 && i<6
  const bars = triple ? [x-r*0.47,x+r*0.47] : narrow ? [] : [x]
  panel(f,l,y,right,h,-0.224,panes[(j+i*2)%6],(i+j)%5===2 ? 9.25 : 9.375)
  for (const u of [l,right]) panel(f,u-0.053,y,u+0.053,h,-0.188,black)
  for (const u of bars) box(u-0.055,y,-0.246,u+0.055,h,-0.095,sash)
  const rail=y+(h-y)*(i===0 ? 0.64 : 0.55)
  box(l,rail-0.026,-0.229,right,rail+0.026,-0.153,i>2 ? taupe : sash)
  if (i===0) for(let a=0;a<11;a++) panel(f,l,rail+0.064*a,right,rail+0.064*a+0.023,-0.203,taupe)
  const base=i<3, rim=base || i===7 ? pale : taupe
  box(l-0.173,y-0.126,-0.241,right+0.173,y,0.159,base ? sand : brown)
  if (base || !narrow) {
    for(const sign of [-1,1]) {
      const u=x+sign*(r+0.064)
      box(u-0.064,y,-0.252,u+0.064,h+0.067,0.061,rim)
      if (i>=3 && i<=6) box(u-0.079,y-0.252,-0.03,u+0.079,y-0.121,0.118,brown)
      if (i!==6) panel(f,u-0.055,h-0.18,u+0.055,h-0.076,0.075,brown)
    }
    box(l-0.141,h,-0.238,right+0.141,h+0.124,0.098,rim)
    if (i>=2 && i!==6) box(l-0.187,h+0.116,-0.049,right+0.187,h+0.197,0.145,sand)
  }
  if (i>=2 && i!==6) key(f,x,h+0.05,0.165)
}

// Four relief panels below the second-storey sills: opposed scrolls and a shield.
function relief({box,face},x) {
  box(x-1.173,3.736,-0.022,x+1.173,4.652,0.069,taupe)
  for (const y of [3.731,4.592]) box(x-1.207,y,-0.061,x+1.207,y+0.103,0.142,pale)
  for(const sign of [-1,1]) {
    const p=(i,r)=>{
      const t=i*0.4, rho=0.347-i*0.011-r
      return [x+sign*(0.68+rho*Math.cos(t)),4.172+rho*Math.sin(t),0.101]
    }
    for(let i=0;i<23;i++) face([p(i,0),p(i+1,0),p(i+1,0.081),p(i,0.081)],cream)
    face([[x,3.8,0.196],[x+sign*0.242,4.052,0.149],[x+sign*0.304,4.5,0.145],[x,4.615,0.221]],pale)
    face([[x,3.937,0.216],[x+sign*0.157,4.106,0.178],[x+sign*0.166,4.434,0.182],[x,4.5,0.235]],sand)
  }
  box(x-0.073,3.546,0.023,x+0.073,3.816,0.179,cream)
}

function doorway(f,x) {
  const { box } = f
  box(x-1.168,0.45,-0.81,x+1.168,3.566,-0.57,brown)
  for(const sign of [-1,1]) {
    const u=x+sign*0.4
    panel(f,u-0.354,0.671,u+0.354,2.567,-0.544,0x423c3f,9.375)
    box(u-0.396,0.508,-0.571,u+0.396,0.688,-0.516,sand)
    box(x+sign*0.125-0.023,1.32,-0.559,x+sign*0.125+0.023,1.822,-0.459,cream)
    box(x+sign*0.986-0.174,0.51,-0.656,x+sign*0.986+0.174,3.53,-0.062,sand)
  }
  panel(f,x-0.773,2.736,x+0.773,3.427,-0.549,black,9.375)
  box(x-0.833,2.568,-0.571,x+0.833,2.733,-0.475,sand)
  box(x-0.046,0.55,-0.572,x+0.046,2.596,-0.488,sand)
  box(x-1.181,3.437,-0.642,x+1.181,3.58,0.055,sand)
  for (let i=0;i<3;i++) {
    const z=0.53+i*0.293
    box(x-1.165,-0.33,i===0 ? -0.69 : z-0.293,x+1.165,0.535-i*0.176,z,taupe)
  }
}

function portico(f) {
  const { box, face }=f
  for(const x of [7.63,11.13,14.917]) {
    box(x-0.331,0.02,-0.156,x+0.331,7.117,0.229,cream)
    box(x-0.431,0.033,-0.138,x+0.431,1.486,0.336,sand)
    for(const u of [x-0.247,x+0.247]) box(u-0.041,1.46,0.21,u+0.041,6.573,0.286,pale)
    for(const y of [1.45,1.594,6.939,7.122]) box(x-0.407,y,0.063,x+0.407,y+0.089,0.362,pale)
    for(const sign of [-1,1]) {
      for(let i=0;i<3;i++) {
        const u=x+sign*i*0.114
        face([[u,6.349+i*0.097,0.331],[u-0.132,6.782,0.368],[u,6.935,0.403],[u+0.132,6.782,0.368]], i===1 ? pale : sand)
      }
    }
    box(x-0.223,7.283,0.198,x+0.223,7.765,0.482,taupe)
    box(x-0.162,7.351,0.467,x+0.162,7.693,0.514,cream)
  }
  box(7.029,7.752,-0.083,15.367,7.97,0.764,pale)
  for (const y of [8.038,8.68]) box(7.35,y,0.533,15.111,y+0.054,0.593,iron)
  for (let i=0;i<43;i++) {
    const u=7.388+i*0.181
    box(u-0.019,7.964,0.542,u+0.019,8.699,0.583,iron)
  }
  for (const x of [7.4,11.17,14.98]) {
    box(x-0.246,7.962,0.136,x+0.246,8.69,0.679,cream)
    box(x-0.298,8.641,0.083,x+0.298,8.757,0.72,sand)
  }
}

function frontage(f) {
  const { box,length:w }=f
  function courses(l,y,r,h,step) {
    for(let v=y+step;v<h-0.02;v+=step) panel(f,l,v-0.042,r,v,0.017,taupe)
  }
  // The double-height pilasters frame two bays; only the right one contains a door.
  const lower=[2.41,5.731,9.399,13.094,16.997,20.549]
  let last=-0.41
  for(let i=0;i<8;i++) {
    const base=i<3, y=sills[i],h=heads[i],tone=base || i===7 ? cream : buff
    const columns=i<2 ? lower : axes
    const pier=(l,r)=>{
      box(l,y,-0.374,r,h,0,tone)
      if(base || i===7) courses(l,y,r,h,i<2 ? 0.749 : 0.536)
    }
    if(i===0) {
      box(0,last,-0.377,11.922,y,0,sand)
      box(14.266,last,-0.377,w,y,0,sand)
      for (const [l,r] of [[0,11.922],[14.266,w]]) box(l,y-0.167,-0.183,r,y,0.153,cream)
    } else box(0,last,-0.376,w,y,0,tone)
    let edge=0
    columns.forEach((x,j)=>{
      const narrow=j===1 || j===4, r=narrow ? (i<2 ? 0.724 : 0.527) : i<2 ? 1.172 : 1.059
      pier(edge,x-r)
      if(i===0 && j===3) doorway(f,x)
      else windowBay(f,x,r,i,j)
      if(i===1 && !narrow) relief(f,x)
      edge=x+r
    })
    pier(edge,w)
    last=h
  }
  box(0,last,-0.386,w,28.54,0,cream)
  for(const [y,h,z,tone] of [[3.51,0.087,0.089,pale],[6.94,0.113,0.143,pale],
    [7.25,0.28,0.19,sand],[7.53,0.109,0.24,taupe],[7.639,0.143,0.391,pale],
    [10.335,0.149,0.102,taupe],[10.484,0.18,0.218,cream],[22.728,0.261,0.172,taupe],
    [22.989,0.154,0.269,sand],[23.143,0.165,0.394,brown],[23.308,0.119,0.453,cream],
    [23.427,0.206,0.201,sand],[26.551,0.134,0.146,sand],[28.418,0.143,0.154,pale]])
    box(0,y,-0.036,w,y+h,z,tone)
  portico(f)
}

// The near-circular high returns slope to the centre. Drum and supports inferred.
function tank({face,box}) {
  const p=(i,y,r=1.52)=>[14.45+r*Math.cos(i*Math.PI/9),y,-14.43+r*Math.sin(i*Math.PI/9)]
  for (let i=0;i<18;i++) {
    face([p(i,29.89),p(i+1,29.89),p(i+1,34.09),p(i,34.09)],0x816753,0,0.88+0.12*Math.sin(i*Math.PI/9))
    face([p(i,34.09),p(i+1,34.09),p(i,34.993,0)],slate)
    face([p(i,29.89),p(i+1,29.89),p(i,29.89,0)],brown)
    for (const y of [30.15,31.39,32.625,33.86])
      face([p(i,y,1.54),p(i+1,y,1.54),p(i+1,y+0.051,1.54),p(i,y+0.051,1.54)],iron)
  }
  for (const x of [13.57,15.33]) for(const z of [-15.31,-13.55]) box(x-0.11,27.46,z-0.11,x+0.11,29.91,z+0.11,iron)
}

function courts(f,ring) {
  const {box,face,length:w}=f, m=TILE/4096, [[a,b],[c,d]]=ring
  const u=(c-a)*m/w,v=(d-b)*m/w
  const plan=ring.map(([x,z])=>[m*((x-a)*u+(z-b)*v),m*((z-b)*u-(x-a)*v)])
  const at=(i,h)=>[plan[i][0],h,plan[i][1]]
  function wall(i,j,y,h,tone) {
    face([at(i,y),at(j,y),at(j,h),at(i,h)],tone)
  }
  function deck(indices,h) {
    const tri=earcut(indices.flatMap(i=>plan[i]))
    for(let i=0;i<tri.length;i+=3) face(tri.slice(i,i+3).map(k=>at(indices[k],h)),slate)
  }
  for(let i=1;i<ring.length;i++) {
    const j=(i+1)%ring.length
    const h=(i<3 || i>=16) ? 27.755 : (i>=6 && i<=10) ? 27.85 : 27.505
    wall(i,j,-0.39,7.74,sand)
    wall(i,j,7.74,h,brick)
  }
  deck([0,1,2,3,16,17],27.755)
  deck([3,4,5,6,11,12,13,14,15,16],27.505)
  deck([6,7,8,9,10,11],27.85)
  wall(3,16,27.505,27.755,taupe)
  wall(6,11,27.505,27.85,taupe)
  // Respect both courts: keep the raised rear volume inboard of the re-entrant corners.
  box(6.46,27.46,-21.92,15.64,30.798,-19.11,brick)
  box(2.3,27.72,-25.244,15.64,30.725,-21.92,taupe)
  box(15.64,27.72,-25.164,21.445,30.455,-21.173,brick)
  box(8.657,27.45,-14.525,11.214,29.94,-12.198,taupe)
  box(9.697,27.43,-17.213,11.214,29.91,-14.525,sand)
  tank(f)
}

export function draw(batch,{ring}) {
  const f=rowFrame(batch,ring[0],ring[1],-0.68)
  courts(f,ring)
  frontage(f)
}
