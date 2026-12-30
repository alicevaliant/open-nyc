import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { TILE } from '../../geo.js'

const stone = 0xd6c6ae, trim = 0xf2e3c8, shade = 0x98816a, dark = 0x403635, glass = 0x384852

function opening(f, x, bottom, spring, radius, rise) {
  panel(f, x-radius, bottom, x+radius, spring, 0.05, glass, 9.375)
  archHead(f, { x, spring, radius, rise, segments: 20 }, ({ fan, band }) => {
    fan(0.05, glass, 9.375)
    band(0, 0.05, 0.12, 0.18, dark)
    band(0.12, 0.18, 0.33, 0.27, trim)
    band(0.33, 0.27, 0.39, 0, shade)
  })
  for (const i of [-1,0,1]) {
    const c = x+i*radius/2
    f.box(c-0.041,bottom,0.05,c+0.041,spring+rise*(i ? 0.85 : 1),0.16,shade)
  }
  for (const y of [bottom+2.1,spring-1.14,spring]) f.box(x-radius,y,0.05,x+radius,y+0.09,0.17,shade)
  for (const c of [x-radius-0.17,x+radius+0.17]) f.box(c-0.16,bottom,0,c+0.16,spring,0.25,trim)
  f.box(x-0.24,spring+rise-0.1,0,x+0.24,spring+rise+0.55,0.42,shade)
}

// Faceted projecting lights with bowed aprons and hanging supports.
function bow({ face, box }, x) {
  const p = (i,y,d) => [x+1.46*Math.sin(i*0.31),y,0.22+d*Math.cos(i*0.31)]
  for (let i=-5; i<5; i++) {
    for (const [b,t,d,color] of [[3.85,4.53,1.19,stone],[4.53,4.7,1.28,trim],
      [4.7,6.46,1.13,glass],[5.42,5.49,1.15,shade],[6.46,6.65,1.25,trim],[6.65,6.88,1.16,shade]]) {
      face([p(i,b,d),p(i+1,b,d),p(i+1,t,d),p(i,t,d)],color,color===glass?9.375:0)
    }
    face([p(i,6.88,1.16),p(i+1,6.88,1.16),[x,6.88,0.2]],stone)
    if (i%2) face([p(i,4.7,1.17),p(i+0.21,4.7,1.17),p(i+0.21,6.46,1.17),p(i,6.46,1.17)],trim)
  }
  for (let i=-3;i<=3;i++) {
    const c=x+i*0.235
    box(c-0.09,2.83+Math.abs(i)*0.2,0.28,c+0.09,4.14,1.46-i*i*0.04,trim)
  }
}

export function draw(batch,spec) {
  const [a,b,c,d]=spec.ring, f=rowFrame(batch,a,b,-0.68), {box,face,length:w}=f
  const unit=TILE/4096, u=(b[0]-a[0])*unit/w, v=(b[1]-a[1])*unit/w
  function end([x,z], h) {
    const dx=(x-a[0])*unit, dz=(z-a[1])*unit
    return [dx*u+dz*v,h,dz*u-dx*v]
  }
  const H=26.12, h=16.28
  const rim=[[0,h,0],[w,h,0],[w,h,-4],[0,h,-4]]
  const high=[[0,H,-4],[w,H,-4],end(c,H),end(d,H)]
  for (const poly of [rim,high]) {
    face(poly,0x837971)
    poly.forEach((p,i)=>{
      const q=poly[(i+1)%4]
      if (poly===rim && i===2) return
      const base=poly===high && !i ? h : -0.55
      face([[p[0],base,p[2]],[q[0],base,q[2]],q,p],i===0?stone:shade)
    })
  }
  box(12,26.1,-19,21.8,29.53,-14,shade)
  for (const [y,t,z] of [[3.32,3.62,0.54],[3.62,3.87,0.77],[11.66,12,0.46],[12,12.41,0.57],[12.41,12.68,0.84],[15.47,15.8,0.51],[16,16.3,0.64]]) box(0,y,0,w,t,z,trim)
  for(let x=0.24;x<w;x+=0.53) box(x-0.1,12.13,0.53,x+0.1,12.43,0.76,shade)
  for(const x of [3.15,7.65,12.15]) {
    opening(f,x,3.86,8.35,1.55,1.65)
    bow(f,x)
    panel(f,x-1.17,0.42,x+1.17,3.28,0.054,dark)
    for(const i of [-1,1]) box(x+i*0.41,0.42,0.06,x+i*0.41+0.09,3.26,0.15,shade)
  }
  for (const x of [0.9,5.4,9.9,14.4]) {
    box(x-0.62,3.87,0,x+0.62,4.45,0.81,trim)
    for(let i=0;i<10;i++) {
      const p=(j,y,r)=>[x+r*Math.cos(j*Math.PI/10),y,0.29+r*Math.sin(j*Math.PI/10)]
      face([p(i,4.45,0.55),p(i+1,4.45,0.55),p(i+1,11.11,0.43),p(i,11.11,0.43)],trim,0,1-i*0.029)
    }
    box(x-0.56,11.11,0,x+0.56,11.42,0.86,stone)
    box(x-0.68,11.42,0,x+0.68,11.66,0.94,trim)
  }
  // Recessed portal frame and two cartouches, without inscriptions.
  for(const x of [16.97,22.38]) {
    box(x-0.31,0,0,x+0.31,11.76,0.28,trim)
    for(let y=0.2;y<11.64;y+=0.66) box(x-0.36,y,0.25,x+0.36,y+0.57,0.36,stone)
  }
  for(const [x,y,s] of [[15.84,10.2,0.7],[19.68,4.35,1.12],[3.15,6.76,0.38],[7.65,6.76,0.38],[12.15,6.76,0.38]]) {
    const z=y===6.76 ? 1.36 : 0.52
    const point=(i,r,d)=>[x+r*s*Math.sin(i*Math.PI/10),y+1.21*r*s*Math.cos(i*Math.PI/10),z+d]
    for(let i=0;i<20;i++) {
      face([point(i,1,0),point(i+1,1,0),point(i+1,0.74,0.15),point(i,0.74,0.15)],i%2?trim:stone)
      face([point(i,0.74,0.15),point(i+1,0.74,0.15),[x,y,z]],shade)
    }
    for(const sign of [-1,1]) box(x+sign*s-0.11,y-0.33*s,0,x+sign*s+0.11,y+0.39*s,z+0.11,trim)
  }
  opening(f,19.68,0,8.13,2.13,0.72)
  box(17.45,2.86,0.05,21.91,3.12,1.25,dark)
  for(const x of [3.15,7.65,12.15,19.68]) for(const i of [-1,0,1]) {
    const c=x+i*1.12
    panel(f,c-0.46,12.68,c+0.46,15.15,0.06,glass,9.375)
    box(c-0.47,13.94,0.06,c+0.47,14.04,0.18,shade)
  }
  panel(f,17.73,9.87,21.65,11.28,0.045,dark)
  for(let x=0.6;x<22.6;x+=0.56) box(x,16.27,-0.48,x+0.16,17.04,-0.12,stone)
  box(0,17.04,-0.57,w,17.24,-0.07,trim)
  for(const x of [0.9,5.4,9.9,14.4,17.05,22.34]) {
    box(x-0.23,12.72,-0.04,x+0.23,15.47,0.34,trim)
    box(x-0.32,15.07,0,x+0.32,15.44,0.44,stone)
    box(x-0.21,16.27,-0.84,x+0.21,19.77,-0.4,trim)
  }
  box(0.42,19.77,-0.88,w-0.18,20.02,-0.3,shade)
  for(let x=0.5;x<w-0.22;x+=0.48) box(x,20.02,-4,x+0.16,20.15,-0.1,shade)
}
