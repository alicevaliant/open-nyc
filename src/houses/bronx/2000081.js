import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { lancetHalf } from '../../kit/lancet.js'

const stone = 0xc5b8a8, mortar = 0xdacfc1, ash = 0xb8ada3, brick = 0x9e7461
const green = 0x36756f, mint = 0x568a7f, deep = 0x1e4444, black = 0x272932
const slate = 0x595963, silver = 0x7c7c81, iron = 0x355253

function fill(f, shape, holes, color) {
  const outline = shape.slice()
  const starts = holes.map((points) => {
    const index = outline.length
    outline.push(...points)
    return index
  })
  const tri = earcut(outline.flat(),starts)
  for (let i=0; i<tri.length; i+=3) {
    f.face(tri.slice(i,i+3).map((k) => [...outline[k],0]),color)
  }
}

// A lancet is two circular arcs with the same spring. Intersect their
// profiles to clip the masonry and the glazing to the cut opening.
function arch(x, base, radius, spring, peak, door) {
  const rise = peak-spring
  const R = (radius*radius+rise*rise)/(2*radius)
  const angle = Math.atan2(rise,R-radius)
  const at = (a,side) => [x+side*(R*Math.cos(a)-R+radius),spring+R*Math.sin(a)]
  const curve = Array.from({length:25},(_,i) => at((12-Math.abs(i-12))*angle/12,i<12?-1:1))
  const path = [[x-radius,base],...curve,[x+radius,base]]
  const half = (y) => y<=spring ? radius : radius-R+Math.sqrt(Math.max(0,R*R-(y-spring)**2))
  return { x,base,radius,spring,peak,door,curve,path,half }
}
const arches = [arch(2.02,1.03,0.79,3.64,4.63,true),arch(5.8,1.95,1.2,5.48,7,false),
  arch(9.53,1.03,0.79,3.64,4.63,true)]

// Narrow pointed mouldings, clearest on the sunlit leaf behind the rail.
function doorPanel(f, x, bottom, z) {
  const spring = bottom+0.36, radius = 0.13, width = 0.055
  for (const side of [-1,1]) {
    const jamb = x+side*radius, edge = jamb+side*width
    f.face([[jamb,bottom,z],[jamb,spring,z],[edge,spring,z+0.04],[edge,bottom,z+0.04]],side<0?mint:deep)
    f.face([[edge,bottom,z+0.04],[edge,spring,z+0.04],[edge,spring,z],[edge,bottom,z]],green)
    lancetHalf(f,{x,spring,side,radius,rise:0.16,segments:3},head => {
      head.band(0,z,width,z+0.04,deep)
      head.band(width,z+0.04,width,z,green)
    })
  }
  f.box(x-radius-width,bottom-width,z,x+radius+width,bottom,z+0.04,mint)
}

function opening(f, {x,base,radius:r,spring,peak,door,curve,path,half}) {
  const z = door ? -0.39 : -0.205
  for (let i=0; i<path.length; i++) {
    const a=path[i], b=path[(i+1)%path.length]
    f.face([[...a,0],[...b,0],[...b,z],[...a,z]],door?green:brick,0,0.73)
    // Return the painted casing down both jambs, not across the threshold.
    if (door && i+1<path.length) {
      const inset = ([u,h],d) => [u+(x-u)*0.12,h-Math.max(0,h-spring)*0.1,d]
      f.face([[...a,-0.04],[...b,-0.04],inset(b,-0.1),inset(a,-0.1)],green)
      f.face([inset(a,-0.1),inset(b,-0.1),inset(b,z),inset(a,z)],deep)
    }
  }
  const outer = curve.map(([u,h]) => [x+(u-x)*(r+0.216)/r,h+(h-spring)*0.21/(peak-spring)])
  const mix = (a,b) => a.map((v,i) => 0.92*v+0.08*b[i])
  for (let i=0; i<24; i++) {
    const a=curve[i], b=curve[i+1], c=outer[i+1], d=outer[i]
    f.face([[...a,0.058],[...mix(b,a),0.058],[...mix(c,d),0.058],[...d,0.058]],i%3 ? brick : 0xb98673)
    f.face([[...a,0.058],[...b,0.058],[...b,0],[...a,0]],0x845f57)
  }
  for (let i=0; i<12; i++) {
    const a=curve[i], b=curve[i+1]
    const row=[[...a,z],[2*x-a[0],a[1],z]]
    if (i<11) row.push([2*x-b[0],b[1],z])
    row.push([...b,z])
    f.face(row,door?deep:0x4a5262,door?0:9.375)
  }
  for (const side of [-1,1]) {
    const l = side===1?x+r:x-r-0.21
    for (let h=base;h<spring-0.01;h+=0.095) {
      panel(f,l,h,l+0.21,Math.min(h+0.085,spring),0.044,brick)
    }
  }
  panel(f,x-r,base,x+r,spring,z,door?deep:0x444b5c,door?0:9.375)
  if (door) {
    for (const dx of [-0.35,0.35]) {
      f.box(x+dx-0.329,base,z,x+dx+0.329,3.36,z+0.083,green)
      for (const h of [1.3,2.03,2.75]) doorPanel(f,x+dx,h,z+0.083)
      f.box(x+dx*0.24,2.04,z+0.083,x+dx*0.24+0.044,2.33,z+0.15,0xc99c57)
    }
    f.box(x-r,3.36,z,x+r,3.48,z+0.12,green)
    return
  }
  for (const dx of [-0.444,0.444]) {
    f.box(x+dx-0.04,base,z,x+dx+0.04,6.79,z+0.06,0x32343d)
  }
  // Four broad pale rails. The thinner dark members cross in front of them.
  for (const h of [3,3.98,4.97,5.95]) {
    const w=half(h+0.043)
    f.box(x-w,h-0.042,z,x+w,h+0.042,z+0.084,silver)
  }
  for (const h of [2.63,3.37,4.15,4.75,5.5]) {
    f.box(x-r,h-0.035,z+0.057,x+r,h+0.035,z+0.134,0x34363f)
  }
  f.box(x-1.34,base-0.18,z,x+1.34,base,0.165,ash)
  f.box(x-0.86,1.05,0,x+0.86,base-0.18,0.06,0xd8cfc4)
  f.box(x-0.39,1.24,0.06,x+0.39,1.66,0.091,0x54504a)
}

function masonry(f, top) {
  fill(f, [[0,-0.36],[f.length,-0.36],...top.toReversed()], arches.map(a=>a.path), mortar)
  // Rough stones, not continuous bands: vary the middle joint in pairs of
  // courses. Keep single courses where a door or window curves inwards.
  const tones = [0xc1b4aa,0xd4c7bb,stone,0xcdc0b3,0xbeb4ad,0xc9bdb5,0xd6c9c2]
  let n=0
  function block(l,b,r,t) {
    const color=tones[(n*13+Math.floor(n/5)*3)%tones.length]
    const z=0.014+0.004*(n%3)
    const tilt=(n%5-2)*0.009
    f.face([[l,b,z],[r,b,z],[r,t+tilt,z],[l,t,z]],color)
    n++
  }
  for (let i=0; i<51;) {
    const pair = i<18 || (i>=25 && i<28) || (i>=39 && i<48)
    const y=i*0.185, h=y+(pair?0.349:0.164)
    let left=Math.max(0,(h-7.45)/0.3479)
    const right=Math.min(f.length,(11.46-h)/0.3456)
    function blocks(end) {
      let k=0
      while (left<end-0.035) {
        const r=Math.min(end,left+0.27+((i*7+k*17)%11)*0.04)
        if (pair && (i+3*k)%5) {
          const mid=y+0.16+((3*i+2*k)%7-3)*0.017
          block(left,y,r-0.015,mid)
          block(left,mid+0.025,r-0.015,h)
        } else block(left,y,r-0.015,h)
        left=r
        k++
      }
    }
    for (const a of arches) {
      if (h<a.base || y>=a.peak) continue
      const w=a.half(y)+0.013
      blocks(a.x-w)
      left=Math.max(left,a.x+w)
    }
    blocks(right)
    i+=pair?2:1
  }
  for (const a of arches) opening(f,a)
}

function roofs(f, fit) {
  const { face, box } = f
  const height = ([a,b,c],x,d) => a*x+b*d+c
  const down = ([x,,z]) => [x,-0.36,z]
  const wall = (a,b) => face([a,b,down(b),down(a)],stone,0,0.86)
  function span(a,b) {
    for (let i=0; i<2; i++) face([a[i],b[i],b[i+1],a[i+1]],slate,5,i?0.9:1.04)
    for (const i of [0,2]) wall(a[i],b[i])
  }
  function end(a) {
    wall(a[0],a[1])
    wall(a[1],a[2])
  }
  const [l,r] = fit.nave
  function gable(d,left,right) {
    const ridge=((r[1]-l[1])*d+r[2]-l[2])/(l[0]-r[0])
    return [left,ridge,right].map((x,i)=>[x,height(i===2?r:l,x,d),-d])
  }
  const front=gable(0,0,f.length), mid=gable(15.1,-0.1,12.34), back=gable(32.38,0.54,12.36)
  span(front,mid)
  span(mid,back)
  end(back)
  masonry(f,front.map(([x,y])=>[x,y]))
  for (const i of [0,1]) {
    const a=front[i], b=front[i+1]
    for (const [lo,hi,z,color] of [[-0.27,-0.09,0.16,deep],[-0.09,0,0.25,green],[0,0.065,0.28,slate]]) {
      const p=([x,y],dy,t)=>[x,y+dy,t]
      face([p(a,lo,z),p(a,hi,z),p(b,hi,z),p(b,lo,z)],color)
      face([p(a,hi,z),p(b,hi,z),p(b,hi,0),p(a,hi,0)],color)
      face([p(a,lo,z),p(b,lo,z),p(b,lo,0),p(a,lo,0)],deep)
    }
  }
  box(0.68,7.54,-3.05,1.13,8.92,-2.55,brick)
  box(0.65,8.86,-3.08,1.16,9.04,-2.52,0x996553)
  // Intersecting ranges on the rear of this single city footprint.
  const transverse = (x,d,D,y,peak,Y,ridge) => [[x,y,-d],[x,peak,-ridge],[x,Y,-D]]
  const cross = transverse(-2.94,15.2,28.42,8.88,9.26,7.43,17.62)
  span(cross,transverse(3.84,15.2,28.42,8.88,9.26,7.43,17.62))
  end(cross)
  const side = transverse(16.13,15.1,35.55,8.65,9.96,6.7,27.85)
  const join = transverse(8,15.1,32.3,8.6,9.71,7.43,27.85)
  span(join,side)
  end(join)
  end(side)
  const center = transverse(29.42,21.88,35.55,7.08,10.24,6.1,28.78)
  const rear = transverse(15.6,23.64,35.52,7.78,9.97,6.78,28.64)
  span(rear,center)
  end(rear)
  box(20.46,-0.36,-23.5,28.24,7.85,-22.2,stone)
  const [a,b] = fit.wing
  const wing = (x,d,D) => {
    const ridge=((b[0]-a[0])*x+b[2]-a[2])/(a[1]-b[1])
    return [d,ridge,D].map((t,i)=>[x,height(i===2?b:a,x,t),-t])
  }
  const corner=wing(46.15,20.46,32.48), tip=wing(54.23,18.65,31.42)
  const measured = wing(31,22.5,34.32)
  span(center,measured)
  span(measured,corner)
  span(corner,tip)
  end(tip)
  box(46.06,-0.36,-21.27,53.46,6.93,-19.52,stone)
}

function belfry({ box, face }) {
  const x = 5.85, z = -1.88
  const tier = (r,y,t,color) => box(x-r,y,z-r,x+r,t,z+r,color)
  const stages = [[8.58,9.6,1.59,green],[9.6,9.75,1.65,mint],[9.75,9.89,1.72,slate],
    [9.89,12.61,1.36,green],[11.99,12.1,1.44,deep],[12.1,12.65,1.52,green],
    [12.65,12.91,1.61,deep],[12.91,13.01,1.69,slate]]
  trimBands({box},x,x,stages.map(([y,h,r,color])=>[y,h,r,z-r,z+r,color]))
  // Turn the square stage profile on each side of its axis.
  for (let i=0; i<4; i++) {
    const c=Math.cos(i*Math.PI/2), s=Math.sin(i*Math.PI/2)
    const leg = (u,y,d)=>[x+u*c-d*s,y,z+u*s+d*c]
    const stage = {box: (l,b,back,r,t,d,color) => box(...leg(l,b,back),...leg(r,t,d),color)}
    bars(stage,{x:-1.14,count:2,pitch:2.28},[
      [0.105,9.89,11.99,1.36,1.47,mint],
      [0.14,11.85,11.95,1.36,1.53,deep],
    ])
    bars(stage,{x:-0.55,count:2,pitch:1.1},[[0.066,10.23,11.77,1.36,1.44,mint]])
    for (const y of [10.23,11.7]) stage.box(-0.62,y,1.36,0.62,y+0.08,1.48,deep)
    stage.box(-0.48,10.32,1.36,0.48,11.69,1.38,black)
    for (let k=0; k<13; k++) {
      const y = 10.33+k*0.105
      face([leg(-0.47,y,1.51),leg(0.47,y,1.51),leg(0.47,y+0.069,1.4),leg(-0.47,y+0.069,1.4)],mint)
    }
  }
  const corner = (i,y,r) => {
    const angle = (i-0.5)*Math.PI/4
    return [x+r*Math.sin(angle),y,z+r*Math.cos(angle)]
  }
  function drum(a,b,r,R,color,kind=0) {
    for (let i=0; i<8; i++) {
      face([corner(i,a,r),corner(i+1,a,r),corner(i+1,b,R),corner(i,b,R)],color,kind,
        [1.02,0.88,0.8,0.72,0.79,0.86,0.9,0.96][i])
    }
  }
  drum(13.01,13.14,1.44,1.37,mint)
  drum(13.14,15.03,1.37,1.37,green)
  for (let i=0; i<8; i++) {
    const facet = (u,y,r) => {
      const a=corner(i,y,r),b=corner(i+1,y,r)
      return a.map((v,k)=>v+(b[k]-v)*u)
    }
    function strip(l,y,r,h,R,color) {
      face([facet(l,y,R),facet(r,y,R),facet(r,h,R),facet(l,h,R)],color)
    }
    strip(0,13.17,0.083,15.02,1.39,deep)
    strip(0.9,13.17,1,15.02,1.39,mint)
    strip(0,14.82,1,15,1.4,mint)
    if (i%2) {
      strip(0.16,13.26,0.83,14.55,1.39,deep)
      for (let j=0; j<11; j++) strip(0.16,13.29+j*0.11,0.83,13.36+j*0.11,1.415,mint)
    }
  }
  drum(15.03,15.32,1.37,1.54,deep)
  drum(15.32,15.56,1.54,1.57,slate)
  drum(15.56,16.09,1.57,0.8,slate,5)
  for (let i=0; i<11; i++) {
    const y=16.09+i*0.389, r=0.805-i*0.061
    drum(y,y+0.389,r,r-0.061,i%2?0x84828a:0x928f92,5)
    drum(y,y+0.032,r+0.018,r+0.01,slate,5)
  }
  drum(20.36,20.53,0.16,0.33,slate)
  drum(20.53,20.75,0.33,0.31,deep)
  drum(20.75,20.93,0.31,0.085,slate)
  tier(0.075,20.85,22.25,0xeee1c9)
  box(x-0.51,21.68,z-0.076,x+0.51,21.82,z+0.076,0xeee1c9)
}

function stair({ box, face }) {
  box(0.72,-0.3,-0.06,10.84,1.04,1.26,ash)
  for (let i=0; i<7; i++) {
    const h=1.04*(7-i)/7, z=1.26+0.295*i
    box(2.88,-0.26,z,10.84,h,z+0.295,0x9e958b)
    box(2.88,h-0.047,z,10.84,h,z+0.322,stone)
  }
  for (const x of [2.92,10.81]) {
    for (const i of [0,3,6]) {
      const z=1.33+0.295*i, h=1.04*(7-i)/7
      box(x-0.023,h-0.04,z,x+0.023,h+0.92,z+0.047,iron)
    }
    for (const dy of [0.51,0.92]) {
      for (const d of [-0.023,0.023]) {
        face([[x+d,1.04+dy,1.33],[x+d,dy,3.395],[x+d,dy+0.049,3.395],[x+d,1.089+dy,1.33]],green)
      }
      face([[x-0.023,1.089+dy,1.33],[x+0.023,1.089+dy,1.33],
        [x+0.023,dy+0.049,3.395],[x-0.023,dy+0.049,3.395]],mint)
    }
  }
  for (const x of [0.74,1.84,2.92]) box(x-0.028,1.04,1.21,x+0.028,1.99,1.27,iron)
  for (const y of [1.36,1.67,1.95]) box(0.71,y,1.205,2.95,y+0.048,1.28,green)
}

export function draw(batch,spec) {
  // The church forecourt is terrain (-2), not the avenue's raised curb.
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-2)
  roofs(f,spec.fit)
  stair(f)
  belfry(f)
}
