import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, scarlet = 0xc52e40, seam = 0x771b2e, aluminum = 0xa4adbc
const frame = 0x242833, bright = 0xdce2e5, shadow = 0x394356

function silverPair(f, x, y, w, z, darkRight) {
  const l = x-w/2, r = x+w/2
  const a = darkRight ? r : l, b = darkRight ? l : r
  panel(f,l-0.055,y-0.055,r+0.055,y+2.53,z,aluminum)
  panel(f,a,y,x,y+2.49,z+0.025,0x506683,9.375)
  panel(f,x,y,b,y+2.49,z+0.025,0x8294a5,9.375)
  panel(f,a,y,x,y+0.39,z+0.05,shadow)
  panel(f,x-0.038,y,x+0.038,y+2.5,z+0.06,aluminum)
  f.face([[l,y+2.53,z],[r,y+2.53,z],[r,y+2.53,z+0.19],[l,y+2.53,z+0.19]],shadow)
}

// Dean and Flatbush have a narrow opening light with an opaque foot.
// Keep the mullion on the surveyed axis, not at the centre of the glass.
function redBand(f, level, start, end, left, right, depth, axes, hands, fields) {
  const bottom = level(start), top = level(end)
  function pier(l, r) {
    const strip = fields.find(([a,b]) => a >= l && b <= r)
    if (!strip) return panel(f,l,bottom,r,top,depth,scarlet)
    const [a,b] = strip
    if (l < a) panel(f,l,bottom,a,top,depth,scarlet)
    // Stop short of the joints so successive returns don't share a face.
    panel(f,a,bottom,b,bottom+0.08,depth,scarlet)
    panel(f,a,top-0.08,b,top,depth,scarlet)
    panel(f,a,bottom+0.08,b,top-0.08,0.045,aluminum)
    rectReveal(f,a,bottom+0.08,b,top-0.08,{from:depth,to:0.045,color:shadow})
    if (b < r) panel(f,b,bottom,r,top,depth,scarlet)
  }
  let last = left
  axes.forEach((x,j) => {
    const darkRight = hands[j] === 'R'
    const l = x - (darkRight ? 1.5 : 1.23), r = x + (darkRight ? 1.23 : 1.5)
    pier(last,l)
    let sill = bottom
    for (let n = start; n < end; n++) {
      const y = level(n)+0.39, head = y+2.49
      panel(f,l,sill,r,y,depth,scarlet)
      rectReveal(f,l,y,r,head,{from:depth,to:0.12,color:frame,light:[1.35,1,0.7,0.85]})
      panel(f,l,y,x,head,0.12,darkRight ? 0x76a5aa : 0x4a5965,9.375)
      panel(f,x,y,r,head,0.12,darkRight ? 0x4a5965 : 0x76a5aa,9.375)
      panel(f,darkRight ? x : l,y,darkRight ? r : x,y+0.49,0.14,frame)
      panel(f,x-0.045,y,x+0.045,head,0.155,frame)
      sill = head
    }
    panel(f,l,sill,r,top,depth,scarlet)
    last = r
  })
  pier(last,right)
}

function red(f, level, fit, skew) {
  const w = skew ? f.length : fit.redWidth
  const z = 0.23, bottom = level(0), top = level(18)
  const turn = (x,y,h,a,b) => f.face([[x,y,a],[x,y,b],[x,h,b],[x,h,a]],seam)
  const lip = (l,r,y,a,b) => f.face([[l,y,a],[r,y,a],[r,y,b],[l,y,b]],seam)
  turn(0,bottom,top,0,z)
  turn(w,bottom,top,0,z)
  lip(0,w,bottom,0,z)
  if (skew) {
    // On Flatbush the edge steps twice above the sixth register, then
    // falls back at the tenth. Repeat the cropped bays toward the rear.
    const edge = 19.9, inner = 18.9, outer = 23.7, deep = 0.52, middle = 0.37
    const far = [5.05,9.26,13.72], near = [21.85,25.21]
    redBand(f,level,0,6,0,inner,deep,[...far,17.5],'RLRR',[[15.1,15.9]])
    redBand(f,level,0,6,inner,w,z,near,'LL',[[19,20.5],[26.8,27.3]])
    redBand(f,level,6,18,0,edge,deep,[...far,18.25],'RLRR',[[6.6,7.8],[15.1,16.65]])
    redBand(f,level,6,10,edge,outer,middle,[near[0]],'L',[])
    redBand(f,level,6,10,outer,w,z,[25.65],'L',[[23.78,24.32]])
    redBand(f,level,10,18,edge,w,z,near,'LL',[])
    turn(0,bottom,top,z,deep)
    turn(inner,bottom,level(6),z,deep)
    turn(edge,level(6),level(10),middle,deep)
    turn(outer,level(6),level(10),z,middle)
    turn(edge,level(10),top,z,deep)
    lip(0,inner,bottom,z,deep)
    lip(inner,edge,level(6),z,deep)
    lip(edge,outer,level(6),z,middle)
    lip(edge,outer,level(10),z,middle)
    lip(0,edge,top,z,deep)
  } else {
    // The first bay immediately above the ground glazing reverses hand.
    const { bands, redBays } = fit
    redBand(f,level,bands[0],1,0,w,z,redBays[0],'LRR',[[3.45,4.85],[13.45,14.15]])
    redBand(f,level,1,bands[2],0,w,z,redBays[1],'RRR',[[3.2,4.85],[13.45,14.15]])
    redBand(f,level,bands[2],bands[3],0,w,z,redBays[2],'RLR',[[3.2,6.12],[13.3,14.1]])
    redBand(f,level,bands[3],bands[4],0,w,z,redBays[3],'LRL',[[0.1,1.08],[8.53,10.8]])
    redBand(f,level,bands[4],bands[5],0,w,z,redBays[4],'RRR',[[3.22,4.92],[8.6,9.8],[13.31,14.02]])
  }
  f.box(0,top,-0.13,w,top+0.17,z,aluminum)
}

function silver(f, level, l, r, z, bottom, start, end, axes) {
  panel(f,l,bottom,r,level(end),z,aluminum)
  for (let i = 0; i < axes.length; i++) {
    const x = axes[i], line = i ? (axes[i-1]+x)/2 : l
    for (let n = start; n < end; n++) silverPair(f,x,level(n)+0.41,2.66,z+0.055,n%6 < 3)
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
