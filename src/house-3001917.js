import { rowFrame } from './row-frame.js'

// First Unitarian, Pierrepont elevation. Local +z faces the street.
const stone = 0x947565, ashlar = 0x9e7e6c, pale = 0xbea48c, deep = 0x6f554c
const reveal = 0x473b3b, cap = 0xbaa08b, slate = 0x544f52, iron = 0x2f292a
const glass = 0x466783, lead = 0x302e36, oak = 0x523529

function rect({face}, l, b, r, t, z, color, kind = 0) {
  face([[l,b,z], [r,b,z], [r,t,z], [l,t,z]], color, kind)
}

function volumes({face,box,length:w}, fit) {
  const [base,top,dx,ml,mr] = fit.nave
  const section = d => {
    const peak = base + dx*d, l = 0.0112*d, r = w + 0.012*d
    return [[l,top-ml*(peak-l),-d],[peak,top,-d],[r,top-mr*(r-peak),-d]]
  }
  const floor = ([x,,z]) => [x,-0.5,z]
  const front = section(0), back = section(25.15)
  for (const i of [0,2]) {
    face([front[i],front[1],back[1],back[i]],slate,5,i ? 0.8 : 1)
    face([front[i],back[i],floor(back[i]),floor(front[i])],deep)
    face([back[i],back[1],floor(back[1]),floor(back[i])],stone)
  }
  // The narrow parallel east roof is much lower and much steeper than the nave.
  const [ridge,height,shift,left,right] = fit.aisle
  const slope = d => {
    const x = ridge + d*shift
    return [[20,2.73,-d],[x-(height-2.73)/left,2.73,-d],[x,height,-d],
      [x+(height-2.73)/right,2.73,-d],[29.78-0.006*d,2.73,-d]]
  }
  const a = slope(3.42), b = slope(21.45)
  for (let i=0;i<4;i++) {
    face([a[i],a[i+1],b[i+1],b[i]],slate,5,i===1 ? 1 : 0.86)
    face([a[i],a[i+1],floor(a[i+1]),floor(a[i])],stone)
  }
  for (const i of [0,4]) face([a[i],b[i],floor(b[i]),floor(a[i])],deep)
  const wing = (l,d,r,end,h) => {
    box(l,-0.5,-end,r,h-0.12,-d,deep)
    box(l,h-0.12,-end,r,h,-d,slate,5)
  }
  wing(0.32,25.15,14.65,30.12,7.09)
  wing(14.65,25.15,29.64,29.94,13.5)
  wing(20,21.45,29.64,25.15,13.5)
  wing(29.64,26.08,35.47,29.9,6.67)
  wing(0.02,21.38,2.44,25.81,16.23)
}

// Octagonal buttress shafts narrow above the crocketed shoulders.
function pinnacle({face,box}, x, z, h, scale) {
  const point = (i, y, r) => [x+r*scale*Math.cos((i+0.5)*Math.PI/4),
    h-y*scale, z+r*scale*Math.sin((i+0.5)*Math.PI/4)]
  const bands = [[-0.53,1.67,deep],[1.65,1.67,stone],[1.85,1.53,cap],
    [h-12.1*scale,1.53,stone],[h-11.77*scale,1.59,pale],[h-11.48*scale,1.38,ashlar],
    [h-7.08*scale,1.24,stone],[h-6.86*scale,1.34,pale],[h-6.61*scale,1.22,deep],
    [h-0.74*scale,0.146,stone]]
  for (let i=0;i<8;i++) {
    const shade = [0.83,0.92,1.04,1.1,1,0.96,0.9,0.86][i]
    for (let j=1;j<bands.length;j++) {
      const [b,r] = bands[j-1], [t,s,c] = bands[j]
      const p = (i,y,r) => point(i,(h-y)/scale,r)
      face([p(i,b,r),p(i+1,b,r),p(i+1,t,s),p(i,t,s)],c,0,shade)
    }
    // Continue the ashlar courses around the facets below the shoulder.
    for (let y=1.95;y<h-12.15*scale;y+=0.39) {
      const course = (j,t) => point(j,(h-y-t)/scale,1.548)
      face([course(i,0),course(i+1,0),course(i+1,0.021),course(i,0.021)],0xad9180,0,shade)
    }
    const a = point(i,11.81,1.64), b = point(i+1,11.81,1.64), c = point(i+0.5,9.86,1.38)
    face([a,b,c],pale,0,shade)
    face([a,c,point(i,11.8,1.36)],deep)
    face([b,c,point(i+1,11.8,1.36)],deep)
    // Profile of the raised spire ribs, including little projecting stone knobs.
    for (let j=0;j<8;j++) {
      const y=6.65-j*0.74, r=0.14+(y-0.74)*0.185
      const p=point(i,y,r+0.15), q=point(i,y-0.65,r-0.04)
      const l=point(i-0.16,y,r+0.01), u=point(i+0.16,y,r+0.01)
      face([l,p,q],cap,0,shade); face([u,p,q],deep,0,shade)
      face([l,p,u],deep)
    }
    face([point(i,0.77,0.18),point(i+1,0.77,0.18),point(i,0,0)],cap,0,shade)
  }
  box(x-0.11*scale,h-0.93*scale,z-0.11*scale,x+0.11*scale,h,z+0.11*scale,deep)
  box(x-0.32*scale,h-0.56*scale,z-0.14*scale,x+0.32*scale,h-0.35*scale,z+0.14*scale,stone)
}

function coping({face},l,y,r,t,z) {
  for (const [a,b,c] of [[-0.14,0,deep],[0,0.15,pale]]) {
    const p = [l,y+b,z+0.15], q = [r,t+b,z+0.15]
    face([[l,y+a,z+0.15],[r,t+a,z+0.15],q,p],c)
    face([p,q,[r,t+b,z-0.28],[l,y+b,z-0.28]],c)
  }
  for (let i=1;i<9;i+=2) {
    const x = l+(r-l)*i/9, h = y+(t-y)*i/9
    face([[x-0.18,h+0.14,z],[x+0.16,h+0.14,z],[x,h+0.62,z]],pale)
    face([[x-0.18,h+0.14,z],[x,h+0.62,z],[x,h+0.12,z-0.23]],deep)
    face([[x+0.16,h+0.14,z],[x,h+0.62,z],[x,h+0.12,z-0.23]],ashlar)
  }
}

function tracery(f,x,b,y,r,z,n) {
  const {face,box} = f
  const pitch = 2*r/n
  for (let i=1;i<n;i++) {
    const u = x-r+i*pitch
    box(u-0.047,b,z,u+0.047,y+0.07,z+0.12,lead)
  }
  for (let h=b+0.8;h<y;h+=0.87) rect(f,x-r,h,x+r,h+0.03,z+0.044,lead)
  for (let i=0;i<n;i++) {
    const u = x-r+i*pitch
    for (const sign of [-1,1]) {
      const p = u + (sign < 0 ? pitch : 0)
      face([[p,y,z+0.09],[p+0.064*sign,y,z+0.09],[u+pitch/2,y+0.61,z+0.09],
        [u+pitch/2,y+0.71,z+0.09]],lead)
    }
  }
  for (const [offset,dy,s] of [[0,1.32,0.49],[-0.57,0.88,0.39],[0.57,0.88,0.39]]) {
    const p = (i,t) => [x+r*(offset*0.8+t*Math.cos(i*Math.PI/8)),
      y+r*(dy*0.82+t*Math.sin(i*Math.PI/8)),z+0.074]
    for (let i=0;i<16;i++) {
      const size = s*0.65
      face([p(i,size),p(i+1,size),p(i+1,size-0.055),p(i,size-0.055)],lead)
      if (!(i%2)) face([p(i,size),p(i+0.43,size),p(i+0.3,0)],lead)
    }
  }
}

function leaves(f, x, b, y, r, z) {
  rect(f,x-r,b,x+r,y,z+0.015,oak)
  for (let i=0;i<16;i++) {
    const l=x-r+i*r/8
    rect(f,l,b,l+0.016,y,z+0.045,iron)
  }
  for (const sign of [-1,1]) {
    const c=x+sign*r*0.5
    for (const h of [b+0.21,y-0.45]) rect(f,c-r*0.44,h,c+r*0.44,h+0.11,z+0.055,iron)
    f.box(x+sign*0.13-0.03,b+0.99,z,x+sign*0.13+0.03,b+1.34,z+0.13,cap)
  }
  f.box(x-0.036,b,z,x+0.036,y,z+0.071,deep)
  f.box(x-r,y-0.084,z,x+r,y,z+0.078,iron)
}

// One section through an opening, from back of glazing to projecting hood.
function opening(f, x, b, head, width, front, count) {
  const r = width/2, depth = front-(count ? 0.32 : 0.58)
  const spring = head - r*(count ? 1.64 : 1.51)
  const {face,box} = f
  rect(f,x-r,b,x+r,spring,depth,glass,9.375)
  if (count) tracery(f,x,b,spring,r,depth,count)
  else leaves(f,x,b,spring,r,depth)
  for (const sign of [-1,1]) {
    const edge = x+sign*r
    face([[edge,b,front],[edge,b,depth],[edge,spring,depth],[edge,spring,front]],sign < 0 ? ashlar : reveal)
    const p = (j,band,z) => {
      const t=j/10
      return [x+sign*(r+band)*(1-t*t),spring+(head-spring+band)*(1.27*t-0.27*t*t),z]
    }
    for (let j=0;j<10;j++) {
      const l=p(j,0,front), a=p(j+1,0,front)
      face([p(j,0,depth),p(j+1,0,depth),[x,spring,depth]],count ? glass : reveal,count ? 9.375 : 0)
      face([l,a,p(j+1,0,depth),p(j,0,depth)],reveal)
      face(j===9 ? [l,a,[l[0],head,front]] : [l,a,[a[0],head,front],[l[0],head,front]],stone)
    }
    for (const [inner,outer,out,c] of [[0,0.11,0.065,pale],[0.11,0.21,0.039,deep],[0.21,0.33,0.14,cap]]) {
      const a=edge+inner*sign, t=edge+outer*sign
      box(Math.min(a,t),b,front-0.01,Math.max(a,t),spring,front+out,c)
      for (let j=0;j<10;j++) {
        const z=front+out
        face([p(j,inner,z),p(j+1,inner,z),p(j+1,outer,z),p(j,outer,z)],
          outer===0.33 && j%2 ? ashlar : c)
        face([p(j,outer,z),p(j+1,outer,z),p(j+1,outer,front),p(j,outer,front)],deep)
        if (inner===0) face([p(j,inner,z),p(j+1,inner,z),p(j+1,inner,front),p(j,inner,front)],deep)
      }
    }
  }
  box(x-r-0.41,b-0.14,depth,x+r+0.41,b,front+0.26,cap)
  box(x-r-0.32,b-0.24,front-0.04,x+r+0.32,b-0.14,front+0.19,deep)
}

function wall(f,l,r,b,t,z) {
  rect(f,l,b,r,t,z,stone)
  for (let i=Math.ceil(b/0.39);i*0.39+0.018<t;i++) {
    const y=i*0.39
    rect(f,l,y,r,y+0.018,z+0.012,0xad9180)
    for (let u=l+0.47*(i%2+1);u+0.02<r;u+=0.96) {
      rect(f,u,y,u+0.02,Math.min(y+0.39,t),z+0.013,0xa48676)
    }
  }
}

function bay(f,l,r,x,z,base,upper,height) {
  let last=-0.5
  for (const [b,t,w,n] of [base,upper]) {
    wall(f,l,r,last,b,z)
    wall(f,l,x-w/2,b,t,z)
    wall(f,x+w/2,r,b,t,z)
    opening(f,x,b,t,w,z,n)
    last=t
  }
  wall(f,l,r,last,height,z)
}

function stairs({box,face}, x, z, w, rise, n) {
  const step=0.261, l=x-w/2, r=x+w/2
  for (let j=0;j<n;j++) {
    const a=z+j*step, y=rise*(1-j/n)
    box(l,-0.47,a,r,y,a+step,stone)
    box(l,y-0.045,a,r,y+0.01,a+step+0.02,cap)
  }
  for (const u of [l+0.088,r-0.088]) {
    for (let j=0;j<=n;j++) {
      const y=rise*(1-j/n), a=z+j*step
      box(u-0.024,y-0.07,a-0.025,u+0.024,y+0.98,a+0.025,iron)
    }
    for (const h of [0.44,0.93]) {
      const end=z+n*step
      for (const v of [u-0.04,u+0.04]) face([[v,rise+h,z],[v,h,end],[v,h+0.07,end],[v,rise+h+0.07,z]],iron)
      face([[u-0.04,rise+h+0.07,z],[u-0.04,h+0.07,end],[u+0.04,h+0.07,end],[u+0.04,rise+h+0.07,z]],iron)
    }
  }
}

export function draw(m,spec) {
  const f = rowFrame(m,spec.ring[0],spec.ring[1],-0.68)
  const {face,box,length:w} = f
  volumes(f,spec.fit)
  const [a,b] = spec.fit.pinnacles
  const [l,x,r] = spec.fit.axes
  bay(f,0,a,l,0.48,[1.05,5.36,2.16,0],[6.35,11.52,1.85,3],12.93)
  bay(f,a,b,x,1.15,[1.27,6.51,2.93,0],[8,17.04,3.12,5],18.58)
  bay(f,b,w,r,0.48,[1.05,5.36,2.16,0],[6.35,11.52,1.85,3],12.93)
  const panels = [[0,12.93,a,17.46,0.48],[a,18.58,x,22.18,1.15],
    [x,22.18,b,18.58,1.15],[b,17.46,w,12.93,0.48]]
  for (const [u,y,v,t,z] of panels) {
    face([[u,y,z],[v,t,z],[y<t ? v : u,Math.min(t,y),z]],ashlar)
    face([[u,y,z],[v,t,z],[v,t,0],[u,y,0]],deep)
    face([[u,y,0],[v,t,0],[v,Math.min(t,y)-2,0],[u,Math.min(t,y)-2,0]],deep)
    coping(f,u,y,v,t,z)
  }
  for (const [u,y,z] of [[0,12.93,0.48],[a,18.58,1.15],[b,18.58,1.15],[w,12.93,0.48]]) {
    face([[u,-0.5,0],[u,y,0],[u,y,z],[u,-0.5,z]],deep)
  }
  for (const [u,z,h,s] of [[a,1.46,34.23,1],[b,1.39,34.18,1],
    [0.31,0.61,19.3,0.54],[w-0.36,0.55,19.18,0.54]]) pinnacle(f,u,z,h,s)
  box(x-0.09,19.39,1.12,x+0.09,22.69,1.41,cap)
  box(x-0.43,20.92,1.18,x+0.43,21.09,1.39,pale)
  for (const dx of [-1.91,1.91]) {
    box(x+dx-0.08,1.2,1.27,x+dx+0.08,1.99,1.52,iron)
    box(x+dx-0.13,1.99,1.23,x+dx+0.13,2.43,1.55,0xe8ddbf)
    box(x+dx-0.16,2.43,1.21,x+dx+0.16,2.51,1.57,iron)
  }
  for (const [u,z,width,h,n] of [[l,0.48,3.1,1.05,6],[x,1.15,4.2,1.27,8],[r,0.48,3.1,1.05,6]]) {
    stairs(f,u,z,width,h,n)
  }
}
