import { rowFrame } from '../../row-frame.js'

const stone = 0xc9baa5, trim = 0xeadfca, shade = 0x877864, iron = 0x322f2b
const pane = 0x45505a, bronze = 0x5d6960

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], color, kind)
}

function arch(f, x, y, r) {
  const p = (i, s, z) => [x + s * Math.cos(i*Math.PI/16), y + s * Math.sin(i*Math.PI/16), z]
  for (let i = 0; i < 16; i++) {
    const j = i+1
    f.face([[x,y,0.22],p(i,r,0.22),p(j,r,0.22)], pane, 9.375)
    f.face([p(i,r,0.22),p(j,r,0.22),p(j,r,0.48),p(i,r,0.48)], shade)
    f.face([p(i,r,0.48),p(j,r,0.48),p(j,r+0.34,0.48),p(i,r+0.34,0.48)], i%2 ? stone : trim)
    f.face([p(i,r+0.34,0.48),p(j,r+0.34,0.48),p(j,r+0.34,0.11),p(i,r+0.34,0.11)], shade)
    if (i%4 === 2) f.face([[x,y,0.25],p(i,r,0.25),p(i+0.25,r,0.25)], iron)
  }
}

function portico(f) {
  // Leave the map frontage beneath the transoms. Free-standing shafts clear
  // the generated awnings rather than cutting across their canvas.
  for (const x of [2.32,5.55,8.85,12.15,15.38]) {
    const half = x < 3 || x > 14 ? 0.8 : 1.3
    rect(f,x-half,4.9,x+half,7.85,0.22,iron)
    rect(f,x-half+0.12,5.1,x+half-0.12,7.45,0.25,pane,9.375)
  }
  for (const x of [0.99,3.94,7.23,10.47,13.76,16.71]) {
    f.box(x-0.58,-0.16,1.54,x+0.58,0.97,2.63,stone)
    f.box(x-0.52,0.97,1.55,x+0.52,1.21,2.57,trim)
    for (let i=0; i<12; i++) {
      const p=(j,y,r)=>[x+r*Math.cos(j*Math.PI/6),y,2.06+r*Math.sin(j*Math.PI/6)]
      f.face([p(i,1.21,0.45),p(i+1,1.21,0.45),p(i+1,7.42,0.38),p(i,7.42,0.38)], stone,0,0.83+0.21*Math.cos(i*Math.PI/6))
    }
    f.box(x-0.48,7.42,1.58,x+0.48,7.75,2.54,trim)
    f.box(x-0.61,7.75,1.44,x+0.61,8.03,2.68,stone)
  }
  f.box(0.12,8.03,0,17.58,8.88,2.74,stone)
  for (const y of [8.09,8.82,9.19,10.63]) f.box(0.04,y,0,17.66,y+0.19,2.82,trim)
  for (let i=0; i<52; i++) {
    const x=0.32+i/3
    f.box(x-0.08,9.02,2.44,x+0.08,10.65,2.74,stone)
  }
}

function broadway(f, fit) {
  rect(f,-0.02,4.25,f.length+0.02,61.8,0.11,stone)
  portico(f)
  for (let y=11; y<55; y+=0.54) rect(f,0,y,f.length,y+0.044,0.135,shade)
  for (const x of fit.axes) {
    rect(f,x-0.96,10.85,x+0.96,13.46,0.22,pane,9.375)
    arch(f,x,13.46,0.96)
    for (const [y,h] of fit.pairs) {
      rect(f,x-1.52,y,x+1.52,h,0.18,shade)
      for (const i of [-1,1]) {
        const u=x+i*0.76
        rect(f,u-0.59,y+0.09,u+0.59,h-0.09,0.21,pane,9.375)
        rect(f,u-0.59,h-0.88,u+0.59,h-0.81,0.245,iron)
      }
      f.box(x-0.115,y,0.13,x+0.115,h,0.39,trim)
      f.box(x-1.66,y-0.16,0.05,x+1.66,y,0.46,trim)
    }
    arch(f,x,51.08,1.58)
    f.box(x-1.93,50.94,0,x+1.93,51.12,0.49,trim)
  }
  for (const y of [30,42.15]) for (const x of [1.36,6.34,11.36,16.34]) {
    f.box(x-0.85,y,0.08,x+0.85,y+2.48,0.35,trim)
    rect(f,x-0.63,y+0.18,x+0.63,y+2.31,0.38,shade)
    f.face([[x-0.61,y+1.25,0.42],[x,y+0.24,0.42],[x+0.61,y+1.25,0.42],[x,y+2.24,0.42]],stone)
  }
  for (const y of [15.55,20.94,29.3,33.13,41.35,45.02,54.02]) {
    f.box(-0.12,y-0.19,0,f.length+0.12,y+0.13,0.51,shade)
    f.box(-0.22,y+0.13,0,f.length+0.22,y+0.38,0.69,trim)
  }
  for(let i=0; i<25; i++) f.box(i*0.72,55.31,0,i*0.72+0.38,56.26,1.01,stone)
  f.box(-0.47,56.26,0,18.17,56.66,1.25,shade)
  f.box(-0.6,56.66,0,18.3,57.18,1.49,trim)
  for(let i=0; i<=4; i++) f.box(i*4.17,57.18,0,i*4.17+1,61.96,0.38,trim)
  f.box(-0.15,60.46,0,17.85,60.77,0.46,trim)
}

// Leave the map's western buffer copy (61 m world elevation) in place.
// The new roof starts at its x=64 grid cut; the east end steps down again.
function body(f, fit) {
  const edge=(right,d,y)=>[right ? f.length+8.366*d/121.737 : 0.833*d/121.771,y,-d]
  const { roof, east }=fit
  f.face([[0.347,roof,-39.919],[20.966,roof,-53.041],edge(true,108,roof),edge(false,108,roof)],0x817b74)
  for(const side of [false,true]) {
    const lip=(d,y)=>{const v=edge(side,d,y);v[0]+=side?0.11:-0.11;return v}
    const seam=side?53.041:39.919
    for (const [a,b,y] of [[0,seam,61.7],[seam,108,roof],[108,121.737,east]]) {
      f.face([lip(a,y),lip(b,y),edge(side,b,y),edge(side,a,y)],stone)
    }
  }
  f.face([edge(false,108,east),edge(true,108,east),edge(true,121.737,east),edge(false,121.771,east)],0x817b74)
  f.face([edge(false,108,east),edge(true,108,east),edge(true,108,roof),edge(false,108,roof)],stone)
  for (const right of [false,true]) {
    const end=right ? 121.737 : 121.771
    const p=(d,y,z=0)=>{const v=edge(right,d,y);v[0]+=right ? z : -z;return v}
    const rect=(a,b,y,h,z,c,k=0)=>f.face([p(a,y,z),p(b,y,z),p(b,h,z),p(a,h,z)],c,k,right?0.74:0.9)
    rect(-0.11,right?53.09:39.98,-0.52,61.7,0.11,stone)
    rect(right?53.09:39.98,108,-0.52,roof,0.11,stone)
    rect(108,end,-0.52,east,0.11,stone)
    for (let i=0; i<39; i++) {
      const u=1.74+i*3.1
      for (const [y,h] of [[1.1,7.26],[10.81,14.55],...fit.pairs]) {
        rect(u-0.89,u+0.89,y,h,0.16,pane,9.375)
        rect(u-1,u+1,y-0.16,y,0.19,trim)
      }
    }
    for (const y of [8.8,15.81,21.1,29.5,33.2,41.5,45.25,53.76]) rect(0,end,y,y+0.38,0.25,trim)
  }
  f.face([edge(false,121.771,-0.52),edge(true,121.737,-0.52),edge(true,121.737,east),edge(false,121.771,east)],stone)
}

function lantern({face,box}, { clockX:x, clockDepth:d, summit }) {
  const tier=(a,b,r,c)=>box(x-r,a,-d-r,x+r,b,-d+r,c)
  tier(61.6,65.08,5.87,stone)
  tier(64.78,65.18,6.16,shade)
  tier(65.18,67.23,4.73,stone)
  tier(67.23,74.62,4.1,trim)
  tier(74.62,75.21,4.69,shade)
  tier(75.21,75.55,4.84,stone)
  for(let side=0;side<4;side++) {
    const a=side*Math.PI/2, u=Math.cos(a),v=Math.sin(a)
    function pt(t,r,z) {
      const dx=r*Math.sin(t),y=70.98+r*Math.cos(t)
      return [x+u*dx-v*z,y,-d+v*dx+u*z]
    }
    for(let i=0;i<48;i++) {
      const a=i*Math.PI/24,b=a+Math.PI/24
      face([pt(0,0,4.15),pt(a,2.56,4.15),pt(b,2.56,4.15)],0xd7ccb3)
      face([pt(a,2.56,4.22),pt(b,2.56,4.22),pt(b,2.84,4.22),pt(a,2.84,4.22)],iron)
      if (!(i%4)) face([pt(a-0.044,1.85,4.24),pt(a+0.044,1.85,4.24),pt(a+0.044,2.48,4.24),pt(a-0.044,2.48,4.24)],iron)
    }
    for(const [a,r] of [[0.84,2.18],[-1.44,1.66]]) face([pt(a-1.57,0.15,4.29),pt(a,r,4.29),pt(a+1.57,0.15,4.29)],iron)
  }
  for(let i=0;i<24;i++) {
    function p(j,a) {
      const t=j*Math.PI/12,r=3.45*Math.cos(a)
      return [x+r*Math.cos(t),75.55+(summit-75.55)*Math.sin(a),-d+r*Math.sin(t)]
    }
    for(let j=0;j<5;j++) {
      const a=j*Math.PI/12,b=a+Math.PI/12
      face([p(i,a),p(i+1,a),p(i+1,b),p(i,b)],bronze,0,0.89+0.18*Math.sin(i*Math.PI/12))
    }
    face([p(i,5*Math.PI/12),p(i+1,5*Math.PI/12),[x,summit,-d]],bronze)
  }
}

export function draw(m, { ring, fit }) {
  const f=rowFrame(m,ring[0],ring[1],-0.68)
  body(f,fit)
  broadway(f,fit)
  lantern(f,fit)
}
