import { rowFrame } from '../../row-frame.js'

const grade = -0.68, scarlet = 0xc52e40, seam = 0x771b2e, aluminum = 0xa4adbc
const frame = 0x242833, bright = 0xdce2e5, shadow = 0x394356

function panel({face}, x, y, r, h, z, color, kind) {
  face([[x,y,z],[r,y,z],[r,h,z],[x,h,z]],color,kind)
}

// Paired panes: an opaque sill beneath the smaller opening light, wide
// reflection beside it. Depth increases toward the street in both frames.
function pair(f, x, y, w, z, darkRight, pale) {
  const l = x-w/2, r = x+w/2
  const a = darkRight ? r : l, b = darkRight ? l : r
  const tint = pale ? 0x506683 : 0x4a5965
  panel(f,l-0.055,y-0.055,r+0.055,y+2.53,z, pale ? aluminum : frame)
  panel(f,a,y,x,y+2.49,z+0.025,tint,9.375)
  panel(f,x,y,b,y+2.49,z+0.025,pale ? 0x8294a5 : 0x76a5aa,9.375)
  panel(f,a,y,x,y+0.39,z+0.05,pale ? shadow : frame)
  panel(f,x-0.038,y,x+0.038,y+2.5,z+0.06,pale ? aluminum : frame)
  f.face([[l,y+2.53,z],[r,y+2.53,z],[r,y+2.53,z+0.19],[l,y+2.53,z+0.19]],shadow)
}

function red(f, level, fit, skew) {
  const w = skew ? f.length : fit.redWidth
  const silver = [ [[3.06,4.87],[13.76,14.4]], [[3.06,4.87],[13.76,14.4]],
    [[3.1,6.04],[13.37,14.4]], [[0,1.02],[8.56,10.91]], [[3.14,5.02],[8.69,9.9]] ]
  panel(f,0,level(0),w,level(18),0,scarlet)
  for (let i = 0; i < 5; i++) {
    const start = fit.bands[i], end = fit.bands[i+1]
    const fields = skew ? [[6.7,8.65],[15.9,17.92],[22.18,23.77]] : silver[i]
    for (const [l,r] of fields) {
      panel(f,l,level(start),r,level(end),0.045,aluminum)
      panel(f,l,level(start),l+0.055,level(end),0.07,shadow)
    }
    for (let n = start; n < end; n++) {
      const y = level(n)
      const axes = skew ? [2.18,6.35,10.69,14.95,19.98,25.18] : fit.redBays[i]
      panel(f,0,y,w,y+0.044,0.08,seam)
      axes.forEach((x,j) => pair(f,x,y+0.39,skew ? 2.91 : 2.84,0.095,(i+j)%2 === 0,false))
    }
    // Projecting lips on the angular return, stepped at changes of field.
    if (skew) {
      const x = i < 2 ? 17.31 : 19.3
      f.box(x,level(start),0.01,x+0.29,level(end),0.36,seam)
      for (let n = start; n < end; n++) f.box(0,level(n),0.04,x,level(n)+0.18,0.33,scarlet)
    }
  }
  f.box(0,level(18),-0.13,w,level(18)+0.17,0.19,aluminum)
}

function silver(f, level, l, r, z, bottom, start, end, axes) {
  panel(f,l,bottom,r,level(end),z,aluminum)
  for (let i = 0; i < axes.length; i++) {
    const x = axes[i], line = i ? (axes[i-1]+x)/2 : l
    for (let n = start; n < end; n++) pair(f,x,level(n)+0.41,2.66,z+0.055,n%6 < 3,true)
    const deep = start === 18 && [2,4,6,7].includes(i)
    f.box(line,bottom,z+0.01,line+(deep ? 0.25 : 0.12),level(end),z+(deep ? 0.49 : 0.21),deep ? shadow : bright)
  }
  for (let n = start; n <= end; n++) {
    const y = level(n)
    f.box(l,y-0.13,z+0.015,r,y,z+0.24,n === 18 ? shadow : bright)
  }
}

export function draw(m, {ring:[a,b,c,d],fit}) {
  const f = rowFrame(m,a,b,grade), west = rowFrame(m,d,a,grade)
  const {length:w,face} = f
  const {redWidth:r,silverStart:s,towerEnd:t,inset,base,silverSoffit} = fit
  // Thirty visible module intervals, normalized to the municipal height.
  const level = n => base + (fit.cityHeight - base)*n/30
  red(f,level,fit,false)
  red(west,level,fit,true)
  silver(f,level,s,w,0,silverSoffit,4,22,Array.from({length:6},(_,i) => s+2.49+i*4.48))
  silver(f,level,0,t,-inset,level(18),18,30,fit.crownAxes)
  // The recessed dark zone continues behind the right cantilever.
  panel(f,r,base,s,level(18),-inset,0x182332)
  panel(f,s,base,w,silverSoffit,-inset,0x182332)
  for (let n=0; n<18; n++) {
    const y = level(n)
    for (let j=0; j<(n<4 ? 12 : 4); j++) {
      const x = j<4 ? r+(j+0.5)*(s-r)/4 : s+(j-3.5)*(w-s)/8
      const h = n===3 && j>=4 ? silverSoffit-0.08 : y+2.92
      panel(f,x-1.3,y+0.48,x+1.3,h,-inset+0.04,0x2c4257,9.375)
      panel(f,x+0.22,y+0.48,x+0.28,h,-inset+0.07,frame)
    }
    panel(f,r,y,n<4 ? w : s,y+0.09,-inset+0.08,0x0e1725)
  }
  function baseGlass(frameWall,l,end,z,count) {
    panel(frameWall,l,-0.5,end,base,z,0x1c232c)
    for (let j=0; j<count; j++) {
      const left = l+(end-l)*j/count, right = l+(end-l)*(j+1)/count
      const entry = frameWall===f && l===0 && j>=3 && j<=5
      panel(frameWall,left+0.06,0.13,right-0.06,base-0.63,z+0.056,entry ? 0x182329 : 0x55787b,9.375)
      if (entry) {
        panel(f,left,3.11,right,3.19,z+0.11,shadow)
        f.box(right-0.25,1.01,z+0.075,right-0.2,1.63,z+0.15,bright)
      }
    }
    frameWall.box(l,base-0.44,z,end,base,z+0.28,frame)
  }
  baseGlass(f,0,r,0,9)
  baseGlass(f,r,w,-inset,25)
  baseGlass(west,0,west.length,0,14)

  // Close the terraces and the unobserved returns against the actual tapered
  // polygon, not its bounding rectangle. Width/depth are in the Dean frame.
  const angle = Math.atan2(b[1]-a[1],b[0]-a[0])
  const local = p => {
    const dir = Math.atan2(p[1]-a[1],p[0]-a[0])-angle
    const length = rowFrame(m,a,p).length
    return [length*Math.cos(dir),length*Math.sin(dir)]
  }
  const [dx,dz] = local(d), [cx,cz] = local(c)
  const rear = x => dz + (cz-dz)*(x-dx)/(cx-dx)
  const crown = level(30), low = level(18), mid = level(22)
  function edge(x,z,u,v,y,h,cols) {
    face([[x,y,z],[u,y,v],[u,h,v],[x,h,z]],aluminum)
    if (!cols) return
    const point = (i,b) => [x+(u-x)*i/cols-(v-z)*0.004,b,z+(v-z)*i/cols+(u-x)*0.004]
    for (let n=0; n<30; n++) {
      const b = level(n)+0.4
      if (b<y || b+2.5>h) continue
      for (let i=0; i<cols; i++) face([point(i+0.2,b),point(i+0.8,b),point(i+0.8,b+2.5),point(i+0.2,b+2.5)],0x52677e,9.375)
    }
  }
  edge(w,-inset,cx,cz,-0.5,mid,4)
  edge(w,0,w,-inset,silverSoffit,mid)
  edge(r,0,r,-inset,-0.5,low)
  edge(s,-inset,s,0,silverSoffit,mid)
  edge(cx,cz,t,rear(t),-0.5,mid,3)
  edge(t,rear(t),0,rear(0),-0.5,crown,10)
  edge(0,rear(0),dx,dz,-0.5,low,4)
  edge(0,rear(0),0,-inset,low,crown,4)
  edge(t,-inset,t,rear(t),mid,crown,4)
  function deck(l,z,r,v,y) {
    face([[l,y,z],[r,y,v],[r,y,rear(r)],[l,y,rear(l)]],0x68727a)
  }
  deck(0,-inset,t,-inset,crown)
  face([[t,mid,0],[w,mid,0],[w,mid,-inset],[t,mid,-inset]],0x68727a)
  face([[t,mid,-inset],[w,mid,-inset],[cx,mid,cz],[t,mid,rear(t)]],0x68727a)
  face([[s,mid,0],[t,mid,0],[t,mid,-inset],[s,mid,-inset]],0x68727a)
  face([[dx,low,dz],[0,low,0],[0,low,rear(0)]],0x68727a)
  face([[0,low,0],[r,low,0],[r,low,-inset],[0,low,-inset]],0x68727a)
  face([[s,silverSoffit,0],[w,silverSoffit,0],[w,silverSoffit,-inset],[s,silverSoffit,-inset]],shadow)
}
