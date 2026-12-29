import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const brick = 0xaf654b, light = 0xc47957, shadow = 0x773e33, brown = 0x834a3c,
  cornice = 0xefe1c4, metal = 0x95a2a6, slate = 0x717677, frame = 0x393634,
  lead = 0x9b9e97, timber = 0x522b20, gold = 0xd8af68

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shell({ face, box, length: w }, { planes, vents }) {
  // The two scan planes meet slightly to the right of center toward the back.
  const [[a,b,c],[e,g,h]] = planes
  const ridge = d => (e - a + (h - c) * d) / (b - g)
  function section(d) {
    const l = 0.66 * d / 27.34, r = w + (16.41 - w) * d / 30.37, m = ridge(d)
    return [[l, a + b*l + c*d, -d], [m, a + b*m + c*d, -d], [r, e + g*r + h*d, -d]]
  }
  const base = ([x,,z]) => [x,-0.72,z]
  const front = section(0), back = section(22.5)
  for (const i of [0,1]) {
    face([front[i], back[i], back[i+1], front[i+1]], slate, 5)
    face([base(back[i]), base(back[i+1]), back[i+1], back[i]], brown)
    face([[front[i][0],10.7,0], [front[i+1][0],10.7,0], front[i+1], front[i]], brick)
  }
  for (const i of [0,2]) face([base(front[i]), base(back[i]), back[i], front[i]], brown)
  for (const [d,top] of vents) {
    const x = ridge(d)
    box(x-.46,13.93,-d-.51,x+.46,top-.15,-d+.51,frame)
    box(x-.54,top-.15,-d-.6,x+.54,top,-d+.6,metal,5)
  }
  // Rear annex follows the notch of the recorded polygon, not a full-width gable.
  const rear = [[back[0][0],22.5],[back[2][0],22.5],[16.41,30.37],
    [11.35,30.31],[10.99,27.06],[.66,27.34]]
  const roof = ([x,d]) => [x,7.03,-d]
  for (let j=1; j<rear.length; j++) {
    const l=roof(rear[j]), r=roof(rear[(j+1)%rear.length])
    face([base(l),base(r),r,l],brown)
  }
  const ids = earcut(rear.flat())
  for(let i=0;i<ids.length;i+=3) face(ids.slice(i,i+3).map(j=>roof(rear[j])),slate,5)
  box(.8,7,-27,6.8,7.45,-22.5,slate,5)
  box(6.8,7,-27,15.8,8.38,-22.5,slate,5)
  box(6.8,8.34,-24.95,11.55,10.2,-22.5,metal,5)
}

function openings(f, lights) {
  const { face, box, length:w } = f
  const cuts = [...lights,[2.04,.38,3.63,2.87],[13.14,.4,13.75,2.22]]
  const wall = [[0,-.72],[w,-.72],[w,10.7],[0,10.7]], starts=[]
  for(const [l,y,r,h] of cuts){
    const ring=[[l,y],[r,y],[r,h],[l,h]]
    starts.push(wall.length)
    wall.push(...ring)
    let a=ring[3]
    for (const b of ring){
      face([[...a,0],[...b,0],[...b,-.22],[...a,-.22]],shadow)
      a=b
    }
    panel(f,l,y,r,h,-.22,frame)
    if(h<3){
      panel(f,l+.05,y+.07,r-.05,h-.06,-.2,0x324340,9.375)
      if(l>10)for(let x=l+.12;x<r;x+=.11) box(x,y,-.2,x+.03,h,-.15,frame)
      continue
    }
    box(l-.09,y-.16,-.04,r+.09,y-.045,.13,light)
    box(l-.07,y-.045,-.06,r+.07,y,.1,cornice)
    for(const x of [l,(l+r)/2-.043,r-.086]) box(x,y,-.22,x+.086,h,-.02,cornice)
    box(l,h-.075,-.22,r,h,-.02,cornice)
    for (const x of [l+.086,(l+r)/2+.043]){
      const end=x+(r-l)/2-.129, m=(x+end)/2
      panel(f,x,y+.05,end,h-.08,-.2,0x394959,9.375)
      for (const top of [5.15,6.04,6.93,7.82,8.71,9.22]) box(x,top,-.2,end,top+.035,-.14,frame)
      for(let i=0;i<9;i++){
        const cy=5.2+i*.432
        const diamond=(dx,dy,z)=>[[m-dx,cy,z],[m,cy-dy,z],[m+dx,cy,z],[m,cy+dy,z]]
        face(diamond(.345,.214,-.18),lead)
        face(diamond(.305,.186,-.17),[0x635150,0x58716e,0x516176][i%3],9.375)
      }
      for (const s of [-1,1]) for (let i=0;i<8;i++) {
        const cy=5.416+i*.432
        face([[m+s*.14,cy,-.16],[m+s*.34,cy-.2,-.16],[m+s*.34,cy+.2,-.16]],0x929897)
      }
    }
  }
  const ix=earcut(wall.flat(),starts)
  for(let i=0;i<ix.length;i+=3)face(ix.slice(i,i+3).map(j=>[...wall[j],0]),brick)
}

function pediment(f) {
  const { face, box, length:w } = f
  const m=w/2
  for (const [l,r] of [[0,1.36],[4.29,5.78],[w-5.78,w-4.29],[w-1.36,w]]) {
    box(l,-.38,-.02,r,10.08,.155,brick)
    for(const [y,depth,col] of [[9.85,.21,shadow],[10,.29,brown],[10.13,.36,light]])
      box(l-.07,y,-.015,r+.07,y+.09,depth,col)
  }
  box(0,10.54,-.04,w,10.72,.18,brown)
  for(let x=.06;x<w-.05;x+=.14)box(x,10.77,.01,x+.072,10.91,.22,cornice)
  for(const [y,wide,t,z,color] of [[10.91,.04,.1,.24,cornice],[11.01,.08,.49,.28,brown],
    [11.5,.22,.14,.48,cornice],[11.64,.31,.25,.56,metal],[11.89,.37,.15,.65,cornice]]){
    box(-wide,y,-.14,w+wide,y+t,z,color)
  }
  // Narrow return on each sloping course gives the gable its layered silhouette.
  for(const s of [-1,1]){
    for(const [a,b,z,color] of [[-.65,-.54,.22,cornice],[-.54,-.37,.31,cornice],[-.37,-.1,.34,metal],[-.1,0,.43,cornice]]){
      const p=(j,offset,depth)=>[m+s*j*(m+.34),14.65-2.63*j+offset,depth]
      face([p(0,a,z),p(1,a,z),p(1,b,z),p(0,b,z)],color)
      face([p(0,a,z),p(1,a,z),p(1,a,-.12),p(0,a,-.12)],color,0,.6)
      face([p(0,b,z),p(1,b,z),p(1,b,-.12),p(0,b,-.12)],color)
      face([p(1,a,z),p(1,b,z),p(1,b,-.12),p(1,a,-.12)],color)
    }
  }
  const arc=(i,r,z)=>[m+r*Math.cos(i*Math.PI/20),12.01+r*Math.sin(i*Math.PI/20),z]
  for(let i=0;i<20;i++){
    face([[m,12.01,.03],arc(i,.98,.03),arc(i+1,.98,.03)],frame)
    face([arc(i,.98,.08),arc(i,1.03,.08),arc(i+1,1.03,.08),arc(i+1,.98,.08)],brown)
  }
  for(let y=.04;y<.95;y+=.09){
    const dx=Math.sqrt(.95**2-y*y)
    box(m-dx,12.01+y,.035,m+dx,12.08+y,.11,metal)
  }
}

function entrance(f){
  const {box,face,length:w}=f, m=w/2
  box(m-1.66,6.08,-.03,m+1.66,6.71,.1,brown)
  box(m-1.72,6.71,-.03,m+1.72,6.79,.19,light)
  for(const l of [1.91,11.87])box(l,2.91,-.02,l+1.99,3.27,.04,light)
  box(m-1.72,-.45,-.03,m+1.72,.18,1.01,metal)
  box(m-1.78,-.4,.98,m+1.78,.09,1.32,cornice)
  for(const s of [-1,1]){
    const x=m+s*1.275
    box(x-.375,.18,-.035,x+.375,3.05,.87,brick)
    box(x-.064,2.41,.87,x+.064,2.95,.99,frame)
    box(x-.065,2.54,.985,x+.065,2.78,1.09,cornice)
    box(x-.092,2.78,.92,x+.092,2.85,1.13,frame)
    const leaf=m+s*.45
    box(leaf-.444,.18,.02,leaf+.444,3.06,.5,timber)
    for(const [y,h] of [[.36,1.14],[1.24,1.63],[1.74,2.82]]){
      box(leaf-.333,y,.49,leaf+.333,h,.526,0x371f1b)
      box(leaf-.29,y+.052,.51,leaf+.29,h-.052,.563,0x704133)
    }
    const k=m+s*.091
    box(k-.025,1.14,.495,k+.025,1.42,.62,gold)
    for(let i=0;i<14;i++){
      const j=m+s*(2+i*.281)
      box(j-.018,-.21,1.26,j+.018,1.48,1.31,frame)
    }
    for(const y of [.22,1.31])box(Math.min(m+s*2,m+s*5.65),y,1.24,Math.max(m+s*2,m+s*5.65),y+.07,1.33,frame)
  }
  box(m-1.65,3.05,-.02,m+1.65,3.9,.87,brick)
  box(m-1.72,3.9,-.035,m+1.72,4,.98,0xbbab95)
  box(m-1.32,3.52,.86,m+1.32,3.85,.91,frame)
  for(const y of [3.53,3.81]) panel(f,m-1.31,y,m+1.31,y+.024,.927,gold)
  for(let j=-9;j<=9;j++){
    const x=m+j*.095
    face([[x-.042,3.06,.886],[x+.042,3.06,.886],[m+(j+.44)*.112,3.44,.886],
      [m+(j-.44)*.112,3.44,.886]],j%2?light:brown)
  }
  box(m-.1,3.04,.88,m+.1,3.49,.96,light)
}

export function draw(batch, spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-.68)
  shell(f,spec.fit)
  openings(f,spec.fit.lights)
  pediment(f)
  entrance(f)
}
