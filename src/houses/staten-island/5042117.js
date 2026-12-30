import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { rakeBands } from '../../kit/rake.js'
import { trimBands } from '../../kit/trim.js'

// St Mary's, Rosebank. Metres from the north end of the Bay Street wall.
const wall = 0xd1bb9c, pale = 0xf1dfbf, ledge = 0xb5997d, joint = 0x826956
const slate = 0x525553, metal = 0x62655a, deep = 0x382d28, glass = 0x44535b

// Behind the cross roof, the two nave slopes meet above a slightly tapering plan.
function roof({ box, face }) {
  function gable(x0, xm, x1, y0, ym, y1, z) {
    return [[x0, y0, z], [xm, ym, z], [x1, y1, z]]
  }
  function bay([a,b,c], [d,e,f]) {
    face([a,b,e,d], slate, 5, 0.84)
    face([b,c,f,e], slate, 5)
    for (const [p,q] of [[a,d],[d,e],[e,f],[f,c]]) {
      face([p,q,[q[0],-0.42,q[2]],[p[0],-0.42,p[2]]], wall, 0, 0.87)
    }
  }
  const front = gable(-0.04,9.32,18.13,5.79,12.46,6.16,-3.7)
  const back = gable(-0.25,8.7,17.4,6.04,12.44,6.22,-26.42)
  bay(front, back)
  // The low link between the nave and the north wing falls away sharply.
  box(-6.88,-0.45,-31.99,0,5.1,-20.65,wall)
  box(12.35,-0.45,-31.78,21.05,5.36,-24.78,wall)
  box(-0.2,-0.45,-30.36,4.2,3.04,-26.4,wall)
  function lean(l,r,z,d,start,end,y) {
    const corners=[[l,start,z],[r,end,z],[r,end,d],[l,start,d]]
    face(corners,slate,5)
    corners.forEach((p,i)=>{
      const q=corners[(i+1)%4]
      face([p,q,[q[0],y,q[2]],[p[0],y,p[2]]],wall)
    })
  }
  lean(-6.88,0,-31.99,-20.65,5.81,5.32,5.1)
  lean(12.35,21.05,-31.78,-24.78,6.87,5.48,5.36)
  // Rear choir: lower ridge terminates in a faceted hip.
  const peak=[8.58,9.87,-30.27]
  const rim=[[4.05,7.23,-26.36],[4.05,7.23,-31.37],[6.88,7.46,-34],
    [9.92,7.46,-34],[12.35,7.61,-31.78],[12.35,7.61,-26.36]]
  for (let i=0;i<rim.length-1;i++) {
    const p=rim[i],q=rim[i+1]
    const facet=[p,q,peak]
    if (!i) facet.push([8.58,9.87,-26.36])
    if (i===4) facet.splice(2,0,[8.58,9.87,-26.36])
    face(facet,slate,5,0.8+0.05*i)
    face([p,q,[q[0],-0.44,q[2]],[p[0],-0.44,p[2]]],wall)
  }
}

// A round-headed opening in the raised face, with an intrados back to the sash.
function arch({ face, box }, x, sill, top, r, base, door = false, louver = false) {
  const spring = top - r, w = door ? 0.19 : 0.083
  const front = base + (door ? 0.34 : 0.18), back = base + 0.02
  const leaf = door ? 0x684635 : louver ? deep : glass
  const point = (a, radius, z) => [x + radius * Math.cos(a), spring + radius * Math.sin(a), z]
  const n = door ? 16 : 9
  for (let i=0; i<n; i++) {
    const a=i*Math.PI/n, b=(i+1)*Math.PI/n
    face([[x,spring,back],point(a,r,back),point(b,r,back)], door ? deep : leaf, door || louver ? 0 : 9.375)
    face([point(a,r,back),point(b,r,back),point(b,r,front),point(a,r,front)],joint)
    face([point(a,r,front),point(b,r,front),point(b,r+w,front),point(a,r+w,front)],pale,0,i%2?1:0.94)
    face([point(a,r+w,front),point(b,r+w,front),point(b,r+w,base),point(a,r+w,base)],ledge)
  }
  for (const l of [x-r-w,x+r]) box(l,sill,base,l+w,spring,front,pale)
  face([[x-r,sill,back],[x+r,sill,back],[x+r,spring,back],[x-r,spring,back]],leaf,door || louver ? 0 : 9.375)
  box(x-r-w-0.06,sill-0.092,base,x+r+w+0.06,sill,front+0.042,ledge)
  if (louver) {
    for (let y=sill+0.13; y<spring; y+=0.18)
      face([[x-r,y,back+0.07],[x+r,y,back+0.07],[x+r,y+0.071,back+0.02],[x-r,y+0.071,back+0.02]],metal)
  } else {
    box(x-0.029,sill,back,x+0.029,spring,back+0.067,deep)
    box(x-r,spring-0.061,back,x+r,spring,back+0.066,deep)
  }
  if (door) {
    for (const l of [x-r,x]) {
      for (const y of [0.28,1.19]) box(l+0.11,y,back,l+r-0.11,y+0.74,back+0.036,0x78563f)

    }
    box(x-r-w,spring-0.2,base,x-r+0.06,spring,front+0.063,pale)
    box(x+r-0.06,spring-0.2,base,x+r+w,spring,front+0.063,pale)
    box(x-0.135,top-0.055,front-0.03,x+0.135,top+0.32,front+0.068,pale)
    for (let i=1;i<6;i++) {
      const a=i*Math.PI/6
      face([point(a-0.024,0.1,back+0.04),point(a+0.024,0.1,back+0.04),point(a+0.015,r,back+0.04),point(a-0.015,r,back+0.04)],metal)
    }
  }
}

function wings(f) {
  const {box,face}=f
  box(0,-0.46,-3.88,18.22,8.97,0,wall)
  face([[0,8.97,-3.88],[18.22,8.97,-3.88],[18.22,10.51,-1.65],[0,10.51,-1.65]],slate,5)
  face([[0,10.51,-1.65],[18.22,10.51,-1.65],[18.22,9,0.28],[0,9,0.28]],slate,5)
  for(const x of [0,18.22]) face([[x,8.97,-3.88],[x,10.51,-1.65],[x,8.97,0.28]],wall)
  face([[0,8.97,-3.88],[9.32,12.46,-3.88],[18.22,8.97,-3.88]],wall)
  // Far end obscured in the postcard: reflect the outer portal and paired lights.
  for(const sign of [-1,1]) {
    const x=9.11+sign*6.98, a=9.11+sign*4.86, b=9.11+sign*1.8
    trimBands(f, x - 2.13, x + 2.13, [
      [0, 0.59, 0, -0.08, 0.086, ledge], [4.12, 4.43, 0, -0.08, 0.16, pale],
      [8.28, 8.48, 0, -0.08, 0.17, ledge], [8.48, 8.79, 0, -0.08, 0.24, pale],
      [8.79, 9.01, 0, -0.08, 0.33, joint],
    ])
    for(const t of [x-1.94,x+1.94]) box(t-0.18,-0.23,-0.05,t+0.18,8.42,0.13,pale)
    arch(f,x,0.12,3.83,1.04,0.01,true)
    for(const t of [x-0.66,x+0.66]) arch(f,t,4.57,7.25,0.33,0.014)
    face([[a,8.93,0],[b,11.93,0],[b,8.93,0]],wall)
    rakeBands(f, [a, 8.28], [b, 11.28], [
      [0, 0.2, 0.17, ledge], [0.2, 0.51, 0.24, pale], [0.51, 0.73, 0.33, joint],
    ])
    face([[a,9.01,0.33],[b,12.01,0.33],[b,12.33,-1.65],[a,10.51,-1.65]],slate,5)
    face([[a,10.51,-1.65],[b,12.33,-1.65],[b,12.01,-3.85],[a,8.97,-3.85]],slate,5)
    arch(f,9.11+sign*3.46,4.96,7.94,0.38,0.01)
    box(a,4.62,0.005,b,4.84,0.144,pale)
    box(x-0.05,10.47,-1.71,x+0.05,11.87,-1.6,metal)
    box(x-0.39,11.34,-1.71,x+0.39,11.45,-1.6,metal)
  }
}

const cx = 9.31, cz = -1.25
function lantern({face,box}) {
  const profile = [[23.26,2.42,metal],[24.23,1.65,metal],[24.36,1.69,ledge],
    [24.42,1.36,pale],[25.92,1.36,wall],[26.05,1.49,ledge],[26.18,1.42,metal],
    [26.25,1.12,pale],[28.09,1.12,wall],[28.29,1.52,ledge],[28.48,1.58,metal],
    [28.78,1.08,metal],[29.31,0.99,metal],[29.83,0.73,metal],[30.27,0.16,metal]]
  const point = (i,r,h) => [cx+Math.sin(i*Math.PI/4)*r,h,cz+Math.cos(i*Math.PI/4)*r]
  for (let i=0;i<8;i++) {
    for(let n=1;n<profile.length;n++) {
      const [h,r]=profile[n-1], [y,s,color]=profile[n]
      face([point(i-0.5,r,h),point(i+0.5,r,h),point(i+0.5,s,y),point(i-0.5,s,y)],color,0,0.92+Math.cos(i*Math.PI/4)*0.09)
    }
    for (const [r,y,h] of [[1.36,24.48,25.73],[1.12,26.28,27.99]]) {
      const p = (a,b) => point(i+a,r*0.947,b)
      face([p(-0.21,y),p(0.21,y),p(0.21,h-0.19),p(-0.21,h-0.19)],deep)
      face([p(-0.21,h-0.19),p(0.21,h-0.19),p(0,h)],deep)
    }
  }
  box(cx-0.16,30.12,cz-0.16,cx+0.16,30.57,cz+0.16,metal)
  box(cx-0.074,30.54,cz-0.072,cx+0.074,32.18,cz+0.072,deep)
  box(cx-0.69,31.64,cz-0.072,cx+0.69,31.79,cz+0.072,deep)
}

function tower(f) {
  const {box}=f
  for(const [y,h,r,color] of [[-0.46,18.1,2.29,wall],[4.79,4.98,2.43,ledge],
    [4.98,5.29,2.49,pale],[5.29,5.42,2.51,ledge],[17.65,17.86,2.42,pale],
    [17.86,18.08,2.6,ledge],[18.08,18.45,2.48,pale],[18.45,22.4,2.25,wall],
    [22.39,22.62,2.42,pale],[22.62,22.85,2.66,ledge],[22.85,23.05,2.74,pale],
    [23.05,23.28,2.86,metal]]) box(cx-r,y,cz-r,cx+r,h,cz+r,color)
  arch(f,cx,0.14,4.04,1.22,1.04,true)
  for(let i=0;i<4;i++) {
    // Rotate a single bay around the tower axis; z points out of each face.
    const point = (x,z) => [[x,z],[-z,x],[-x,-z],[z,-x]][i]
    const side = {
      face(points,...args){
        f.face(points.map(([x,y,z])=>{const [u,v]=point(x,z);return [cx+u,y,cz+v]}),...args)
      },
      box(l,y,z,r,h,d,...args){
        const [u,v]=point(l,z),[w,q]=point(r,d)
        box(cx+u,y,cz+v,cx+w,h,cz+q,...args)
      }
    }
    for(const x of [-2.11,0,2.11])side.box(x-0.13,5.42,2.27,x+0.13,17.68,2.42,pale)
    for(const x of [-1.06,1.06]) {
      if(i===0) arch(side,x,5.51,9.01,0.363,2.29)
      for(const h of [13.08,16.55]) arch(side,x,h-2.14,h,0.363,2.29)
    }
    for(const x of [-1.29,0,1.29]) arch(side,x,18.55,21.72,0.41,2.25,false,true)
    for (const y of [17.17, 22.11]) {
      bars(side, { x: 0, first: -4.5, pitch: 0.408, count: 10 }, [[0.097, y, y + 0.31, 2.23, 2.47, pale]])
    }
  }
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  roof(f)
  wings(f)
  tower(f)
  lantern(f)
}
