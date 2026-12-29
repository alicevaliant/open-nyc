import { rowFrame } from './row-frame.js'

// Decatur Street. Local +z faces the pavement; elevation zero is sidewalk grade.
const brick = 0xc79868, gold = 0xd8ae7b, shade = 0x916244, ashlar = 0xaba193
const white = 0xe9e0d2, ivory = 0xd1c6b6, oak = 0x4f3024, dark = 0x31252a
const red = 0x843f39, wine = 0x582e30, copper = 0xa4584a, slate = 0x65605f
const glass = [0x63636c, 0x635756, 0x526273, 0x817369]

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  face([[x, y, z], [x+w, y, z], [x+w, y+h, z], [x, y+h, z]], color, kind)
}

function arc({ face }, x, y, z, r, width, color, full = false, n = 14) {
  const p = (i, size) => {
    const a = i * Math.PI * (full ? 2 : 1) / n
    return [x + size * Math.cos(a), y + size * Math.sin(a), z]
  }
  for (let i = 0; i < n; i++) {
    const pts = [p(i,r), p(i+1,r)]
    if (width >= r) face([...pts, [x,y,z]], color)
    else face([...pts, p(i+1,r-width), p(i,r-width)], color)
  }
}

// Fill the spandrels against the actual curve, with a reveal down to the glass plane.
function head(f, x, spring, r, top, color) {
  const { face } = f
  const pt = (i,z) => [x+r*Math.cos(i*Math.PI/20), spring+r*Math.sin(i*Math.PI/20), z]
  for (let i = 0; i < 20; i++) {
    const a = pt(i,0), b = pt(i+1,0)
    face([a,b,[b[0],top,0],[a[0],top,0]], color)
    face([a,b,pt(i+1,-0.27),pt(i,-0.27)], ashlar)
    face([pt(i,-0.22),pt(i+1,-0.22),[x,spring,-0.22]], glass[1], 9.375)
  }
  for (const [offset, width, z, c] of [[0,0.075,-0.114,oak],[0.078,0.078,0.046,white]])
    arc(f,x,spring,z,r+offset,width,c,false,20)
}

function rose(f,x,y,r) {
  arc(f,x,y,-0.182,r,r,0x516e86,true,16)
  arc(f,x,y,-0.146,r+0.042,0.065,oak,true,16)
  arc(f,x,y,-0.171,r*0.73,0.029,0xb69a63,true,16)
  for (let i=0; i<8; i++) {
    const a = i*Math.PI/4, u=x+r*0.48*Math.cos(a), v=y+r*0.48*Math.sin(a)
    f.face([[u-r*0.2,v,-0.16],[u,v+r*0.23,-0.16],[u+r*0.2,v,-0.16],[u,v-r*0.23,-0.16]], i%2 ? ivory : 0x776678)
  }
}

function light(f, x, y, r, spring, columns, arched, top) {
  const { box } = f, w=2*r/columns, l=x-r
  for (let i = 0; i < columns; i++) {
    const u=l+i*w
    panel(f,u,y,w,spring-y,-0.22,glass[(i+Math.floor(x))%4],9.375)
    // Banded stained lights, including the small round heads in the central arch.
    if (arched && columns === 4) {
      arc(f,u+w/2,spring-0.13,-0.185,w*0.43,w,0x747b84)
      arc(f,u+w/2,spring-0.13,-0.14,w*0.51,0.062,oak)
    }
    for (let j=1;j<4;j++) panel(f,u+w*j/4-0.009,y,0.018,spring-y,-0.207,dark)
    for (let j=0;j<8;j++) {
      const v=y+(spring-y)*(j+0.5)/8
      if (j === 2 || j === 5) panel(f,u,v,w,0.042,-0.166,oak)
      for (const s of [0.08,0.92]) panel(f,u+w*s-0.035,v,0.07,0.116,-0.194,[ashlar,0x7f5654,0x636581][(i+j)%3])
    }
  }
  for (let i=0;i<=columns;i++) {
    const u=l+w*i, extra=arched && columns===2 && i===1 ? r : 0
    box(u-0.051,y,-0.243,u+0.051,spring+extra,-0.084,oak)
  }
  box(l,y-0.112,-0.243,x+r,y,0.119,ivory)
  box(l,spring-0.094,-0.224,x+r,spring,-0.102,oak)
  if (!arched) return
  head(f,x,spring,r,top,columns===4 ? ivory : white)
  if (columns===4) {
    rose(f,x,spring+1.101,0.474)
    for (const dir of [-1,1]) rose(f,x+dir*0.804,spring+0.555,0.318)
    arc(f,x,spring,0.116,r+0.18,0.081,ashlar,false,24)
    arc(f,x,spring,0.16,r+0.283,0.112,white,false,24)
    f.face([[x-0.12,11.44,0.177],[x+0.12,11.44,0.177],[x+0.224,12.33,0.248],[x-0.224,12.33,0.248]],ivory)
    box(x-0.25,12.26,0.18,x+0.25,12.35,0.29,white)
  } else {
    for (const dir of [-1,1]) arc(f,x+dir*r*0.5,spring,-0.178,r*0.36,r,glass[0])
    if (spring < 5) return
    // The festoons just under the red frieze.
    for (const sign of [-1,1]) for (let i=0;i<8;i++) {
      const dx=(i+0.5)/8
      panel(f,x+sign*dx*r-0.053,10.44-0.11*Math.sin(dx*Math.PI),0.106,0.065,0.04,ashlar)
    }
  }
}

function door(f,x) {
  const { box } = f
  box(x-1,1.21,-0.38,x+1,4.49,-0.218,oak)
  for (const sign of [-1,1]) {
    const u=x+sign*0.451
    box(u-0.437,1.24,-0.227,u+0.437,3.57,-0.159,0x874633)
    for (const y of [1.39,2.05,2.71]) {
      box(u-0.293,y,-0.171,u+0.293,y+0.522,-0.124,0x673625)
      panel(f,u-0.261,y+0.051,0.522,0.46,-0.117,0x884732)
    }
    box(x+sign*0.122-0.022,2.19,-0.175,x+sign*0.122+0.022,2.42,-0.071,0xcc9a58)
    panel(f,u-0.405,x<9 ? 3.565 : 3.708,0.81,0.427,-0.201,glass[1],9.375)
    const p=x+sign*1.119
    box(p-0.193,1.2,-0.371,p+0.193,4.86,0.142,white)
    box(p-0.225,1.18,-0.262,p+0.225,1.51,0.202,ivory)
    box(p-0.242,0,0.13,p+0.242,1.32,1.46,0xa8624b)
  }
  box(x-1.337,4.3,-0.34,x+1.337,5.154,0.152,white)
  box(x-1.41,4.54,0.126,x+1.41,4.615,0.225,ivory)
  box(x-1.526,5.11,-0.145,x+1.526,5.235,0.34,ashlar)
  box(x-1.625,5.234,-0.131,x+1.625,5.318,0.386,white)
  for (const dx of [-1.48,0,1.48]) {
    arc(f,x+dx,5.316,0.224,0.217,0.217,ivory)
    arc(f,x+dx,5.316,0.231,0.197,0.032,ashlar)
  }
  box(x-0.101,4.798,0.149,x+0.101,4.99,0.296,0xab9263)
  box(x-1.08,-0.23,-0.3,x+1.08,1.239,0.73,0x92503f)
  for (let i=0;i<7;i++) {
    const d=0.73+i*0.285
    box(x-1.14,-0.22,d,x+1.14,1.083-i*0.158,d+0.286,0xab5e48)
    box(x-1.14,1.049-i*0.158,d+0.24,x+1.14,1.09-i*0.158,d+0.315,0xc38064)
  }
}

function frieze(f,l,r,h,z) {
  const { box }=f
  box(l,h-1.544,-0.36,r,h-0.22,z,red)
  for (const [dy,w,d,c] of [[-1.544,0.086,0.092,wine],[-0.79,0.071,0.065,copper],[-0.54,0.057,0.14,wine],[-0.27,0.13,0.314,wine],[-0.14,0.14,0.405,red]])
    box(l-d*0.33,h+dy,z-0.012,r+d*0.33,h+dy+w,z+d,c)
  const n=Math.round((r-l)/0.54)
  for(let i=0;i<n;i++) {
    const x=l+(i+0.5)*(r-l)/n
    box(x-0.068,h-0.512,z-0.01,x+0.068,h-0.24,z+0.256,copper)
    for(const off of [-0.18,0,0.18]) panel(f,x+off-0.045,h-0.716,0.09,0.103,z+0.018,copper)
    if(i%2===0) box(x-0.06,h-1.45,z-0.016,x+0.06,h-0.819,z+0.063,wine)
  }
}

function crown(f) {
  const { box, face }=f
  for(const x of [6.09,12.29]) {
    box(x-0.681,12.41,-1.26,x+0.681,15.15,0.121,red)
    box(x-0.75,13.93,-1.304,x+0.75,14.09,0.213,copper)
    box(x-0.753,15.07,-1.33,x+0.753,15.18,0.251,wine)
    for(let j=0;j<5;j++) box(x-0.341,14.308+j*0.129,0.115,x+0.341,14.4+j*0.129,0.164,wine)
    const p=[x,15.929,-0.56], e=[[x-0.823,15.18,0.282],[x+0.823,15.18,0.282],[x+0.823,15.18,-1.429],[x-0.823,15.18,-1.429]]
    e.forEach((v,i)=>face([v,e[(i+1)%4],p],i%2 ? red : copper))
    face([e[0],e[1],[x,15.76,0.282]],red)
    face([e[0],p,[x,15.76,0.282]],wine)
    face([e[1],p,[x,15.76,0.282]],copper)
  }
  const peak=[9.19,15.56,0.112]
  face([[6.43,13.48,0.112],[11.95,13.48,0.112],peak],red)
  for (const sign of [-1,1]) {
    const e=9.19+sign*2.77
    face([[e,13.48,0.112],peak,[9.19,15.56,-1.25],[e,13.48,-1.25]],wine)
    for(const [dy,z,c] of [[-0.39,0.175,wine],[-0.14,0.255,copper]])
      face([[e,13.48+dy,z],[9.19,15.56+dy,z],[9.19,15.7+dy,z],[e,13.62+dy,z]],c)
    for(let i=1;i<=9;i++) {
      const x=9.19+sign*i*0.255, y=15.11-i*0.191
      box(x-0.057,y-0.123,0.106,x+0.057,y,0.219,wine)
    }
  }
}

function facade(f) {
  const { box,length:w }=f
  const bays=[1.96,4.48,9.19,13.9,16.42]
  for (const upper of [false,true]) {
    const y=upper ? 7.01 : 2.62, end=upper ? 10.766 : 5.204
    let left=0
    bays.forEach((axis,i)=>{
      const x=axis+(!upper && i===2 ? 0.337 : 0)
      const entry=!upper && (i===0||i===4), center=i===2
      const r=entry ? 0.96 : center ? 1.704 : 0.701
      box(left,y,-0.372,x-r,end,0,upper ? white : brick)
      if(entry) door(f,x)
      else {
        const spring=upper ? (center ? 9.79 : 9.491) : i===1 ? 4.474 : end
        light(f,x,y,r,spring,center ? 4 : 2,upper || i===1,center ? 12.1 : end)
      }
      left=x+r
    })
    box(left,y,-0.372,w,end,0,upper ? white : brick)
  }
  for(const [l,r] of [[0,1],[2.92,15.46],[17.38,w]]) {
    box(l,-0.37,-0.385,r,2.62,0,brick)
    box(l,-0.351,-0.034,r,1.38,0.106,0x95513f)
    box(l,2.416,-0.016,r,2.53,0.132,ivory)
  }
  for (const [l,r] of [[0,0.81],[3.34,3.72],[5.22,7.79],[11.27,13.17],[14.651,15.04],[17.576,w]]) {
    for (let i=0; i<14; i++) panel(f,l,1.5+i*0.26,r-l,0.019,0.019,shade)
  }
  box(0,5.204,-0.35,w,5.97,0.061,ivory)
  box(0,5.97,-0.351,w,7.01,0,brick)
  box(-0.032,5.89,-0.354,w+0.032,6.046,0.242,ashlar)
  box(-0.048,6.045,-0.39,w+0.048,6.164,0.286,white)
  box(0,6.856,-0.363,w,6.959,0.158,ivory)
  for (const x of [7.09,10.894]) {
    box(x,10.766,-0.35,x+0.396,12.114,0,ivory)
  }
  for(const x of [0.275,0.845,3.223,6.49,11.89,15.157,17.535,18.105]) {
    const center=Math.abs(x-9.19)<3, r=center ? 0.663 : 0.235, top=center ? 12.15 : 10.635
    box(x-r,7,-0.146,x+r,top,0.104,gold)
    box(x-r-0.046,6.84,-0.021,x+r+0.046,7.142,0.181,ivory)
    box(x-r-0.066,7.11,0.061,x+r+0.066,7.211,0.233,white)
    box(x-r-0.059,top-0.133,-0.019,x+r+0.059,top+0.055,0.161,ivory)
    box(x-r-0.086,top+0.052,-0.018,x+r+0.086,top+0.137,0.21,white)
  }
  for (const x of [6.214,12.49]) {
    box(x-0.547,2.538,-0.131,x+0.547,5.259,0.088,gold)
    for (let i=0;i<9;i++) panel(f,x-0.547,2.75+i*0.273,1.094,0.022,0.096,shade)
  }
  frieze(f,0,5.8,12.31,0.119)
  frieze(f,12.58,w,12.31,0.119)
  frieze(f,5.8,12.58,13.644,0.224)
  crown(f)
}

// Stations run from Decatur to the rear; the high point moves west of centre.
// At each station the first and last nodes follow the mapped side walls.
const sections = [
  [0, 12.1,12.25,13.59,13.59,12.25,11.86,10.98],
  [2, 12.1,12.6,14.43,14.58,13.1,11.86,10.98],
  [6, 12.53,12.8,12.83,12.98,12.8,11.86,10.98],
  [9, 12.72,14.07,14.03,14.18,13.12,11.86,10.98],
  [12,12.78,14.47,15.55,14.64,13.09,11.94,10.98],
  [17,12.78,14.47,15.72,14.74,13.17,11.86,10.98],
  [20,12.76,14.04,14.22,13.97,13.14,11.94,10.98],
  [23,12.54,12.62,12.61,12.63,12.65,12.06,10.98],
  [25,11.47,11.58,11.53,11.41,11.62,11.42,10.86],
  [27.9,10.68,10.68,10.66,10.47,10.56,10.47,10.52],
]

function nave({face,box,length:w}) {
  const wall=(a,b,c)=>face([a,b,[b[0],-0.39,b[2]],[a[0],-0.39,a[2]]],c)
  let last
  for(const [d,...heights] of sections) {
    const xs=[0.75*d/27.9,4,7.5,10,13,15.5,w+0.67*d/27.9]
    const row=xs.map((x,i)=>[x,heights[i],-d+(d===27.9 ? 0.45*(x-0.75)/18.3 : 0)])
    for(let i=1;i<row.length;i++) {
      const a=row[i-1],b=row[i]
      if(!last) {
        const h=i===3 ? 12.15 : 10.85
        face([[a[0],a[1],-0.29],[b[0],b[1],-0.29],[b[0],h,-0.29],[a[0],h,-0.29]],wine)
        face([a,b,[b[0],b[1],-0.29],[a[0],a[1],-0.29]],wine)
      }
      else face([last[i-1],last[i],b,a],slate,0,i>3 ? 0.83 : 1)
      if(d===27.9) wall(a,b,shade)
    }
    if(last) {
      wall(last[0],row[0],brick)
      wall(last.at(-1),row.at(-1),shade)
    }
    last=row
  }
  // High central cluster and west stack. The cap profiles are estimates.
  box(6.22,14.76,-15.54,8.74,17.66,-13.054,ashlar)
  const corners=[[6.14,17.66,-15.64],[8.82,17.66,-15.64],[8.82,17.66,-12.96],[6.14,17.66,-12.96]]
  corners.forEach((v,i)=>face([v,corners[(i+1)%4],[7.48,18.84,-14.3]],slate,0,0.75+i*0.08))
  box(-0.548,9.37,-8.17,0.59,15.78,-7.34,0x967761)
  box(-0.61,15.52,-8.23,0.65,15.946,-7.28,ashlar)
}

function west({box,face}) {
  const plan=[[0.75,-25.59],[-0.98,-25.9],[-1.38,-13.11],[-4.58,-13.21],[-4.86,-6.36],[-3,-6.5],[-2.96,-1.44],[-0.21,-1.42],[0.15,-1.42]]
  for(let i=1;i<plan.length;i++) {
    const [x,z]=plan[i-1],[b,d]=plan[i],h=i<4 ? 10.12 : 8.94
    face([[x,-0.31,z],[b,-0.31,d],[b,h,d],[x,h,z]],i===6 ? shade : gold)
  }
  const roof=(a,b,c,d,h)=>face([a,b,c,d].map(([x,z])=>[x,h,z]),slate)
  roof(plan[0],plan[1],plan[2],[0.43,-13.11],10.12)
  roof([0.43,-13.11],plan[3],plan[4],[0.31,-6.3],10.12)
  roof([0.31,-6.3],plan[5],plan[6],plan[8],8.94)
  box(-4.86,8.7,-6.83,0.31,10.12,-6.39,shade)
  box(-3.075,8.83,-1.63,0.06,9.018,-1.235,wine)
  panel({face},-1.94,3.11,1.023,2.103,-1.363,oak)
  panel({face},-1.854,3.22,0.852,1.866,-1.33,dark,9.375)
  arc({face},-1.43,5.18,-1.323,0.519,0.52,shade)
}

export function draw(batch,{ ring }) {
  const f=rowFrame(batch,ring[0],ring[1],-0.68)
  nave(f)
  west(f)
  facade(f)
}
