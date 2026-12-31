import earcut from 'earcut'
import { bars } from '../../kit/bars.js'
import { cappedSteps } from '../../kit/entrances.js'
import { sweptRail } from '../../kit/profiles.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// St Theresa: the south face folds back either side of the central campanile.
const brick=0xc18a5e, side=0xa67250, edge=0xd59969, lintel=0xd2b894
const shadow=0x62493a, glass=0x57606b, lead=0x978e7c, bronze=0x463a32, stone=0xe5d9be
const base=.84

function shell(f,p,planes) {
  // Local point pairs are (x, inward distance). Heights include the 0.79 m
  // from sidewalk to forecourt; keep the lower west extension separate.
  const point=([x,d],h)=>[x,typeof h==='function' ? h(x,d) : h,-d]
  function plane(poly,h,color) {
    const ix=earcut(poly.flat())
    for (let i=0;i<ix.length;i+=3) f.face(ix.slice(i,i+3).map(j=>point(poly[j],h)),color,5)
  }
  function wall(poly,top,bottom=-1.1) {
    for (let i=1;i<poly.length;i++) {
      const a=poly[i-1],b=poly[i]
      f.face([point(a,bottom),point(b,bottom),point(b,top),point(a,top)],side)
    }
  }
  const [nave,rear,west,east]=planes.map(([a,b,c])=>(x,d)=>a*x+b*d+c+.79)
  const between=(a,b,d)=>[a[0]+(d-a[1])*(b[0]-a[0])/(b[1]-a[1]),d]
  const onBack=x=>[x,p[13][1]+(x-p[13][0])*(p[12][1]-p[13][1])/(p[12][0]-p[13][0])]
  const left=between(p[22],p[21],2.56), right=between(p[9],p[10],2.56)
  const l=[p[21][0],27.8],r=between(p[9],p[10],27.8),a=[3.77,27.8],b=[18.28,27.8]
  const la=onBack(l[0]),aa=onBack(a[0]),bb=onBack(b[0])
  const returns=[p[21],...p.slice(13,21).reverse(),la]
  plane(returns,4.14,0x645b54)
  wall(returns,4.14)
  plane([left,right,r,l,p[21]],nave,0x726661)
  wall([p[22],p[21],l],nave)
  wall([p[9],r],nave)
  plane([l,a,aa,la],west,0x675c54)
  plane([a,b,bb,aa],rear,0x827871)
  plane([b,r,p[10],p[11],p[12],bb],east,0x76665a)
  wall([l,la,aa],west)
  wall([r,p[10],p[11],p[12],bb],east)
  wall([a,aa,bb,b],rear)
  wall([l,r],nave,7)
  // Slender left and right roof strips under the two angled brick wings.
  for (const [i,j,k,t] of [[22,0,1,left],[9,8,7,right]]) {
    const h=(x,d)=>13.08-.87*d
    plane([p[i],p[j],p[k],t],h,0x986f52)
    wall([p[i],t],h,nave)
  }
  wall([left,right],nave,10.47)
  plane([p[1],p[7],right,left],10.75,0x775e4c)
}

function aperture(f,x,w,d,b,h,depth) {
  const {box,face}=f
  const z=-d-depth, a=x-w/2, c=x+w/2
  face([[a,b,z],[c,b,z],[c,h,z],[a,h,z]],glass,9.375)
  for (const s of [a,c]) face([[s,b,z],[s,h,z],[s,h,-d],[s,b,-d]],shadow)
  for (const y of [b,h]) box(a,y-.045,z,c,y+.045,-d+.04,lintel)
  const n=Math.max(1,Math.round((h-b)/1.25))
  for (let i=1;i<n;i++) {
    const y=b+i*(h-b)/n
    box(a,y-.026,z,c,y+.026,z+.063,lead)
  }
  for (let i=0;i<n;i++) {
    const l=i%2 ? x-.125*w : x+.125*w
    const bot=b+i*(h-b)/n,top=b+(i+1)*(h-b)/n
    box(l-.012,bot,z,l+.012,top,z+.025,lead)
    box(a,bot+.28,z,c,bot+.307,z+.033,lead)
    box(x-.014,bot+.29,z,x+.014,top-.15,z+.034,lead)
  }
}

function gate(f,x,w,d,b,t,n) {
  const {box}=f
  for (let j=0;j<=n;j++) {
    const c=x-w/2+w*j/n
    box(c-.022,b,-d,c+.022,t,-d+.04,lead)
    if (j<n) {
      const e=c+w/n
      for (let i=0;i<4;i++) {
        const y=b+(t-b)*(i+.25+((i+j)%2)*.26)/4
        box(c,y,-d,e,y+.034,-d+.043,lead)
        if ((i+j)%3===0) box(c+(e-c)*.44,y-.17,-d,c+(e-c)*.55,y+.19,-d+.045,lead)
      }
    }
  }
}

function entrance(f,x,left,right) {
  const {box,face}=f, d=2.09
  // Paired dark doors and a full-height leaded light on each side.
  box(left,-.95,-2.6,x-.87,10.79,-d,brick)
  box(x+.87,-.95,-2.6,right,10.79,-d,brick)
  box(x-.87,-.95,-2.6,x+.87,base,-d,side)
  box(x-.87,4.44,-2.58,x+.87,10.78,-d-.35,shadow)
  aperture(f,x,1.74,d,4.46,10.66,.29)
  for (const s of [-1,1]) {
    const mid=x+s*.43
    box(mid-.427,base,-2.44,mid+.427,4.4,-2.32,bronze)
    box(x+s*.14-.027,1.77,-2.3,x+s*.14+.027,2.19,-2.24,lead)
    for (let j=0;j<5;j++) {
      const h=1.25+.677*j
      face([[mid-.084,h,-2.316],[mid,h+.13,-2.316],[mid+.084,h,-2.316],[mid,h-.13,-2.316]],lead)
    }
  }
  for (const mid of [x-1.65,x+1.65]) {
    box(mid-.26,0,-d,mid+.26,11.75,-1.54,brick)
    box(mid-.28,11.7,-d,mid+.28,11.81,-1.51,edge)
  }
  box(left,10.52,-2.58,right,10.82,-1.71,lintel)
  gate(f,x,3.12,1.85,10.83,11.49,14)
  box(x-1.56,11.47,-1.9,x+1.56,11.53,-1.78,lead)
  if (x<10) {
    // Plaques: indicate fields only, no readings of the small type.
    box(x-1.94,1.95,-1.47,x-1.13,3.42,-1.41,stone)
    box(x-1.8,2.11,-1.4,x-1.27,3.3,-1.39,side)
  }
}

function steps(f,l,r,rails) {
  const {box}=f
  box(l,-.94,-2.47,r,base,3.47,0xad9b89)
  cappedSteps(f,{
    start:3.47, height:base, risers:6, run:.295, bottom:-.9, thickness:.046, nosing:.025,
    body:[l,r,0x948275], tread:[l,r,0xc3b29c],
  })
  for (const x of rails) {
    const height=sweptRail(f,x,{
      path:[[3.33,1.77],[4.9,1.01]],
      section:[[-.034,-.035,lead],[.034,-.035,stone],[.034,.035,stone],[-.034,.035,stone]],
    })
    for (const z of [3.37,4.1,4.86]) box(x-.032,.06,z-.032,x+.032,height(z),z+.032,lead)
  }
}

// The dark screens stand just ahead of the bottom tread. Leave the two
// approaches open; only the broad panel in front of the bed has a mid-post.
function screen(f,l,r,h,n,split=false) {
  const iron=0x423a34
  bars(f,{x:l,count:n+1,span:r-l,divisions:n},i=>{
    const post=i===0 || i===n || (split && i===n/2)
    return post ? [[.054,-.05,h+.03,4.98,5.08,iron]] : [[.022,.07,h,5,5.044,iron]]
  })
  for (const y of [.14,1.06,h-.16]) f.box(l,y,4.974,r,y+.052,5.014,iron)
}

function forecourt(f) {
  const {box}=f, l=9.79, r=13.28
  steps(f,3.01,l,[3.16,7.42,9.54])
  steps(f,r,19.86,[13.43,15.75,19.71])
  // Separate the raised planting bed from the two lower landings. The
  // front lip follows the ~1.12 m band of returns under the center screen.
  box(l,-.9,-.36,r,1.02,4.86,0x806452)
  box(l,1.02,1.74,r,1.12,4.92,0xb8a585)
  box(l+.1,1.12,2.38,r-.1,1.18,4.74,0x5a4b37)
  for (const x of [10.36,12.66]) {
    profile(f,x,3.24,[[1.14,.27,.35],[1.53,.49,.66],[1.99,.37,.48],[2.11,.012,.016]],0x48512c,6)
  }
  box(l+.16,1.18,4.06,r-.16,1.36,4.59,0x566235)
  screen(f,4.46,5.63,2,8)
  screen(f,l,r,2.15,24,true)
  screen(f,17.4,18.68,2.28,8)
  // More open ironwork continues east. Stop at the edge of the flight.
  bars(f,{x:18.68,first:1,count:6,span:1.18,divisions:7},[[.018,.07,2.28,5,5.044,0x53483e]])
  box(19.81,-.05,4.98,19.91,2.31,5.08,0x423a34)
  for (const y of [.14,1.06,2.12]) box(18.68,y,4.974,19.86,y+.052,5.014,0x53483e)
}

function wing(f,p,i,j,left,right) {
  const [a,b]=[p[i],p[j]], {box,face}=f
  const pt=([x,d],h)=>[x,h,-d]
  face([pt(a,-.99),pt(b,-.99),pt(b,13.08-.87*b[1]),pt(a,13.08-.87*a[1])],brick)
  const mid=(left+right)/2, w=.55
  // Corner blades frame a thin uninterrupted window between them.
  box(left,-.98,-.56,mid-w/2,13.07,.13,edge)
  box(mid+w/2,-.98,-.56,right,13.07,.13,brick)
  box(mid-w/2,-.96,-.53,mid+w/2,4.38,.11,side)
  aperture(f,mid,w,-.08,4.42,11.36,.27)
  box(mid-w/2,11.4,-.52,mid+w/2,12.05,.06,lintel)
  gate(f,mid,w,-.01,12.06,12.8,3)
}

// Turned sections used for the bell mouth, plinth, mantle and veiled head.
function profile({face},x,z,sections,color,n=10) {
  const ring=([h,w,d,dx=0])=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n
    return [x+dx+w*Math.cos(a),h,z+d*Math.sin(a)]
  })
  let p=ring(sections[0])
  for (const s of sections.slice(1)) {
    const q=ring(s)
    for (let i=0;i<n;i++) {
      const j=(i+1)%n
      face([p[i],p[j],q[j],q[i]],color,0,.88+.12*Math.cos(2*Math.PI*i/n))
    }
    p=q
  }
}

function statue(f,x) {
  const {box}=f
  profile(f,x,2.08,[[1.12,.07,.09],[3.86,.22,.19],[4.19,.47,.36],[4.31,.48,.37]],lintel,8)
  box(x-.33,4.29,1.78,x+.33,4.42,2.41,stone)
  profile(f,x,2.12,[[4.42,.23,.16],[4.76,.26,.2],[6.16,.32,.24],[6.57,.35,.24],[6.77,.15,.14]],stone)
  profile(f,x,2.11,[[6.55,.18,.18],[6.95,.17,.16],[7.16,.12,.13],[7.2,.03,.04]],stone)
  for (const s of [-1,1]) {
    profile(f,x+s*.23,2.25,[[6.02,.085,.105,-s*.083],[6.14,.12,.145],[6.5,.1,.13],[6.62,.051,.073]],stone,6)
    box(x+s*.129-.02,4.72,2.27,x+s*.129+.02,6.04,2.37,lintel)
  }
  box(x+.22,5.66,2.33,x+.29,7.62,2.4,stone)
  box(x+.037,7.31,2.32,x+.47,7.39,2.41,stone)
}

function campanile(f,x) {
  const {box}=f
  for (const s of [-1,1]) {
    const blade=x+s*2.37, fin=x+s*.84, bay=x+s*1.67
    box(blade-.24,-.93,-2.6,blade+.24,17.2,.44,brick)
    box(fin-.344,-.94,-1.54,fin+.344,24.14,1.96,side)
    box(fin-.285,-.95,1.9,fin+.285,24.72,2.07,edge)
    box(fin-.26,24.67,1.65,fin+.26,28.13,2.11,brick)
    box(bay-.46,-.91,-2.59,bay+.46,10.7,-.39,shadow)
    aperture(f,bay,.9,-.15,.81,10.77,.2)
    for (const h of [3.66,10.5,14.5]) box(bay-.48,h,-1.05,bay+.48,h+.59,.28,lintel)
    gate(f,bay,.94,-.09,11.09,14.51,5)
  }
  box(x-.5,-1,-2.6,x+.5,4.21,1.78,brick)
  aperture(f,x,.99,-1.85,4.21,10.63,.18)
  box(x-.5,10.54,-1.1,x+.5,11.22,1.81,lintel)
  gate(f,x,1.02,-1.72,11.22,14.87,6)
  box(x-.5,14.86,-1.06,x+.5,15.53,1.84,lintel)
  box(x-.5,17.08,-.91,x+.5,17.72,1.73,shadow)
  profile(f,x,1.43,[[15.79,.47,.46],[15.91,.46,.45],[16.16,.31,.31],[16.78,.25,.25],[16.89,.1,.1]],0x322c2a)
  box(x-.085,15.72,1.36,x+.085,17.15,1.52,bronze)
  box(x-.5,23.36,-1.42,x+.5,24,1.74,side)
  statue(f,x)
}

export function draw(batch,{ring,fit}) {
  const [a,b]=[ring[0],ring[9]], unit=TILE/4096
  const f=rowFrame(batch,a,b,-.68)
  const u=(b[0]-a[0])*unit/f.length, v=(b[1]-a[1])*unit/f.length
  const p=ring.map(([x,z])=>[unit*((x-a[0])*u+(z-a[1])*v),unit*((x-a[0])*v-(z-a[1])*u)])
  shell(f,p,fit.planes)
  wing(f,p,0,1,p[22][0],0)
  wing(f,p,7,8,p[8][0],p[9][0])
  entrance(f,6.01,2.93,8.97)
  entrance(f,16.45,13.86,19.86)
  campanile(f,11.41)
  forecourt(f)
}
