import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xb98c72, shadow = 0x6e5246, ground = 0xe2d5bd, clay = 0x914e38
const trim = 0xdeb783, light = 0xf2d8ac, dark = 0x40362c, metal = 0x535252
const buff = 0xccc0a9, shade = 0x8b7e68, slate = 0x42484b

function mass({ box, face, length: w }, ring, fit) {
  const { roof, rear, frame, crown } = fit
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const points = ring.map(([x, z]) => {
    const i = (x - a[0]) * scale, j = (z - a[1]) * scale
    return [i * u + j * v, i * v - j * u]
  })
  const [A, B, C, D, E, F, G, H] = points
  function edge([x, d], y) { return [x, y, -d] }
  function block(loop, height, skipFront = false) {
    for (let i = Number(skipFront); i < loop.length; i++) {
      const p = loop[i], q = loop[(i + 1) % loop.length]
      face([edge(p,-1), edge(q,-1), edge(q,height), edge(p,height)], brick, 0, 0.78)
    }
    face(loop.map(p => edge(p,height)), 0x88827c, 5)
  }
  const right = d => [w + (C[0] - w) * d / C[1], d]
  const left = d => [H[0] * d / H[1], d]
  block([A,B,right(10.2),left(10.2)], roof, true)
  block([left(17.8),right(17.8),C,H], rear)
  block([G,D,E,F], 32.71)
  block([left(10.18),[4.52,10.18],[4.52,17.83],left(17.83)], 34.55)
  box(0.96,34.5,-15.6,3.4,37.14,-10.48,shadow)
  box(9.3,-1,-17.85,20.55,29.8,-10.17,0x99735e)
  box(9.35,29.6,-17.93,15.42,37.67,-9.98,0x86695a)
  box(15.43,29.6,-12.7,17.8,33.12,-10.1,0x987864)
  box(4.95,rear-0.1,-21.25,8.08,40.1,-18.11,0x746862)
  // The upper sheet of returns coexists with a continuous roof almost six metres below.
  // Thin open rails indicate that layer, rather than adding an opaque storey.
  for (let i = 0; i <= 12; i++) {
    const x = 0.26 + (w - 0.52) * i / 12
    for (const z of [-0.56,-9.7]) box(x-0.045,roof,z-0.045,x+0.045,frame,z+0.045,metal)
    box(x-0.044,frame-0.07,-9.74,x+0.044,frame,-0.52,metal)
  }
  for (const z of [-0.56,-9.7]) for (const h of [32.72,frame]) box(0.19,h-0.08,z-0.07,w-0.19,h,z+0.07,metal)
  box(-0.05,roof-0.03,-0.24,w+0.05,crown,0.28,brick)
  box(-0.28,crown-0.5,-0.06,w+0.28,crown-0.15,0.92,shadow)
  box(-0.32,crown-0.15,-0.29,w+0.32,crown,1.12,trim)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  const { face, box, length: w } = f
  mass(f,ring,fit)
  const m = w / 2
  function panel(l,y,r,h,z,c,kind = 0) {
    face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],c,kind)
  }
  function oval(x,y,z,a,b,c) {
    const p = i => [x+a*Math.cos(i*Math.PI/8),y+b*Math.sin(i*Math.PI/8),z]
    for (let i=0; i<16; i++) face([[x,y,z],p(i),p(i+1)],c)
  }
  function reveal(l,y,r,h,z) {
    for (const x of [l,r]) face([[x,y,z],[x,h,z],[x,h,0],[x,y,0]],shadow)
    for (const t of [y,h]) face([[l,t,z],[r,t,z],[r,t,0],[l,t,0]],t===y ? trim : dark)
  }
  function portal(l,r) {
    reveal(l,0.66,r,4.04,-0.38)
    panel(l,0.66,r,4.04,-0.38,0x313637)
    panel(l+0.06,2.88,r-0.06,3.88,-0.36,0x232a2c,9.375)
    box(l,3.94,-0.38,r,4.04,0.13,buff)
    box(m-0.54,0.66,-0.38,m+0.54,2.83,-0.26,0x767778)
    for (const x of [m-0.78,m+0.78,m]) for (const y of [1.02,1.88]) {
      const a = x===m ? 0.34 : 0.15
      panel(x-a,y,x+a,y+0.59,-0.24,dark)
      panel(x-a+0.04,y+0.04,x+a-0.04,y+0.55,-0.23,0x2f3e44,9.375)
    }
    box(m+0.44,1.64,-0.26,m+0.48,1.89,-0.17,buff)
    for (let i=0;i<4;i++) box(l,-0.06,-0.43+i*0.31,r,0.66-i*0.165,-0.12+i*0.31,ground)
    for (const sign of [-1,1]) {
      const x = m + sign * 1.37
      box(x-0.35,-0.26,-0.04,x+0.35,4.97,0.28,buff)
      box(x-0.29,0,-0.03,x+0.29,4.94,0.34,ground)
      box(x-0.24,3.72,0.3,x+0.24,4.91,0.53,shade)
      oval(x,4.44,0.55,0.19,0.31,ground)
      box(x-0.21,4.63,0.51,x+0.21,4.85,0.7,buff)
    }
    box(l-0.13,4.04,-0.02,r+0.13,4.98,0.35,buff)
    box(l+0.15,4.14,0.34,r-0.15,4.52,0.38,dark)
    for (const [h,d,c] of [[4.87,0.65,shade],[5.01,0.76,ground],[5.15,0.88,buff]]) box(m-1.84,h,-0.06,m+1.84,h+0.14,d,c)
    face([[m-2.04,5.29,0.31],[m+2.04,5.29,0.31],[m,6.29,0.31]],shadow)
    for (const s of [-1,1]) {
      const x=m+s*2.04
      for (const z of [0.18,1.07]) face([[m,6.04,z],[x,5.13,z],[x,5.33,z],[m,6.32,z]],buff)
      for (const [a,b] of [[6.04,5.13],[6.32,5.33]]) face([[m,a,0.18],[x,b,0.18],[x,b,1.07],[m,a,1.07]],shade)
      oval(m+s*0.62,5.43,0.46,0.15,0.14,buff)
    }
    oval(m,5.8,1.09,0.38,0.55,shade)
    oval(m,5.8,1.12,0.3,0.44,buff)
  }
  // Middle five bays and the inner flanks are tied to the photograph. The outer
  // pairs and the rows above the crop carry the fourth-row rhythm as an estimate.
  const axes = [-13.35,-11.62,-10.07,-8.17,-4.74,-2.37,0,2.37,4.74,8.17,10.07,11.62,13.35]
  let before=-1
  for (const [i,[y,h]] of [[1.69,4.04],[5.59,7.4],[9.39,11.46],[13.22,14.95],[16.57,18.32],[19.94,21.69],[23.31,25.06],[26.68,28.43]].entries()) {
    if (i) panel(0,before,w,y,0,brick)
    let left=0
    for (const dx of axes) {
      const x=m+dx, door=!i && !dx, central=Math.abs(dx)<5
      const a=door ? 1.02 : i===0 && Math.abs(dx)===2.37 ? 0.35 : i===1 ? 0.58 : i===2 && central ? 0.69 : 0.48
      const l=x-a,r=x+a
      panel(left,y,l,h,0,brick)
      left=r
      if (door) { portal(l,r); continue }
      reveal(l,y,r,h,-0.19)
      panel(l,y,r,h,-0.19,dark)
      panel(l+0.045,y+0.04,r-0.045,h-0.11,-0.17,i<4 ? 0x5a5351 : slate,9.375)
      if (i===2 && dx===8.17) {
        panel(l,y,r,h,-0.13,0x27282c)
        for (let t=y+0.06;t<h;t+=0.13) panel(l,t,r,t+0.031,-0.1,0x98928c)
        box(l-1.58,10.33,-0.03,l-0.8,11,0.08,buff)
        panel(l-1.49,10.42,l-0.89,10.91,0.096,slate)
      }
      if (i===1 || (i===2 && central)) panel(x-0.023,y,x+0.023,h,-0.15,dark)
      if (i>3) panel(l,y+0.78,r,y+0.84,-0.15,metal)
      const c=i===1 ? clay : i===2 && central ? light : trim
      if (i<3) {
        for (const k of [l-0.105,r]) box(k,y-0.06,-0.01,k+0.105,h+0.1,0.125,c)
        box(l-0.13,h,-0.01,r+0.13,h+0.13,0.16,c)
      }
      if (i!==2) box(l-0.09,y-0.09,-0.04,r+0.09,y,0.19,c)
    }
    panel(left,y,w,h,0,brick)
    before=h
  }
  panel(0,before,w,fit.roof,0,brick)
  // Cut back the base under the threshold; retain a pale plinth and cellar grilles.
  for (const [l,r] of [[0,m-1.02],[m+1.02,w]]) {
    box(l,-0.84,-0.05,r,1.69,0.08,ground)
    for (let x=l+1.35;x<r-0.58;x+=2.48) panel(x-0.53,0.2,x+0.53,0.64,0.096,metal)
  }
  for (const [lo,hi,z,c] of [[8.18,8.3,0.16,trim],[8.3,8.97,0.105,shade],[8.97,9.16,0.19,shadow],[9.16,9.39,0.37,trim]]) box(0,lo,-0.05,w,hi,z,c)
  for (const s of [-1,1]) {
    for (let i=0;i<11;i++) oval(m+s*(7.4+i*0.48),8.63,0.115,0.18,0.18,trim)
    for (let i=0;i<6;i++) {
      const x=m+s*6.9
      box(x-0.4,13.23+i*0.42,-0.05,x+0.4,13.47+i*0.42,0.14,trim)
    }
  }
  for (let i=0;i<6;i++) {
    const x=m+(i-2.5)*2.37
    box(x-0.15,10.43,-0.03,x+0.15,10.67,0.19,shade)
    oval(x,10.61,0.21,0.12,0.13,light)
  }
}
