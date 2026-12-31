import earcut from 'earcut'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

// Fifth Avenue is at z = 0. The laser shows a lower area, not a ridge,
// inside the four gently pitched roof planes. Keep the narrow rear extension.
function shell({ face, box, length: w }) {
  const party = 0x947967, felt = 0x897f76
  const rear = [[0.48,28.5,-22.9],[3,28.5,-22.87],[3,28.5,-19],[0.4,28.5,-19]]
  const wall = (p,q,b=-1.4) => face([p,q,[q[0],b,q[2]],[p[0],b,p[2]]],party)
  const outer = [[0.04,27.8,-1.85],[w,27.8,-1.85],[19.11,27.8,-19],[0.4,27.8,-19]]
  const well = [[7,28.64,-7.8],[12.2,28.64,-7.8],[12.2,28.64,-12.6],[7,28.64,-12.6]]
  const a=[0,22.73,0], b=[w,22.73,0]
  for (let i=0; i<4; i++) {
    const j=(i+1)%4
    face([outer[i],outer[j],well[j],well[i]],felt,5)
    wall(well[i],well[j],22.93)
    if(i>0) wall(outer[i],outer[j])
    wall(rear[i],rear[j],i===2 ? 27.8 : -1.4)
  }
  face(well.map(([x,,z])=>[x,22.93,z]),0x645956,5)
  face(rear,felt,5)
  // Low rear shelves continue the mapped footprint beyond the main roof.
  for (const [l,r,h,z,t] of [[3,13,10.54,-22.87,-22.75],[13,19.12,6.34,-22.75,-22.68]]) {
    const p=[l,h,z], q=[r,h,t], s=[r,h,-19]
    face([p,q,s,[l,h,-19]],felt,5)
    wall(p,q)
    wall(q,s)
  }
  box(2.1,27.7,-6.95,4.15,30.5,-3.25,party)
  box(15.95,27.7,-7.55,17.87,30.65,-5.12,party)
  for (const [p,q] of [[a,outer[0]],[b,outer[1]]]) wall(p,q)
}

const stone = 0xd9cdbd, ivory = 0xf4e9d6, ash = 0xc5b6a4, shadow = 0x887967
const frame = 0x373432, bronze = 0x665142, glass = 0x35434d

// The central three carved panels sit on a projecting slab. The two shorter
// runs have just one broad panel each. Model the dark slots as blind recesses.
function balustrade(f, bays) {
  for (const x of bays) {
    const center = x === bays[1]
    const pitch = center ? 1.2 : .88
    const front = center ? .58 : .22
    const back = center ? .37 : .025
    const b = center ? 10.9 : 10.8, t = center ? 11.37 : 11.28
    const r = 1.5 * pitch
    if (center) {
      trimBands(f, x-2.13, x+2.13, [
        [10.32,10.47,.1,.18,.61,ash],
        [10.47,10.64,.2,.17,.69,ivory],
        [10.64,b,0,0,front,stone],
        [b,t,0,0,back-.02,ash],
        [t,11.51,.065,0,.66,ivory],
      ])
      bars(f, { x:x-.63, count:2, pitch:1.26 }, [
        [.105,9.99,10.36,.08,.42,ash],
        [.132,10.19,10.38,.27,.56,stone],
      ])
    } else {
      trimBands(f, x-r, x+r, [
        [10.58,b,.02,0,.19,stone],
        [t,11.38,.02,0,.28,stone],
      ])
    }
    panel(f, x-r, b, x+r, t, back, center ? bronze : shadow)
    bars(f, { x:x-r, count:4, pitch }, i => {
      const edge = i === 0 || i === 3
      const half = center ? (edge ? .165 : .11) : .075
      return [[half,b,t,back-.01,front,stone]]
    })
    bars(f, { x:x-pitch, count:3, pitch }, i => {
      const half = center ? .225 : i === 1 ? .19 : .105
      return [
        [half,b,t,back-.01,front,stone],
        [half+.068,b+.16,t-.16,front-.01,front+.055,ivory],
      ]
    })
  }
}

// Two tiers sharing one deep opening, with an iron beam below the rail.
function ironLights(f, x) {
  const l=x-1.21, r=x+1.21
  for (const [b,t] of [[11.47,14.02],[14.34,17.58]]) {
    sashFrame(f, l, b, r, t, {
      stiles: [.082,-.217,-.095,frame],
      rails: [.105,-.215,-.076,frame], at: [t-.12],
    })
  }
  panel(f, l, 16.79, r, 17.5, -.194, 0x25282c)
  trimBands(f, l, r, [
    [13.92,14.08,0,-.208,.074,frame],
    [14.08,14.27,.02,-.218,.19,frame],
    [14.27,14.35,.05,-.203,.235,frame],
    [16.7,16.81,0,-.21,.025,frame],
  ])
  bars(f, { x:x-.61, count:2, pitch:1.22 }, [
    [.126,14.35,14.83,.065,.268,frame],
    [.154,14.8,14.93,.046,.285,frame],
    [.107,16.64,16.88,.023,.143,frame],
    [.123,17.42,17.58,-.1,.135,frame],
  ])
}

function front(f) {
  const { length: w, face, box } = f
  const pane = (l,b,r,t,z,c,kind=0) => face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,kind)
  const block = (x,r,b,t,z,c) => box(x-r,b,-0.015,x+r,t,z,c)
  const band = (b,t,z,c) => box(-0.02,b,-0.01,w+0.02,t,z,c)
  const bays = [5.83,9.5,13.17], ends = [2.26,16.86]
  const cuts = []
  // Keep jambs, heads and sills wherever the openings cut through the front.
  function opening(x,r,b,t,depth,c=glass) {
    const l=x-r, a=x+r, points=[[l,b],[a,b],[a,t],[l,t]]
    cuts.push(points)
    pane(l,b,a,t,-depth,c,9.375)
    for (const [i,p] of points.entries()) {
      const q=points[(i+1)%4]
      face([[...p,0],[...q,0],[...q,-depth],[...p,-depth]],i===0?ash:shadow)
    }
  }
  function cross(x,r,y,d) { pane(x-r,y-.045,x+r,y+.045,-d+.035,frame) }
  function hood(x,r,y) {
    block(x,r+.16,y,y+.2,.135,ash)
    block(x,r+.29,y+.2,y+.31,.36,ivory)
    for (const u of [x-r-.11,x+r+.11]) {
      block(u,.076,y-.48,y+.14,.18,ash)
      block(u,.115,y-.1,y+.18,.29,stone)
    }
  }
  for (const x of ends) {
    opening(x,.77,.02,3.28,.29)
    cross(x,.77,2.12,.29)
    pane(x-.054,.02,x+.054,2.12,-.22,frame)
    hood(x,1.01,3.75)
    for (const u of [x-.91,x+.91]) block(u,.135,.02,3.77,.14,ivory)
    block(x,.86,3.28,3.75,.096,stone)
    for (const [b,t,r] of [[4.35,5.41,.62],[7.04,9.71,.64],[11.44,13.86,.62],[15.36,16.84,.65],[18.85,20.98,.51]]) {
      opening(x,r,b,t,.24)
      if(b>6) cross(x,r,b+.48*(t-b),.24)
      if (b===15.36) pane(x-.042,b,x+.042,t,-.19,frame)
      block(x,r+.13,b-.084,b,.22,ivory)
      if (b===11.44) hood(x,.83,14.25)
    }
  }
  for (const x of [5.58,9.46,13.34]) {
    opening(x,1.28,.013,3.92,.38)
    block(x,1.29,3.92,5.46,.104,0xb4a99b)
    block(x,1.32,5.39,5.49,.24,shadow)
  }
  for (const x of [8.54,9.46,10.38]) box(x-.088,.015,-.37,x+.088,3.17,-.19,bronze)
  box(8.43,3.05,-.37,10.49,3.21,-.18,bronze)
  box(8.43,.015,-.37,10.49,.35,-.18,bronze)
  for (const x of [8.29,10.63]) box(x-.132,.02,-.37,x+.132,3.92,.04,ash)
  for (const y of [.63,1.15,1.67,2.19,2.71,3.23,3.75,4.27,4.79,5.31,5.83,6.35,7.16,7.69,8.22,8.75,9.28,9.81]) {
    for(const [l,r] of [[0,1.25],[3.17,4.25],[14.67,15.82],[17.74,w],...(y<6.4?[[6.9,8.12],[10.78,12.01]]:[])])
      pane(l,y,r,y+.034,.008,shadow)
  }
  for (const x of bays) {
    for (const [b,t,r,bar] of [[7.03,9.73,1.19,8.31],[11.47,17.58,1.21,12.36],[18.87,21.02,1.21,19.63]]) {
      opening(x,r,b,t,.22)
      cross(x,r,bar,.22)
      if(b===11.47) cross(x,r,15.49,.22)
      for (const u of [x-.61,x+.61]) {
        box(u-.075,b,-.21,u+.075,t,.094,frame)
        if(b!==11.47) {
          block(u,.115,b,t-.18,.145,ash)
          block(u,.171,t-.18,t,.217,ivory)
        }
      }
    }
    // Dark iron sill and thin rail at the mid-height of each paired recess.
    ironLights(f, x)
    for (const y of [14.46,14.91]) box(x-1.25,y,.123,x+1.25,y+.054,.26,frame)
    for (let i=-7;i<=7;i++) {
      const u=x+i*.163
      pane(u-.023,14.3,u+.023,14.93,.219,frame)
      if(i%2) face([[u-.108,14.68,.22],[u,14.86,.22],[u+.108,14.68,.22],[u,14.5,.22]],frame)
    }
  }
  balustrade(f, bays)
  for (const x of [4.28,7.665,11.335,14.72]) {
    const r = x<5 || x>14 ? .24 : .45
    for(const [b,t] of [[11.45,17.58],[18.86,21.02]]) {
      block(x,r,b,t,.158,stone)
      block(x,r+.09,b,b+.17,.225,ash)
      block(x,r+.08,t-.19,t,.25,ivory)
      if (b>18) for(let i=-2;i<=2;i++) pane(x+i*r*.32-.025,b+.24,x+i*r*.32+.025,t-.26,.169,ash)
    }
  }
  for(const line of [[5.83,5.92,.23,ash],[6.51,6.635,.31,ash],[6.635,6.75,.58,ivory],
    [9.76,10.11,.123,ash],[10.11,10.38,.31,stone],[10.38,10.59,.4,ivory],[11.38,11.48,.32,stone],
    [17.57,17.78,.132,ivory],[18.24,18.41,.267,ash],[18.41,18.69,.377,stone],[18.69,18.85,.476,ivory],
    [21.02,21.23,.178,ash],[21.23,21.45,.33,stone],[21.45,21.75,.4,shadow],[21.75,22.31,.46,ash],
    [22.31,22.55,.94,stone],[22.55,22.73,1.08,ivory]]) band(...line)
  for (let i=0;i<81;i++) block(.16+.234*i,.061,21.52,21.77,.47,ivory)
  for (let i=0;i<41;i++) block(.157+.468*i,.106,21.86,22.31,.824,stone)
  for (const x of [7.59,11.42]) {
    block(x,.132,8.98,10.06,.364,ash)
    block(x,.218,9.35,10.24,.496,stone)
    block(x,.262,9.85,10.39,.63,ivory)
  }
  // Suspended cartouche above the door, without lettering.
  block(9.48,1.19,5.86,6.49,.35,ash)
  for(let i=-10;i<=10;i++) {
    const x=9.48+i*.231,y=5.87+Math.abs(i)*.049
    face([[x-.144,y,.38],[x,y+.217,.43],[x+.144,y,.38],[x,y-.136,.452]],ivory)
  }
  const outline=[[0,0],[w,0],[w,22.73],[0,22.73]]
  const vertices=outline.concat(...cuts)
  const idx=earcut(vertices.flat(),cuts.map((_,i)=>4+4*i))
  for(let i=0;i<idx.length;i+=3) face(idx.slice(i,i+3).map(j=>[...vertices[j],0]),stone)
  pane(0,-1.4,w,0,0,ash)
}

function mansard({ face, box, length:w }) {
  const lead=0x849492
  face([[0,22.73,0],[w,22.73,0],[w,29.15,-1.69],[.04,29.15,-1.69]],0x636477)
  face([[.04,29.15,-1.69],[w,29.15,-1.69],[w,27.8,-1.85],[.04,27.8,-1.85]],lead)
  for(const y of [27.94,28.17,29.04]) {
    const z=-(y-22.73)*.263
    box(.04,y,z-.08,w,y+.127,z+.14,lead)
  }
  for(const x of [4,15.04]) {
    box(x-1.45,23.57,-1.02,x+1.45,26.37,-.305,lead)
    box(x-1.14,23.86,-.33,x+1.14,26.16,-.244,glass,9.375)
    for(const u of [x-.454,x+.454]) box(u-.067,23.8,-.26,u+.067,26.16,-.161,frame)
    box(x-1.16,24.4,-.25,x+1.16,24.53,-.15,frame)
  }
  box(.02,22.73,-.556,w,23.745,.033,stone)
  box(.02,23.61,-.54,w,23.79,.222,ivory)
  box(7.13,22.73,-1.91,11.92,28.26,.116,ash)
  box(8.27,22.85,.1,10.77,27.58,.17,glass,9.375)
  for(const x of [8.967,10.073]) box(x-.091,22.82,.13,x+.091,27.6,.386,stone)
  for(const y of [24.18,25.14,26.76]) box(8.27,y,.155,10.77,y+.096,.247,frame)
  for(const x of [7.38,7.86,11.18,11.66]) {
    box(x-.189,22.81,.088,x+.189,27.28,.436,ivory)
    box(x-.246,27.24,.067,x+.246,27.57,.566,stone)
  }
  box(7.11,27.58,-1.88,11.95,28.16,.55,stone)
  for (const x of [2.12,9.52,16.92]) {
    const big=x===9.52,y=big?28.15:23.69,r=big?2.63:1.68
    if (!big) box(x-r,y-1,-.46,x+r,y,.28,ash)
    box(x-r,y,-.56,x+r,y+.22,.496,ivory)
    face([[x-r,y+.22,.22],[x,y+1.32,.22],[x+r,y+.22,.22]],ash)
    for (const s of [-1,1]) {
      const z=big?-1.88:-.5
      face([[x+s*r,y+.22,.22],[x,y+1.32,.22],[x,y+1.32,z],[x+s*r,y+.22,z]],shadow)
    }
    for(const s of [-1,1]) {
      face([[x+s*r,y+.22,.41],[x,y+1.32,.41],[x,y+1.57,.41],[x+s*r,y+.44,.41]],ivory)
      for(let i=0;i<3;i++) {
        const u=x+s*(.48+i*.16)
        box(u-.098,y+.49-i*.11,.25,u+.098,y+1.05-i*.13,.621,stone)
      }
    }
    for(const [z,radius,c] of [[.62,.56,ivory],[.644,.41,ash]]) {
      const pt=i=>[x+radius*Math.cos(i*Math.PI/8),y+1+radius*Math.sin(i*Math.PI/8),z]
      for(let i=0;i<16;i++) face([[x,y+1,z],pt(i),pt(i+1)],c)
    }
    box(x-.148,y+1.49,.061,x+.148,y+1.886,.564,ash)
  }
}

export function draw(batch,{ring}) {
  const f=rowFrame(batch,ring[0],ring[1],-.68)
  shell(f)
  front(f)
  mansard(f)
}
