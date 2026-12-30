import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const brick = 0x96654d, sun = 0xb78a61, umber = 0x75493e, shade = 0x573932
const buff = 0xe0b575, gold = 0xf2d190, stone = 0xaa8253, roof = 0x817974
const bronze = 0x46392e, glass = 0x47545e, grey = 0x8a8b84
const rows = [[1.12,3.3],[5.32,7.42],[8.82,10.65],[12.39,14.35],[15.85,17.47],
  [19.18,20.88],[22.55,24.51],[25.95,27.91],[29.29,31.25],[32.58,34.54],
  [35.86,37.82],[39.18,41.14],[42.86,45.19]]

function roofs(batch, ring, fit) {
  // The lidar strips run from the back corner toward the point, not along Plaza Street.
  const a = ring.at(-1), b = ring[0]
  const { face, box, length } = rowFrame(batch,a,b,-0.68)
  const k = TILE/4096, u = (b[0]-a[0])*k/length, v = (b[1]-a[1])*k/length
  const footprint = ring.map(([x,z]) => {
    const i = (x-a[0])*k, j = (z-a[1])*k
    return [i*u+j*v,i*v-j*u]
  })
  function level(loop, bottom, h, from = 0, end = loop.length) {
    const p = (i, y) => [loop[i][0],y,-loop[i][1]]
    for (let i=from;i<end;i++) {
      const j = (i+1)%loop.length
      face([p(i,bottom),p(j,bottom),p(j,h),p(i,h)],umber)
    }
    const t = earcut(loop.flat())
    for (let i=0;i<t.length;i+=3) face(t.slice(i,i+3).map(j => p(j,h)),roof,5)
  }
  level(footprint,-1,fit.main,3,12)
  level([[0.35,3],[29.7,3],[29.7,5.55],[26.8,7.7],[18.7,13.4],
    [11.4,20.32],[9,21.9],[5.58,21.9],[5.58,7.21],[0.35,7.21]],fit.main,fit.setback)
  box(5.08,fit.setback-0.05,-9.9,10.77,fit.peak,-3.34,0x805341)
  box(4.99,fit.peak-0.27,-10.01,10.87,fit.peak,-3.25,roof)
  box(10.8,48.94,-11.48,13.12,51.69,-8.98,umber)
}

function elevation(f, type, axes, fit) {
  const { face, box, length: w } = f
  const nose = type === 'point', side = type === 'return'
  const panel = (l,y,r,h,z,c,kind=0) => face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],c,kind)
  function arch(x,y,r,b,z) {
    const p = (i,dr=0) => [x+(r+dr)*Math.cos(Math.PI*i/10),y+(b+dr)*Math.sin(Math.PI*i/10),z]
    for (let i=0;i<10;i++) {
      face([[x,y,z],p(i),p(i+1)],stone)
      face([p(i),p(i+1),p(i+1,0.11),p(i,0.11)],gold)
    }
    face([[x-0.11,y+b-0.04,z+0.018],[x+0.11,y+b-0.04,z+0.018],[x,y+b-0.37,z+0.018]],bronze)
  }
  function balcony(l,r,y,d) {
    box(l,y-0.19,-0.02,r,y+0.06,d,stone)
    box(l-0.04,y-0.05,0,r+0.04,y+0.09,d+0.05,gold)
    for (let x=l+0.19;x<r;x+=1.32) {
      box(x-0.11,y-0.52,0,x+0.11,y-0.19,d*0.68,stone)
      box(x-0.13,y-0.31,0,x+0.13,y-0.16,d*0.88,buff)
    }
    box(l,y+0.69,d-0.07,r,y+0.78,d,buff)
    for (let x=l+0.06;x<r;x+=0.28) panel(x-0.043,y,x+0.043,y+0.71,d-0.03,gold)
    for (const x of [l,r]) box(x-0.045,y,0,x+0.045,y+0.78,d,stone)
  }
  let prior=-1
  for (const [i,[y,h]] of rows.entries()) {
    const color = nose ? sun : side ? umber : brick
    const arc = i===1, top = i===12, tall = arc || top
    const lights = arc && type==='near' ? [1.49,5.48,7.18,10.6,12.25,14.55,16.29,18.3,20.9] : axes
    let prev=0
    panel(0,prior,w,y,0,color)
    for (const x of lights) {
      const a = nose ? 0.46 : arc ? 0.61 : 0.54
      const l=x-a, r=x+a
      panel(prev,y,l,h,0,color)
      prev=r
      if (side) {
        // Only the thin leading edge is seen. Carry back a plain, inferred rhythm.
        panel(l,y,r,h,0,glass,9.375)
        panel(l,y+0.92,r,y+1,0.022,bronze)
        panel(l-0.08,y-0.09,r+0.08,y,0.035,stone)
        continue
      }
      for (const j of [l,r]) face([[j,y,0],[j,h,0],[j,h,-0.16],[j,y,-0.16]],shade)
      for (const q of [y,h]) face([[l,q,0],[r,q,0],[r,q,-0.16],[l,q,-0.16]],q===y ? buff : bronze)
      panel(l,y,r,h,-0.16,bronze)
      panel(l+0.046,y+0.055,r-0.046,h-0.088,-0.14,glass,9.375)
      const split = y+(h-y)*0.51
      panel(l,split-0.04,r,split+0.04,-0.12,bronze)
      if (nose || arc) for (const t of [x-a/3,x+a/3]) panel(t-0.014,split,t+0.014,h,-0.118,bronze)
      if (nose || tall) {
        box(l-0.08,y-0.1,-0.05,r+0.08,y,0.105,tall ? buff : stone)
        for (const j of [l-0.079,r]) {
          if (tall) box(j,y,0,j+0.079,h,0.09,buff)
          else panel(j,y,j+0.079,h,0.05,stone)
        }
      } else {
        panel(l-0.08,y-0.09,r+0.08,y,0.055,stone)
        face([[l-0.08,y,0],[r+0.08,y,0],[r+0.08,y,0.055],[l-0.08,y,0.055]],buff)
      }
      if (arc) {
        arch(x,h,a,0.61,0.055)
        box(l-0.16,y-0.4,-0.025,r+0.16,y-0.12,0.12,shade)
        for (let k=-2;k<=2;k++) panel(x+0.24*k-0.053,y-0.4,x+0.24*k+0.053,y-0.12,0.13,buff)
      }
      if (nose) {
        for (let k=0;k<6;k++) for (const t of [l-0.2,r]) panel(t,y+k*0.333,t+0.2,y+k*0.333+0.15,0.072,buff)
      }
      if (type==='near' && ((arc && [5.48,10.6,14.55].includes(x)) || (x===5.66 && [5,7,10].includes(i)))) {
        box(x-0.32,y,-0.12,x+0.32,y+0.4,0.33,0xd5cdb9)
        panel(x-0.25,y+0.05,x+0.25,y+0.35,0.34,grey)
      }
    }
    panel(prev,y,w,h,0,color)
    prior=h
  }
  panel(0,prior,w,fit.main,0,nose ? sun : brick)
  box(0,fit.main-0.03,-0.17,w,46.03,0.16,brick)
  for (const [y,d,c] of [[8.47,0.19,stone],[11.53,0.35,buff],[21.7,0.1,stone],[32.07,0.11,stone],[41.95,0.28,buff],[46,0.38,buff]]) {
    box(-0.06,y-0.15,-0.02,w+0.06,y,d,c)
    box(0,y-0.23,-0.01,w,y-0.15,d*0.72,shade)
  }
  if (nose) {
    for (const x of [0,w-0.19]) box(x,-0.78,0,x+0.19,46.51,0.14,buff)
    for (let y=8.41;y<46;y+=0.52) for (const x of [0,w-0.29]) panel(x,y,x+0.29,y+0.23,0.156,gold)
    box(0,46.03,-0.18,w,46.89,0.13,stone)
    box(-0.1,46.87,-0.25,w+0.1,47.04,0.3,gold)
    balcony(0.22,w-0.22,42.5,0.59)
  } else if (type==='near') {
    balcony(4.73,7.82,11.54,0.7)
    for (const x of [4.86,7.69]) box(x-0.1,11.57,0,x+0.1,14.84,0.18,buff)
  } else if (type==='far') {
    balcony(1.61,12.6,11.54,0.71)
    balcony(1.61,12.6,41.96,0.65)
    for (const x of [1.73,5.15,8.88,12.48]) box(x-0.12,11.6,0,x+0.12,14.94,0.16,buff)
  }
}

export function draw(batch,{ ring,fit }) {
  roofs(batch,ring,fit)
  for (const [i,type,axes] of [[0,'point'],[1,'near',[1.34,5.66,10.97,14.89,17.93,20.92]],
    [2,'far',[2.55,5.92,9.17,12.34,15.53,18.64,21.17]],
    [12,'return',[1.7,4.9,8.12,11.32,14.53,17.74,20.94,24.15,27.36,30.56,33.77,36.1]]]) {
    const f = rowFrame(batch,ring[i],ring[(i+1)%ring.length],-0.68)
    elevation(f,type,axes ?? [f.length/2],fit)
  }
}
