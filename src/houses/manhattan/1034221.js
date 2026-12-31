import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { traceryBar } from '../../kit/rake.js'
import { TILE } from '../../geo.js'

const stone = 0xd6c6ae, trim = 0xf2e3c8, shade = 0x98816a, dark = 0x403635, glass = 0x384852

function opening(f, x, bottom, spring, radius, rise, type) {
  panel(f, x-radius, bottom, x+radius, spring, 0.05, glass, 9.375)
  archHead(f, { x, spring, radius, rise, segments: 20 }, ({ fan, band }) => {
    fan(0.05, glass, 9.375)
    band(0, 0.05, 0.12, 0.18, dark)
    band(0.12, 0.18, 0.33, 0.27, trim)
    band(0.33, 0.27, 0.39, 0, shade)
  })
  if (type === 'gallery') {
    // Two heavy uprights bound a triplet; the middle light arches again inside it.
    const bronze = 0xb6a182
    for (const sign of [-1, 1]) {
      const c = x + sign*0.75
      f.box(c-0.065,bottom,0.05,c+0.065,spring,0.19,bronze)
      f.box(c-0.115,spring-0.19,0.08,c+0.115,spring+0.05,0.23,trim)
      for (const offset of [0.25,1.15]) {
        const a = x + sign*offset
        panel(f,a-0.035,bottom,a+0.035,spring,0.11,bronze)
      }
    }
    for (const r of [0.25,0.75]) {
      archHead(f, { x, spring, radius: r, segments: 10 }, ({ band }) => {
        band(-0.045,0.125,0.045,0.125,bronze)
      })
    }
    // Two diagonals connect the inner arcs; four outer spokes end at a
    // fine band just inside the reveal.
    archHead(f, { x, spring, radius: 1.36, rise: 1.45, segments: 14 }, ({ band }) => {
      band(-0.038,0.11,0.038,0.11,shade)
    })
    for (const sign of [-1,1]) {
      const point = (dx,dy) => [x+sign*dx,spring+dy]
      traceryBar(f,point(0.17,0.18),point(0.53,0.53),0.075,0.12,bronze)
      traceryBar(f,point(0.65,0.37),point(1.18,0.72),0.07,0.105,shade)
      traceryBar(f,point(0.24,0.71),point(0.42,1.38),0.07,0.105,shade)
      const c = x+sign*1.15
      panel(f,c-0.4,spring-0.05,c+0.4,spring+0.05,0.14,bronze)
    }
    for (const y of [6.78,7.57]) panel(f,x-radius,y-0.04,x+radius,y+0.04,0.14,bronze)
  } else {
    for (const i of [-1,0,1]) {
      const c = x+i*radius/2
      f.box(c-0.041,bottom,0.05,c+0.041,spring+rise*(i ? 0.85 : 1),0.16,shade)
    }
    for (const y of [bottom+2.1,spring-1.14,spring]) f.box(x-radius,y,0.05,x+radius,y+0.09,0.17,shade)
  }
  for (const c of [x-radius-0.17,x+radius+0.17]) f.box(c-0.16,bottom,0,c+0.16,spring,0.25,trim)
  f.box(x-0.24,spring+rise-0.1,0,x+0.24,spring+rise+0.55,0.42,shade)
}

// Bow stations from centre to wall: half-width, projection and fall of head.
// Three lights across the nose; the narrower side glass runs back to the jambs.
const bowPlan = [[0,1.35,0],[0.26,1.33,0.03],[0.52,1.28,0.12],
  [0.78,1.18,0.33],[1.23,0.76,0.47],[1.46,0.05,0.64]]

function bow({ face, box }, x) {
  function station(i) {
    const [dx,z,fall] = bowPlan[Math.abs(i)]
    return (y, lip, head = false) => [x + Math.sign(i)*dx*(1+lip/1.46),
      head ? y-fall : y, z*(1+lip/1.35)]
  }
  for (let i=-5; i<5; i++) {
    const a = station(i), b = station(i+1)
    function strip(lo, hi, color, light = 1) {
      face([a(...lo),b(...lo),b(...hi),a(...hi)],color,color===glass?9.375:0,light)
    }
    face([a(3.84,0.08),b(3.84,0.08),[x,3.84,0.05]],stone,0,0.65)
    strip([3.84,0.08],[4.42,0.02],stone)
    strip([4.42,0.02],[4.54,0.14],stone,0.68)
    strip([4.54,0.14],[4.69,0.14],trim)
    strip([4.69,0.14],[4.69,0],stone)
    strip([4.69,0],[6.32,0,true],glass)
    for (const y of [5.17,5.65]) strip([y,0.04],[y+0.068,0.04],stone)
    strip([6.32,0,true],[6.32,0.14,true],shade)
    strip([6.32,0.14,true],[6.48,0.14,true],trim)
    strip([6.48,0.14,true],[6.64,0.05,true],stone)
    strip([6.64,0.05,true],[6.75,0.15,true],stone,0.74)
    strip([6.75,0.15,true],[6.89,0.15,true],trim)
    face([a(6.89,0.15,true),b(6.89,0.15,true),[x,6.89,0.05]],stone)
  }
  for (const sign of [-1,1]) {
    const c = x+sign*0.26
    box(c-0.043,4.69,1.29,c+0.043,6.3,1.41,trim)
    const cheek = x+sign*0.78
    box(cheek-0.1,4.48,1.02,cheek+0.1,6.51,1.32,stone)
    box(cheek-0.15,6.34,1.04,cheek+0.15,6.69,1.46,trim)
    box(cheek-0.14,4.43,1.04,cheek+0.14,4.75,1.41,trim)
  }
  // Taper the hanging ribs towards the centre below the belt course.
  for (let i=-3; i<=3; i++) {
    const c = x+i*0.2, z = 1.54-i*i*0.026
    box(c-0.08,2.83+Math.abs(i)*0.22,0.31,c+0.08,4.03,z,trim)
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
    opening(f,x,3.86,8.35,1.55,1.65,'gallery')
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
    const z=y===6.76 ? 1.53 : 0.52
    const point=(i,r,d)=>[x+r*s*Math.sin(i*Math.PI/10),y+1.21*r*s*Math.cos(i*Math.PI/10),z+d]
    for(let i=0;i<20;i++) {
      if (y===6.76) {
        face([point(i,1,-0.26),point(i+1,1,-0.26),point(i+1,1,0),point(i,1,0)],stone,0,0.8)
      }
      face([point(i,1,0),point(i+1,1,0),point(i+1,0.74,0.15),point(i,0.74,0.15)],i%2?trim:stone)
      face([point(i,0.74,0.15),point(i+1,0.74,0.15),[x,y,z]],shade)
    }
    for(const sign of [-1,1]) box(x+sign*s-0.11,y-0.33*s,0,x+sign*s+0.11,y+0.39*s,z+0.11,trim)
  }
  opening(f,19.68,0,8.13,2.13,0.72,'portal')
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
