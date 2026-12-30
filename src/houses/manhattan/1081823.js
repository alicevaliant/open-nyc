import { rowFrame } from '../../row-frame.js'
import earcut from 'earcut'

const concrete = 0xdcd8cf, rib = 0xada79f, light = 0xe1ded7
const shade = 0x77716b, metal = 0xb6b6b8, dark = 0x28292e, glass = 0x343337
const depth = 23.69
const top = x => 9.26 + .081*x
const edge = d => 39.92 - .28*d/depth
const curve = d => Math.sin(Math.PI * Math.min(1,d/depth))

// On the Convent Avenue return the lower edge dips, not the upper roof plane.
function underside(x,d) {
  const roll = Math.pow(curve(d),.61)
  const fascia = top(x)-.35-2.22*roll
  const interior = 9.65+.032*x-.076*(x-10)*Math.pow(curve(d),.72)
  const blend = Math.max(0,Math.min(1,(edge(d)-x)/2,d/1.4,(depth-d)/1.4))
  return fascia + blend*(interior-fascia)
}

export function draw(batch, spec) {
  const { box, face } = rowFrame(batch,spec.ring[0],spec.ring[1],-.68)
  // The short hall and its stepped rear follow the map, not the cantilever above the sanctuary.
  const wing = [[0,0],[9.75,0],[9.66,23.54],[9.58,20.9],[8.97,21.08],[8.82,28.77],
    [3.15,28.71],[3.1,29.72],[-.15,29.98],[-.35,21.06],[1.05,21.32],[.95,5.72],[-.06,5.67]]
  const p = (i,y) => [wing[i][0],y,-wing[i][1]]
  const indices = earcut(wing.flat())
  for(let i=0;i<indices.length;i+=3) face(indices.slice(i,i+3).map(j=>p(j,7.33)),rib,5)
  for (let i=0;i<wing.length;i++) {
    const j=(i+1)%wing.length
    face([p(i,-1.6),p(j,-1.6),p(j,7.15),p(i,7.15)],shade)
    face([p(i,7.15),p(j,7.15),p(j,7.33),p(i,7.33)],metal)
  }
  const left = 9.69
  const cut = d => [left,13,16,19,22,25,28,31,34,36,37.6,38.7,edge(d)]
  const bottom = (x,d) => [x,underside(x,d),-d]
  function lip(x,d,X,D,lightness) {
    const a=top(x), b=top(X)
    face([bottom(x,d),bottom(X,D),[X,b,-D],[x,a,-d]],concrete,0,lightness)
    face([[x,a,-d],[X,b,-D],[X,b+.12,-D],[x,a+.12,-d]],metal)
  }
  face([[left,top(left),0],[edge(0),top(edge(0)),0],
    [edge(depth),top(edge(depth)),-depth],[left,top(left),-depth]],rib,5)
  for(const d of [0,depth]) lip(left,d,edge(d),d,.88)
  for(let i=0;i<36;i++) {
    const d=depth*i/36, D=depth*(i+1)/36, a=cut(d), b=cut(D)
    lip(edge(d),d,edge(D),D,1)
    lip(left,d,left,D,.72)
    for(let j=0;j<a.length-1;j++) {
      face([bottom(a[j],d),bottom(a[j+1],d),bottom(b[j+1],D),bottom(b[j],D)],
        j%2 ? 0x948e86 : 0x9d958b)
    }
    face([[left,-1.53,-d],[left,-1.53,-D],bottom(left,D),bottom(left,d)],shade)
  }
  // End wall stops short of the eave. Dark horizontal glazing between panels and soffit.
  const sill = 1.28
  const rear = 22.28
  const wallX = 37.6
  box(left,-1.53,-rear,wallX,sill,-3.18,dark)
  face([[left,sill,-rear],[wallX,sill,-rear],bottom(wallX,rear),bottom(left,rear)],concrete)
  for(let i=0;i<96;i++) {
    const d=3.18+(rear-3.18)*i/96, D=3.18+(rear-3.18)*(i+1)/96
    const h=8.33, x=wallX
    face([[x,sill,-d],[x,sill,-D],[x,h,-D],[x,h,-d]],concrete)
    face([[x,h,-d],[x,h,-D],bottom(x,D),bottom(x,d)],glass,9.375)
    face([[x+.01,sill,-d],[x+.01,sill,-d-.022],[x+.01,h,-d-.022],[x+.01,h,-d]],rib)
    if (i%5===0) box(x-.02,h,-d-.038,x+.045,underside(x,d),-d+.038,dark)
  }
  box(wallX,6.75,-4.36,wallX+.09,underside(wallX,4.36),-4.23,metal)
  box(left,-1.52,-3.3,14.11,8.72,-2.98,dark)
  face([[left,8.72,-2.98],[14.11,8.72,-2.98],bottom(14.11,2.98),bottom(left,2.98)],dark)
  // Three scallops. Model the narrow vertical returns between the pale ribs in relief.
  const cuts = [14.09,19.2,28.4,37.6]
  for (let i=0;i<3;i++) {
    const l=cuts[i], r=cuts[i+1], n=Math.round((r-l)/.166)
    const arc = t => [l+(r-l)*t,3.18-1.74*Math.sin(Math.PI*t)**.82]
    function strip(a,b,c,lightness) {
      const [x,d]=a,[X,D]=b
      const h = (x,d) => underside(x,d)+.035
      const panel = (y,Y,t,T,color) => face([[x,y,-d],[X,Y,-D],[X,T,-D],[x,t,-d]],color,0,lightness)
      panel(sill,sill,h(x,d)-.18,h(X,D)-.18,c)
      panel(h(x,d)-.18,h(X,D)-.18,h(x,d),h(X,D),dark)
    }
    for(let j=0;j<n;j++) {
      const a=arc(j/n), b=arc((j+.765)/n), c=arc((j+1)/n)
      const inset=[b[0]+.018,b[1]+.0035]
      const weight = .93-.134*Math.cos(Math.PI*(j+.5)/n)
      strip(a,b,j<1 ? dark : light,weight)
      strip(b,inset,0xd3cfc7,.97)
      strip(inset,c,0xc5bfb7,.97)
      face([[a[0],-1.53,-a[1]],[c[0],-1.53,-c[1]],
        [c[0],sill,-c[1]],[a[0],sill,-a[1]]],dark)
      face([[a[0],sill,-a[1]],[c[0],sill,-c[1]],[c[0],sill+.015,-3.3],[a[0],sill+.015,-3.3]],shade)
    }
  }
  // Memorial tablet; the inscription isn't legible at this scale.
  function tablet(l,r,y,h,offset,color) {
    const point = (x,Y) => [x,Y,-3.18+1.74*Math.sin(Math.PI*(x-28.4)/9.2)**.82+offset]
    face([point(l,y),point(r,y),point(r,h),point(l,h)],color)
  }
  tablet(35.89,36.93,2.26,3.11,.09,metal)
  tablet(35.96,36.86,2.33,3.04,.118,shade)
  // Dark iron perimeter. Thin pickets are plates; heavier posts and rails cast a profile.
  function fence(start,end,side) {
    const point=(u,h)=>side?[39.18,h,-u]:[u,h,-.61]
    for(const y of [.14,1.46,1.59]) face([point(start,y),point(end,y),point(end,y+.051),point(start,y+.051)],dark)
    for(let i=0;i<(end-start)/.134;i++) {
      const x=start+i*.134, w=i%16===0?.048:.017, h=i%16===0?1.91:1.73
      face([point(x-w,-.04),point(x+w,-.04),point(x+w,h),point(x-w,h)],dark)
      face([point(x-.045,h),point(x+.045,h),point(x,h+.122)],dark)
    }
  }
  fence(12.85,39.18,false)
  fence(.61,22.56,true)
  // The cross is openwork, not a filled silhouette. The arm follows Convent Avenue.
  const pole = 36.65, center = 4.85
  function bar(y,d,h,D,w) {
    const p=(Y,z,t)=>[pole+t,Y,-z]
    face([p(y,d,-w),p(y,d,w),p(h,D,w),p(h,D,-w)],0x514f50)
    const n=Math.hypot(h-y,D-d), f=(h-y)*w/n, g=(d-D)*w/n
    face([p(y-g,d-f,0),p(y+g,d+f,0),p(h+g,D+f,0),p(h-g,D-f,0)],0x7b7776)
  }
  for(const sign of [-1,1]) {
    bar(12.16,center+sign*.23,21.58,center+sign*.046,.043)
    for(const s of [-1,1]) bar(18.95+s*.185,center,18.95,center+sign*1.19,.049)
  }
  box(pole-.034,21.54, -4.93,pole+.034,21.6,-4.77,metal)
  for(let i=0;i<12;i++) bar(12.38+i*.73,center+(i%2?1:-1)*(.18-i*.011),
    13.11+i*.73,center+(i%2?-1:1)*(.17-i*.011),.023)
}
