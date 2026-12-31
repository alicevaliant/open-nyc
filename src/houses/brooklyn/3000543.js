import { rowFrame } from '../../row-frame.js'
import { lancetHalf } from '../../kit/lancet.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'

const granite = 0x666268, block = 0x79747a, joint = 0x918783, slate = 0x535258
const buff = 0xd2b594, reveal = 0x997855, pale = 0xe2d0ad, dark = 0x342e2e
const iron = 0x353134, glass = 0x45475a, tracery = 0xa7a7a7, canopy = 0x902038

// x follows the projecting porch. The nave ridge moves east a little as it
// recedes. Fit the separate back gable and close to the mapped lot edges.
function shell({face}, {ring, fit}, unit) {
  const [a,b] = ring
  const dir = Math.hypot(b[0]-a[0],b[1]-a[1])
  const plan = ring.map(([x,z]) => [
    ((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))*unit/dir,
    ((x-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0]))*unit/dir,
  ])
  const [,,,,r,R,E,F,G,L,l] = plan
  const { ridge, aisle, shoulder, back } = fit
  const point = (x,y,d) => [x+d*0.032,y,-d]
  const wall = ([x,y,z],[X,Y,Z],c=granite) => face([[x,-1.36,z],[X,-1.36,Z],[X,Y,Z],[x,y,z]],c)
  function end(d,left,right) {
    return [[left[0],aisle,-left[1]],point(1.28,10.52,d),point(1.28,shoulder,d),
      point(6,ridge,d),point(10.72,shoulder,d),point(10.72,10.52,d),[right[0],aisle,-right[1]]]
  }
  const near = end(2.34,L,r), far = end(29.22,G,[R[0],29.22])
  // Connect short segments at the two roof breaks separately. A step has
  // no width in plan, so it only needs the vertical return, not a gable.
  for (const i of [0,1,2,3,4,5]) {
    const step = i===1 || i===4
    face([near[i],near[i+1],far[i+1],far[i]],step ? granite : slate,step ? 0 : 5)
    if (!step) {
      wall(near[i],near[i+1],joint)
      wall(far[i],far[i+1])
    }
  }
  for (const i of [0,6]) wall(near[i],far[i])
  // A much lower plane extends on the west side of the rear gable.
  const top = ([x,d]) => [x,4.15,-d]
  const rear = [F,G,[R[0],29.22],R,E].map(top)
  for (let i=1; i<4; i++) face([rear[0],rear[i],rear[i+1]],slate,5)
  for (let i=0; i<5; i++) wall(rear[i],rear[(i+1)%5])
  const cap = d => [point(-0.98,4.16,d),point(5.97,back,d),point(12.71,4.16,d)]
  const A = cap(29.18), B = cap(32.07)
  for (let i=0; i<2; i++) face([A[i],A[i+1],B[i+1],B[i]],slate,5)
  face(B,granite)
  // Fill the slight change of angle where the survey ring turns into the porch.
  face([[L[0],aisle,-L[1]],[l[0],9.75,-l[1]],near[1]],slate,5)
}

function masonry({ face },l,r,b,h,z) {
  // Broad, uneven courses, broken into blocks with staggered joints.
  for (let i=0; b+i*0.29<h-0.05; i++) {
    const y=b+i*0.29, top=Math.min(y+0.269,h)
    const dx=0.79+(i%4)*0.072
    for (let x=l-(i%3)*0.32; x<r-0.04; x+=dx) {
      const left=Math.max(x,l), right=Math.min(x+dx-0.023,r)
      if (right-left<0.04) continue
      face([[left,y,z],[right,y+0.014,z],[right,top,z],[left,top,z]],i%3 ? granite : block,0,
        0.86+0.06*(Math.floor(12*x+i)%4))
    }
  }
}

function ornaments({face,box}) {
  const pt = (x,y,r,i,n,z) => [x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n),z]
  function disk(x,y,r,z,c,k=0,n=12) {
    roundel({face},{x,y,segments:n},({disc}) => disc(r,z,c,k))
  }
  function ring(x,y,r,R,z,t,c,n=16) {
    roundel({face},{x,y,segments:n},({radial}) => radial(r,z,R,t,c))
  }
  function rose(x,y,z) {
    disk(x,y,2.115,z,glass,9.375,48)
    ring(x,y,2.1,2.16,z,z+0.31,reveal,48)
    ring(x,y,2.16,2.35,z+0.31,z+0.34,buff,48)
    ring(x,y,2.35,2.38,z+0.34,z-0.06,reveal,48)
    for (const r of [0.32,0.94,2]) ring(x,y,r,r+0.043,z+0.015,z+0.015,tracery,40)
    // Two interlaced triangles inside a ring of eight three-lobed groups.
    for (let i=0; i<6; i++) {
      const p = (j,r) => pt(x,y,r,j+0.5,6,z+0.035+i*0.003)
      face([p(i,0.94),p(i+2,0.94),p(i+2,0.79),p(i,0.79)],tracery)
    }
    for (let i=0; i<8; i++) {
      const [u,v] = pt(x,y,1.505,i,8,z)
      ring(u,v,0.506,0.552,z+0.019,z+0.019,tracery)
      for (let j=0; j<3; j++) {
        const [a,b] = pt(u,v,0.269,j+i*3/8,3,z)
        ring(a,b,0.171,0.216,z+0.03,z+0.03,tracery,10)
      }
    }
    for (const t of [-1.35,-0.68,0,0.68,1.35]) {
      const w = Math.sqrt(4-t*t)
      box(x-w,y+t-0.021,z+0.056,x+w,y+t+0.021,z+0.08,iron)
    }
    for (const t of [-0.9,0.9]) box(x+t-0.019,y-1.79,z+0.081,x+t+0.019,y+1.79,z+0.102,iron)
  }

  function arch(x,b,h,r,w,z,c,k=0) {
    const s = h-1.65*r
    const edge = (i,R,t) => {
      const q = i/6-1
      return [x+R*q, s+1.65*R*Math.sqrt((1-Math.abs(q))*(3+Math.abs(q))/3),t]
    }
    face([[x-r,b,z],[x+r,b,z],[x+r,s,z],[x-r,s,z]],c,k)
    for (const a of [x-r-w,x+r]) box(a,b,z-0.065,a+w,s,z+0.16,buff)
    for (let i=0; i<12; i++) {
      face([[x,s,z],edge(i,r,z),edge(i+1,r,z)],c,k)
      face([edge(i,r,z),edge(i+1,r,z),edge(i+1,r,z+0.16),edge(i,r,z+0.16)],reveal)
      face([edge(i,r,z+0.16),edge(i+1,r,z+0.16),edge(i+1,r+w,z+0.16),edge(i,r+w,z+0.16)],buff)
      face([edge(i,r+w,z+0.16),edge(i+1,r+w,z+0.16),edge(i+1,r+w,z-0.04),edge(i,r+w,z-0.04)],reveal)
    }
    box(x-r-w,b-0.1,z-0.04,x+r+w,b,z+0.18,pale)
  }
  function lancet(x,b,h,r,z) {
    arch(x,b,h,r,0.148,z,glass,9.375)
    const y = h-0.72
    disk(x,y,r*0.87,z+0.042,tracery)
    for (const a of [0,1,2]) {
      const [u,v] = pt(x,y,0.083,a+0.75,3,z)
      disk(u,v,0.089,z+0.055,glass,9.375,8)
    }
    box(x-0.031,b,z+0.03,x+0.031,y-0.23,z+0.048,iron)
    for (const a of [-1,1]) {
      face([[x+a*r,y,z+0.025],[x,y-0.25,z+0.025],[x,y-0.34,z+0.025],[x+a*r,y-0.1,z+0.025]],tracery)
    }
  }
  function door(x,w,h,z) {
    arch(x,0.16,h,w,0.23,z,dark)
    const lip=h*0.569
    for (const a of [x-w*0.9,x+0.02]) {
      const r=a+0.88*w
      box(a,0.15,z+0.01,r,lip,z+0.06,0x57292a)
      for (const y of [0.3,lip*0.55]) box(a+0.09,y,z+0.06,r-0.09,y+lip*0.36,z+0.08,0x452124)
      box(a+0.16,0.93,z+0.095,a+0.215,1.36,z+0.145,buff)
    }
    // Bowed canopy springs out from the pointed hood.
    const rim = i => {
      const q=i/8-1
      return [x+w*q,lip,z+0.19+0.83*Math.sqrt(1-q*q)]
    }
    const shoulder = i => {
      const [u,,t]=rim(i)
      return [x+0.71*(u-x),(lip+h)/2,z+0.14+0.58*(t-z-0.19)]
    }
    for (let i=0; i<16; i++) {
      const light=0.89+0.17*Math.sin(i/3)
      face([[x,h,z+0.04],shoulder(i),shoulder(i+1)],canopy,0,light)
      face([shoulder(i),rim(i),rim(i+1),shoulder(i+1)],canopy,0,light*0.94)
    }
  }
  return { rose, arch, lancet, door, ring, disk }
}

// The square base gives way to two splayed corners, then opens out
// again under the cap. The diagonal faces carry their own narrow ashlar.
function tower(f,o,x,inward) {
  const { box,face } = f
  const low=5.68, high=11.53, foot=6.66, head=10.72
  box(x-1.16,-1.36,-2.71,x+1.16,low,-0.08,joint)
  box(x-1.16,high,-2.71,x+1.16,12.88,-0.08,joint)
  box(x-1.16,low,-2.71,x+1.16,high,-0.57,granite)
  box(x-0.67,low,-0.57,x+0.67,high,-0.08,joint)
  for (const [b,h,w] of [[0.24,low,1.15],[low,high,0.66],[high,12.77,1.15]]) {
    masonry(f,x-w,x+w,b,h,-0.056)
  }
  for (const side of [-1,1]) {
    const edge=x+side*1.16, seam=x+side*0.67
    const bevel=(u,y,z=-0.08) => [seam+side*u,y,z-u]
    for (const [y,h] of [[low,foot],[high,head]]) {
      const tip=[edge,y,-0.08], a=bevel(0,h), b=bevel(0.49,h)
      face([tip,a,b],buff,0,y===low ? 1.08 : 0.74)
      face([tip,a,bevel(0,y)],buff)
      face([tip,b,bevel(0.49,y)],buff,0,0.83)
    }
    face([bevel(0,foot),bevel(0,head),bevel(0.49,head),bevel(0.49,foot)],buff,0,0.87)
    for (let i=0;i<12;i++) {
      const y=foot+i*0.335, a=i%2 ? 0.16 : 0.09, b=0.49-a
      const tile=u=>bevel(u,y,-0.06), top=u=>bevel(u,y+0.31,-0.06)
      face([tile(a),tile(b),top(b),top(a)],i%3 ? granite : block,0,0.87)
    }
    for (const [b,h,u] of [[0,low,edge],[low,high,seam],[high,12.78,edge]]) {
      box(u-side*0.11-0.11,b,-0.13,u-side*0.11+0.11,h,0.012,buff)
      for (let y=b+0.23;y<h-0.22;y+=0.68) {
        const v=u-side*0.26
        box(v-0.08,y,-0.069,v+0.08,Math.min(y+0.33,h),0.023,buff)
      }
    }
    for (const z of [-0.68,-2.21]) box(edge-0.025,low,z-0.11,edge+0.025,12.86,z+0.11,buff)
  }
  for (const h of [1.09,4.84,12.91]) box(x-1.22,h-0.14,-2.72,x+1.22,h+0.07,0.18,buff)
  o.arch(x,5.04,6.36,0.203,0.159,0.014,glass,9.375)
  o.arch(x+0.13,9.62,10.98,0.203,0.159,0.014,glass,9.375)

  // Turn the State Street arch onto the cheek facing the nave.
  const cheek=x+inward*1.16
  const turn=([u,y,z]) => [cheek+inward*z,y,-1.46-inward*u]
  ornaments({
    face: (pts,...style) => face(pts.map(turn),...style),
    box: (l,b,z,r,h,t,...style) => box(...turn([l,b,z]),...turn([r,h,t]),...style),
  }).arch(0,7.01,8.47,0.2,0.13,0.035,glass,9.375)

  o.disk(x,3.22,0.36,0.035,tracery)
  o.disk(x,3.22,0.15,0.047,glass,9.375)
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4
    o.disk(x+0.146*Math.cos(a),3.22+0.146*Math.sin(a),0.09,0.053,glass,9.375,8)
  }
  o.ring(x,3.22,0.34,0.39,0.041,0.18,reveal)
  o.ring(x,3.22,0.39,0.52,0.18,0.18,buff)
}

// Two lights share a pale, pierced head either side of the entrance.
function porchLight(f,o,x) {
  const spring=3.04, cusp=3.36, back=0.101, front=0.168
  o.arch(x,1.36,4,0.48,0.148,back,glass,9.375)
  f.box(x-0.045,1.36,back,x+0.045,spring,front,tracery)
  for (const side of [-1,1]) {
    for (const u of [x-0.24,x+0.24]) {
      lancetHalf(f,{x:u,spring,side,radius:0.195,rise:cusp-spring,segments:4},({band,spandrel}) => {
        band(0,back,0,front,reveal)
        spandrel(cusp,front,tracery,true)
      })
    }
    lancetHalf(f,{x,spring:cusp,side,radius:0.435,rise:0.56,segments:5},({fan,band}) => {
      fan(front,tracery)
      band(0,back,0,front,reveal)
    })
  }
  f.face([[x-0.045,spring,front],[x+0.045,spring,front],[x+0.045,cusp,front],[x-0.045,cusp,front]],tracery)
  // The middle foil is distinctly taller than wide.
  const edge=i => {
    const a=i*Math.PI/12, r=1+0.17*Math.cos(4*a)
    return [x+0.105*r*Math.cos(a),3.62+0.16*r*Math.sin(a),0.185]
  }
  for (let i=0;i<24;i++) f.face([[x,3.62,0.185],edge(i),edge(i+1)],glass,9.375)
}

function porch(f,o,height) {
  const { box } = f
  box(2.16,-1.36,-2.39,10.23,height,0,joint)
  masonry(f,2.16,10.23,0,height,0.015)
  box(2.12,height-0.45,-0.3,10.32,height+0.07,0.18,buff)
  box(2.12,0.85,-0.25,10.32,1.03,0.08,buff)
  for (const x of [3.41,9.18]) porchLight(f,o,x)
  o.door(6.33,1.41,4.46,0.218)
  tower(f,o,1.21,1)
  tower(f,o,11.43,-1)
}

export function draw(batch,spec) {
  const [a,b] = spec.ring
  const f = rowFrame(batch,a,b,-0.68)
  const { box,face } = f, o = ornaments(f)
  shell(f,spec,f.length/Math.hypot(b[0]-a[0],b[1]-a[1]))
  porch(f,o,spec.fit.porch)
  for (let i=0; i<47; i++) {
    const y=5.32+i*0.29, w=Math.min(4.68,(19.11-y-0.28)/1.61)
    masonry(f,6.07-w,6.07+w,y,y+0.28,-2.31)
  }
  box(1.46,7.43,-2.38,10.63,7.58,-2.28,buff)
  for (const x of [3.32,5.21,7.11,9.08]) o.lancet(x,5.21,8.16,0.313,-2.23)
  o.rose(6.04,11.84,-2.22)
  const crest = (side,h) => [6.07+side*4.77,11.51+h,-2.21]
  for (const side of [-1,1]) {
    const edge=crest(side,0), upper=crest(side,0.23)
    face([edge,[6.07,19.28,-2.21],[6.07,18.67,-2.21],crest(side,-0.61)],granite)
    face([upper,[6.07,19.51,-2.21],[6.07,19.51,-2.56],[upper[0],upper[1],-2.56]],reveal)
    face([[upper[0],upper[1],-2.56],[6.07,19.51,-2.56],[6.07,18.91,-2.56],[upper[0],upper[1]-0.6,-2.56]],granite)
    rakeBands(f,edge.slice(0,2),[6.07,19.28],[[-1.38,-1.15,-2.21,buff],[0,0.23,-2.21,buff]])
    const x=side<0 ? -2.08 : 14.03
    masonry(f,x-1.31,x+1.31,0,7.59,-2.204)
    for (const dx of [-1.31,1.31]) box(x+dx-0.055,0,-2.97,x+dx+0.055,7.89,-2.18,buff)
    o.door(x,0.94,3.71,-2.16)
    const light=side<0 ? x-0.26 : x
    o.arch(light,5.53,7.19,0.77,0.161,-2.16,tracery)
    for (const [dx,y] of [[0,6.34],[-0.32,5.79],[0.32,5.79]]) {
      for (let i=0;i<3;i++) {
        const t=i*Math.PI*2/3
        o.disk(light+dx+Math.sin(t)*0.105,y+0.2+Math.cos(t)*0.105,0.137,-2.12,glass,9.375,8)
      }
    }
  }
}
