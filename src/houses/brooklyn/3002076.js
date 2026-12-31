import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { trimBands } from '../../kit/trim.js'

const ashlar = 0xd2c2a2, edge = 0xe1d3b6, joint = 0x9d8e74, shade = 0x685c4e
const slate = 0x615e57, voidColor = 0x221f1d, iron = 0x49433e, bronze = 0x94784c

const naveSpring = 5.87, naveRadius = 1.5
const naveLintel = naveSpring + naveRadius + 0.08

// The long gable dies into a block with a lower rear ledge. Keep the little
// second peak from the scan separate from the photographed corner tower.
function mass(f, ring, fit) {
  const { face, box, length } = f
  const plan = ring.map(([x,z]) => {
    x -= ring[0][0]
    z -= ring[0][1]
    return [(8*x+3*z)*length/73, (3*x-8*z)*length/73]
  })
  const at = ([x,d],h) => [x,h,-d]
  function cover(poly, height, walls = true, firstBase = -0.9) {
    const pts = poly.map(p => at(p,height(p)))
    const ids = earcut(poly.flat())
    for (let i=0; i<ids.length; i+=3) face(ids.slice(i,i+3).map(j => pts[j]),slate,5)
    if (walls) poly.forEach((p,i) => {
      const j = (i+1)%poly.length
      const base = i === 0 ? firstBase : -0.9
      face([at(p,base),at(poly[j],base),pts[j],pts[i]],ashlar,0,0.91)
    })
  }
  const cut = (a,b,d) => [a[0]+(b[0]-a[0])*(d-a[1])/(b[1]-a[1]),d]
  const [,,,a,b,c,e,g,h,j,,,,,,q] = plan
  const east = cut(c,e,1.07)
  const l = cut(q,plan[14],13.6), r = cut(east,j,13.6)
  const height = ([,d]) => fit.ridge - 0.704*Math.abs(d-13.6)
  cover([a,b,c,east,r,l,q,[5.12,6.3]],height,true,naveLintel)
  cover([l,r,j,...plan.slice(10,15)],height)
  const end = cut(e,g,24.53)
  cover([east,e,end,j],()=>19.38)
  cover([j,end,g,h],()=>15.21)
  cover(plan.slice(11,14).concat([[3.88,20.86]]),()=>18.78)
  box(35.55,-0.9,-5.6,40.86,21.65,-1.16,ashlar)
  for (const [y,t,w,v] of [[21.65,25.2,2.65,1.48],[25.2,30.2,1.48,0.62]]) {
    const loop = (h,r) => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[38.2+a*r,h,-3.38+b*r*0.83])
    const a = loop(y,w), b = loop(t,v)
    for (let i=0;i<4;i++) face([a[i],a[(i+1)%4],b[(i+1)%4],b[i]],slate,5,0.82+i*0.05)
    if (t>30) face(b,slate,5)
  }
  const tower = [...plan.slice(0,3),[5.32,5.22],[4.21,6.39],...plan.slice(16)]
  cover(tower,()=>fit.roof,false)
  tower.forEach((p,i)=>{
    const q = tower[(i+1)%tower.length]
    const wall = (b,t,color,scale=1) => {
      const shift = ([x,d])=>[2.14+(x-2.14)*scale,3.1+(d-3.1)*scale]
      const a=shift(p), c=shift(q)
      face([at(a,b),at(c,b),at(c,t),at(a,t)],color,0,i===0?1:0.89)
    }
    if (i!==0 && i!==6) wall(-0.9,fit.roof,ashlar)
    wall(fit.roof,fit.cap,edge)
    for (const [b,t,s,color] of [[30.68,30.86,1.04,shade],[30.86,31.09,1.06,edge],[31.09,fit.cap,1.075,slate]]) {
      wall(b,t,color,s)
      for (const y of [b,t]) {
        const offset = ([x,d])=>at([2.14+(x-2.14)*s,3.1+(d-3.1)*s],y)
        face([at(p,y),at(q,y),offset(q),offset(p)],color,0,y===b?0.65:1)
      }
    }
  })
}

// Build the spandrels around the void, then step back to the intrados.
function opening(f,x,b,y,r,depth,color,kind=0,wallLight=1) {
  const { face,box } = f
  const at = (i,w,z)=>[x+w*Math.cos(Math.PI*i/16),y+w*Math.sin(Math.PI*i/16),z]
  const steps = [[r,0],[r*0.95,-depth*0.28],[r*0.9,-depth*0.32],[r*0.83,-depth*0.73],[r*0.8,-depth]]
  for (let i=0;i<16;i++) {
    const a=at(i,r,0), c=at(i+1,r,0)
    face([a,c,[c[0],y+r+0.08,0],[a[0],y+r+0.08,0]],ashlar,0,wallLight)
    face([[x,y,-depth],at(i,r*0.8,-depth),at(i+1,r*0.8,-depth)],color,kind)
    for (let j=0;j<4;j++) {
      const p = n=>at(n,...steps[j]), q = n=>at(n,...steps[j+1])
      face([p(i),p(i+1),q(i+1),q(i)],[joint,edge,shade,iron][j])
      if (i===0||i===15) {
        const n=i===0?0:16, a=p(n), c=q(n)
        face([a,c,[c[0],b,c[2]],[a[0],b,a[2]]],[joint,edge,shade,iron][j])
      }
    }
  }
  const w=r*0.8
  face([[x-w,b,-depth],[x+w,b,-depth],[x+w,y,-depth],[x-w,y,-depth]],color,kind)
  box(x-r-0.05,b-0.1,-depth,x+r+0.05,b,0.055,joint)
}

// Eight bright leading edges stop below two small arched crowns, not at
// the outer stone arch. The divider splits into the two ribs at the spring.
function belfry(f, x) {
  const { face, box } = f
  const blade = (h,z) => [[x-0.8,h,z],[x+0.8,h,z]]
  for (let i=0; i<8; i++) {
    const y = 22.065 + i*0.54
    const [a,b] = blade(y,-0.09), [c,d] = blade(y+0.14,-0.09)
    const [p,q] = blade(y+0.17,-0.31)
    face([a,b,d,c],joint)
    face([c,d,q,p],iron)
    face([a,b,q,p],slate)
  }
  const spring = 26.54
  box(x-0.044,21.8,-0.31,x+0.044,spring,-0.074,joint)
  for (const dx of [-0.402,0.402]) {
    const jamb = x + 2*dx
    box(jamb-0.044,21.8,-0.32,jamb+0.044,spring,-0.074,slate)
    archHead(f, { x:x+dx, spring, radius:0.358, segments:8 }, ({ band }) => {
      band(0,-0.31,0,-0.074,iron)
      band(0,-0.074,0.044,-0.074,joint)
    })
  }
  archHead(f, { x, spring, radius:0.806, segments:16 }, ({ band }) => {
    band(-0.11,-0.31,-0.11,-0.145,iron)
    band(-0.11,-0.145,0,-0.145,slate)
  })
}

function tympanum(f, x) {
  // The pale field stops short of the deep, dark intrados above.
  archHead(f, { x, spring:2.28, radius:0.69, rise:0.62, segments:16 }, ({ fan, band }) => {
    fan(-0.333,0xbba37a)
    band(0,-0.333,0.047,-0.295,bronze)
    band(0.047,-0.295,0.047,-0.37,shade)
  })
  roundel(f, { x, y:2.61, segments:16 }, ({ disc, band }) => {
    disc(0.18,-0.308,bronze)
    band(0.18,-0.308,0.215,-0.275,edge)
    band(0.215,-0.275,0.25,-0.333,shade)
  })
  for (const s of [-1,1]) {
    traceryBar(f,[x+s*0.12,2.3],[x+s*0.56,2.59],0.052,-0.307,bronze,{ back:-0.333, shade })
  }
  f.box(x-0.75,2.2,-0.36,x+0.75,2.28,-0.278,iron)
}

function elevation(f,front) {
  const { length:w,face,box } = f, x=w/2
  const panel = (l,b,r,t,c=ashlar,z=0)=>face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c)
  function band(bottom,b,y,r,centres,depth,c,kind) {
    const top=y+r+0.08
    panel(0,bottom,w,b)
    let l=0
    for (const cx of centres) {
      panel(l,b,cx-r,top)
      opening(f,cx,b,y,r,depth,c,kind)
      l=cx+r
    }
    panel(l,b,w,top)
    return top
  }
  let h=-0.9
  if (front) {
    h=band(h,0.32,2.54,0.94,[x],0.37,iron)
    for (const s of [-1,1]) {
      const cx=x+s*0.36
      box(cx-0.347,0.34,-0.37,cx+0.347,2.2,-0.34,0x554b39)
      for (const y of [0.8,1.7]) {
        box(cx-0.31,y-0.408,-0.34,cx+0.31,y+0.408,-0.327,bronze)
        roundel(f, { x: cx, y, segments: 16 }, ({ radial }) => radial(0.22, -0.315, 0.285, -0.315, iron))
      }
      box(x+s*0.088-0.02,1.03,-0.32,x+s*0.088+0.02,1.36,-0.254,edge)
    }
    tympanum(f,x)
    for (let i=0;i<3;i++) box(x-1,0.103*i,-0.04,x+1,0.103*(i+1),0.8-i*0.27,joint)
    h=band(h,4.68,6.2,0.19,[x-0.85,x+0.85],0.18,voidColor,9.375)
  }
  h=band(h,14.47,16.68,0.23,[x],0.22,voidColor,9.375)
  h=band(h,21.8,27.52,1.01,[x],0.32,voidColor)
  panel(0,h,w,30.38)
  belfry(f,x)
  for (const [b,t] of [[7,14],[17.4,21.55],[28.9,30.3]]) {
    for (let y=b;y<t;y+=0.35) panel(0,y,w,y+0.018,0xbfae91,0.003)
  }
}

// Only the left part of this opening is visible. Mirror its curved ribs
// about the upright; do not repeat the bay down the unobserved wall.
function naveWindow(f) {
  const { face, box, length } = f
  const x = 2.51, spring = naveSpring, radius = naveRadius
  const panel = (l,b,r,t) => face([[l,b,0],[r,b,0],[r,t,0],[l,t,0]],ashlar,0,0.91)
  panel(0,-0.9,length,2.12)
  panel(0,2.12,x-radius,naveLintel)
  panel(x+radius,2.12,length,naveLintel)
  opening(f,x,2.12,spring,radius,0.36,0x20262b,9.375,0.91)
  box(x-0.055,2.12,-0.355,x+0.055,spring,-0.16,joint)
  for (const dx of [-0.6,0.6]) {
    archHead(f, { x:x+dx, spring, radius:0.545, segments:10 }, ({ band }) => {
      band(0,-0.355,0,-0.16,iron)
      band(0,-0.16,0.055,-0.16,joint)
      band(0.055,-0.16,0.055,-0.355,shade)
    })
  }
  for (let i=1; i<=4; i++) {
    const y = 2.12 + i*(spring-2.12)/4
    box(x-1.2,y-0.054,-0.354,x+1.2,y+0.03,-0.19,slate)
  }
  trimBands(f, 0, length, [
    [0, 0.74, 0, -0.12, 0.085, joint],
    [0.74, 0.86, 0, -0.12, 0.145, edge],
    [11.92, 12.08, 0, -0.12, 0.17, shade],
  ])
}

export function draw(batch,{ring,fit}) {
  const frame = i => rowFrame(batch,ring[i],ring[(i+1)%ring.length],-0.68)
  mass(frame(0),ring,fit)
  elevation(frame(0),true)
  elevation(frame(17),false)

  naveWindow(frame(3))
}
