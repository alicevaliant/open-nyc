import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'

const brick = 0xe4c48a, limestone = 0xf0e2c8, shadow = 0x847564, cap = 0xc7bbaa
const pane = 0x353a3d, dark = 0x282727, roof = 0x837b72, iron = 0x4b4841
const grade = -0.68

// Section through the moulding: the rim stands proud of the recessed band.
function arc(f, x, y, radius, width, z, color, start = 0, stop = Math.PI, fill = false) {
  const n = Math.ceil((stop-start) * (radius < 0.2 ? 1.5 : radius < 0.7 ? 3.1 : 5.5))
  const p = (i,r,v) => {
    const t = start + (stop-start)*i/n
    return [x+r*Math.cos(t), y+r*Math.sin(t), v]
  }
  for (let i=0; i<n; i++) {
    const a = radius, b = radius+width
    f.face([p(i,a,z),p(i,b,z),p(i+1,b,z),p(i+1,a,z)],color)
    for (const r of [a,b]) f.face([p(i,r,z),p(i+1,r,z),p(i+1,r,z-0.095),p(i,r,z-0.095)],shadow)
    if (fill) f.face([[x,y,0.05],p(i,a,0.05),p(i+1,a,0.05)],pane,9.375)
  }
}

function lancet(f, x, y, h, r) {
  const spring = h-r
  panel(f,x-r,y,x+r,spring,0.05,pane,9.375)
  arc(f,x,spring,r,0.114,0.16,limestone,0,Math.PI,true)
  for (const xp of [x-r,x+r]) f.box(xp-0.032,y,0,xp+0.032,spring,0.12,shadow)
  f.box(x-r-0.09,y-0.17,0,x+r+0.09,y,0.16,cap)
}

function pendant(f, x, y) {
  f.box(x-0.46,y-0.15,0,x+0.46,y,0.25,cap)
  f.box(x-0.49,y,0,x+0.49,y+0.075,0.31,limestone)
  for (const dx of [-0.3,0,0.3]) {
    const p = x+dx, bottom = y-(dx ? 1.42 : 1.81)
    f.box(p-0.07,bottom,0,p+0.07,y-0.16,0.145,limestone)
    for (const h of [bottom,y-0.52]) f.box(p-0.1,h,0.02,p+0.1,h+0.12,0.2,cap)
    if (dx) arc(f,p-dx/2,y-0.4,0.11,0.052,0.16,limestone)
  }
}

function rose(f,c) {
  const h=10.69, tau=2*Math.PI
  for (const [r,width,z,color,fill] of [
    [1.12,0.12,0.14,shadow,true], [1.24,0.19,0.2,limestone], [1.43,0.06,0.245,cap],
  ]) {
    roundel(f,{x:c,y:h,segments:35},({disc,band,radial}) => {
      radial(r,z,r+width,z,color)
      for (const t of [r,r+width]) band(t,z,t,z-0.095,shadow)
      if (fill) disc(r,0.05,pane,9.375)
    })
  }
  // Dark spokes and a ring of lighter facets in the round light.
  for (let i=0; i<12; i++) {
    const p=(a,r)=>[c+r*Math.cos(a*tau/12),h+r*Math.sin(a*tau/12),0.076]
    f.face([p(i,0.17),p(i-0.44,0.69),p(i,1.05),p(i+0.44,0.69)],i%2 ? 0x525856 : 0x696556)
  }
}

function crest(f,c) {
  const spring=11.25, radius=3.69, rise=14.81
  const corner=Math.acos(1/radius)
  // The middle crest and both shoulders rise above the flat roof.
  for (const [y,r,t0,t1] of [[spring,radius,0,corner],[spring,radius,Math.PI-corner,Math.PI],[rise,1,0,Math.PI]]) {
    const p=(t,z)=>[c+r*Math.cos(t),y+r*Math.sin(t),z]
    for (let i=0; i<18; i++) {
      const a=t0+(t1-t0)*i/18,b=t0+(t1-t0)*(i+1)/18
      const v=p(a,0),w=p(b,0)
      for (const z of [0,-0.32]) f.face([[v[0],11,z],[w[0],11,z],p(b,z),p(a,z)],brick)
      f.face([v,w,p(b,-0.32),p(a,-0.32)],cap)
    }
    arc(f,c,y,r-0.22,0.18,0.115,shadow,t0,t1)
    arc(f,c,y,r-0.04,0.09,0.21,limestone,t0,t1)
  }
  for (const dx of [-5.51,5.51]) {
    arc(f,c+dx,spring,1.29,0.18,0.13,cap)
    arc(f,c+dx,spring,1.47,0.077,0.21,limestone)
  }
  for (const dx of [-6.87,-3.76,3.76,6.87]) pendant(f,c+dx,spring)
  f.box(c-0.51,14.12,0,c+0.51,14.82,0.17,cap)
  f.box(c-0.56,14.07,0,c+0.56,14.15,0.26,shadow)
}

function entrance(f,c) {
  const { box }=f
  for (const dx of [-1.64,-0.82,0,0.82,1.64]) {
    lancet(f,c+dx,6.06,8.43,0.32)
    for (const h of [6.7,7.37]) panel(f,c+dx-0.32,h,c+dx+0.32,h+0.043,0.085,dark)
  }
  bars(f, { x: c, count: 6, pitch: 0.82, first: -2.5 }, [
    [0.085,6,8.07,0,0.2,limestone],
    ...[6.03,7.9].map(h => [0.127,h,h+0.16,0,0.235,cap]),
  ])
  trimBands(f,c,c,[
    [4.88,5.98,2.43,0,0.26,cap],
    ...[4.92,5.23,5.91].map(h => [h,h+0.112,2.56,0,0.34,limestone]),
  ])
  for (const dx of [-1.66,0,1.66]) {
    const x=c+dx
    box(x-0.83,2.6,0,x+0.83,4.89,0.095,dark)
    for (const u of [-0.38,0.38]) panel(f,x+u-0.36,2.69,x+u+0.36,4.75,0.124,0x375575,9.25)
  }
  for (const dx of [-2.49,-0.94,0.94,2.49]) {
    const x=c+dx
    box(x-0.129,2.64,0,x+0.129,4.9,0.27,limestone)
    box(x-0.196,4.62,0,x+0.196,4.91,0.326,cap)
  }
  for (const x of [1,4,10.75,13.69]) box(x-0.105,4.38,0,x+0.105,4.85,0.2,0xe9e5d9)
  box(4.16,-0.55,0,10.36,2.66,3.21,cap)
  for(let i=0;i<15;i++) {
    const x=10.36+i*0.273
    box(x,-0.48,0,x+0.273,2.66*(15-i)/16,3.21,cap)
  }
  bars(f, { x: 4.2, count: 43, pitch: 0.146 }, [[0.021,2.63,3.67,3.1,3.14,iron]])
  box(4.1,3.65,3.09,10.39,3.72,3.16,iron)
  for(const x of [4.22,7.31,10.32]) box(x-0.065,2.64,3.05,x+0.065,3.8,3.18,0x814528)
}

function street(f) {
  const w=f.length, end=w-22
  f.box(end,2.52,-0.04,w,3.04,0.155,cap)
  f.box(end,2.97,-0.04,w,3.13,0.195,limestone)
  f.box(end,12.89,-0.3,w,13.76,0,brick)
  f.box(end,13.76,-0.34,w,13.9,0.076,cap)
  for(const d of [1.32,20.68]) {
    lancet(f,w-d,5.97,8.78,0.21)
    arc(f,w-d,11.64,1.04,0.207,0.2,limestone)
  }
  for(const d of [4.62,8.85,13.08,17.31]) {
    const x=w-d
    arc(f,x,11.64,1.78,0.16,0.14,shadow)
    arc(f,x,11.64,1.94,0.114,0.205,limestone)
    f.box(x-1.44,3.86,0,x+1.44,4.03,0.26,limestone)
    for(const dx of [-0.86,0,0.86]) {
      const p=x+dx, r=dx ? 0.25 : 0.393
      lancet(f,p,7.63,dx ? 9.86 : d > 16 ? 10.65 : 10.89,r)
      panel(f,p-r,4.01,p+r,6.14,0.05,pane,9.375)
      panel(f,p-r,6.14,p+r,7.59,0.068,limestone)
      for (const a of [p-r-0.056,p+r+0.056]) {
        f.box(a-0.046,4,0,a+0.046,(dx ? 9.61 : 10.5),0.182,limestone)
        for (const y of [4.12,dx ? 9.45 : 10.34]) f.box(a-0.068,y,0,a+0.068,y+0.146,0.215,cap)
      }
    }
  }
  for(const d of [0.36,2.5,6.73,10.96,15.19,19.42,21.53]) pendant(f,w-d,11.64)
}

// Corner on Eighth Avenue. Positive z projects out from the entrance wall.
// Keep the slight taper and end skew of the map polygon at the rear step.
function envelope(f) {
  const { length: w, face } = f
  const point = (x, y, d) => [x, y, -d]
  const left = (d, y) => point(-0.251 * d / 24.854, y, d)
  const right = (d, y) => point(w - 0.502 * d / 25.231, y, d)
  const cut = 22
  for (const [b, l, r, h] of [[0, cut, cut, 12.91], [cut, 24.854, 25.231, 10.71]]) {
    face([left(b,h), right(b,h), right(r,h), left(l,h)], roof, 5)
    face([left(l,-0.7), left(b,-0.7), left(b,h), left(l,h)], brick, 0, 0.9)
    face([right(b,-0.7), right(r,-0.7), right(r,h), right(b,h)], brick, 0, 0.85)
    const foot = b ? -0.7 : 10.71
    face([left(l,foot), left(l,h), right(r,h), right(r,foot)], brick, 0, 0.78)
  }
}

export function draw(batch, { ring: [a,b,c,d] }) {
  const f=rowFrame(batch,a,b,grade), w=f.length, mid=w/2
  envelope(f)
  panel(f,0,-0.68,w,11,0,brick)
  for (const [l,r] of [[0,mid-3.69],[mid+3.69,w]]) {
    panel(f,l,11,r,13.76,0,brick)
    f.box(l,13.76,-0.32,r,13.9,0.012,cap)
  }
  f.box(0,12.87,-0.43,w,13.77,-0.32,brick)
  for (const x of [mid-5.51,mid+5.51]) lancet(f,x,5.26,8.36,0.21)
  entrance(f,mid)
  crest(f,mid)
  rose(f,mid)
  street(rowFrame(batch,d,a,grade))
}
