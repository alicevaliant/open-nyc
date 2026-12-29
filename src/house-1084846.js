import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const pale = 0xe9dfce, stone = 0xc6bbae, shade = 0x988a7c, clay = 0x884d43
const iron = 0x373435, brass = 0xb88d49, oak = 0x713e26, pane = 0x587792

function panel({ face }, a, y, b, h, z, c, kind = 0) {
  face([[a,y,z], [b,y,z], [b,h,z], [a,h,z]], c, kind)
}

function envelope(f, ring) {
  const { face, length, box } = f, [a,b] = ring, unit = TILE / 4096
  const u = (b[0]-a[0])*unit/length, v = (b[1]-a[1])*unit/length
  const p = ring.map(([x,z]) => [((x-a[0])*u+(z-a[1])*v)*unit, ((z-a[1])*u-(x-a[0])*v)*unit])
  // The small return to the next building is a low passage, not another roof hip.
  const l = p[2], r = [p[5][0]+(p[4][0]-p[5][0])*(l[1]-p[5][1])/(p[4][1]-p[5][1]), l[1]]
  const main = [p[0],p[1],l,r,p[5],p[6]]
  const high = ([x,z], h) => [x,h,z]
  function wall(a,b,y,h,c) { face([high(a,y),high(b,y),high(b,h),high(a,h)],c) }
  const wing = [l,p[3],p[4],r]
  face(wing.map(q=>high(q,5.54)), 0x837772, 5)
  for (let i=0;i<3;i++) wall(wing[i],wing[i+1],-0.4,5.54,clay)
  const eave = 27.109, ridge = 31.202, hip = (ridge-eave)/0.55
  const base = [[0,0],[61.835,0],[61.835,-15.936],[0,-15.936]].map(q=>high(q,eave))
  const left = [hip,ridge,-7.968], right = [61.835-hip,ridge,-7.968]
  const roof = 0x65827d
  face([base[0],base[1],right,left],roof,5)
  face([base[1],base[2],right],roof,5)
  face([base[2],base[3],left,right],roof,5)
  face([base[3],base[0],left],roof,5)
  // Shallow overhang and gutter at eave height around the pitched deck.
  face([base[0],base[1],base[2],base[3]],shade,5)
  for (let i=0;i<main.length;i++) {
    const a = main[i], b = main[(i+1)%main.length]
    const inner = q => high([Math.min(61.82,q[0]),Math.max(-15.92,q[1])],eave)
    if (i === 2) face([high(a,eave),high(b,eave),inner(b)],shade,5)
    else if (i === 5) face([high(a,eave),high(b,eave),inner(a)],shade,5)
    else if (i === 3 || i === 4) face([high(a,eave),high(b,eave),inner(b),inner(a)],shade,5)
    wall(a,b,-0.43,5.59,stone)
    wall(a,b,5.59,18.98,clay)
    wall(a,b,18.98,19.28,pale)
    wall(a,b,19.28,26.53,clay)
    wall(a,b,26.53,eave,stone)
  }
  for (const i of [0,1]) {
    const [x,z] = p[i], [s,t] = p[i+1]
    for (let j=0;j<7;j++) {
      const y=1.04+0.596*j
      wall([x,z+0.028],[s,t+0.028],y,y+0.038,shade)
    }
  }
  box(0,26.82,-0.55,62.84,27.16,0.75,pale)
  box(0,18.72,-0.52,56.3,19.16,0.43,stone)
  for (const x of [21.27,39.95]) {
    box(x-0.55,5.54,-0.37,x+0.55,18.74,0.19,shade)
    box(x-0.46,6.28,0.18,x+0.46,17.68,0.26,stone)
    for (const h of [6.24,17.57]) box(x-0.69,h,0.1,x+0.69,h+0.31,0.34,pale)
    face([[x-0.45,11.5,0.28],[x,11.95,0.28],[x+0.45,11.5,0.28],[x,11.05,0.28]],pale)
  }
}

function medallion({ face }, x, y, z, w, h) {
  const p = (i,r,t) => [x+r*w*Math.sin(i*Math.PI/8), y+r*h*Math.cos(i*Math.PI/8), z+t]
  for (let i=0; i<16; i++) {
    face([p(i,1,0),p(i+1,1,0),p(i+1,0.81,0.09),p(i,0.81,0.09)],pale)
    face([p(i,0.81,0.09),p(i+1,0.81,0.09),p(i,0,0.038)],shade)
  }
}

function lantern(f, x) {
  const { box, face } = f
  box(x-0.12,2.88,1.94,x+0.12,3.32,2.37,iron)
  const edge = (s,t) => [x+s*(0.135+0.113*t),3.26+t,2.374]
  face([edge(-1,0),edge(1,0),edge(1,1),edge(-1,1)],0xe9cb96)
  for (const s of [-1,0,1]) {
    const l = edge(s,0), t = edge(s,1)
    face([[l[0]-0.027,l[1],2.39],[l[0]+0.027,l[1],2.39],
      [t[0]+0.027,t[1],2.39],[t[0]-0.027,t[1],2.39]],iron)
  }
  box(x-0.32,4.23,2.14,x+0.32,4.36,2.49,iron)
  box(x-0.171,3.23,2.15,x+0.171,3.34,2.48,iron)
  box(x-0.035,4.36,2.29,x+0.035,4.73,2.372,iron)
}

function door(f,x) {
  const { box } = f
  box(x-1.11,0.741,0.1,x+1.11,4.88,1.61,oak)
  for (const c of [x-0.52,x+0.52]) {
    for (const [a,b,n] of [[1.882,3.456,4],[3.613,4.812,3]]) {
      panel(f,c-0.412,a,c+0.412,b,1.625,0x413938,9.375)
      box(c-0.022,a,1.62,c+0.022,b,1.704,oak)
      for (let i=1;i<n;i++) {
        const h=a+(b-a)*i/n
        box(c-0.412,h-0.022,1.626,c+0.412,h+0.022,1.692,oak)
      }
    }
    box(c-0.439,0.96,1.6,c+0.439,1.787,1.69,0x854e34)
    const m = (c+x*4)/5
    box(m-0.03,1.64,1.6,m+0.03,2.04,1.76,brass)
  }
  box(x-1.09,0.709,1.6,x+1.09,0.957,1.692,brass)
}

function dais(f,{ doors, columns }) {
  const { box } = f
  for (let i=0;i<5;i++) box(22.2,-0.31,1.23,39.06,0.72-0.144*i,2.64+0.306*i,stone)
  for (const x of doors) door(f,x)
  for (const [i,x] of columns.entries()) {
    const l = i===0 ? 23.03 : doors[i-1]+1.105
    const r = i===3 ? 38.21 : doors[i]-1.105
    box(l,0.69,-0.28,r,4.91,1.876,shade)
    for (let j=0;j<7;j++) {
      const h=0.71+0.596*j
      box(l,h,1.86,r,h+0.574,1.979,stone)
    }
    box(l,0.7,1.652,r,1.036,2.05,shade)
    lantern(f,x)
  }
  lettering(f,'HAMILTON',24.02,2.514,2.011,0.88,0.132,iron)
  box(23.03,4.88,-0.36,38.21,6.98,1.99,stone)
  for (const y of [5.14,5.51,6.87]) box(22.963,y,1.88,38.278,y+0.127,2.158,pale)
  for (const x of columns) box(x-0.674,5.943,1.89,x+0.674,6.91,2.07,pale)
  for (const [i,x] of doors.entries()) {
    panel(f,x-0.663,5.901,x+0.663,6.856,2.006,shade)
    medallion(f,x,6.4,2.129,0.52,i===1?0.828:0.528)
    box(x-0.337,6.85,2.014,x+0.337,7.011,2.194,stone)
  }
}

function sash(f,x,tiers) {
  const { box }=f
  for (const y of [9.515,13.042,14.124]) {
    box(x-1.79,y,-0.32,x+1.79,y+0.128,0.269,shade)
    box(x-1.705,y+0.111,0.221,x+1.705,y+0.171,0.326,pale)
  }
  for (const a of [x-1.658,x+1.326]) box(a,7.01,-0.337,a+0.33,17.06,0.116,shade)
  f.face([[x-0.234,13.646,0.11],[x,13.856,0.11],[x+0.234,13.646,0.11],
    [x,13.436,0.11]],stone)
  for (const [i,[y,h]] of tiers.entries()) {
    for (const a of [x-1.18,x+0.048]) {
      panel(f,a,y,a+1.132,h,0.14,pane,9.375)
      const t=y+0.47*(h-y)
      box(a,t,0.125,a+1.132,t+0.081,0.212,pale)
    }
    for (const a of [x-1.249,x,x+1.249]) box(a-0.071,y,-0.32,a+0.071,h,0.337,pale)
    for (const t of [y-0.111,h]) box(x-1.383,t,-0.31,x+1.383,t+0.112,0.381,stone)
    if (i===1) {
      for (let j=0;j<=16;j++) {
        const m=x-1.195+2.39*j/16
        box(m-0.014,y,0.354,m+0.014,y+0.918,0.392,pale)
      }
      for (const h of [y+0.117,y+0.456,y+0.794,y+0.9]) box(x-1.22,h,0.34,x+1.22,h+0.035,0.403,pale)
    }
  }
}

function column(f,x) {
  const { face, box }=f
  const rim = (i,y,r) => [x+r*Math.sin(i*Math.PI/24),y,1.512+r*Math.cos(i*Math.PI/24)]
  const profile=[[6.982,0.706],[7.14,0.706],[7.25,0.579],[7.34,0.651],[7.42,0.596],
    [16.31,0.495],[16.409,0.57],[16.62,0.65]]
  for (let i=0;i<48;i++) {
    for (let j=1;j<profile.length;j++) {
      const [y,r] = profile[j-1], [t,q]=profile[j]
      const p=(k,h,w) => rim(k,h,w-(k%2&&h>=7.42&&h<=16.31 ? 0.043 : 0))
      face([p(i,y,r),p(i+1,y,r),p(i+1,t,q),p(i,t,q)],i%2&&j===5 ? stone : pale)
    }
  }
  box(x-0.722,16.611,0.849,x+0.722,16.889,2.162,stone)
  for (const a of [x-0.581,x+0.581]) medallion(f,a,16.532,2.171,0.233,0.226)
}

function entablature(f) {
  const {box}=f
  for (const [w,y,h,d,c] of [[7.36,16.865,17.095,2.263,shade],[7.43,17.095,17.231,2.302,pale],
    [7.263,17.231,18.264,2.121,stone],[7.372,18.264,18.473,2.221,pale],
    [7.522,18.473,19.119,2.274,shade],[7.722,19.119,19.507,2.421,stone],
    [8.2,19.507,19.88,2.576,pale]]) box(30.62-w,y,-0.345,30.62+w,h,d,c)
  for (let j=0;j<74;j++) {
    const x=23.162+j*0.202
    box(x,18.707,2.26,x+0.104,19.027,2.412,pale)
  }
  for (const x of [24.02,37.22]) medallion(f,x,17.732,2.14,0.352,0.339)
  box(27.64,17.278,2.116,33.6,18.213,2.211,pale)
  lettering(f,'HAMILTON',30.62,17.514,2.245,4.258,0.45,iron,0.79)
}

export function draw(batch,{ ring, fit }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.9)
  envelope(f,ring)
  for (const x of fit.doors) sash(f,x,fit.windows)
  dais(f,fit)
  for (const x of fit.columns) column(f,x)
  entablature(f)
}
