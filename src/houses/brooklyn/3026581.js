import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Eighth Avenue faces local +z. The paired corner pavilions set the datum.
export function draw(m, spec) {
  const { ring, fit } = spec
  const { face, box, length } = rowFrame(m, ring[0], ring[13], -0.68)
  const unit = TILE / 4096
  const u = (ring[13][0] - ring[0][0]) * unit / length
  const v = (ring[13][1] - ring[0][1]) * unit / length
  const plan = ring.map(([x,z]) => {
    const a = (x-ring[0][0])*unit, b = (z-ring[0][1])*unit
    return [a*u+b*v, b*u-a*v]
  })
  const brick = 0x9d5544, dark = 0x623731, roof = 0x635d58
  function block(points, base, height) {
    const top = points.map(([x,z]) => [x,height,z])
    const index = earcut(points.flat())
    for (let i=0; i<index.length; i+=3) face([top[index[i]],top[index[i+1]],top[index[i+2]]],roof)
    points.forEach(([x,z],i) => {
      const j=(i+1)%points.length, [r,s]=points[j]
      face([[x,base,z],[r,base,s],top[j],top[i]],brick,0,.94+.06*Math.sign(r-x))
    })
  }
  block(plan,-.65,7.38)
  block([...plan.slice(0,17),...plan.slice(34)],7.38,11.2)
  // Laser cross section carried along the long drill hall, not a gable.
  for (let i=1;i<fit.vault.length;i++) {
    const [l,y]=fit.vault[i-1], [r,h]=fit.vault[i]
    const span = z => [[l,y,z],[r,h,z]]
    for (const z of [-46.05,-150.65]) face([[l,7.38,z],[r,7.38,z],...span(z).reverse()],dark)
    face([...span(-46.05),...span(-150.65).reverse()],roof)
  }
  for (const l of [1.8,61.5]) {
    face([[l,7.38,-46.05],[l,7.38,-150.65],[l,7.5,-150.65],[l,7.5,-46.05]],dark)
  }
  box(29.42,23,-106,34.1,26.1,-65,roof)

  // Ridge of the administration block, between towers and drill hall.
  for (const x of [21.9,41.35]) {
    face([[x,11.2,-12],[31.6,18.15,-12],[31.6,18.15,-46.05],[x,11.2,-46.05]],roof)
    face([[x,11.2,-12],[31.6,18.15,-12],[31.6,11.2,-12]],dark)
  }
  const cap = 0xc2beb1, stone = 0xaba598, glass = 0x25303b, shadow = 0x37211d
  // Coordinates below follow the individual returns of the mapped façade.
  function arch(f,x,bottom,top,r,z,color,rise=r,kind=0) {
    const y = top-rise
    if(y>bottom) f.face([[x-r,bottom,z],[x+r,bottom,z],[x+r,y,z],[x-r,y,z]],color,kind)
    for(let i=0;i<12;i++) {
      const p = j => [x+r*Math.cos(j*Math.PI/12),y+rise*Math.sin(j*Math.PI/12),z]
      f.face([[x,y,z],p(i),p(i+1)],color,kind)
    }
  }
  function window(f,x,b,t,r,z) {
    arch(f,x,b,t,r,z,shadow)
    arch(f,x,b+.07,t-.09,r-.08,z+.027,glass,r-.08,9.375)
    const y=t-r-.43
    f.face([[x-r,y,z+.05],[x+r,y,z+.05],[x+r,y+.055,z+.05],[x-r,y+.055,z+.05]],shadow)
  }
  function parapet(f,x,y,z,w) {
    f.box(x-w/2,y-.05,z-.66,x+w/2,y+.81,z,brick)
    f.box(x-w/2-.06,y+.81,z-.71,x+w/2+.06,y+.92,z+.08,cap)
  }
  for (const i of [0,2,10,12]) {
    const f=rowFrame(m,ring[i],ring[i+1],-.68)
    const w=f.length, corner=i===0||i===12
    f.box(0,-.15,0,w,1.4,.13,stone)
    f.box(-.05,1.34,.11,w+.05,1.5,.21,cap)
    for(const h of [4.96,5.95]) f.box(-.02,h,-.1,w+.02,h+.14,.24,cap)
    const count=corner?1:5
    for(let j=0;j<count;j++) {
      const x=corner?w/2:fit.wingAxes[j]*w/16.08
      const low=corner?[-1,0,1]:[-.53,.53]
      for(const dx of low) window(f,x+dx,2.12,4.13,.32,.045)
      const span=corner?1.72:1.48
      f.box(x-(corner?1.43:1.06),2.01,0,x+(corner?1.43:1.06),2.15,.22,cap)
      arch(f,x,6.11,9.56,span,.04,dark)
      arch(f,x,6.11,9.39,span-.08,.063,0xb36b56)
      window(f,x,6.34,8.55,.66,.1)
      f.box(x-.77,6.27,.055,x+.77,6.39,.24,stone)
      if(!corner) {
        f.box(x-.06,10.44,.07,x+.06,11.76,.1,dark)
        arch(f,x,10.47,10.87,.14,.11,shadow)
      }
    }
    f.box(0,11.2,-.44,w,11.86,0,brick)
    f.box(0,11.86,-.47,w,11.97,.08,stone)
    f.box(-.03,10.07,-.07,w+.03,10.2,.18,dark)
    if(corner) {
      for(const x of [.81,w-.81]) {
        f.box(x-.81,9.13,-.46,x+.81,12.77,.235,brick)
        arch(f,x,10.13,11.87,.18,.255,dark)
        f.box(x-.27,10.05,.2,x+.27,10.14,.33,cap)
        for(const k of [-.51,.51]) parapet(f,x+k,12.77,.27,.58)
      }
      for(let k=0;k<10;k++) f.box(1.61+k*(w-3.22)/10,10.94,0,1.73+k*(w-3.22)/10,11.28,.14,brick)
      f.box(1.62,11.24,-.1,w-1.62,11.42,.2,brick)
    }
  }

  // The high left and shorter right tower wrap different widths of the gatehouse.
  const main = {face,box}
  box(22.1,11.16,-12.1,41.05,14.5,.92,brick)
  for (const [l,r,z,h] of [[22.1,29.55,1.02,26.85],[34.5,41.03,1.28,18.95]]) {
    box(l,11.18,-5.8,r,h,z,brick)
    box(l,13.68,z,r,13.83,z+.22,dark)
    box(l-.1,h-.73,-5.9,r+.1,h-.48,z+.22,dark)
    box(l-.11,h-.46,-5.91,r+.11,h-.27,z+.25,brick)
    box(l-.07,h-.15,-5.84,r+.07,h,z+.13,cap)
    for(let j=0;j<5;j++) {
      const x=l+.48+j*(r-l-.96)/4
      parapet(main,x,h,z+.13,.94)
      parapet(main,x,h,-5.12,.94)
      if(j>0 && j<4) arch(main,x,h-4.53,h-1.7,.235,z+.06,dark)
    }
    for (const x of [l+.35,r-.35]) for(let j=0;j<3;j++) parapet(main,x,h,-.33-j*1.6,.72)
    const side=l<30?23.97:39.14
    for(const t of [4.21,8.5,12.28]) window(main,side,t-1.91,t,.56,z+.1)
    if(l<30) {
      for (const x of [23.86,27.7]) window(main,x,17.22,20.42,.34,z+.11)
      box(l,21.41,z,r,21.61,z+.21,stone)
      box(22.55,25.41,-3.25,24.52,28.3,1.24,brick)
      box(22.48,28.3,-3.31,24.59,28.55,1.32,cap)
    }
  }
  box(26.19,11.15,.9,37,14.52,1.71,brick)
  box(26.18,14.42,1.69,37.07,14.58,1.89,cap)
  box(26.2,13.2,1.65,37,13.46,1.9,0x854236)
  for(let j=0;j<7;j++) parapet(main,26.8+1.585*j,14.51,1.91,1.08)
  for(let j=-2;j<=2;j++) window(main,31.61+1.24*j,10.75,12.5,.4,1.75)
  box(28.44,10.66,1.59,34.8,10.84,1.98,cap)
  arch(main,31.62,6.63,9.6,3.84,1.78,dark,.79)
  for(let j=-1;j<=1;j++) window(main,31.62+2.39*j,6.64,9.1-.42*Math.abs(j),.67,1.81)
  // Banded masonry around the dark round-headed passage. Tree hides the doors.
  box(25.64,-.22,.94,37.6,6.18,2.07,stone)
  for(let i=0;i<10;i++) box(25.65,.61*i+.035,2.06,37.59,.61*i+.6,2.15,i%3?stone:cap)
  box(25.39,5.91,.88,37.85,6.25,2.42,cap)
  for(const x of [26.52,36.72]) {
    box(x-1,0,1.12,x+1,6.56,2.39,stone)
    for(const y of [1.54,4.92,6.56]) box(x-1.11,y,1,x+1.11,y+.24,2.57,cap)
  }
  arch(main,31.62,-.12,5.68,3.68,2.19,0x716660)
  arch(main,31.62,-.11,5.4,3.38,2.21,0x261c1a)
  for(let i=-7;i<=7;i++) {
    const x=31.62+i*.412
    const h=2.02+Math.sqrt(3.35**2-(Math.abs(i)*.412+.06)**2)
    box(x-.04,-.12,2.22,x+.04,h,2.29,shadow)
  }
  for(let i=0;i<17;i++) {
    const p=(j,r)=>[31.62+r*Math.cos(j*Math.PI/17),2+r*Math.sin(j*Math.PI/17),2.38]
    face([p(i,3.4),p(i,3.85),p(i+.94,3.85),p(i+.94,3.4)],cap)
  }
}
