import { rowFrame } from './row-frame.js'

const limestone = 0xc2b9a6, ash = 0xa59c8b, light = 0xddd5c3, deep = 0x786f60
const slate = 0x686866, dusk = 0x3a3939, glass = 0x35404c

// Orient a second elevation along West 53rd. Its local x is minus depth
// from the avenue; its local z points out across the side street.
function south(f) {
  return {
    face: (points, ...style) => f.face(points.map(([x,y,z]) => [-z,y,x]), ...style),
    box: (l,b,z,r,t,p,...style) => f.box(-p,b,l,-z,t,r,...style),
  }
}

function panel(f,l,b,r,t,z,c,kind=0) {
  f.face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,kind)
}

// Project a pair of pointed arcs inward through the visible reveal.
// The outer points also close the spandrel against the rectangular surround.
function recess(f,x,b,spring,r,rise,z,depth,trim,fill,steps=6) {
  const {face} = f
  const apex = spring+rise
  const point = (i,s,w,d) => {
    const a = (1-i/steps)*Math.PI/3
    return [x+s*(r+w)*(2*Math.cos(a)-1),spring+(rise+w)*Math.sin(a)/Math.sin(Math.PI/3),d]
  }
  if (fill) panel(f,x-r,b,x+r,spring,z-depth,fill,fill===glass?9.375:0)
  for (const s of [-1,1]) {
    const u = x+s*r
    face([[u,b,z],[u,spring,z],[u,spring,z-depth],[u,b,z-depth]],deep)
    panel(f,u,b,u+s*trim,spring,z,light)
    for (let i=0; i<steps; i++) {
      const a=point(i,s,0,z), c=point(i+1,s,0,z)
      const e=point(i,s,0,z-depth), g=point(i+1,s,0,z-depth)
      const p=point(i,s,trim,z), q=point(i+1,s,trim,z)
      face([a,c,g,e],i%2?deep:ash)
      face([a,c,q,p],light)
      face([p,q,[q[0],apex+trim+.03,z],[p[0],apex+trim+.03,z]],limestone)
      if(fill) face([[x,spring,z-depth],e,g],fill,fill===glass?9.375:0)
    }
  }
  face([[x-r,b,z],[x+r,b,z],[x+r,b,z-depth],[x-r,b,z-depth]],ash)
}

function cap(f,x,z,r,y,h) {
  const points = [[x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r]]
  for (let i=0; i<4; i++) f.face([points[i],points[(i+1)%4],[x,y+h,z]],i%2?light:ash)
}

function roofs(f) {
  const { face, box } = f
  // The nave ridge runs slightly askew to this short frontage edge.
  const row = (d) => [
    [9.35+.021*d,29.55,-d],[18.0+.021*d,32.72,-d],[27.1+.021*d,29.36,-d],
  ]
  const front=row(-.24), back=row(66)
  for (let i=0; i<2; i++) {
    face([front[i],front[i+1],back[i+1],back[i]],slate,5)
    const a=i?back:front
    face([a[0],a[1],a[2]],ash)
    face([a[0],a[2],[a[2][0],-1.4,a[2][2]],[a[0][0],-1.4,a[0][2]]],limestone)
    const p=front[2*i], q=back[2*i]
    face([p,q,[q[0],-1.4,q[2]],[p[0],-1.4,p[2]]],ash)
  }
  // Lower north strip and the three roof levels south and west of the nave.
  box(26.9,-1.4,-65.87,29.87,16.96,.43,ash)
  box(.51,-1.4,-55.38,10.6,20.86,-41.13,ash)
  box(.76,-1.4,-65.88,10.75,17.07,-55.38,limestone)
  box(.96,-1.4,-74.15,19.95,17.52,-65.88,ash)
  box(19.95,-1.4,-69.29,25.12,19.5,-66,ash)
  box(26.23,28.6,-64.1,28.81,34.91,-62.33,ash)
  box(1.68,-1.4,-41.13,10.45,13.82,-9.72,limestone)
  for (const z of [-9.72,-41.13]) face([[1.68,13.82,z],[10.45,14.43,z],[10.45,13.82,z]],ash)
  face([[1.68,13.82,-9.72],[10.45,14.43,-9.72],[10.45,14.43,-41.13],[1.68,13.82,-41.13]],slate,5)
}

function aisle(side) {
  const { box, face } = side
  // Seven clerestory bays; the first disappears behind the bell tower
  // from the reference corner. The aisle below ends at the cross-wing.
  for (let i=0; i<7; i++) {
    const x=-13.3-6.41*i, z=-9.06-.021*(-x)
    recess(side,x,16.78,24.27,2.42,3.06,z,.19,.23,glass)
    for (let j=-1; j<=1; j++) {
      const u=x+j*1.14
      panel(side,u-.073,16.79,u+.073,j===0?27.18:26.1,z-.16,ash)
    }
    for (let j=-2;j<=2;j++) {
      const u=x+j*.855
      face([[u-.426,24.46,z-.128],[u,25.73,z-.128],[u+.101,25.71,z-.128],[u-.34,24.46,z-.128]],ash)
      face([[u+.426,24.46,z-.128],[u,25.73,z-.128],[u-.101,25.71,z-.128],[u+.34,24.46,z-.128]],ash)
    }
    for (const s of [-1,1]) {
      const u=x+s*2.91
      box(u-.26,14.18,z-.6,u+.26,29.8,z+.2,limestone)
    }
    box(x-3.2,27.59,z-.72,x+3.2,29.54,z+.025,limestone)
    box(x-3.2,29.54,z-.72,x+3.2,29.78,z+.15,ash)
    box(x-2.7,14.18,z-.71,x+2.7,16.78,z+.13,limestone)
    if (i>=5) continue
    const u=x-2.87
    box(u-.46,-1.38,-1.76,u+.46,13.91,-.42,ash)
    box(u-.48,13.85,-8.14,u+.48,15.05,-.77,limestone)
    cap(side,u,-1.31,.55,15.05,1.04)
    box(x-2.4,2.2,-1.71,x+2.4,11.64,-1.56,deep)
    for (let j=-2; j<=2; j++) {
      const a=x+j*.91
      panel(side,a-.32,2.31,a+.32,11.42,-1.48,glass,9.375)
    }
    face([[x-2.39,11.64,-1.49],[x+2.39,11.64,-1.49],[x,13.59,-1.49]],ash)
    box(x-2.43,11.45,-1.77,x+2.43,11.71,-1.28,light)
  }
  for (let i=0; i<5; i++) {
    const x=-42.79-2.68*i
    panel(side,x-1.07,17,x+1.07,19.63,-.48,dusk)
    for(let j=-1;j<=1;j++) panel(side,x+.53*j-.05,17,x+.53*j+.05,19.63,-.445,light)
  }
}

function bellFace(f,x,z) {
  const { box } = f
  const slab = (b,t,p,c) => box(x-4,b,z-.94,x+4,t,z+p,c)
  slab(-1.4,16.35,0,limestone)
  for(const [b,h,p] of [[1.06,1.28,.19],[4.36,4.56,.17],[13.13,13.31,.14],
    [16.35,16.6,.19],[28.2,29.43,.04],[29.43,29.73,.22],[42.9,44.14,.08],[44.14,44.45,.24]]) slab(b,h,p,ash)
  for(const u of [x-1.31,x+1.31]) {
    recess(f,u,16.6,25.03,1.07,2.95,z,.59,.21,deep)
    panel(f,u-1.06,16.63,u+1.06,20.43,z-.56,ash)
    recess(f,u,29.73,40.26,1.07,2.4,z,.64,.21,0x202027)
    for(let i=0;i<7;i++) {
      const y=30.19+i*1.49
      box(u-1.07,y,z-.61,u+1.07,y+.194,z-.139,dusk)
    }
    for(const a of [u-.46,u+.46]) {
      panel(f,a-.22,13.5,a+.22,15.39,z+.023,deep)
      f.face([[a-.22,15.39,z+.023],[a+.22,15.39,z+.023],[a,15.8,z+.023]],deep)
    }
  }
  for(const u of [x-3.26,x+3.26]) box(u-.671,16.56,z-.94,u+.671,44.13,z+.02,limestone)
  box(x-.063,16.58,z-.93,x+.063,43.01,z+.062,ash)
  slab(44.45,46.19,.017,limestone)
  for (let i=-4;i<=4;i++) {
    const u=x+i*.752
    box(u-.184,46.19,z-.24,u+.184,46.96,z+.041,limestone)
    panel(f,u-.139,44.83,u+.139,45.93,z+.04,deep)
  }
}

function turret(f,x,z,r,b,t) {
  const {box} = f
  // Corner rods rise past the central cap.
  box(x-r,b,z-r,x+r,t-1.1,z+r,limestone)
  for(const y of [t-5.15,t-2.37,t-1.28]) box(x-r-.082,y,z-r-.082,x+r+.082,y+.166,z+r+.082,ash)
  for(const s of [-1,1]) for(const v of [-1,1]) {
    const u=x+s*r, d=z+v*r
    box(u-.126,t-5.34,d-.126,u+.126,t-.73,d+.126,light)
    cap(f,u,d,.158,t-.73,.73)
  }
  cap(f,x,z,r,t-1.1,.71)
  for(const u of [-.37,.37]) {
    const a=x+u*r
    panel(f,a-.18*r,t-4.82,a+.18*r,t-2.74,z+r+.013,dusk)
    panel(south(f),z+u*r-.18*r,t-4.82,z+u*r+.18*r,t-2.74,-x+r+.013,dusk)
  }
}

function bellTower(f,side) {
  const { box } = f
  box(3.25,-1.4,-9.41,11.73,44.2,-.8,ash)
  bellFace(f,7.49,.055)
  bellFace(side,-4.66,-2.5)
  box(3.14,44.2,-9.54,11.66,46.7,-9.17,ash)
  box(11.44,44.2,-9.15,11.82,46.7,-.8,ash)
  for (const [x,d,t] of [[3,.42,51.05],[3.1,9.1,50.94],[11.69,.43,53.89],[11.6,8.75,50.6]]) {
    for (const [b,h,r] of [[-1.35,13.38,1.79],[13.38,16.55,1.56],[16.55,24.4,1.42],
      [24.4,30.4,1.31],[30.4,39.86,1.18],[39.86,t-5,1.04]]) {
      box(x-r,b,-d-r,x+r,h,-d+r,limestone)
      box(x-r-.082,h-.173,-d-r-.082,x+r+.082,h,-d+r+.082,light)
    }
    // Gabled shoulders frame the courses just below the first lancets.
    for (const s of [-1,1]) {
      const u=x+s*1.57
      f.face([[u-.58,13.34,-d+1.81],[u+.58,13.34,-d+1.81],[u,15.96,-d+1.72]],ash)
      f.face([[x-1.8,13.36,-d+s*1.87],[x-1.8,13.36,-d+s*.54],[x-1.77,15.88,-d+s*1.06]],ash)
    }
    box(x-1.96,1.19,-d-1.96,x+1.96,1.39,-d+1.96,ash)
    box(x-1.95,4.22,-d-1.95,x+1.95,4.42,-d+1.95,ash)
    // Narrow arrises and shadow lines make the stages legible in shade.
    for (const [h,r] of [[4.22,1.82],[13.22,1.813],[16.36,1.586],[24.21,1.451],[30.2,1.36],[39.66,1.22]]) {
      panel(f,x-r,h-.101,x+r,h,-d+r,deep)
      panel(side,-d-r,h-.101,-d+r,h,-x+r,deep)
    }
    for(const s of [-1,1]) {
      const u=x+s*1.71
      box(u-.08,1.4,-d+1.764,u+.08,13.11,-d+1.87,light)
      box(x-1.87,1.4,-d+s*1.71-.08,x-1.764,13.11,-d+s*1.71+.08,light)
    }
    turret(f,x,-d,1.013,t-6,t)
    box(x-1.32,30.42,-d+.94,x-1.07,35.48,-d+1.45,ash)
    cap(f,x-1.19,-d+1.24,.32,35.48,1.41)
    if (d<1) {
      box(x+.41,30.52,-d+1.05,x+.79,35.51,-d+1.57,light)
      cap(f,x+.60,-d+1.32,.34,35.51,1.62)
    }
  }
  recess(f,9.27,.03,3.44,.79,.96,.53,.45,.19,dusk)
  box(8.17,4.62,-.05,10.37,4.84,.71,light)
  cap(f,9.27,.38,.57,4.84,1.38)
}

function rose({face},x,y) {
  const point = (a,r,z) => [x+r*Math.cos(a),y+r*Math.sin(a),z]
  function hoop(cx,cy,r,w,z,c,n) {
    const p=(i,d) => [cx+d*Math.cos(i*2*Math.PI/n),cy+d*Math.sin(i*2*Math.PI/n),z]
    for(let i=0;i<n;i++) face([p(i,r),p(i+1,r),p(i+1,r+w),p(i,r+w)],c)
  }
  for (let i=0; i<48; i++) {
    const a=i*Math.PI/24,b=a+Math.PI/24
    face([[x,y,.306],point(a,4.59,.306),point(b,4.59,.306)],glass,9.375)
    face([point(a,4.59,.306),point(b,4.59,.306),point(b,4.59,1.055),point(a,4.59,1.055)],deep)
  }
  hoop(x,y,4.59,.41,1.055,light,48)
  hoop(x,y,4.13,.112,.662,ash,48)
  hoop(x,y,1.07,.168,.724,light,24)
  hoop(x,y,.69,.147,.833,ash,24)
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6
    face([point(a-.046,1.16,.631),point(a+.046,1.16,.631),point(a+.025,4.12,.631),point(a-.025,4.12,.631)],ash)
    const [u,v]=point(a+Math.PI/12,3.31,0)
    hoop(u,v,.686,.136,.677,limestone,14)
    for (const s of [-1,1]) {
      const t=a+Math.PI/12
      face([point(t,1.28,.695),point(t+s*.025,1.28,.695),point(t+s*.189,2.96,.695),point(t+s*.139,2.96,.695)],limestone)
    }
  }
}

function fifth(f) {
  const {box,face} = f, x=18.21
  // Above the portal, the gabled wall rises past the shallow nave ridge.
  box(12.4,29.01,-.29,24.35,34.16,.66,limestone)
  for(const z of [-.28,.66]) face([[12.4,34.16,z],[24.35,34.16,z],[x,38.38,z]],limestone)
  for(const u of [12.4,24.35]) face([[u,34.16,.66],[x,38.38,.66],[x,38.38,-.28],[u,34.16,-.28]],ash)
  for(let i=-6; i<=6; i++) {
    const u=x+i*.91,t=38.28-Math.abs(i)*.67
    box(u-.19,30.41,.41,u+.19,t,.985,ash)
    cap(f,u,.802,.227,t,.73)
    panel(f,u-.089,31.69,u+.089,t-.42,.997,deep)
  }
  box(12.5,29.35,.55,23.96,29.62,1.071,ash)
  rose(f,x,23.04)
  turret(f,24.11,.15,1.071,29.17,43.74)
  for(const u of [12.34,24.03]) {
    box(u-1.09,-1.33,-.84,u+1.09,30.41,2.98,limestone)
    box(u-.973,30.37,-.17,u+.973,32.12,2.46,light)
    cap(f,u,1.42,.948,32.12,1.26)
    box(u-1.21,-1.37,2.84,u+1.21,16.92,4.38,limestone)
    for(const y of [1.16,4.26,16.08,16.84]) box(u-1.34,y,2.82,u+1.34,y+.213,4.52,light)
    cap(f,u,3.62,.89,17.05,1.18)
    for(const a of [u-.91,u+.91]) cap(f,a,4.15,.24,17.05,1.56)
    box(u-.54,17.16,2.93,u+.54,29.8,3.31,ash)
    cap(f,u,3.12,.553,29.8,1.31)
  }
  const z=3.76
  recess(f,x,1.05,6.33,4.52,5.95,z,2.48,.245,dusk,12)
  // Three receding orders wrap back to the paired doors.
  for(let i=1;i<=3;i++) {
    const a=z-i*.56, r=4.52-i*.36, h=5.95-i*.52
    recess(f,x,1.06,6.33,r,h,a,.43,.23,0,9)
    for(const u of [x-r-.12,x+r+.12]) box(u-.12,1.04,a-.15,u+.12,6.38,a+.14,ash)
  }
  for (const u of [x-1.39,x+1.39]) {
    recess(f,u,1.06,4.66,1.16,1.27,1.86,.45,.152,0x48372f)
    box(u-.062,1.07,1.42,u+.062,4.65,1.58,deep)
  }
  box(x-.152,1.08,1.293,x+.152,8.76,1.77,limestone)
  box(x-4.89,12.555,-.19,x+4.89,16.49,z,limestone)
  for(let i=-6;i<=6;i++) {
    const u=x+i*.739
    panel(f,u-.192,12.76,u+.192,16.17,z+.017,deep)
    box(u-.072,12.39,z-.08,u+.072,16.58,z+.218,light)
    cap(f,u,z+.122,.153,16.58,.713)
  }
  for(let i=0;i<7;i++) box(x-4.71,-1.31,1.017,x+4.71,1.05-.15*i,3.87+i*.337,ash)
}

export function draw(batch,{ring}) {
  const f=rowFrame(batch,ring[0],ring[1],-.68), side=south(f)
  roofs(f)
  aisle(side)
  bellTower(f,side)
  fifth(f)
}
