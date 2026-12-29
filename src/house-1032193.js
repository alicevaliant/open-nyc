import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xc1b6aa, ivory = 0xdacfc0, shade = 0x8d8077, metal = 0x302d2e
const brick = 0x93655c, granite = 0x736761

// The west party line is broken twice. Use all ten surveyed vertices,
// with roof sections ending opposite the re-entrant corners.
function mass(f, ring, fit) {
  const [[l, t], [r, b]] = ring, s = (TILE / 4096) ** 2 / f.length
  const p = ring.map(([x, z]) => [((x-l)*(r-l)+(z-t)*(b-t))*s, ((x-l)*(b-t)-(z-t)*(r-l))*s])
  const right = d => [f.length + (p[2][0] - f.length) * d / p[2][1], d]
  const point = ([x, d], h) => [x, h, -d]
  const wall = (a, b, h, low = -0.6) => f.face([point(a, low), point(b, low), point(b, h), point(a, h)], brick, 0, 0.8)
  function roof(poly, h) {
    const tri = earcut(poly.flat())
    for (let k = 0; k < tri.length; k += 3)
      f.face(tri.slice(k, k + 3).map(i => point(poly[i], h)), 0x8d837e, 5)
  }
  const { front, main, rear } = fit
  const r1 = right(8.8), r2 = right(12.4), r3 = right(24.16), r4 = right(27.5)
  const l4 = [3.22,27.5]
  for (const [a,b,c,d,h] of [[p[0],p[1],r1,p[9],front],[p[8],r1,r2,p[7],main],
    [p[6],r2,r3,p[5],main],[p[4],r3,r4,l4,rear],[l4,r4,p[2],p[3],13.59]]) {
    roof([a,b,c,...(d === p[9] ? [p[8]] : d === p[7] ? [p[6]] : d === p[4] ? [p[5]] : []),d],h)
    wall(a,d,h)
    wall(b,c,h)
  }
  wall(p[9], p[8], front)
  wall(p[8], r1, front, main)
  wall(p[7], p[6], main)
  wall(p[4], p[5], rear)
  wall(p[5], r3, main, rear)
  wall(l4, r4, rear, 13.59)
  wall(p[2], p[3], 13.59)
  for (const [x,X,d,D,h] of [[1.4,5.6,5,8.65,45.79],[16.35,20.13,4.5,8.15,44.8]]) {
    f.box(x, front, -D, X, h - 0.13, -d, 0x987e72)
    f.box(x-0.06,h-0.13,-D-0.06,X+0.06,h,-d+0.06,0x7f736e,5)
  }
}

function panel(f,l,y,r,h,z,color,kind=0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function arch(f, x, y, spring, r, door) {
  const z = door ? -0.69 : -0.34, n = 20, l = x-r, end = x+r
  const at = (i,rad,d) => [x + rad*Math.cos(i*Math.PI/n),spring+rad*Math.sin(i*Math.PI/n),d]
  const pane = door ? 0x2e2727 : 0x596777
  panel(f,l,y,end,spring,z,pane,door ? 0 : 9.375)
  for (const a of [l,end]) f.face([[a,y,0],[a,spring,0],[a,spring,z],[a,y,z]],shade)
  f.face([[l,y,z],[end,y,z],[end,y,0],[l,y,0]],granite)
  for (let i=0;i<n;i++) {
    const a=at(i,r,0), b=at(i+1,r,0)
    f.face([a,b,at(i+1,r,z),at(i,r,z)],shade,0,0.77)
    f.face([at(i,r,z),at(i+1,r,z),[x,spring,z]],pane,door ? 0 : 9.375)
    f.face([a,b,[b[0],spring+r+0.25,0],[a[0],spring+r+0.25,0]],stone)
    for (const [lo,hi,d,c] of [[r,r+0.06,0.045,shade],[r+0.06,r+0.156,0.092,ivory],
      [r+0.156,r+0.205,0.045,shade],[0.49,0.53,z+0.031,metal]])
      f.face([at(i,lo,d),at(i+1,lo,d),at(i+1,hi,d),at(i,hi,d)],c)
    if (i%4===2) f.face([at(i,0.5,z+0.04),at(i,r,z+0.04),at(i+0.23,r,z+0.04),at(i+0.23,0.5,z+0.04)],metal)
    if (door && i%2===1) f.face([at(i,r+0.21,0.03),at(i,1.94,0.03),at(i+0.1,1.94,0.03),at(i+0.1,r+0.21,0.03)],shade)
  }
  for (let i=0;i<=5;i++) {
    const a=l+i*2*r/5
    panel(f,a-0.021,y,a+0.021,spring,z+0.03,metal)
    const b=y+i*(spring-y)/5
    panel(f,l,b-0.02,end,b+0.02,z+0.041,metal)
  }
  f.box(l,spring-0.071,z,end,spring+0.055,z+0.084,metal)
  if (door) {
    f.box(l,0,-0.72,end,0.11,0.12,granite)
    for (const s of [-1,1]) {
      const mid=x+s*0.51
      panel(f,mid-0.49,0.11,mid+0.49,2.56,z+0.053,0x43322f)
      panel(f,mid-0.38,0.65,mid+0.38,2.4,z+0.078,0x282224)
    }
    // Maroon fabric at the fixed end only, not a barrier across the sidewalk.
    const edge = (i,d) => [x+r*Math.cos(i*Math.PI/n),2.72+0.58*Math.sin(i*Math.PI/n),d]
    for (let i=0;i<n;i++) f.face([edge(i,z),edge(i+1,z),edge(i+1,1.36),edge(i,1.36)],i%2 ? 0x734750 : 0x895a62)
    panel(f,l,2.56,end,2.73,1.36,0x623c46)
    for (const a of [l,end]) f.box(a-0.035,2.55,z,a+0.035,2.72,1.36,metal)
  }
}

function sash(f,x,y,r,h,low) {
  const l=x-r, end=x+r, z=low ? -0.31 : -0.21
  const pts=[[l,y],[end,y],[end,h],[l,h]]
  for(let j=0;j<4;j++) {
    const a=pts[j], b=pts[(j+1)%4]
    f.face([[...a,0],[...b,0],[...b,z],[...a,z]],shade,0,j===2 ? 0.53 : 0.83)
  }
  panel(f,l,y,end,h,z,low ? 0x494345 : 0x6e7c89,9.375)
  const n=low ? 9 : 2
  for (let i=0;i<=n;i++) {
    const a=l+2*r*i/n
    panel(f,a-0.02,y,a+0.02,h,z+0.04,metal)
  }
  const m=y+(h-y)*0.56
  panel(f,l,m-0.034,end,m+0.034,z+0.055,metal)
  if (!low) {
    f.box(l-0.14,y-0.093,-0.025,end+0.14,y,0.122,ivory)
    if (y<22) {
      for(const a of [l,end]) f.box(a-0.08,y,-0.025,a+0.08,h,0.09,stone)
      f.box(l-0.19,h,-0.025,end+0.19,h+0.12,0.17,ivory)
    }
  }
}

function bay(f, x, l, r, center, top) {
  const holes = center ? [[0, 1.21, 3.54, true]] : [[0.51, 0.9, 2.96], [4.41, 0.73, 5.15]]
  holes.push([6.84, 1.25, 9.49, true], [11.86, 0.73, 13.53])
  // The first tiers turn to brick above the pilasters. Beyond the crop
  // continue the same simple rhythm to the measured deck.
  for (let i = 0; i < 7; i++) if (i !== 1 || Math.abs(Math.abs(x-f.length/2)-3.72)>0.01) holes.push([16.52 + 3.52*i, 0.72, 18.26 + 3.52*i])
  let base = -0.6
  function pier(a,b,y,h) {
    const split = [y,...[0.51,15.8].filter(v => v>y && v<h),h]
    for (let i = 1; i < split.length; i++) {
      const q = split[i-1], t = split[i]
      panel(f,a,q,b,t,0,q >= 15.8 ? brick : q >= 0.51 ? stone : granite)
    }
    for (let k=1; k<=13; k++) {
      const p=0.51 + 0.424*k
      if (p>=y && p<h) {
        panel(f,a,p,b,p+0.027,0.012,shade)
        const joint = a+(b-a)*(k%2 ? 0.7 : 0.34)
        if (b-a>1) panel(f,joint,p,joint+0.021,Math.min(p+0.424,h),0.011,shade)
      }
    }
  }
  for (const [y,w,h,arched] of holes) {
    pier(l,r,base,y)
    base = arched ? h+w+0.25 : h
    pier(l,x-w,y,base)
    pier(x+w,r,y,base)
    if (arched) arch(f,x,y,h,w,!y)
    else sash(f,x,y,w,h,y<6)
  }
  pier(l,r,base,top)
  if (!center) for(let i=-1; i<=1; i++) {
    const a = x+i*0.42
    f.face([[a-0.018,3.03,0.026],[a+0.018,3.03,0.026],[a+i*0.32+0.016,3.83,0.026],[a+i*0.32-0.016,3.83,0.026]],shade)
  }
}

function order(f,x) {
  f.box(x-0.35,6.76,0,x+0.35,13.61,0.185,stone)
  for(let i=-2;i<=2;i++) {
    const a=x+i*0.121
    panel(f,a-0.027,7.48,a+0.027,13.26,0.194,0xa69787)
  }
  for(const [h,r,t,d,c] of [[6.74,0.5,0.54,0.26,stone],[7.28,0.54,0.12,0.31,ivory],
    [7.4,0.43,0.08,0.22,stone],[9.35,0.63,0.11,0.16,ivory],[13.3,0.43,0.21,0.24,shade],
    [13.51,0.53,0.13,0.33,stone],[13.64,0.64,0.16,0.43,ivory]])
    f.box(x-r,h,0,x+r,h+t,d,c)
  for (const s of [-1,1]) for(let i=0;i<4;i++) {
    const m=x+0.59*s, y=10.5+i*0.29, r=0.12+i*0.024
    f.face([[m-r,y,0.045],[m,y-0.18,0.18],[m+r,y,0.045],[m,y+0.18,0.067]],shade)
    f.face([[m-r,y,0.05],[m,y-0.18,0.185],[m,y+0.18,0.073]],ivory)
  }
}

function entrance(f,x) {
  for (const sign of [-1,1]) {
    const a=x+sign*1.92
    f.box(a-0.31,0,0,a+0.31,6.32,0.22,stone)
    for(const [h,w,t,z] of [[0,0.4,0.5,0.26],[0.5,0.36,0.18,0.31],[5.12,0.37,0.14,0.29],
      [5.26,0.42,0.16,0.36],[5.42,0.49,0.12,0.4]])
      f.box(a-w,h,0,a+w,h+t,z,h===0 ? granite : ivory)
    f.box(a-0.19,1.43,0.22,a+0.19,2.06,0.285,metal)
    f.box(a-0.245,2.07,0.22,a+0.245,2.21,0.44,0xdfc080)
    for(let j=0;j<5;j++) {
      const mid=x+sign*(0.4+j*0.3)
      for(const [h,r,t] of [[6.86,0.096,0.13],[6.99,0.063,0.15],[7.14,0.114,0.15],[7.29,0.062,0.16]])
        f.box(mid-r,h,0.51-r,mid+r,h+t,0.51+r,stone)
    }
  }
  for(const a of [x-2.02,x,x+2.02]) f.box(a-0.19,6.86,0.34,a+0.19,7.46,0.69,stone)
  f.box(x-2.41,6.56,0,x+2.41,6.86,0.79,ivory)
  f.box(x-2.23,7.44,0.31,x+2.23,7.56,0.72,ivory)
}

export function draw(batch, { ring,fit }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  mass(f, ring, fit)
  const mid=f.length/2, spacing=3.72
  for(let i=-2;i<=2;i++) {
    const x=mid+i*spacing
    bay(f,x,i===-2 ? 0 : x-spacing/2,i===2 ? f.length : x+spacing/2,i===0,fit.front)
  }
  for(let j=-2.5;j<=2.5;j++) order(f,mid+j*spacing)
  for (const [h,t,d,c] of [[6.09,0.12,0.14,shade],[6.21,0.32,0.16,stone],[6.53,0.13,0.28,ivory],
    [6.66,0.13,0.185,stone],[14.17,0.18,0.21,ivory],[14.35,0.77,0.18,stone],
    [15.12,0.21,0.37,shade],[15.33,0.27,0.61,ivory],[15.6,0.2,0.41,stone],
    [18.77,0.17,0.16,stone],[22.13,0.26,0.26,ivory],[41.35,0.33,0.24,stone]])
    f.box(0,h,-0.05,f.length,h+t,d,c)
  for(let x=0.15;x<f.length-0.21;x+=0.32) {
    panel(f,x,6.28,x+0.19,6.465,0.17,shade)
    panel(f,x+0.05,6.32,x+0.15,6.425,0.18,stone)
  }
  // Roundel in the next brick tier, clear on the right. Mirror it on the left.
  for (const s of [-1,1]) {
    const x = mid+s*spacing
    const at = (i,r,d) => [x+r*Math.cos(i*Math.PI/10),20.64+r*Math.sin(i*Math.PI/10),d]
    for(let i=0; i<20; i++) {
      f.face([at(i,0.71,0.16),at(i+1,0.71,0.16),at(i+1,0.59,0.27),at(i,0.59,0.27)],ivory)
      f.face([at(i,0.59,0.27),at(i+1,0.59,0.27),[x,20.64,0.37]],i%2 ? stone : shade)
    }
    for(let i=0;i<12;i++) {
      const a=s<0 ? 0 : f.length, z=a-s*(i%2 ? 0.54 : 0.74), h=15.8+i*0.517
      f.box(Math.min(a,z),h,-0.04,Math.max(a,z),h+0.488,0.09,stone)
    }
  }
  entrance(f,mid)
}
