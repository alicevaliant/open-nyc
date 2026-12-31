import { rowFrame } from '../../row-frame.js'

// 226 West 46th. x increases to the west. The stage at right is outside
// the frontal photograph; only the lower wing carries a fitted elevation.
const brick = 0x947463, rear = 0x806455, roof = 0x696663, coping = 0x565451
const wall = 0xd5c6ad, trim = 0xeee3cf, shade = 0xb7a58e, shadow = 0x877765
const iron = 0x303135, panel = 0x47464a, glass = 0x3f5162, light = 0xffdb9a

// Only the two eastern openings read as deep entrances. Keep the covered
// bays farther west on the wall plane rather than inferring more doors.
const entries = [[1.35,4.12,2],[4.8,9.75,6]]
const doorHead = 2.97
const piers = [[0,entries[0][0]],[entries[0][1],entries[1][0]],[entries[1][1],25.15]]

function volumes({face,box,length:w}, fit) {
  const [a,b,c,e,crest] = fit.profile
  // A lower rear strip follows the skewed back lot line.
  const left = d => -0.554*d/30.987, right = d => w-0.78*d/31.38
  const mid = 25.15
  function strip(x,y,front,back,h,t,limit) {
    const p = [[x(front),h,-front],[y(front),h,-front],[y(back),t,-back],[x(back),t,-back]]
    face(p,roof,5)
    const floor = ([u,,z]) => [u,limit,z]
    for (let j=0;j<4;j++) {
      const k=(j+1)%4
      if ((j===0 && front>4) || (j===2 && back<26)) continue
      face([p[j],p[k],floor(p[k]),floor(p[j])],j===0 ? brick : rear)
    }
  }
  const start=(crest-a)/b, end=(crest-c)/e
  strip(left,()=>mid,2.7,start,a+b*2.7,crest,-0.46)
  strip(left,()=>mid,start,end,crest,crest,-0.46)
  strip(left,()=>mid,end,27.2,crest,c+e*27.2,-0.46)
  strip(()=>mid,right,1,27.2,22.09,22.09,-0.46)
  const back = [[left(27.2),8.1,-27.2],[right(27.2),8.1,-27.2],
    [w-0.78,8.1,-31.38],[-0.554,8.1,-30.987]]
  face(back,roof,5)
  for(let i=0;i<3;i++) {
    const q=back[i+1], p=back[(i+2)%4]
    face([p,q,[q[0],-0.46,q[2]],[p[0],-0.46,p[2]]],rear)
  }
  for (const [l,f,r,d,base,h] of fit.caps) {
    box(l,base,-d,r,h-0.16,-f,brick)
    box(l-0.08,h-0.16,-d-0.08,r+0.08,h,-f+0.08,coping,5)
  }
  // Back wall of the open loggia and the two tall flank panels.
  box(0,-0.46,-2.7,mid,13.62,-2.52,0xa5947e)
  box(0,-0.46,-2.52,mid,4.48,-0.86,wall)
  box(0,doorHead,-0.86,mid,4.48,-0.24,wall)
  for (const [l,r] of piers) box(l,-0.46,-0.86,r,doorHead,-0.24,wall)
  box(0,4.48,-2.52,5.8,13.62,-0.35,wall)
  box(20.42,4.48,-2.52,mid,13.62,-0.35,wall)
  box(0,12.43,-2.52,mid,13.62,-0.35,wall)
  box(0,-0.46,-2.52,0.92,15.35,-0.05,brick)
  // Carry the masonry from each curved spandrel to the next, behind
  // the pilasters. Leaving this out exposes the gallery through slits.
  let startX = 5.8
  for (const x of fit.axes) {
    box(startX,9.63,-1.03,x-1.88,12.43,-0.35,wall)
    startX = x+1.88
  }
  box(startX,9.63,-1.03,20.42,12.43,-0.35,wall)
}

function entry(f,rect,l,r,count) {
  const {box} = f
  for (const x of [l-0.12,r]) box(x,-0.12,-0.24,x+0.12,doorHead,-0.098,trim)
  box(l-0.12,doorHead,-0.24,r+0.12,doorHead+0.16,-0.098,trim)
  // The wall solids and trim already line the three exposed sides.
  f.face([[l,0,-0.8],[r,0,-0.8],[r,0,-0.098],[l,0,-0.098]],shade)
  rect(l,0,r,doorHead,-0.8,iron)
  const pitch = (r-l)/count
  for (let j=0;j<count;j++) {
    const x=l+j*pitch
    rect(x+0.047,0.21,x+pitch-0.047,2.27,-0.76,glass,9.375)
    rect(x+0.047,2.37,x+pitch-0.047,doorHead-0.06,-0.76,panel)
    if (j) box(x-0.04,0,-0.8,x+0.04,doorHead,-0.66,iron)
    if (count===6) {
      box(x+0.047,1.03,-0.77,x+pitch-0.047,1.1,-0.69,trim)
      box(x+0.16,0.99,-0.76,x+0.21,1.43,-0.6,shade)
    }
  }
  box(l,2.27,-0.8,r,2.37,-0.65,iron)
}

function base(f,rect) {
  const {box}=f
  // Horizontal joints recede behind the pilasters and railing.
  for(let i=0;i<40;i++) {
    const y=5+i*0.184
    for(const [l,r,z] of [[1.07,5.78,-0.33],[20.43,25.14,-0.33],[5.8,20.42,-2.5]]) {
      rect(l,y,r,y+0.017,z,z===-0.33 ? shade : shadow)
    }
  }
  for(let i=0;i<9;i++) {
    const y=0.53+0.42*i
    for (const [l,r] of y < doorHead ? piers : [[0,25.15]]) {
      rect(Math.max(l,0.93),y,r,y+0.038,-0.202,shadow)
      for(let x=1.3+(i%2)*0.56;x<r;x+=1.12) {
        if (x>=l) rect(x,y,Math.min(r,x+0.034),y+0.42,-0.204,shadow)
      }
    }
  }
  for (const [l,r] of piers) box(Math.max(0.93,l+0.12),0,-0.24,Math.min(25.14,r-0.12),0.64,-0.15,shadow)
  for (const args of entries) entry(f,rect,...args)
  for(const [l,r] of [[11.9,15.02],[15.74,18.67],[23.4,24.75]]) {
    const head = l > 23 ? 2.69 : 2.97
    box(l-0.12,-0.12,-0.235,r+0.12,head+0.16,-0.098,trim)
    rect(l,0,r,head,-0.076,iron)
    rect(l+0.047,0.21,r-0.047,2.27,-0.057,glass,9.375)
    rect(l+0.047,2.37,r-0.047,head-0.06,-0.057,panel)
  }
}

function arcade({face,box},rect,x) {
  const y=9.63, r=1.88
  // Fill the spandrel to the header and return the soffit into the recess.
  const pt=(j,t,z) => [x+t*Math.sin(j*Math.PI/24), y+t*Math.cos(j*Math.PI/24), z]
  for(let j=-12;j<12;j++) {
    const p=pt(j,r,-0.35), q=pt(j+1,r,-0.35)
    face([p,q,[q[0],12.43,-0.35],[p[0],12.43,-0.35]],wall)
    face([p,q,pt(j+1,r,-1.03),pt(j,r,-1.03)],shadow)
    for (const [a,b,z,col] of [[r,r+0.09,-0.08,trim],[r+0.09,r+0.19,-0.12,shade],[r+0.19,r+0.31,-0.015,trim]]) {
      face([pt(j,a,z),pt(j+1,a,z),pt(j+1,b,z),pt(j,b,z)],col)
      face([pt(j,a,z),pt(j+1,a,z),pt(j+1,a,-0.35),pt(j,a,-0.35)],shade)
    }
  }
  for (const side of [-1,1]) {
    const u=x+side*(r+0.18)
    box(u-0.18,4.46,-1.03,u+0.18,y,-0.11,wall)
    box(u-0.24,y-0.18,-1.03,u+0.24,y,0.04,trim)
    const v=x+side*1.61
    for(let j=0;j<12;j++) {
      const ring=(i,r)=>[v+r*Math.cos(i*Math.PI/6),11.82+r*Math.sin(i*Math.PI/6),-0.308]
      face([ring(j,0.2),ring(j+1,0.2),ring(j+1,0.26),ring(j,0.26)],shade)
    }
  }
  face([[x-0.13,11.5,0.07],[x+0.13,11.5,0.07],[x+0.29,12.5,0.07],[x-0.29,12.5,0.07]],shade)
  box(x-0.08,11.59,-0.34,x+0.08,12.48,0.17,trim)
  // Pendant lantern, below the vaulted opening.
  box(x-0.025,9.75,-0.74,x+0.025,11.55,-0.69,iron)
  for(let j=0;j<6;j++) {
    const p=(i,r,h)=>[x+r*Math.cos(i*Math.PI/3),h,-0.72+r*Math.sin(i*Math.PI/3)]
    face([p(j,0.11,9.05),p(j+1,0.11,9.05),p(j+1,0.25,9.68),p(j,0.25,9.68)],light,9)
    face([p(j,0.26,9.68),p(j+1,0.26,9.68),[x,9.91,-0.72]],iron)
  }
  rect(x-0.14,9.01,x+0.14,9.08,-0.54,iron)
}

function pilaster({face,box},rect,x) {
  box(x-0.57,4.49,-1.01,x+0.57,12.54,-0.12,shade)
  // Fold the shaft in section; the broad shoulders turn back into the
  // pier and the grooves die into the projecting base and capital.
  const point = ([u,z],y) => [x+u,y,z]
  let prev = [-0.47,-0.12]
  function fold(u,z,col) {
    const next=[u,z]
    face([point(prev,4.89),point(next,4.89),point(next,11.42),point(prev,11.42)],col)
    prev=next
  }
  fold(-0.47,0.09,shade)
  for (let i=-2;i<=2;i++) {
    const u=i*0.17
    fold(u-0.055,0.09,wall)
    fold(u-0.026,0.032,shadow)
    fold(u+0.026,0.032,shade)
    fold(u+0.055,0.09,wall)
  }
  fold(0.47,0.09,wall)
  fold(0.47,-0.12,shade)
  box(x-0.61,4.54,-0.35,x+0.61,4.89,0.18,trim)
  box(x-0.51,11.42,-0.35,x+0.51,11.56,0.18,trim)
  for(let i=-2;i<=2;i++) {
    const q=x+0.18*i
    face([[q-0.09,11.57,0.08],[q+0.09,11.57,0.08],[q+0.14*i,12.29,0.23]],trim)
  }
  box(x-0.64,12.25,-0.35,x+0.64,12.48,0.3,trim)
  box(x-0.49,14.42,-0.68,x+0.49,15.41,-0.04,wall)
  rect(x-0.38,14.62,x+0.38,15.24,-0.01,shade)
  rect(x-0.33,14.67,x+0.33,15.19,0.014,trim)
  box(x-0.56,15.31,-0.7,x+0.56,15.47,0.035,shade)
  // Silhouettes of the little urns; six facets per ring.
  const profile=[[15.46,0.23],[15.6,0.13],[15.96,0.26],[16.14,0.3],[16.19,0.12]]
  for(let j=1;j<profile.length;j++) {
    const point=(i,[y,r])=>[x+r*Math.sin(i*Math.PI/3),y,-0.33+r*Math.cos(i*Math.PI/3)]
    for(let i=0;i<6;i++) {
      const p=profile[j-1], q=profile[j]
      if (j===profile.length-1) face([point(i,q),point(i+1,q),[x,q[0],-0.33]],trim)
      face([point(i,p),point(i+1,p),point(i+1,q),point(i,q)],j===3 ? shade : wall,0,i%2 ? 0.92 : 1)
    }
  }
}

function cornice({box,face},rect) {
  for(const [b,t,z,c] of [[4.16,4.49,0.09,shade],[4.49,4.6,0.19,trim],[12.46,12.61,0.2,trim],
    [12.61,13.34,-0.09,wall],[13.34,13.55,0.16,shade],[13.55,13.98,0.1,wall],
    [13.98,14.18,0.51,shade],[14.18,14.36,0.67,trim],[14.36,14.49,0.3,shadow],
    [14.49,15.27,-0.34,shade],[15.27,15.37,0.01,trim]]) {
    box(0.84,b,-2.7,25.2,t,z,c)
  }
  for (let i=0;i<35;i++) {
    const x=1.18+i*0.695
    box(x-0.13,13.71,0.06,x+0.13,13.99,0.52,trim)
    rect(x-0.09,13.73,x+0.09,13.92,0.534,shade)
  }
  for (let i=0;i<27;i++) {
    const x=1.31+i*0.89
    face([[x-0.36,12.98,0],[x,12.71,0],[x+0.36,12.98,0],[x,13.24,0]],shade)
    rect(x-0.12,12.83,x+0.12,13.08,0.027,trim)
  }
  for(const x of [3.36,22.82]) {
    box(x-0.91,10.76,-0.36,x+0.91,12,-0.18,trim)
    rect(x-0.81,10.87,x+0.81,11.91,-0.16,shade)
    for(let i=0;i<8;i++) {
      const p=(j,r)=>[x+r*Math.cos(j*Math.PI/4),11.39+r*Math.sin(j*Math.PI/4),-0.055]
      face([p(i-0.5,0.24),p(i,0.49),p(i+0.5,0.24),[x,11.39,0.09]],trim,0,i%2 ? 1 : 0.81)
    }
    for(const s of [-1,1]) {
      face([[x,11.37,-0.11],[x+0.67*s,11.76,-0.11],[x+0.36*s,11.18,-0.11]],trim)
      face([[x,10.12,-0.12],[x+0.73*s,10.46,-0.12],[x+0.46*s,10,-0.12]],shade)
    }
  }
  for(const x of [7.82,13.11,18.31]) for(let i=-2;i<=2;i++) {
    const u=x+i*0.68
    rect(u-0.325,14.53,u+0.325,15.2,-0.28,shadow)
    rect(u-0.041,14.53,u+0.041,15.2,-0.19,trim)
    for(const s of [-1,1]) face([[u-0.35,14.86-0.29*s,-0.15],[u-0.29,14.86-0.35*s,-0.15],
      [u+0.35,14.86+0.29*s,-0.15],[u+0.29,14.86+0.35*s,-0.15]],trim)
  }
}

function gallery({box,face},rect) {
  box(4.8,4.52,-2.5,21.4,5.12,0.12,iron)
  for(const h of [5.12,6.08]) box(4.82,h,-0.09,21.4,h+0.079,0.16,iron)
  for(let j=0;j<=100;j++) {
    const x=4.9+j*0.163
    rect(x-0.022,5.12,x+0.022,6.09,0.11,iron)
  }
  for(const x of [7.82,13.11,18.31]) {
    const p=j=>[x+0.43*Math.cos(j*Math.PI/6),5.61+0.42*Math.sin(j*Math.PI/6),0.13]
    for(let j=0;j<12;j++) face([p(j),p(j+1),[x,5.61,0.16]],panel)
  }
  // The stair rises left behind the middle arch.
  for(let i=0;i<17;i++) {
    const x=14.55-i*0.254, y=5.13+i*0.199
    box(x-0.25,y-0.17,-2.47,x+0.01,y,-1.47,iron)
    rect(x-0.039,y,x,y+0.93,-1.5,iron)
  }
  for(const y of [4.96,6.11]) face([[14.59,y,-1.46],[10.19,y+3.43,-1.46],
    [10.19,y+3.56,-1.46],[14.59,y+0.13,-1.46]],iron)
}

function canopy({face,box}) {
  // Three shallow waves, with a ribbed soffit and no advertising panels.
  const z=3.12, pitch=5.39
  // Underside, projecting bottom lip, inset fascia, coping. Return the
  // profile at both exposed ends rather than stopping on a flat panel.
  const profile=[[-0.24,0,iron],[z,0,shadow],[z,0.07,trim],[z-0.09,0.07,shade],
    [z-0.09,0.4,iron],[z,0.4,iron],[z,0.46,coping],[-0.24,0.46,iron]]
  for(let i=0;i<3;i++) {
    const edge = (j,d,dy) => [5.17+pitch*(i+j/16),3.78+0.43*Math.sin(j*Math.PI/16)+dy,d]
    for(let j=0;j<16;j++) {
      for (let k=0;k<profile.length-1;k++) {
        const [a,b,color]=profile[k], [c,d]=profile[k+1]
        face([edge(j,a,b),edge(j+1,a,b),edge(j+1,c,d),edge(j,c,d)],color)
      }
    }
    for(let j=0;j<=(i===2 ? 16 : 14);j+=2) {
      const [x,y]=edge(j,z,0)
      // Taper toward the troughs, keeping the low edge at 3.72 m.
      const bottom=y-0.06-0.1*Math.sin(j*Math.PI/16)
      box(x-0.066,bottom+0.03,-0.24,x+0.066,y+0.04,z-0.1,shade)
      box(x-0.042,bottom,-0.24,x+0.042,bottom+0.03,z-0.1,trim)
      box(x-0.056,y+0.16,z-0.09,x+0.056,y+0.26,z+0.028,light)
    }
  }
  for(const x of [5.17,21.34]) {
    for (const [b,t,d,c] of [[0,0.07,z,shadow],[0.07,0.4,z-0.09,shade],[0.4,0.46,z,iron]]) {
      face([[x,3.78+b,-0.24],[x,3.78+b,d],[x,3.78+t,d],[x,3.78+t,-0.24]],c)
    }
  }
}

export function draw(batch,spec) {
  const frame=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  const rect=(l,b,r,t,z,c,k=0)=>frame.face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,k)
  volumes(frame,spec.fit)
  base(frame,rect)
  cornice(frame,rect)
  for (const x of spec.fit.piers) pilaster(frame,rect,x)
  for (const x of spec.fit.axes) arcade(frame,rect,x)
  gallery(frame,rect)
  canopy(frame)
}
