import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { panel } from '../../kit/panel.js'

const brick = 0x936450, stone = 0xc9ab85, cap = 0xe3d3b5, iron = 0x302c30

export function draw(batch, { ring }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const { face, box, length: w } = f
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = w / (dx * dx + dz * dz)
  const plan = ring.map(([x,z]) => [scale*((x-a[0])*dx+(z-a[1])*dz), scale*((z-a[1])*dx-(x-a[0])*dz)])
  const roof = roofCap(f, plan, 28, 0x827977)
  for (let i = 0; i < roof.length; i++) {
    const p = roof[i], q = roof[(i+1)%roof.length]
    face([[p[0],-1,p[2]],[q[0],-1,q[2]],q,p], brick, 1)
  }
  box(3,28,-9,27,31.55,-2,brick)
  box(9,28,-23,22,31.55,-9,brick)
  box(7,28,-23,9,31.55,-17,brick)
  box(22,28,-23,25,31.55,-17,brick)
  box(12,31.55,-16,18,34.7,-12,0x837370)
  const c = w/2
  function sash(x,y,r,cols,z=0) {
    panel(f,x-r-.08,y-.06,x+r+.08,y+1.83,z+.04,iron)
    dividedLight(f,x-r,y,x+r,y+1.77,z+.06,0x42535a,{trim:iron,bars:[
      {columns:cols,z:z+.09,half:.042},{rows:2,z:z+.10,half:.035}]})
    box(x-r-.14,y-.11,z,x+r+.14,y,z+.17,stone)
  }
  for (let i=-4;i<=4;i++) {
    const x=c+i*3.3
    for(let j=0;j<9;j++) {
      if (!i && j<2) continue
      sash(x,.89+j*3.05,1,2)
      if (!j) {
        for (let k=-6;k<=6;k++) panel(f,x+.15*k-.018,.9,x+.15*k+.018,2.66,.16,iron)
        for (const y of [1,2.38]) panel(f,x-1,y,x+1,y+.05,.18,iron)
        box(x-.19,2.63,.12,x+.19,3.01,.19,stone)
      }
    }
    if(Math.abs(i)<=3) sash(x,28.42,1,2,-2)
  }
  for(const y of [2.86,6.63,27.8]) box(0,y,0,w,y+.13,.14,stone)
  // Projecting piers frame the tall paired lights and their pale tympana.
  for (const s of [-1,1]) {
    const x=c+1.82*s
    for(let j=0;j<14;j++) box(x-.51,j*.57,0,x+.51,j*.57+.55,.22,j<5||j%3===0?stone:0xab8062)
    face([[x-.54,7.97,.24],[x+.54,7.97,.24],[x,8.4,.24]],cap)
    box(x-.18,2.71,.22,x+.18,3.39,.48,iron)
    for(let k=-1;k<=1;k++) panel(f,x+k*.1-.04,2.79,x+k*.1+.04,3.31,.50,0xffdfa9,9.25)
    const h=c+s*.63
    sash(h,3.85,.48,1,.12)
    for(let j=0;j<12;j++) {
      const p=(i,r,z)=>[h+r*Math.cos(i*Math.PI/12),5.71+r*Math.sin(i*Math.PI/12),z]
      face([[h,5.71,.21],p(j,.52,.21),p(j+1,.52,.21)],cap)
      face([p(j,.52,.24),p(j,.65,.24),p(j+1,.65,.24),p(j+1,.52,.24)],j%2?stone:brick)
    }
    box(h-.08,5.8,.22,h+.08,6.04,.26,stone)
  }
  box(c-.09,3.7,0,c+.09,5.83,.29,cap)
  for (const y of [3.64,6.57]) box(c-1.36,y,0,c+1.36,y+.14,.34,cap)
  for(let j=-8;j<=8;j++) box(c+j*.15-.017,6.7,.28,c+j*.15+.017,7.34,.33,iron)
  box(c-1.32,7.32,.27,c+1.32,7.39,.36,iron)
  panel(f,c-1.29,0,c+1.29,2.94,.18,iron)
  panel(f,c-1.15,.07,c+1.15,2.56,.2,0xc58e69)
  for(const s of [-1,1]) {
    for(let j=0;j<6;j++) {
      const x=c+s*(.55+j*.11)
      box(x-.022,.08,.22,x+.022,2.55,.27,iron)
    }
    const x=c+s*1.29
    box(x-.035,0,2.93,x+.035,2.91,3,0x967844)
  }
  for (const x of [c-1.44,c+1.44]) box(x-.016,2.68,0,x+.016,2.94,3,iron)
  for(let j=0;j<16;j++) {
    const arch = (i,h) => [c+1.24*Math.cos(i*Math.PI/16),2.52+h*Math.sin(i*Math.PI/16),.29]
    face([arch(j,.23),arch(j+1,.23),arch(j+1,.35),arch(j,.35)],j%2?stone:brick)
    const p=(i,z)=>[c+1.44*Math.cos(i*Math.PI/16),2.91+.5*Math.sin(i*Math.PI/16),z]
    face([p(j,0),p(j+1,0),p(j+1,3),p(j,3)],iron)
    face([[p(j,3)[0],2.68,3],[p(j+1,3)[0],2.68,3],p(j+1,3),p(j,3)],iron)
  }
}
