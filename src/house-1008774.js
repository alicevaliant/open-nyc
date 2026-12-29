import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0xb95647, dark = 0x753f34, arch = 0xd18766
const stone = 0xaa9082, shade = 0x725c54, pale = 0xd6bcaa, slate = 0x655f60
const glass = 0x28424b, metal = 0x34373a

// Stepped back and side roofs. Depth runs away from Lafayette.
function mass({ face, box }, ring) {
  const [[a,b],[c,d]] = ring
  const unit = TILE / 4096 / Math.hypot(c-a,d-b)
  const p = ring.map(([x,z]) => [((x-a)*(c-a)+(z-b)*(d-b))*unit, ((x-a)*(d-b)-(z-b)*(c-a))*unit])
  const strip = (outline,h) => {
    const t = outline.map(([x,z]) => [x,h,-z])
    const ids = earcut(outline.flat())
    for (let i=0; i<ids.length; i+=3) face(ids.slice(i,i+3).map(j=>t[j]),slate,5)
    t.forEach(([x,y,z],i) => {
      const [X,Y,Z] = t[(i+1)%t.length]
      face([[x,-0.64,z],[X,-0.64,Z],[X,Y,Z],[x,y,z]],brick,0,0.78)
    })
  }
  const left = [7.7,30.9], right = [17.05,30.9], end = [59.54,30.9], joint = [33.7,30.9]
  strip([[0,0.48],[p[1][0],0.48],p[2],end,joint,right,left,...p.slice(14)],20.83)
  strip([left,right,p[12],p[13]],6.9)
  strip([joint,end,p[8],p[9]],8.32)
  strip([p[4],p[5],p[6],p[7],p[8],[59.54,20.89]],6.72)
  strip([p[2],p[3],p[4],[59.54,20.89]],16.65)
  // Higher strips behind the cornices and the clusters near the rear break.
  for (const [x,d,r,b,h] of [
    [3,4,16.5,27,22.1],[8,6.5,12.8,23,24.83],[27,6.2,32.4,25.5,24.56],
    [44,4,55,29,21.9],[47.4,6.1,54,23.8,24.9],[18,25,21,28.4,27.26],
    [36,24.7,40,34.7,26.22],[-4,11,4,17.9,21.9],
  ]) box(x,b>31?8:20.6,-b,r,h,-d,slate,5)
}

function rect(f,l,y,r,h,z,c,kind=0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],c,kind)
}

function disk(f,x,y,r,z,c,n=8) {
  const edge = a => [x+r*Math.cos(a*2*Math.PI/n), y+r*Math.sin(a*2*Math.PI/n), z]
  for (let i=1; i<n-1; i++) f.face([edge(0),edge(i),edge(i+1)],c)
}

// Round heads return into the wall. The middle light of each pair shares a shaft.
function bay(f,x,z,l,r,level,outer,door) {
  const {face}=f
  const base=level===0
  const [y0,sill,spring,R,y1] = [
    [-0.64,door?0:1.84,4.19,outer?1.29:1.17,6.39],
    [8,8.19,10.91,outer?1.39:1.17,13.77],
    [13.77,13.94,16,outer?1.07:0.85,17.86],
    [19.92,20.04,21.32,outer?1.04:0.78,22.92],
  ][level]
  const c=base?stone:brick, inset=z-0.37, radius=R-0.15
  for (const sign of [-1,1]) {
    const a=x+sign*R, b=sign===-1?l:r
    rect(f,a,y0,b,y1,z,c)
    face([[a,sill,z],[a,spring,z],[a,spring,inset],[a,sill,inset]],shade)
    rect(f,a,sill,a-sign*0.13,spring,inset+0.03,base?shade:stone)
    rect(f,a-sign*0.12,spring-0.11,a+sign*0.09,spring+0.07,z+0.064,pale)
    if(base && Math.abs(a-b)>0.08) {
      for (let j=0;j<9;j++) {
        const h=1+j*0.59
        rect(f,a,h,b,h+0.075,z+0.02,shade)
        rect(f,a,h+0.075,b,h+0.104,z+0.023,pale)
      }
    }
  }
  rect(f,x-R,y0,x+R,sill,z,c)
  rect(f,x-R,sill,x+R,spring+R,inset,door?metal:glass,9.25)
  const point=(i,rad,depth) => [x+Math.cos(i*Math.PI/8)*rad,spring+Math.sin(i*Math.PI/8)*rad,depth]
  for (let j=0;j<8;j++) {
    const a=point(j,R,z), b=point(j+1,R,z)
    face([a,b,[b[0],y1,z],[a[0],y1,z]],c)
    face([a,b,point(j+1,R,inset),point(j,R,inset)],shade)
    face([point(j,R,z+0.036),point(j+1,R,z+0.036),point(j+1,R+0.084,z+0.04),point(j,R+0.084,z+0.04)],outer?pale:dark)
    face([point(j,radius,inset+0.033),point(j+1,radius,inset+0.033),point(j+1,R,inset+0.04),point(j,R,inset+0.04)],base?shade:stone)
  }
  const post=level && !outer ? stone : base?metal:arch
  rect(f,x-0.075,sill,x+0.075,spring,inset+0.108,post)
  for (const dir of [-1,1]) {
    const half=radius/2
    const p=(i,r)=>[x+dir*half+r*Math.cos(i*Math.PI/5),spring+r*Math.sin(i*Math.PI/5),inset+0.12]
    for(let j=0;j<5;j++) face([p(j,half),p(j+1,half),p(j+1,half-0.08),p(j,half-0.08)],post)
  }
  if (level===1) {
    disk(f,x,spring+radius*0.68,0.16,inset+0.13,pale)
    disk(f,x,spring+radius*0.68,0.104,inset+0.141,dark)
  }
  if (base || outer) {
    for (let j=0;j<8;j++) {
      const p=(i,r)=>point(i,r,inset+0.15)
      face([p(j,R),p(j+1,R),p(j+1,R-0.075),p(j,R-0.075)],base?stone:shade)
    }
  }
  if(base && !door) {
    for(const side of [-1,1]) {
      const t=x+side*0.47
      disk(f,t,1.33,0.23,z+0.026,shade)
      disk(f,t,1.33,0.16,z+0.035,stone)
    }
  }
  if (level<=1) rect(f,x-radius,2.95+level*6.3,x+radius,3.01+level*6.3,inset+0.08,metal)
  if (!door) {
    face([[x-R,sill,inset],[x+R,sill,inset],[x+R,sill,z+0.1],[x-R,sill,z+0.1]],pale)
    rect(f,x-R,sill-0.1,x+R,sill,z+0.1,shade)
  } else {
    rect(f,x-R,2.48,x+R,2.62,inset+0.17,stone)
    face([[x-R,0,inset],[x+R,0,inset],[x+R,0,z+0.05],[x-R,0,z+0.05]],shade)
  }
}

function crown(f,l,r,y,z,urns=true) {
  const { box,face } = f
  box(l,y,-0.54,r,y+0.39,z+0.18,shade)
  box(l,y+0.39,-0.53,r,y+1.04,z+0.13,dark)
  box(l,y+1.04,-0.52,r,y+1.3,z+0.59,pale)
  box(l,y+1.3,-0.55,r,y+2.14,z+0.09,stone)
  box(l,y+2.14,-0.56,r,y+2.28,z+0.23,pale)
  for(let i=0;i<31;i++) {
    const x=l+(i+0.5)*(r-l)/31
    disk(f,x,y+1.75,0.177,z+0.115,dark)
    box(x-0.09,y+0.43,z+0.1,x+0.09,y+1.04,z+0.46,stone)
  }
  // Small urn silhouettes on raised plinths along the crest.
  if(!urns) return
  for(const x of [l+0.65,l+5.4,r-5.4,r-0.65]) {
    box(x-0.29,y+2.28,z-0.35,x+0.29,y+2.49,z+0.16,pale)
    for(let i=0;i<6;i++) {
      const pt=j=>[x+0.37*Math.cos(j*Math.PI/3),y+2.85,z-0.08+0.37*Math.sin(j*Math.PI/3)]
      for(const h of [2.36,3.38]) face([pt(i),pt(i+1),[x,y+h,z-0.08]],h<2.5?shade:stone)
    }
  }
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  const {face,box}=f, width=f.length/3
  mass(f,spec.ring)
  for(let i=0;i<3;i++) {
    const l=i*width, r=l+width, mid=(l+r)/2, center=i===1, z=center?0.22:0
    const edge=[l,mid-4.7,mid-1.21,mid+1.21,mid+4.7,r]
    for (let j=0;j<5;j++) {
      const x=mid+[-7.05,-2.42,0,2.42,7.05][j]
      const outer=j===0||j===4
      for(let level=0;level<(center?4:3);level++) {
        const d=level===3?0:z
        bay(f,x,d,edge[j],edge[j+1],level,outer,level===0&&center&&!outer)
      }
      if(!outer) {
        if(j===2) rect(f,x-0.78,12.52,x+0.78,13.39,z+0.034,stone)
        disk(f,x,12.94,0.325,z+0.055,shade)
        disk(f,x,12.94,0.18,z+0.071,dark)
      }
    }
    for(const x of [l,r]) face([[x,-0.64,-0.51],[x,-0.64,z],[x,18,z],[x,18,-0.51]],brick)
    for(const [a,b] of center?[[l,edge[1]],[edge[4],r]]:[[l,r]]) {
      box(a,0,-0.12,b,0.91,z+0.18,stone)
      box(a,0.71,-0.13,b,0.78,z+0.24,pale)
    }
    box(l,6.39,-0.52,r,8,z+0.081,stone)
    box(l,6.39,-0.57,r,6.61,z+0.16,shade)
    box(l,6.61,-0.58,r,6.81,z+0.4,pale)
    box(l,7.67,-0.59,r,7.86,z+0.23,pale)
    crown(f,l,r,17.86,z,!center)
    if(center) {
      box(l,20,-4.96,r,23.13,-0.46,brick)
      for(const x of [l,r]) face([[x,20,-0.46],[x,20,0],[x,23,0],[x,23,-0.46]],brick)
      crown(f,l,r,22.92,0)
    }
  }
}
