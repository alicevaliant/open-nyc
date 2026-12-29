import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 285 Riverside Drive. Positive local z is out toward the drive.
const brick = 0xb39269, light = 0xc6aa82, stone = 0xd8c9ad, shade = 0x948068
const pale = 0xe3d7bc, sash = 0x302f30, dark = 0x52473c, zinc = 0x706c68
const roof = 48.04
const bays = [
  [2.25, 2.22], [5.46, 0.82], [8.49, 2.22], [11.44, 0.78], [13.98, 1.36],
  [16.9, 0.87], [20, 1.36], [22.43, 0.78], [25.45, 2.22], [29.71, 2.22],
]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function windowBay(f, x, w, y, h, i) {
  const a = x-w/2, b = x+w/2
  const edge = [[a,y],[b,y],[b,h],[a,h]]
  for (let j=0;j<4;j++) {
    const p = edge[j], q = edge[(j+1)%4]
    f.face([[...p,0],[...q,0],[...q,-0.24],[...p,-0.24]],j === 0 ? stone : shade)
  }
  panel(f,a,y,b,h,-0.24,(i+Math.floor(x))%3 ? 0x475669 : 0x576976, i%4 ? 9.25 : 9.375)
  for (const u of w>1.9 ? [a,x-0.045,b-0.087] : [a,b-0.087])
    panel(f,u,y,u+0.087,h,-0.176,sash)
  for (const v of [y,(y+h)/2,h-0.069]) panel(f,a,v,b,v+0.069,-0.16,sash)
  panel(f,a-0.065,h,b+0.065,h+0.092,0.033,stone)
  f.face([[a-0.06,y,-0.04],[b+0.06,y,-0.04],[b+0.06,y-0.045,0.15],[a-0.06,y-0.045,0.15]],stone)
  panel(f,a-0.06,y-0.14,b+0.06,y-0.045,0.15,dark)
}

function surround(f,x,w) {
  for (const s of [-1,1]) {
    const u = x+s*(w/2+0.24)
    f.box(u-0.158,3.83,-0.03,u+0.158,9.23,0.171,stone)
    f.box(u-0.105,4.14,0.16,u+0.105,8.97,0.276,pale)
    for (const y of [3.99,8.89,9.03]) f.box(u-0.184,y,0.14,u+0.184,y+0.104,0.35,stone)
  }
  const l = x-w/2, r = x+w/2
  f.box(l-0.41,9.19,-0.05,r+0.41,9.52,0.23,stone)
  f.box(l-0.49,9.52,-0.05,r+0.49,9.64,0.39,pale)
  f.box(l-0.075,6.13,-0.03,r+0.075,7.05,0.168,stone)
  panel(f,l+0.06,6.22,r-0.06,6.95,0.187,shade)
  // Relief within the connecting panel, reduced to a central boss and leaves.
  for (let i=0;i<8;i++) {
    const point = (t,k) => [x+k*w*0.41*Math.cos(t*Math.PI/4),6.585+0.34*k*Math.sin(t*Math.PI/4),0.242]
    f.face([[x,6.585,0.31],point(i-0.42,0.62),point(i,1),point(i+0.42,0.62)],i%2 ? stone : pale)
  }
  for (const h of [4.19,4.78]) f.box(l,h,0.118,r,h+0.042,0.18,sash)
  const n = Math.ceil(w/0.155)
  for (let i=0;i<=n;i++) {
    const u=l+i*w/n
    panel(f,u-0.014,4.21,u+0.014,4.79,0.154,sash)
  }
}

function riverside(f) {
  const w = f.length
  panel(f,0,-1.4,w,3.79,0,stone)
  for (const x of [4.18,7.75,13.9,19.9,25.8,28.5,30.7]) {
    panel(f,x-0.57,0.13,x+0.57,2.38,0.026,dark)
    panel(f,x-0.51,0.18,x+0.51,2.31,0.05,0x414341)
    for (let i=-3;i<=3;i++) panel(f,x+i*0.14-0.022,0.17,x+i*0.14+0.022,2.31,0.089,sash)
    f.box(x-0.67,2.38,-0.06,x+0.67,2.48,0.157,pale)
  }
  for (let y=0.4;y<3.7;y+=0.53) panel(f,0,y,w,y+0.016,0.013,shade)
  // Fill only between openings so the sashes sit behind the masonry face.
  let bottom = 3.79
  for (let i=0;i<15;i++) {
    const center = 5.15+2.92*i, y = center-0.94, h = center+0.94
    const wall = i<3 ? 0xa8845d : brick
    panel(f,0,bottom,w,y,0,wall)
    let left = 0
    for (const [x,width] of bays) {
      panel(f,left,y,x-width/2,h,0,wall)
      windowBay(f,x,width,y,h,i)
      left=x+width/2
    }
    panel(f,left,y,w,h,0,wall)
    bottom=h
  }
  panel(f,0,bottom,w,roof,0,brick)
  for (const [x,width] of bays) if (width>1) surround(f,x,width)
  for (const [y,h,z,color] of [[3.61,3.78,0.22,shade],[3.78,3.93,0.29,pale],
    [12,12.17,0.15,shade],[12.17,12.45,0.27,stone],[12.45,12.56,0.38,pale],
    [47.34,47.53,0.23,shade],[47.53,47.71,0.34,light]]) f.box(0,y,-0.034,w,h,z,color)
  for (const [l,r] of [[7.19,14.93],[19.03,26.7]]) {
    panel(f,l,20.72,r,21.58,0.032,stone)
    panel(f,l,21.39,r,21.51,0.056,pale)
  }
  for (const x of [2.25,8.49,13.98,20,25.45,29.71]) {
    const r = x===13.98 || x===20 ? 0.91 : 1.27
    for (const y of [41.32,44.24]) f.box(x-r,y,-0.03,x+r,y+0.67,0.085,light)
    for (const u of [x-r,x+r]) f.box(u-0.095,39.19,0.011,u+0.095,47.35,0.14,light)
  }
  for (const x of [11.1,21.83]) {
    f.box(x-1.09,48.87,-0.47,x+1.09,49.82,0.036,brick)
    f.box(x-1.12,49.82,-0.5,x+1.12,49.95,0.11,light)
  }
}

function setbacks(batch, a) {
  // Raised blocks follow the side wall, 11.9 degrees off the Riverside grid.
  const { box, face } = rowFrame(batch, a, [a[0]-34.87,a[1]+62.66], -0.68)
  for (const [l,r,d,t,h] of [
    [15.03,17.47,-0.95,2.91,50.53], [16.76,19.01,2.86,5.99,51.36],
    [18.85,22.07,3.21,6.04,54.4], [19.03,22,6.03,9.54,50.54],
    [12.73,15.77,19.12,26.86,51.14], [10.03,12.79,21.02,23.19,53.02],
    [10.02,12.82,23.18,26.6,54.54], [15.51,18.01,28.04,31.99,50.42],
    [17.49,21.96,20.41,26.26,53.84], [22.53,23.82,18.35,19.96,52.37],
  ]) {
    box(l,47.98,-t,r,h-0.13,-d,shade)
    box(l-0.07,h-0.13,-t-0.07,r+0.07,h,-d+0.07,zinc)
  }
  // The high rear cluster rises toward its middle. Reconstruct the envelope,
  // not the engineering or supports beneath the cap.
  const p = (i,h,r) => [19.61+Math.cos(i*Math.PI/12)*r,h,-23.22+Math.sin(i*Math.PI/12)*r]
  for (let i=0;i<24;i++) {
    face([p(i,53.83,2.27),p(i+1,53.83,2.27),p(i+1,58.46,2.27),p(i,58.46,2.27)],dark,0,0.85+(i%3)*0.1)
    face([p(i,58.46,2.33),p(i+1,58.46,2.33),p(i,59.68,0)],zinc)
    for (const y of [54.13,55.48,56.83,58.28])
      face([p(i,y,2.31),p(i+1,y,2.31),p(i+1,y+0.078,2.31),p(i,y+0.078,2.31)],sash)
  }
}

// The photograph does not constrain the cross street. Continue only the
// plinth, belt and a simplified version of the opening rhythm there.
function side(f, crossStreet) {
  const w = f.length
  panel(f,0,-1.4,w,3.8,0,shade)
  panel(f,0,3.8,w,roof,0,0x987959)
  if (!crossStreet) return
  for (const y of [3.76,12.19,47.4]) f.box(0,y,-0.03,w,y+0.21,0.17,stone)
  for (let i=0;i<15;i++) {
    const y = 5.15+i*2.92
    for (let j=0;j<12;j++) {
      const x = (j+0.5)*w/12, r = j%3 ? 0.81 : 0.45
      panel(f,x-r,y-0.94,x+r,y+0.94,0.034,0x485260,9.25)
      panel(f,x-r,y,x+r,y+0.06,0.073,sash)
      panel(f,x-r-0.06,y+0.94,x+r+0.06,y+1.04,0.073,light)
      if (r>0.6) panel(f,x-0.043,y-0.94,x+0.043,y+0.94,0.059,sash)
    }
  }
}

export function draw(batch,spec) {
  const ring = spec.ring
  const points = ring.map(([x,z]) => [x*TILE/4096,z*TILE/4096])
  const indices = earcut(points.flat())
  for (const i of indices) {
    const [x,z] = points[i]
    batch.indices.push(batch.vertex(x,roof-0.68,z,zinc))
  }
  ring.forEach((a,i) => {
    const f = rowFrame(batch,a,ring[(i+1)%ring.length],-0.68)
    if (i === 0) riverside(f)
    else side(f,i === ring.length-1)
    f.box(0,roof-0.02,-0.33,f.length,48.88,0.008,brick)
    f.box(-0.03,48.88,-0.38,f.length+0.03,49.04,0.059,stone)
  })
  setbacks(batch,ring[0])
}
