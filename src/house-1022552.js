import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const brick = 0x934b39, side = 0x7f4537, stone = 0xd4c2a6, pale = 0xe6d6b7,
  ashlar = 0xb6a58d, shade = 0x837460, slate = 0x737776, wood = 0x83837b,
  iron = 0x302b29, grille = 0xe2c992, dark = 0x38393f

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
}

// Surface of revolution: adjacent meridians join each pair of [height,radius] samples.
function turned({ face }, x, z, profile, n, color, kind = 0) {
  for (let j=0; j<n; j++) {
    const t = 2*Math.PI/n
    const p = (i,k) => [x+profile[i][1]*Math.cos(k*t),profile[i][0],z+profile[i][1]*Math.sin(k*t)]
    for (let i=1; i<profile.length; i++) {
      const q = [p(i-1,j), p(i-1,j+1), p(i,j+1)]
      if (profile[i][1]) q.push(p(i,j))
      face(q, color, kind, .86+.14*Math.sin((j+.5)*t-.55))
    }
  }
}

function roofs(f, { hall, stack }) {
  const { face, box, length:w } = f
  // The central stem continues beyond the low rear corners of the transverse block.
  const plan = [[0,.92],[w,.92],[w,8.31],[41.76,7.91],[41.69,30.2],[26.6,30.1],
    [26.6,48.72],[6.34,48.74],[6.46,30],[-8.56,29.98],[-8.53,8.7],[.17,8.92]]
  function body(points, h) {
    const ids = earcut(points.flat())
    for (let i=0; i<ids.length; i+=3)
      face(ids.slice(i,i+3).map(j=>[points[j][0],h,-points[j][1]]), slate, 5)
    for (let i=1; i<points.length; i++) {
      const [x,d]=points[i], [r,t]=points[(i+1)%points.length]
      face([[x,-1.3,-d],[r,-1.3,-t],[r,h,-t],[x,h,-d]], side)
      for(const [y,b,col] of [[1.96,-.02,ashlar],[h-.23,h-.47,stone]])
        face([[x,b,-d],[r,b,-t],[r,y,-t],[x,y,-d]].map(([a,v,z])=>
          [a+.003*(t-d),v,z+.003*(r-x)]),col)
    }
  }
  body(plan,9.5)
  body([[-.22,29.96],[6.46,29.97],[6.46,33.75],[-.22,33.63]],6.3)
  body([[26.55,30.06],[34,30.02],[34.24,33.28],[26.33,33.51]],6.3)
  box(0,9.49,-8.88,w,9.77,-.92,slate,5)
  const [ridge,peak,rate,half,front,rear] = hall
  for (const s of [-1,1]) {
    const x=ridge+s*half, eave=peak-rate*half
    face([[x,eave,-front],[ridge,peak,-front],[ridge,peak,-rear],[x,eave,-rear]],slate,5)
    face([[x,9.46,-front],[x,eave,-front],[x,eave,-rear],[x,9.46,-rear]],side)
    for(const d of [front,rear])
      face([[x,9.46,-d],[ridge,9.46,-d],[ridge,peak,-d],[x,eave,-d]],brick)
  }
  const [x,d,h]=stack
  box(x-1.55,9.45,-d-1.31,x+1.55,h-.55,-d+1.31,brick)
  box(x-1.92,h-.55,-d-1.57,x+1.92,h,-d+1.57,ashlar,5)
  // Both shoulders break along a short ridge. Their hips start 1.55 m either side of center.
  for(const [a,b] of [[1.34,19.21],[32.7,19.6]]) {
    const end = s => [a,11.35,-b+1.55*s]
    const corner = (s,t) => [a+s*4.3,9.5,-b+t*5.85]
    for (const s of [-1,1]) {
      face([end(-1),end(1),corner(s,1),corner(s,-1)],0x83938d,5)
      face([end(s),corner(-1,s),corner(1,s)],0x83938d,5)
    }
  }
}

function cross(f, x, y, d, r, color) {
  for (const s of [-1,1]) f.face([[x-r,y-s*r,d],[x-r+.026,y-s*r,d],
    [x+r,y+s*r,d],[x+r-.026,y+s*r,d]],color)
  panel(f,x-.01,y-r,x+.01,y+r,d+.005,color)
  panel(f,x-r,y-.01,x+r,y+.01,d+.005,color)
}

function arch(f, x, { spring, radius, rise }) {
  const { face, box }=f
  const m=spring, l=x-radius, r=x+radius
  const arc=(i,w,z)=>[x+(radius+w)*Math.cos(i*Math.PI/24),m+(rise+w)*Math.sin(i*Math.PI/24),z]
  for(let i=0;i<24;i++) {
    const a=arc(i,0,-1.17), b=arc(i+1,0,-1.17)
    face([[x,m,-1.17],a,b],dark,9.375)
    face([a,b,arc(i+1,0,-.92),arc(i,0,-.92)],shade)
    face([arc(i,0,-.92),arc(i+1,0,-.92),[b[0],9,-.92],[a[0],9,-.92]],brick)
    for(const [w,t,z,col] of [[0,.12,-.66,pale],[.12,.33,-.72,stone],
      [.33,.38,-.74,shade],[.38,.56,-.7,stone],[.56,.69,-.62,pale]]) {
      face([arc(i,w,z),arc(i,t,z),arc(i+1,t,z),arc(i+1,w,z)],col)
      face([arc(i,w,z),arc(i,w,-.93),arc(i+1,w,-.93),arc(i+1,w,z)],shade)
      if(t===.69) face([arc(i,t,z),arc(i,t,-.93),arc(i+1,t,-.93),arc(i+1,t,z)],stone)
    }
  }
  const step=radius*2/9, dy=rise/5
  for(let i=1;i<9;i++) {
    const a=l+i*step, h=m+rise*Math.sqrt(1-((a-x)/radius)**2)
    box(a-.052,m,-1.17,a+.052,h,-1,grille)
  }
  for(let j=0;j<5;j++) {
    const h=m+dy*j, dx=radius*Math.sqrt(1-(j/5)**2)
    box(x-dx,h-.05,-1.17,x+dx,h+.05,-.988,grille)
    for(let i=-4;i<=4;i++) {
      if (((Math.abs(i)+.36)*step/radius)**2+((j+.85)/5)**2>1) continue
      cross(f,x+i*step,h+dy/2,-1.08,.29,grille)
    }
  }
  panel(f,l,2.31,r,m,-.92,pale)
  for(const s of [-1,1]) {
    const a=x+s*2.08
    box(a-.94,2.81,-.94,a+.94,2.93,-.77,stone)
    box(a-.94,4.19,-.94,a+.94,4.33,-.77,stone)
    const b=a+(s<0?.19:-.14),w=s<0?.34:.55
    box(b-w,3.11,-.94,b+w,4.03,-.82,iron)
    panel(f,b-w+.06,3.18,b+w-.06,3.97,-.81,0x524f4e)
    panel(f,b-w+.09,3.83,b+w-.09,3.94,-.8,stone)
    const k=x+s*.89
    box(k-.15,2.33,-.94,k+.15,5.09,-.56,wood)
    const leaf=x+s*.358
    box(leaf-.353,2.33,-.94,leaf+.353,4.78,-.81,wood)
    for (const h of [2.92,3.56,4.2]) {
      panel(f,leaf-.26,h-.25,leaf+.26,h+.25,-.786,dark,9.375)
      cross(f,leaf,h,-.762,.25,ashlar)
    }
    box(x+s*.09-.022,3.03,-.79,x+s*.09+.022,3.55,-.68,0x896532)
  }
  box(x-1.04,4.76,-.93,x+1.04,5.1,-.49,wood)
  box(x-1.19,5.1,-.93,x+1.19,5.17,-.43,ashlar)
  face([[x-1.18,5.17,-.54],[x,5.76,-.54],[x+1.18,5.17,-.54]],wood)
  face([[x-.78,5.22,-.53],[x,5.61,-.53],[x+.78,5.22,-.53]],iron)
  for (const s of [-1,1]) {
    const a=x+s*1.25
    face([[x,5.76,-.41],[x,5.86,-.41],[a,5.23,-.41],[a,5.13,-.41]],ashlar)
    face([[x,5.86,-.41],[x,5.86,-.95],[a,5.23,-.95],[a,5.23,-.41]],wood)
  }
  for(let j=-2;j<=2;j++) {
    const a=x+j*.19
    box(a-.095,8.02,-.91,a+.095,8.86,-.3-Math.abs(j)*.07,j%2?ashlar:pale)
  }
}

function order(f, x) {
  const { box, face } = f
  box(x-1.36,1.13,-1,x+1.36,2.7,1.42,ashlar)
  box(x-1.39,2.7,-1,x+1.39,2.89,1.46,stone)
  box(x-1.25,2.89,-.93,x+1.25,9,-.45,stone)
  for(const a of [x-.67,x+.67]) {
    turned(f,a,.67,[[2.88,.61],[3,.61],[3.06,.51],[3.16,.5],[8.48,.425],
      [8.52,.47],[8.62,.47],[8.78,.59],[8.86,.59]],12,stone)
    box(a-.615,8.85,-.07,a+.615,9,1.41,pale)
    box(a-.61,9.04,-.1,a+.61,9.97,1.35,stone)
    const p = (i,r,z)=>[a+r*Math.cos(i*Math.PI/6),9.51+r*Math.sin(i*Math.PI/6),z]
    for(let i=0;i<12;i++) {
      face([p(i,.31,1.37),p(i+1,.31,1.37),p(i+1,.23,1.41),p(i,.23,1.41)],ashlar)
      face([p(i,.23,1.41),p(i+1,.23,1.41),[a,9.51,1.52]],pale)
    }
    box(a-.42,11.14,-.1,a+.42,11.61,1.13,stone)
    turned(f,a,.67,[[11.6,.36],[11.72,.25],[12.32,.36],[12.42,.4],
      [12.48,.31],[12.65,.32],[12.79,0]],10,stone)
  }
  for(const [y,h,r,z,col] of [[9,9.14,1.44,1.46,ashlar],[9.14,10,1.33,1.31,stone],
    [10,10.24,1.42,1.45,pale],[10.24,10.39,1.45,1.48,shade],
    [10.39,10.72,1.66,1.72,stone],[10.72,11.19,1.47,1.46,ashlar]])
    box(x-r,y,-.9,x+r,h,z,col)
}

function frontage(f, fit) {
  const { box, face, length:w } = f
  const m=w/2, [left,right] = fit.centers, r=fit.radius
  panel(f,0,-1.29,w,2.31,-.92,ashlar)
  for(const [l,t] of [[0,left-r],[left+r,right-r],[right+r,w]]) {
    panel(f,l,2.31,t,9,-.92,brick)
    box(l,1.14,-1,t,2.92,-.76,ashlar)
    box(l,2.92,-1,t,3.05,-.65,stone)
  }
  for(const y of [1.78,2.33]) {
    panel(f,0,y,1.96,y+.022,-.75,shade)
    panel(f,w-1.96,y,w,y+.022,-.75,shade)
  }
  for(const x of [0,w-1.35]) box(x,3.05,-1,x+1.35,9,-.12,brick)
  for (const x of fit.centers) arch(f,x,fit)
  for(const [y,h,z,col] of [[9,9.17,-.25,stone],[9.17,9.86,-.35,ashlar],
    [9.86,10.09,-.22,stone],[10.09,10.37,-.05,shade],[10.37,10.66,.31,stone],
    [10.66,11.13,-.02,ashlar],[11.13,11.32,-.11,pale]])
    box(0,y,-1.31,w,h,z,col)
  for (let i=.29; i<w-.3; i+=.94) box(i-.21,10.11,-.21,i+.21,10.39,.19,ashlar)
  lettering(f,'PUBLIC BATHS',left,9.32,-.32,6.49,.38,0x78614e,.65,0)
  lettering(f,'CITY OF NEW YORK',right,9.32,-.32,6.42,.38,0x78614e,.65,0)
  for(const x of [3.32,13.78,19.45,29.91]) order(f,x)
  for(const x of [left,right]) {
    box(x-3.99,12.17,-1.05,x+3.99,12.42,.02,ashlar)
    for(const d of [-3.66,0,3.66]) box(x+d-.31,11.3,-.98,x+d+.31,12.18,-.07,stone)
    for(const s of [-1,1]) for(let j=0;j<7;j++) {
      const a=x+s*(.56+j*.43)
      turned(f,a,-.5,[[11.31,.14],[11.85,.091],[12.18,.145]],6,stone)
    }
  }
  for (const [l,t] of [[0,4.58],[12.52,20.71],[28.65,w]]) {
    box(l,11.28,-1.06,t,12.21,-.04,stone)
    box(l,12.21,-1.1,t,12.42,.05,pale)
  }
  // Recessed central niche and the tapered cartouche between the pairs of urns.
  box(m-1.45,1.15,-.91,m+1.45,4.13,-.37,stone)
  box(m-1.19,1.76,-.42,m+1.19,2.04,.41,ashlar)
  for(const y of [2.86,3.57,4.08]) box(m-1.46,y,-.5,m+1.46,y+.145,-.24,ashlar)
  box(m-1.1,6.23,-.96,m+1.1,8.33,-.64,ashlar)
  panel(f,m-1,6.34,m+1,8.22,-.62,stone)
  for(let i=0;i<16;i++) {
    const p=(j,r,z)=>[m+r*Math.cos(j*Math.PI/16),4.22+r*Math.sin(j*Math.PI/16),z]
    face([[m,4.22,-.8],p(i,1,-.8),p(i+1,1,-.8)],shade)
    face([p(i,1,-.8),p(i+1,1,-.8),p(i+1,1,-.32),p(i,1,-.32)],ashlar)
    face([p(i,1,-.32),p(i+1,1,-.32),p(i+1,1.43,-.32),p(i,1.43,-.32)],stone)
  }
  box(m-.27,5.39,-.95,m+.27,5.97,-.15,ashlar)
  box(m-1.05,10.55,-.11,m+1.05,12.4,.68,stone)
  for (const [r,z,col] of [[1,.72,ashlar],[.78,.75,pale]])
    face([[m-.62*r,11.82-1.07*r,z],[m+.62*r,11.82-1.07*r,z],
      [m+r,11.82+1.07*r,z],[m-r,11.82+1.07*r,z]],col)
  face([[m-1,12.89,.72],[m+1,12.89,.72],[m,13.47,.72]],stone)
}

function stairs({ box, face, length:w }, centers) {
  function flight(x, width, back, base, rise, count) {
    const step=.287, delta=rise/count
    for(let i=0;i<count;i++) {
      const z=back+step*i
      const h=base+rise-delta*i
      box(x-width/2,base ? base-.03 : -1.28,z,x+width/2,h,z+step,ashlar)
      panel({face},x-width/2,h-.037,x+width/2,h,z+step+.006,stone)
    }
    for (const a of centers) for(const s of [-1,1]) {
      if(Math.abs(x-a)>width/2)continue
      const l=a+s*.83
      for(const i of [0,3,count-1]) {
        const z=back+(i+.4)*step, y=base+rise-delta*i
        box(l-.026,y-.02,z-.023,l+.026,y+.94,z+.023,iron)
      }
      const y=base+rise+.98, z=back, end=z+step*count
      for(const t of [l-.036,l+.036])
        face([[t,y,z],[t,y-rise,end],[t,y-rise-.07,end],[t,y-.07,z]],iron)
      face([[l-.036,y,z],[l+.036,y,z],[l+.036,y-rise,end],[l-.036,y-rise,end]],iron)
    }
  }
  box(.08,-1.25,-1,w-.08,1.14,4.22,ashlar)
  flight(w/2,w-.4,4.22,0,1.14,7)
  for(const x of centers) {
    box(x-3.77,1.1,-1,x+3.77,2.34,.08,ashlar)
    flight(x,7.54,.08,1.14,1.2,7)
  }
}

export function draw(batch,spec) {
  const f = rowFrame(batch,spec.ring[0],spec.ring[1],-.9)
  roofs(f,spec.fit)
  stairs(f,spec.fit.centers)
  frontage(f,spec.fit)
}
