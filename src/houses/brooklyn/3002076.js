import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const ashlar = 0xd2c2a2, edge = 0xe1d3b6, joint = 0x9d8e74, shade = 0x685c4e
const slate = 0x615e57, voidColor = 0x221f1d, iron = 0x49433e, bronze = 0x94784c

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
  function cover(poly, height, walls = true) {
    const pts = poly.map(p => at(p,height(p)))
    const ids = earcut(poly.flat())
    for (let i=0; i<ids.length; i+=3) face(ids.slice(i,i+3).map(j => pts[j]),slate,5)
    if (walls) poly.forEach((p,i) => {
      const j = (i+1)%poly.length
      face([at(p,-0.9),at(poly[j],-0.9),pts[j],pts[i]],ashlar,0,0.91)
    })
  }
  const cut = (a,b,d) => [a[0]+(b[0]-a[0])*(d-a[1])/(b[1]-a[1]),d]
  const [,,,a,b,c,e,g,h,j,,,,,,q] = plan
  const east = cut(c,e,1.07)
  const l = cut(q,plan[14],13.6), r = cut(east,j,13.6)
  const height = ([,d]) => fit.ridge - 0.704*Math.abs(d-13.6)
  cover([a,b,c,east,r,l,q,[5.12,6.3]],height)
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
function opening(f,x,b,y,r,depth,color,kind=0) {
  const { face,box } = f
  const at = (i,w,z)=>[x+w*Math.cos(Math.PI*i/16),y+w*Math.sin(Math.PI*i/16),z]
  const steps = [[r,0],[r*0.95,-depth*0.28],[r*0.9,-depth*0.32],[r*0.83,-depth*0.73],[r*0.8,-depth]]
  for (let i=0;i<16;i++) {
    const a=at(i,r,0), c=at(i+1,r,0)
    face([a,c,[c[0],y+r+0.08,0],[a[0],y+r+0.08,0]],ashlar)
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
        for (let i=0;i<16;i++) {
          const p=(j,r)=>[cx+r*Math.cos(Math.PI*j/8),y+r*Math.sin(Math.PI*j/8),-0.315]
          face([p(i,0.22),p(i,0.285),p(i+1,0.285),p(i+1,0.22)],iron)
        }
      }
      box(x+s*0.088-0.02,1.03,-0.32,x+s*0.088+0.02,1.36,-0.254,edge)
    }
    panel(x-0.75,2.2,x+0.75,2.28,bronze,-0.31)
    for (let i=0;i<16;i++) {
      const p=(j,r)=>[x+r*Math.cos(Math.PI*j/8),2.69+r*Math.sin(Math.PI*j/8),-0.345]
      face([p(i,0.21),p(i,0.28),p(i+1,0.28),p(i+1,0.21)],bronze)
    }
    for (let i=0;i<3;i++) box(x-1,0.103*i,-0.04,x+1,0.103*(i+1),0.8-i*0.27,joint)
    h=band(h,4.68,6.2,0.19,[x-0.85,x+0.85],0.18,voidColor,9.375)
  }
  h=band(h,14.47,16.68,0.23,[x],0.22,voidColor,9.375)
  h=band(h,21.8,27.52,1.01,[x],0.32,voidColor)
  panel(0,h,w,30.38)
  for (let i=0;i<10;i++) {
    const y=22.05+i*0.55
    face([[x-0.81,y,-0.1],[x+0.81,y,-0.1],[x+0.81,y+0.18,-0.29],[x-0.81,y+0.18,-0.29]],iron)
    panel(x-0.81,y,x+0.81,y+0.047,joint,-0.09)
  }
  box(x-0.036,21.8,-0.32,x+0.036,28.3,-0.074,joint)
  for (const [b,t] of [[7,14],[17.4,21.55],[28.9,30.3]]) {
    for (let y=b;y<t;y+=0.35) panel(0,y,w,y+0.018,0xbfae91,0.003)
  }
}

export function draw(batch,{ring,fit}) {
  const frame = i => rowFrame(batch,ring[i],ring[(i+1)%ring.length],-0.68)
  mass(frame(0),ring,fit)
  elevation(frame(0),true)
  elevation(frame(17),false)

  // The photograph cuts through the first tall nave arch. Stop at that
  // opening; the rest of this wall is outside the frame.
  const { face, box, length } = frame(3)
  for (const [b,t,z,c] of [[0,0.74,0.085,joint],[0.74,0.86,0.145,edge],[11.92,12.08,0.17,shade]])
    box(0,b,-0.12,length,t,z,c)
  const cx=2.51, spring=5.87
  function head(i,r,z) {
    return [cx+r*Math.cos(Math.PI*i/20),spring+r*Math.sin(Math.PI*i/20),z]
  }
  for (let i=0;i<20;i++) {
    face([[cx,spring,0.024],head(i,1.22,0.024),head(i+1,1.22,0.024)],voidColor,9.375)
    for (const [r,R,z,c] of [[1.21,1.27,0.063,iron],[1.27,1.36,0.085,joint],[1.36,1.54,0.14,edge]])
      face([head(i,r,z),head(i,R,z),head(i+1,R,z),head(i+1,r,z)],c)
  }
  box(cx-1.22,2.12,0.01,cx+1.22,spring,0.024,voidColor,9.375)
  for (const s of [-1,1]) {
    const x=cx+s*1.38
    box(x-0.14,2.11,0,x+0.14,spring,0.14,edge)
  }
  for (const x of [cx-0.61,cx+0.61]) box(x-0.025,2.14,0.026,x+0.025,6.88,0.051,iron)
  for (let i=0;i<5;i++) box(cx-1.22,2.14+i*0.92,0.026,cx+1.22,2.18+i*0.92,0.073,iron)
  box(cx-1.54,1.94,-0.02,cx+1.54,2.12,0.18,joint)
}
