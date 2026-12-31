import { rowFrame } from '../../row-frame.js'
import { sweptRail, turned } from '../../kit/profiles.js'
import { panel } from '../../kit/panel.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'

// Slice the brick field at each change of jamb so the glass can sit behind it.
function facade(m, f, [a, b], holes, top, base, brick, stone) {
  const w = f.length, unit = TILE / 4096
  const bond = wallPlan(w, top, 1, w, 0, 1912, 'blank').code
  const vertex = (x, y, low) => m.vertex(
    (a[0] + (b[0] - a[0]) * x / w) * unit, y - 0.68,
    (a[1] + (b[1] - a[1]) * x / w) * unit,
    low ? stone : brick, low ? 1 : 3, low ? 0 : bond, x / 2.39,
  )
  let y = -0.6
  const levels = new Set([base, top, ...holes.flatMap(([,s,,t]) => [s,t])])
  for (const h of [...levels].sort((p,q) => p-q)) {
    const xs = [0,w], low = h <= base
    for (const [l,s,r,t] of holes) if (s <= y && t >= h) xs.push(l,r)
    xs.sort((p,q) => p-q)
    for (let i=0; i<xs.length; i+=2) {
      const l=xs[i], r=xs[i+1]
      m.quad(vertex(l,y,low),vertex(r,y,low),vertex(r,h,low),vertex(l,h,low))
    }
    y = h
  }
}

function reveal(f, [l,b,r,t], z, color, jamb=0, head=jamb) {
  const loop = [[l,b],[r,b],[r,t],[l,t]]
  loop.forEach((p,i) => {
    const q = loop[(i+1)%4]
    const start=[0,jamb,head,jamb][i]
    f.face([[...p,start],[...q,start],[...q,z],[...p,z]], color, 0, [1.05,0.73,0.46,0.85][i])
  })
}

const brick=0xd48b72, brown=0x935548, stone=0xf2dfc6, chalk=0xfff3db
const dark=0x322e2b, iron=0x272628, glass=0x435666, sand=0xa08d74

function opening(f,hole) {
  const [l,b,r,t,upper]=hole, x=(l+r)/2, y=(b+t)/2, {box,face}=f
  reveal(f,hole,-0.202,brown,-0.19)
  panel(f,l,b,r,t,-0.202,glass,9.375)
  for(const u of [l-0.103,r]) box(u,b-0.087,-0.19,u+0.103,t+0.1,0.072,chalk)
  for(const h of [b-0.105,t]) box(l-0.116,h,-0.19,r+0.116,h+0.102,0.097,stone)
  box(l,y-0.036,-0.2,r,y+0.036,-0.068,chalk)
  for(const u of [x-0.25,x,x+0.25]) panel(f,u-0.014,b,u+0.014,t,-0.111,chalk)
  for(const h of [(b+y)/2,(y+t)/2]) panel(f,l,h-0.014,r,h+0.014,-0.12,chalk)
  for(const a of [l-0.51,r+0.12]) {
    box(a,b,-0.012,a+0.385,t+0.068,0.103,chalk)
    for(const [s,h] of [[b+0.055,y-0.019],[y+0.037,t+0.019]]) {
      panel(f,a+0.039,s,a+0.346,h,0.118,sand)
      for(let i=0;i<9;i++) {
        const k=s+(h-s)*i/9
        face([[a+0.04,k,0.135],[a+0.345,k,0.135],[a+0.345,k+0.029,0.119],[a+0.04,k+0.029,0.119]],stone)
      }
    }
  }
  // The lower tier has a pale splayed lintel. Return it to the wall rather
  // than hanging a flat trapezoid above the sash.
  function wedge(a,b,h,head,front,color) {
    const rim=z=>[[x-a,head,z],[x+a,head,z],[x+b,head+h,z],[x-b,head+h,z]]
    const p=rim(front),q=rim(0)
    face(p,color)
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      face([p[i],p[j],q[j],q[i]],color,0,[0.56,0.83,1.06,0.74][i])
    }
  }
  wedge((r-l)/2+0.108,(r-l)/2+0.321,0.252,t+0.108,0.142,upper?brown:chalk)
  wedge(0.108,0.147,0.358,t+0.098,0.195,stone)
}

function bow({face,box},x) {
  const p=(i,h,z=0)=>[x+0.75*Math.sin(i*Math.PI/16),h,0.07+z+0.51*Math.cos(i*Math.PI/16)]
  for(let i=-8;i<8;i++) {
    for(const h of [6.46,6.6]) face([[x,h,0],p(i,h),p(i+1,h)],iron)
    for(const [h,t] of [[6.46,6.6],[6.69,6.72],[7.134,7.18]])
      face([p(i,h),p(i+1,h),p(i+1,t),p(i,t)],iron)
  }
  for(let i=-8;i<=8;i++) {
    const [a,,d]=p(i,0)
    box(a-0.017,6.6,d-0.019,a+0.017,7.146,d+0.019,iron)
    if(Math.abs(i)===8) {
      for(const h of [6.46,6.6]) face([[x,h,0],[a,h,0],p(i,h)],iron)
      face([[a,6.46,0],p(i,6.46),p(i,6.6),[a,6.6,0]],iron)
    }
  }
}

function column({face,box},x) {
  const p=(i,y,r)=>[x+r*Math.cos(i*Math.PI/6),y,1.16+r*Math.sin(i*Math.PI/6)]
  const profile=[[0.33,0.238],[0.45,0.238],[0.53,0.186],[5.51,0.165],
    [5.55,0.207],[5.63,0.174],[5.88,0.243],[5.95,0.245]]
  for(let i=0;i<12;i++) {
    for(let j=1;j<profile.length;j++) {
      const a=profile[j-1], b=profile[j]
      face([p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b)],j===4?sand:stone,0,
        0.88+0.18*Math.sin((i+0.5)*Math.PI/6))
    }
    face([p(i,5.64,0.179),p(i+0.45,5.854,0.25),p(i+0.92,5.64,0.179)],chalk)
  }
  box(x-0.25,-0.13,0.91,x+0.25,0.36,1.41,sand)
  box(x-0.26,5.95,0.9,x+0.26,6.05,1.42,chalk)
}

function porch(f) {
  const {box,face}=f
  for(const x of [0.51,1.3,4.95,5.76]) column(f,x)
  for(const [b,t,z,c] of [[6.03,6.18,1.5,stone],[6.18,6.63,1.41,0xb8a68f],
    [6.63,6.75,1.53,sand],[6.75,6.96,1.47,brown],[6.96,7.07,1.68,stone]])
    box(0,b,0,6.23,t,z,c)
  for(let i=0;i<16;i++) box(0.08+i*0.39,6.76,1.46,0.276+i*0.39,6.96,1.637,stone)
  for(let i=0;i<=44;i++) {
    const x=0.07+i*0.138
    box(x,7.06,1.5,x+0.024,7.88,1.534,iron)
  }
  for(const h of [7.085,7.82]) box(0.042,h,1.481,6.205,h+0.051,1.55,iron)
  for(const x of [0.07,6.14]) box(x,7.82,0,x+0.06,7.886,1.52,iron)
  for(const x of [0.78,3.12,5.46]) for(const r of [0.195,0.267]) {
    const p=(i,k)=>[x+k*Math.sin(i*Math.PI/8),7.47+k*Math.cos(i*Math.PI/8),1.56]
    for(let i=0;i<16;i++) face([p(i,r),p(i+1,r),p(i+1,r+0.024),p(i,r+0.024)],iron)
  }
  // Inset panel, with the inscription intentionally omitted.
  box(1.39,4.8,0,4.2,5.72,0.134,brown)
  panel(f,1.47,4.88,4.12,5.64,0.151,stone)
  for(const x of [1.71,3.87]) {
    face([[x-0.13,5.06,0.17],[x,4.95,0.17],[x+0.13,5.06,0.17],[x,5.55,0.17]],sand)
  }
}

function entrances(f,holes) {
  const {box,face}=f
  for(const hole of holes) {
    const [l,b,r,t,count]=hole
    if(count) reveal(f,hole,-0.28,brown,-0.25,-0.26)
    else reveal(f,hole,-0.28,brown)
    panel(f,l,b,r,t,-0.28,dark)
    if(!count) {
      for(let i=0;i<3;i++) box(l+i*0.14,b,-0.26,l+0.024+i*0.14,t,-0.06,iron)
      box(l-0.07,b-0.09,0,r+0.07,b,0.115,stone)
      continue
    }
    const color=l<5?0xbaa27e:0xb34e2e
    for(const x of [l-0.086,r]) box(x,b,-0.25,x+0.086,t,0.045,0x553831)
    box(l-0.115,t,-0.26,r+0.115,t+0.112,0.085,dark)
    for(let i=0;i<count;i++) {
      const a=l+i*(r-l)/count,c=a+(r-l)/count
      panel(f,a+0.019,b,c-0.019,t-0.04,-0.246,color)
      const sill=l<5?0.49:1.15
      panel(f,a+0.105,sill,c-0.105,t-0.26,-0.223,0x352e2c,9.375)
      for(const x of [a+0.045,c-0.105]) box(x,sill,-0.24,x+0.06,t-0.26,-0.167,color)
      for(const h of [sill-0.065,1.87,t-0.26]) box(a+0.045,h,-0.242,c-0.045,h+0.065,-0.152,color)
    }
  }
  // Curved hood between the two pairs of portico columns. The narrow
  // fabric edge turns back along both sides; the underside stays in shade.
  const point=(i,z)=>[3.115-1.53*Math.cos(i*Math.PI/20),2.62+0.88*Math.sin(i*Math.PI/20),z]
  for(let i=0;i<20;i++) {
    face([point(i,0),point(i+1,0),point(i+1,4.4),point(i,4.4)],0xe47431,0,0.76+0.23*Math.sin(i*Math.PI/20))
    face([[3.115,2.43,4.4],point(i,4.4),point(i+1,4.4)],0xdc6026)
  }
  box(1.585,2.43,4.33,4.645,2.62,4.389,0xbf4c21)
  for(const a of [1.585,4.58]) box(a,2.43,0,a+0.065,2.62,4.33,0xbf4c21)
  face([[1.65,2.58,0],[4.58,2.58,0],[4.58,2.58,4.33],[1.65,2.58,4.33]],0x873b23)
}

// Bright points in the daytime photograph. Only the lens is luminous;
// the dark surround and positions behind the front row are estimates.
function downlight(f,x,z) {
  turned(f,x,z,{segments:10,color:0x88796a,profile:[[3.55,0.16],[3.49,0.14],[3.48,0.107]]})
  const rim=i=>[x+0.107*Math.cos(i*Math.PI/5),3.48,z+0.107*Math.sin(i*Math.PI/5)]
  for(let i=0;i<10;i++) f.face([rim(i),rim(i+1),[x,3.443,z]],0xffe8bc,9)
}

function canopy(f) {
  const {box}=f
  // Recess the unlettered fascia inside two dark lips. Narrow flanges
  // below the slab leave the central soffit a step higher than its rim.
  box(8.53,3.54,0,16.74,3.63,4.36,iron)
  box(8.56,3.63,0,16.71,3.69,4.32,0x675048)
  box(8.61,3.69,0,16.66,4.25,4.29,0xc16146)
  box(8.54,4.25,0,16.73,4.34,4.36,iron)
  box(8.56,3.45,4.17,16.71,3.54,4.33,dark)
  for(const x of [8.56,16.55]) box(x,3.45,0,x+0.16,3.54,4.17,dark)
  for(const x of [8.89,11.39,14.06,16.29]) {
    box(x-0.092,6.14,0,x+0.092,6.31,0.09,iron)
    for(const z of [0.32,3.47]) {
      sweptRail(f,x,{
        path:[[0,6.23],[z,4.30]],
        section:[[-0.032,-0.038,iron],[0.032,-0.038,0x897c72],[0.032,0.038,0xc0ada0],[-0.032,0.038,0x675f59]],
      })
    }
  }
  for(const z of [0.95,3.51]) for(let i=0;i<4;i++) downlight(f,9.13+2.2*i,z)
  for(let i=0;i<3;i++) downlight(f,10.23+2.2*i,2.09)
}

function shell(f,ring,front,fit) {
  const {length:w,face,box}=f, k=TILE/4096, [[x,z],[u,v]]=ring
  const [p,q]=ring.slice(2).map(([a,b])=>[
    ((a-x)*(u-x)+(b-z)*(v-z))*k*k/w,((a-x)*(v-z)-(b-z)*(u-x))*k*k/w])
  const edge=front.start+front.width
  const top=(a,b,c,d,h)=>face([[a,h,-b],[c,h,-b],[c,h,-d],[a,h,-d]],0x777677,5)
  const end=(a,b,c,d,h,color)=>face([[a,-0.6,-b],[c,-0.6,-d],[c,h,-d],[a,h,-b]],color,0,0.84)
  const left=d=>q[0]*d/q[1], right=d=>w+(p[0]-w)*d/p[1]
  const rear=a=>q[1]+(p[1]-q[1])*(a-q[0])/(p[0]-q[0])
  // The brick composition ends well before the west party line.
  end(0,0,front.start,0,fit.front,brown)
  end(left(18.7),18.7,0,0,fit.front,brick)
  face([[0,fit.front,0],[edge,fit.front,0],[edge,fit.front,-18.7],
    [left(18.7),fit.front,-18.7]],0x747170,5)
  box(front.start,fit.front,-0.29,edge,fit.cap,-0.03,brick)
  for(const [a,b,t] of [[1.52,3.92,15.13],[6.02,7.48,14.975],[8.61,9.49,14.66],[12.24,13.82,14.98]]) {
    box(a,fit.front,-16.89,b,t,-4.64,0x908779)
    top(a,4.64,b,16.89,t+0.012)
  }
  for(const [a,b,h] of [[0,5.4,fit.west],[5.4,13.9,19.99],[13.9,17.7,16.1],[17.7,21.75,8.74],[21.75,rear(edge),13.405]]) {
    const A=[edge,a],B=[right(a),a],C=b>29?p:[right(b),b],D=[edge,b]
    face([A,B,C,D].map(([x,d])=>[x,h,-d]),0x79726b,5)
    end(...A,...B,h,0xb69e87)
    end(...B,...C,h,brown)
    end(...C,...D,h,brown)
    end(...D,...A,h,sand)
  }
  const A=[left(18.7),18.7],B=[edge,18.7],C=[edge,rear(edge)]
  face([A,B,C,q].map(([x,d])=>[x,fit.rear,-d]),0x807973,5)
  end(...A,...B,fit.rear,brick);end(...B,...C,fit.rear,brick)
  end(...C,...q,fit.rear,brick);end(...q,...A,fit.rear,brick)
  box(7.62,fit.rear,-25.91,13.83,22.84,-22.16,0x917c69)
}

export function draw(m,{ring,front,fit}) {
  const full=rowFrame(m,ring[0],ring[1],-0.68)
  shell(full,ring,front,fit)
  const wall=[front.start,front.start+front.width].map(x=>
    ring[0].map((a,i)=>a+(ring[1][i]-a)*x/full.length))
  const f=rowFrame(m,wall[0],wall[1],-0.68)
  const holes=front.tiers.flatMap(([b,t],j)=>front.centers.map((x,i)=>{
    // The lower fifth light starts slightly farther right than the one above.
    const l=x-(!j && i===4 ? 0.454 : 0.516)
    return [l,b,x+0.516,t,j]
  }))
  const entries=[[1.73,0,4.32,2.67,4],[6.91,2.18,7.34,3.26,0],
    [8.84,0,14.18,2.67,6],[15.23,0,16.82,2.68,2]]
  facade(m,f,wall,[...holes,...entries],fit.cap,0.37,brick,brown)
  for(const hole of holes) opening(f,hole)
  for(const x of front.centers.slice(2)) bow(f,x)
  porch(f)
  entrances(f,entries)
  canopy(f)
  const {box,length:w}=f
  for(const [b,t,z,c] of [[4.19,4.31,0.069,brown],[4.31,4.62,0.102,stone],
    [6.29,6.48,0.16,iron],[12.69,12.77,0.126,stone],[12.87,13.09,0.185,sand],
    [13.36,13.51,0.45,stone],[13.51,13.62,0.552,chalk],[13.62,13.9,0.14,stone],
    [13.9,13.98,0.245,chalk]]) box(0,b,0,w,t,z,c)
  for(let i=0;i<26;i++) {
    const x=(i+0.5)*w/26
    box(x-0.129,13.081,0,x+0.129,13.36,0.363,stone)
    box(x-0.15,13.265,0.357,x+0.15,13.36,0.391,chalk)
  }
  for(let i=0;i<104;i++) {
    const x=(i+0.5)*w/104
    box(x-0.049,12.77,0,x+0.049,12.87,0.148,stone)
  }
}
