import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xc8b9a3, ashlar = 0xd3c8b4, trim = 0xe3d6c1, shadow = 0x8d7d6d
const glass = 0x37363c, sash = 0x948573, gold = 0xd5be90, iron = 0x564f43
const grade = -0.68, deck = 18.67, join = 14 - grade

export function draw(batch, { ring, fit }) {
  const [a,b] = ring
  const { face, box, length: width } = rowFrame(batch, a, b, grade)
  const mid = width / 2
  const panel = (l,y,r,h,z,color,kind=0) =>
    face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
  function belt(y,h,z,color,l=0,r=width) {
    box(l,y,-0.04,r,h,z,color)
  }
  function arc(x,y,ri,ro,z,color,n=20,angle=Math.PI) {
    const p = (i, r) => [x+r*Math.cos(angle*i/n),y+r*Math.sin(angle*i/n),z]
    for (let i=0;i<n;i++) {
      if (ri === 0) face([p(i,0),p(i,ro),p(i+1,ro)],color)
      else face([p(i,ri),p(i,ro),p(i+1,ro),p(i+1,ri)],color)
    }
  }
  const ringlet = (x,y,r,z) => arc(x,y,r-0.032,r,z,gold,10,2*Math.PI)
  function grille(x,y,r,h,z,cols,rows) {
    for (let i=0;i<=cols;i++) {
      const u=x-r+2*r*i/cols
      panel(u-0.021,y,u+0.021,h,z,gold)
    }
    for (let i=0;i<=rows;i++) {
      const v=y+(h-y)*i/rows
      panel(x-r,v-0.021,x+r,v+0.021,z,gold)
    }
  }

  // The generated upper storeys start at absolute y=14. Stop the higher
  // terrace exactly at their street edge rather than lifting the entire lot.
  const unit = TILE / 4096
  const u = (b[0]-a[0])*unit/width, v = (b[1]-a[1])*unit/width
  function local([x,z]) {
    return [((x-a[0])*u+(z-a[1])*v)*unit,((z-a[1])*u-(x-a[0])*v)*unit]
  }
  const [left,right,east,west] = ring.map(local)
  const l = local([4237,-10007]), r = local([4295,-9975])
  const at = ([x,z], y) => [x,y,z]
  function side(p,q,h,base=-0.6) {
    face([at(p,base),at(q,base),at(q,h),at(p,h)],stone)
  }
  side(left,west,join)
  side(west,east,join)
  side(east,right,join)
  side(left,l,deck,join)
  side(r,right,deck,join)
  face([left,right,r,l].map(p=>at(p,deck)),0x8c847b,5)
  face([l,r,east,west].map(p=>at(p,join)),0x8c847b,5)

  const rad = 1.52, spring = 5.08
  const inner = (i,z) => [mid+rad*Math.cos(Math.PI*i/24),spring+rad*Math.sin(Math.PI*i/24),z]
  // A real void below the arch; the shadowed back and door are estimates.
  panel(0,-0.6,mid-rad,8.7,0,shadow)
  panel(mid+rad,-0.6,width,8.7,0,shadow)
  panel(mid-rad,7.85,mid+rad,8.7,0,shadow)
  panel(mid-rad,-0.6,mid+rad,7.85,-1.9,0x413933)
  panel(mid-1.07,0,mid+1.07,3.76,-1.87,0x261e1a)
  for (const sign of [-1,1]) {
    const x=mid+sign*rad
    face([[x,-0.6,-1.9],[x,-0.6,0.34],[x,spring,0.34],[x,spring,-1.9]],shadow)
    box(x-0.09*sign-0.16,0,-0.12,x-0.09*sign+0.16,spring,0.41,trim)
  }
  for (let i=0;i<24;i++) {
    const p=inner(i,0.2), q=inner(i+1,0.2)
    face([p,q,inner(i+1,-1.9),inner(i,-1.9)],shadow)
    face([p,q,[q[0],7.85,0.2],[p[0],7.85,0.2]],stone)
  }
  for (const sign of [-1,1]) {
    const leftSide = sign < 0
    for (let i=0;i<22;i++) {
      const y=i<6 ? i*0.5 : 3+(i-6)*0.3
      const h=y+(i<6 ? 0.455 : 0.269)
      const split=mid+sign*3.48
      panel(leftSide?0:split,y,leftSide?split:width,h,0.024,ashlar)
      panel(leftSide?split:mid+rad,y,leftSide?mid-rad:split,h,0.21,stone)
    }
  }
  arc(mid,spring,rad-0.16,rad+0.38,0.38,trim,24)
  arc(mid,spring,rad+0.12,rad+0.2,0.4,shadow,24)
  for (let i=-4;i<=4;i++) {
    const height=5.18+1.02*Math.cos(i*0.37)
    const x=mid+i*0.27
    ringlet(x,height-0.18,0.16,0.12)
    ringlet(x,height-0.46,0.12,0.12)
    panel(x-0.02,height-0.59,x+0.02,height+0.07,0.13,gold)
  }
  face([[mid-0.18,6.42,0.46],[mid+0.18,6.42,0.46],[mid+0.46,7.86,0.46],[mid-0.46,7.86,0.46]],trim)
  arc(mid,7.36,0,0.28,0.47,stone,14,2*Math.PI)
  for (const x of [1.2,10.9,width-10.9,width-1.2]) {
    panel(x-0.31,4.5,x+0.31,6.54,0.06,glass)
    grille(x,4.4,0.34,6.65,0.19,4,2)
    for (const s of [-1,1]) {
      for (const h of [4.82,5.44,6.06]) ringlet(x+s*0.34,h,0.23,0.2)
    }
  }
  for (const [y,h,z,c] of [[3,3.15,0.16,shadow],[3.15,3.27,0.23,trim],[3.84,4,0.16,stone]]) {
    belt(y,h,z,c,0,mid-3.48)
    belt(y,h,z,c,mid+3.48,width)
  }
  belt(7.8,8.48,0.26,stone)
  belt(8.48,8.7,0.52,trim)
  panel(0,8.7,width,deck,0,stone)
  for (const [y,h,z,c] of [[9.84,10,0.36,trim],[13.74,13.85,0.11,trim],[15.36,15.61,0.38,trim],
    [16.46,16.58,0.46,trim],[16.64,17.18,0.28,shadow],[17.18,17.4,0.68,stone],[17.54,17.95,1.12,trim]]) {
    belt(y,h,z,c)
  }

  function cross(x,y,r,h) {
    panel(x-r,y,x+r,h,0.054,glass,9.375)
    for (const j of [-1,1]) {
      const u=x+j*r
      box(u-0.067,y,0,u+0.067,h,0.16,sash)
    }
    panel(x-0.065,y,x+0.065,h,0.13,sash)
    panel(x-r,h-0.89,x+r,h-0.77,0.14,sash)
    belt(h,h+0.105,0.2,shadow,x-r-0.1,x+r+0.1)
  }
  for (const x of fit.bays) {
    panel(x-0.79,1.12,x+0.79,2.62,0.06,glass)
    grille(x,1.12,0.79,2.62,0.18,8,7)
    cross(x,4,0.91,6.92)
    for (let i=-4;i<=4;i++) {
      face([[x+i*0.21-0.09,7.04,0.09],[x+i*0.21+0.09,7.04,0.09],
        [x+i*0.28+0.13,7.72,0.09],[x+i*0.28-0.13,7.72,0.09]],i===0?trim:stone)
    }
    cross(x,10,0.73,12.65)
    for (const sign of [-1,1]) {
      const p=x+sign*0.99
      box(p-0.125,10,0,p+0.125,12.98,0.22,ashlar)
      panel(p-0.055,10.17,p+0.055,12.74,0.23,shadow)
      belt(12.66,12.9,0.35,trim,p-0.18,p+0.18)
    }
    belt(12.87,13.62,0.32,stone,x-1.18,x+1.18)
    belt(13.62,13.86,0.57,trim,x-1.44,x+1.44)
    arc(x,14.55,0,0.53,0.08,glass,20,2*Math.PI)
    arc(x,14.55,0.53,0.72,0.18,trim,20,2*Math.PI)
    arc(x,14.55,0.51,0.6,0.22,shadow,20,2*Math.PI)
    for (const sign of [-1,1]) ringlet(x+sign*0.83,14.1,0.21,0.35)
  }
  for (const start of [0.43,2,5.77,9.55,11.45]) {
    for (const x of [start,width-start]) {
      box(x-0.25,10,0,x+0.25,15.36,0.3,ashlar)
      for (let i=-2;i<=2;i++) panel(x+i*0.09-0.012,10.32,x+i*0.09+0.012,14.9,0.31,shadow)
      belt(10,10.25,0.43,trim,x-0.37,x+0.37)
      belt(14.95,15.24,0.4,stone,x-0.34,x+0.34)
      belt(15.24,15.36,0.49,trim,x-0.4,x+0.4)
    }
  }

  // Balcony and the three-part upper opening.
  panel(mid-2.93,9.63,mid+2.93,13,0.08,0x466264,9.375)
  panel(mid-1.41,13,mid+1.41,13.61,0.08,glass,9.375)
  arc(mid,13.61,0,1.41,0.12,glass)
  arc(mid,13.61,1.41,1.73,0.25,trim)
  arc(mid,13.61,1.48,1.55,0.28,shadow)
  for (const h of [11,12,12.94]) panel(mid-2.93,h,mid+2.93,h+0.07,0.17,iron)
  for (const dx of [-1,-0.51,0,0.51,1]) panel(mid+dx-0.03,10,mid+dx+0.03,13.61,0.18,iron)
  for (const x of [mid-1.4,mid+1.4]) {
    box(x-0.16,9.6,0,x+0.16,13.1,0.42,trim)
    belt(12.78,13,0.54,stone,x-0.25,x+0.25)
    const offset=x<mid?-0.8:0.8
    belt(13,13.91,0.49,ashlar,x+offset-0.96,x+offset+0.96)
    belt(13.91,14,0.62,trim,x+offset-1.07,x+offset+1.07)
  }
  belt(8.72,8.98,1.39,stone,mid-3.72,mid+3.72)
  for (const h of [9,9.63,9.94]) box(mid-3.62,h,1.2,mid+3.62,h+0.08,1.36,gold)
  for (let i=-14;i<=14;i++) {
    const x=mid+i*0.25
    box(x-0.024,8.98,1.22,x+0.024,9.98,1.32,gold)
    ringlet(x,9.36,0.12,1.34)
  }
  for (const x of [mid-3.58,mid+3.58]) {
    for (const h of [9,9.63,9.94]) box(x-0.05,h,0,x+0.05,h+0.08,1.22,gold)
    for (let i=0;i<5;i++) box(x-0.03,9,i*0.24,x+0.03,9.95,i*0.24+0.05,gold)
  }

  for (let i=0;i<62;i++) {
    const x=(i+0.5)*width/62
    box(x-0.108,16.74,0.27,x+0.108,17.19,0.76,ashlar)
    panel(x-0.125,8.01,x+0.125,8.26,0.28,shadow)
    panel(x-0.085,8.05,x+0.085,8.22,0.29,ashlar)
  }
  belt(18.55,18.77,0.31,stone)
  belt(19.56,19.75,0.31,trim)
  for (let i=0;i<=96;i++) {
    const x=0.26+(width-0.52)*i/96
    if (i%8===0) {
      box(x-0.26,18.7,-0.17,x+0.26,19.79,0.36,ashlar)
      panel(x-0.17,18.87,x+0.17,19.49,0.37,shadow)
    } else {
      box(x-0.05,18.75,0.02,x+0.05,19.57,0.21,trim)
      box(x-0.11,19,0,x+0.11,19.26,0.24,ashlar)
    }
  }
  belt(19.74,20.12,0.4,stone,mid-1.21,mid+1.21)
  arc(mid,20.14,0,0.45,0.28,trim)
  belt(20.58,20.72,0.31,trim,mid-0.47,mid+0.47)
}
