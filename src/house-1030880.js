import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]], color, kind)
}

// Extrude one measured section between the street and the next roof break.
function gable({ face }, l, x, r, eave, top, front, back, floor) {
  for (const z of [front, back]) {
    face([[l,floor,z],[r,floor,z],[r,eave,z],[l,eave,z]], brick)
    face([[l,eave,z],[r,eave,z],[x,top,z]], brick)
  }
  for (const u of [l,r]) {
    face([[u,floor,front],[u,eave,front],[u,eave,back],[u,floor,back]], brick, 0, 0.8)
    face([[u,eave,front],[x,top,front],[x,top,back],[u,eave,back]], slate, 5, u < x ? 0.85 : 1)
  }
}

function roofs(batch, ring, f) {
  const { box, face } = f
  // The mapped rear notch and the facets at West End survive below the roof sections.
  const plan = ring.map(([x,z]) => [x * TILE / 4096,z * TILE / 4096])
  const roof = plan.map(([x,z]) => batch.vertex(x, grade + 3.74, z, slate, 1, 5))
  batch.indices.push(...earcut(plan.flat()).map(i => roof[i]))
  for (let i=0;i<ring.length;i++) {
    const wall = rowFrame(batch, ring[i], ring[(i+1)%ring.length], grade)
    panel(wall, 0, -0.6, wall.length, i >= 11 ? 9.15 : 3.74, 0, brick)
  }
  gable(f, 2.88, 10.04, 17.1, 7.93, 18.68, 0, -29.4, 3.74)
  box(0,3.74,-3.52,2.91,9.15,0,brick)
  box(0.75,3.74,-12.86,2.89,7.42,-3.5,brick)
  box(-0.79,3.74,-30.82,2.88,7.79,-12.83,brick)
  box(2.83,3.74,-30.81,17.15,8.08,-29.39,brick)
  // West-east crossing over the low aisles.
  for (const u of [-17.96,-25.68]) {
    face([[-0.84,8,u],[20.9,8,u],[20.9,13.5,-21.5],[-0.84,13.5,-21.5]],slate,5)
    face([[-0.84,3.74,u],[20.9,3.74,u],[20.9,8,u],[-0.84,8,u]],brick)
  }
  for (const x of [-0.84,20.9]) {
    face([[x,8,-17.96],[x,8,-25.68],[x,13.5,-21.5]],brick)
    face([[x,3.74,-17.96],[x,3.74,-25.68],[x,8,-25.68],[x,8,-17.96]],brick)
  }
  box(17.06,3.74,-30.8,20.84,8.54,-25.68,brick)
  box(18.23,8.49,-29.75,20.3,13.68,-27.45,brick)
  box(17.1,3.74,-18,19.82,8.07,-1.92,brick)
  box(18.85,7.94,-18.2,20.22,18.99,-15.49,brick)
  gable(f, 18.86,22.97,27.45,9.05,13.41,-1.96,-19.26,3.74)
  gable(f, 27.44,33.02,38.67,7.86,14.88,-1.97,-19.08,3.74)
  box(20.96,3.74,-27.42,39.27,4.86,-23.88,slate,5)
  box(38.66,3.74,-13.4,40.11,8.08,-1.99,brick)
  box(40.1,3.74,-11.85,43.48,14.24,-3.71,brick)
  box(43.46,3.74,-9.4,52,15.38,-0.01,brick)
  gable(f,43.38,47.98,52.02,11.74,17.49,-9.34,-27.79,3.74)
}

const brick = 0xc09270, slate = 0x874938, trim = 0xf2d8aa, buff = 0xd7b589
const stone = 0xba936b, shade = 0x735043, dark = 0x342d28, glass = 0x40505a
const wood = 0x884441, metal = 0x494341, sash = 0xb37965

function arc({ face }, x, y, inner, outer, z, color, full = false, pattern = false) {
  const pt = (i,r) => [x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24),z]
  for (let i=0;i<(full ? 48 : 24);i++) {
    const end = pattern ? i+0.94 : i+1
    if (inner) face([pt(i,inner),pt(i,outer),pt(end,outer),pt(end,inner)],color)
    else face([[x,y,z],pt(i,outer),pt(end,outer)],color, color === glass ? 9.375 : 0)
  }
}

function finial({ box, face }, x,y,z,h) {
  box(x-0.15,y,z-0.14,x+0.15,y+0.21,z+0.14,buff)
  const p = i => [x+0.14*Math.cos(i*Math.PI/2),y+0.21,z+0.14*Math.sin(i*Math.PI/2)]
  for (let i=0;i<4;i++) face([p(i),p(i+1),[x,y+h,z]],trim,0,i%2?0.88:1)
}

function parapet(f) {
  const { box } = f
  for (const dir of [-1,1]) {
    for (let i=0;i<9;i++) {
      const edge = 10.04+dir*(6.903-i*0.767), top=10.86+i*1.092
      const a=Math.min(edge,edge-dir*0.767), b=Math.max(edge,edge-dir*0.767)
      box(a,8,-0.5,b,top,0.044,brick)
      for (let k=1;k<=3;k++) {
        const p = edge-dir*(k%2?0.47:0.33), y=top-k*0.34
        panel(f,Math.min(edge,p),y,Math.max(edge,p),y+0.17,0.064,trim)
      }
      box(a-0.05,top-0.11,-0.55,b+0.05,top,0.13,shade)
      box(a-0.08,top,-0.6,b+0.08,top+0.08,0.195,buff)
      if (i===0 || i===4 || i===8) finial(f,edge-dir*0.13,top+0.08,-0.12,i===8 ? 0.62:1.27)
    }
  }
  arc(f,10.04,19.6,0,0.66,0.218,shade)
  arc(f,10.04,19.6,0.56,0.71,0.24,trim)
  finial(f,10.04,20.2,0.22,0.84)
  for (const [h,w] of [[15.36,1.06],[18.18,0.76]]) {
    box(10.04-w,h,-0.05,10.04+w,h+1.16,0.1,buff)
    for (const y of [h,h+1.1]) box(9.95-w,y,0.08,10.13+w,y+0.11,0.24,stone)
    arc(f,10.04,h+0.61,0,0.44,0.13,shade,true)
    arc(f,10.04,h+0.61,0.25,0.38,0.15,buff,true,true)
    arc(f,10.04,h+0.61,0,0.15,0.17,trim,true)
  }
}

function oculus(f) {
  const x=10.17, y=12.48
  arc(f,x,y,0,2.85,0.093,shade,true)
  arc(f,x,y,0,2.36,0.105,glass,true)
  arc(f,x,y,2.22,2.33,0.127,sash,true)
  arc(f,x,y,2.44,2.88,0.24,trim,true,true)
  for (const u of [-1.63,-0.61,0.61,1.63]) {
    const span=Math.sqrt(2.29**2-u*u)
    panel(f,x+u-0.068,y-span,x+u+0.068,y+span,0.147,sash)
    panel(f,x-span,y+u-0.064,x+span,y+u+0.064,0.16,sash)
    panel(f,x+u-0.055,y-span,x+u-0.027,y+span,0.168,buff)
  }
}

function door(f, x, r, z, major) {
  const { box }=f
  panel(f,x-r,1,x+r,4.29,z,dark)
  for (const d of [-1,1]) {
    const u=x+d*r*0.48
    panel(f,u-r*0.46,1,u+r*0.46,4.19,z+0.04,wood)
    const n=major?1:5
    for (let i=0;i<n;i++) {
      const y=major?1.68:1.15+i*0.55, h=major?2.24:0.39
      panel(f,u-r*0.34,y,u+r*0.34,y+h,z+0.062,major?glass:shade,major?9.375:0)
      if (!major) panel(f,u-r*0.31,y+0.05,u+r*0.3,y+h-0.04,z+0.08,wood)
    }
    box(x+d*0.1-0.026,2.14,z,x+d*0.1+0.026,2.53,z+0.17,buff)
  }
}

function entrance(f) {
  const { box,face }=f, x=10.28, y=4.56, r=1.44
  for (let i=0;i<6;i++) box(3.96,-0.21,0,16.3,(i+1)/6,2.31-i*0.276,stone)
  for (const u of [4.24,7.82,12.26,15.94]) {
    for (const z of [1.01,2.21]) {
      const base= z>2?0.14:1
      box(u-0.027,base,z,u+0.027,base+0.93,z+0.055,dark)
    }
    for (const a of [-0.038,0.038]) face([[u+a,1.92,1],[u+a,1.06,2.26],[u+a,1,2.26],[u+a,1.86,1]],dark)
    face([[u-0.038,1.92,1],[u-0.038,1.06,2.26],[u+0.038,1.06,2.26],[u+0.038,1.92,1]],metal)
  }
  for (const u of [6.03,14.76]) {
    for (const d of [-1,1]) {
      const p=u+d*1.17
      for (let k=0;k<7;k++) {
        const w=k%2?0.17:0.27
        panel(f,p-w,1.01+k*0.47,p+w,1.46+k*0.47,0.08,buff)
      }
    }
    door(f,u,1.08,0.09,false)
    box(u-1.29,4.22,0,u+1.29,4.38,0.3,shade)
    box(u-1.35,4.38,0,u+1.35,4.49,0.39,trim)
    for (let i=-3;i<=3;i++) {
      const p=u+i*0.3, v=4.61+0.38/(1+i*i)
      arc(f,p,v,0,0.17,0.085,shade,true)
      arc(f,p,v,0.062,0.149,0.112,buff,true)
    }
  }
  door(f,x,r,0.055,true)
  arc(f,x,y,0,r,0.085,glass)
  for (let i=-9;i<=9;i++) {
    const p=i*0.145
    panel(f,x+p-0.014,y,x+p+0.014,y+Math.sqrt(r*r-p*p),0.11,stone)
  }
  box(x-r,4.14,0,x+r,y,0.21,wood)
  for (const dir of [-1,1]) {
    const a=x+dir*r, b=x+dir*2.55
    box(Math.min(a,b),1,0,Math.max(a,b),y,0.71,buff)
    for (let j=0;j<8;j++) {
      panel(f,Math.min(a,b),1.28+j*0.408,Math.max(a,b),1.314+j*0.408,0.722,stone)
    }
    const u=x+dir*1.92
    box(u-0.135,3.13,0.69,u+0.135,4.03,1,dark)
    panel(f,u-0.093,3.3,u+0.093,3.91,1.01,0xffd48b,9.25)
  }
  for (let i=0;i<24;i++) {
    const point=(i,z)=>[x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24),z]
    face([point(i,0.079),point(i+1,0.079),point(i+1,0.71),point(i,0.71)],shade)
    const upper=i=>[point(i,0)[0],8.58,0.71]
    face([point(i,0.71),point(i+1,0.71),upper(i+1),upper(i)],buff)
  }
  for (const u of [x-2.55,x+r]) box(u,y,0,u+1.11,8.58,0.71,buff)
  arc(f,x,y,r,r+0.68,0.746,stone,false,true)
  for (let i=0;i<5;i++) {
    const u=x+(i-2)*1.17
    box(u-0.18,7.88,0.7,u+0.18,8.31,0.884,stone)
    box(u-0.22,8.2,0.73,u+0.22,8.38,1.01,shade)
  }
  box(x-2.81,8.39,0,x+2.81,8.57,1.12,shade)
  box(x-2.89,8.57,0,x+2.89,8.7,1.18,trim)
}

function lantern(f) {
  const { box,face } = f
  const center = 10.04, depth = -12.98
  const point = (i,y,r) => [center+r*Math.cos(i*Math.PI/4),y,depth+r*Math.sin(i*Math.PI/4)]
  for (const [low,r,high,t,color] of [[16,1.64,19.83,1.64,brick],[19.83,1.82,21.17,1.18,metal],[21.17,1.18,22.76,1.18,dark],[22.76,1.3,23.61,0.51,metal],[23.61,0.55,25.49,0.05,metal]]) {
    for (let i=0;i<8;i++) face([point(i,low,r),point(i+1,low,r),point(i+1,high,t),point(i,high,t)],color,0,0.72+0.04*i)
  }
  for (let i=0;i<8;i++) {
    const [x,y,z]=point(i,21.12,1.2)
    box(x-0.075,y,z-0.075,x+0.075,22.95,z+0.075,buff)
  }
  finial(f,center,25.39,depth,0.47)
}

function corner(batch,ring,f) {
  const { box,face }=f
  const corners=[[0,0],[2.92,0],[2.92,-3.46],[0.7,-3.47],[0.07,-3.65],[-0.9,-2.6],[-1.05,-0.98]]
  corners.forEach(([x,z],i)=>{
    const [a,b]=corners[(i+1)%corners.length]
    face([[x,9.15,z],[a,9.15,b],[0.77,11.97,-1.8]],slate,5,0.79+i*0.027)
  })
  finial(f,0.77,11.86,-1.8,0.67)
  for (let i=11;i<14;i++) {
    const g=rowFrame(batch,ring[i],ring[(i+1)%ring.length],grade)
    for (const y of [4.7,7.51,8.97]) g.box(0,y,0,g.length,y+0.13,0.091,buff)
    for (const y of [7.82,8.31]) for (const x of [0.32,0.68]) {
      const u=g.length*x
      panel(g,u-0.19,y,u+0.19,y+0.39,0.043,dark)
    }
  }
  box(0,8.98,0,3.08,9.18,0.16,buff)
  for (const y of [7.82,8.31]) for (const x of [0.43,1.04]) panel(f,x-0.21,y,x+0.21,y+0.39,0.043,dark)
}

function window(f,x,y,w,h,z=0) {
  const l=x-w/2,r=x+w/2
  panel(f,l,y,r,y+h,z+0.061,dark)
  for (let j=0;j<2;j++) {
    const a=l+0.061+j*w/2
    panel(f,a,y+0.06,a+w/2-0.12,y+h-0.07,z+0.1,glass,9.375)
  }
  for (const u of [l,x,r]) panel(f,u-0.045,y,u+0.045,y+h,z+0.12,wood)
  panel(f,l,y+h*0.67,r,y+h*0.67+0.11,z+0.13,sash)
  f.box(l-0.13,y-0.12,z,r+0.13,y,z+0.19,buff)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], grade)
  roofs(batch, spec.ring, f)
  corner(batch,spec.ring,f)
  lantern(f)
  parapet(f)
  for (const y of [4.74,5.19,7.33,8.68,11.91,13.13]) {
    panel(f,y<9?0:4.74,y,y<9?17.1:15.32,y+0.168,0.069,buff)
  }
  oculus(f)
  entrance(f)
  window(f,1.53,2.36,1.28,1.93)
  for (const x of [3.1,16.97]) for (let k=0;k<22;k++) {
    const width=k%2?0.16:0.33
    panel(f,x-width,0.41+k*0.44,x+width,0.59+k*0.44,0.083,buff)
  }
  // Only the near bay of the connecting elevation can be read clearly.
  f.box(17,3.74,-1.96,40.12,4.35,-0.17,brick)
  f.box(17.1,3.75,-2.6,20.92,10.24,-0.12,brick)
  for (const x of [18.24,19.95]) {
    for (const [y,h] of [[2.59,1.61],[5.04,1.55],[7.56,2.17]]) window(f,x,y,1.22,h,-0.12)
  }
  for (const y of [4.59,7.24,10.06]) f.box(17.09,y,-0.18,21.04,y+0.17,0.17,buff)
  f.box(40,3.74,-3.75,44,20,-0.04,brick)
  gable(f,40,42.14,44,20,23.09,-0.04,-3.75,19.95)
}
