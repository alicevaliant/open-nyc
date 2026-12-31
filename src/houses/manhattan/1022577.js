import earcut from 'earcut'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { rectReveal } from '../../kit/sash.js'
import { archHead } from '../../kit/arches.js'

const stone = 0xc5af91, ribs = 0xe5d3b4, buff = 0xaa9071, shadow = 0x725c4b
const metal = 0x483d38, glass = 0x384048, roof = 0x766f68, copper = 0x73968c

// Keep the map wall below the photographed shaft: original winding, bay UV,
// 29-floor pitch, BIN brick finish and BBL use. Same treatment on West 41st.
function generated(batch, left, right, h, front = false, party = false) {
  const dx = left[0] - right[0], dz = left[1] - right[1], len = Math.hypot(dx, dz)
  const plan = wallPlan(len * TILE / 4096, 132, 1, front ? 12 : 0, 29, 1918, 'lobby', 'retail')
  if (party) plan.code -= 1 / 16 // side to blank; retain the same bay phase and pitch.
  const sun = (-dz * 0.86 - dx * 0.51) / len
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const v = ([x, z], y, u) => batch.vertex(x*TILE/4096, y, z*TILE/4096, 0xb37860,
    2 + light * (0.75 + 0.25 * (y + 2) / 134), plan.code, u)
  const l = plan.left, r = l + plan.bays
  batch.quad(v(right,-2,l), v(left,-2,r), v(left,h-0.68,r), v(right,h-0.68,l))
}

export function draw(batch, spec) {
  const { ring } = spec
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: w } = frame
  const [[a, b], [c, d]] = ring
  const k = (TILE / 4096) ** 2 / w
  const plan = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * k,
    ((z - b) * (c - a) - (x - a) * (d - b)) * k,
  ])
  const { shoulder, deck, peak, ridgeX, wing, back, plant } = spec.fit
  const start = 18.3
  function point([x,z],y) { return [x,y,z] }
  function plate(list,h) {
    const idx = earcut(list.flat())
    for (let i = 0; i < idx.length; i += 3)
      face(idx.slice(i,i+3).map(j => point(list[j],h)),roof,5)
  }
  function band(p,q,b,t,c,light=1) {
    face([point(p,b), point(q,b), point(q,t), point(p,t)],c,0,light)
  }
  // Preserve the widening footprint at the back, not a through-block tower.
  const east = z => [plan[9][0] * z / plan[9][1], z]
  const joint = east(plan[2][1]), step = east(plan[6][1])
  const endL = east(-58.3), endR = [plan[7][0] + 0.08, -58.3]
  generated(batch,ring[0],ring[1],start,true)
  generated(batch,ring[8],ring[9],39.9,true)
  generated(batch,ring[9],ring[0],start,false,true)
  generated(batch,ring[1],ring[2],shoulder,false,true)
  for (let i = 2; i < 7; i++) generated(batch,ring[i],ring[i+1],i === 6 ? back : wing,false,i >= 2 && i <= 4)
  plate([joint, ...plan.slice(2,7), step],wing)
  band(step,plan[6],wing,back,stone)
  plate([step,plan[6],plan[7],endR,endL],back)
  band(endL,endR,39.9,back,stone)
  plate([endL,endR,plan[8],plan[9]],39.9)
  for (const [p,q,h] of [[joint,step,wing],[step,endL,back],[endL,plan[9],39.9]])
    band(p,q,start,h,stone)
  generated(batch,ring[7],ring[8],39.9)
  band(plan[7],endR,39.9,back,stone)
  box(18.9,wing-0.1,-43.02,27.35,44.4,-37,roof,5)
  box(12.65,back-0.1,-55.1,16.15,plant,-44.1,roof,5)
  band(joint,plan[2],wing,shoulder,buff)
  plate([plan[0],plan[1],plan[2],joint],shoulder)
  // Two separate setbacks: first the upper part of the shaft, then the
  // narrower roof block and its measured east/west pitches.
  // Leave the east face open for the recessed arch on the flank.
  const terrace = [[2.1,-1.25],[w-2.1,-1.25],[w-2.1,-27.75],[2.1,-27.75]]
  for (let i = 0; i < 3; i++)
    band(terrace[i],terrace[i+1],shoulder,deck,stone,[1,0.83,0.82][i])
  face(terrace.map(p => point(p,deck)),stone,0,1.06)
  const eave = peak - 4, l = ridgeX-4, r = ridgeX+4
  box(l,deck-0.1,-25.6,r,eave,-4.5,buff)
  const nw = [r,eave,-4.5], ne = [l,eave,-4.5], se = [l,eave,-25.6], sw = [r,eave,-25.6]
  const n = [ridgeX,peak,-8.5], s = [ridgeX,peak,-21.6]
  for (const plane of [[nw,ne,n],[ne,se,s,n],[se,sw,s],[sw,nw,n,s]]) face(plane,roof,5)
  band(plan[0],plan[1],start,shoulder,buff)
  front(frame,start,shoulder,deck)
  flank(frame,start,shoulder,deck)
}

function front(frame, base, shoulder, deck) {
  const { face, box, length: w } = frame
  const pane = (l,b,r,t,z,c,k=0) => face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,k)
  const bay = (x,b,h,z,r,back) => {
    const l = x-r, t = x+r, rail = b+h*0.52
    // Join the stiles and sill to the backing, with a return to the glass.
    rectReveal(frame,l-0.055,b-0.11,t+0.055,b+h,{
      from: back, to: z+0.04, color: metal, light: [0.56,0.83,1,0.74],
    })
    const a = l+0.055, c = t-0.055
    for (const j of [a,c]) face([[j,b,z],[j,b+h,z],[j,b+h,z+0.04],[j,b,z+0.04]],metal)
    face([[a,b,z],[c,b,z],[c,b,z+0.04],[a,b,z+0.04]],ribs)
    pane(a,b,c,b+h,z,glass,9.375)
    pane(a,rail,c,rail+0.084,z+0.025,metal)
    for (const y of [rail,rail+0.084])
      face([[a,y,z],[c,y,z],[c,y,z+0.025],[a,y,z+0.025]],metal)
    for (const j of [l,t]) pane(j-0.055,b,j+0.055,b+h,z+0.04,metal)
    pane(l-0.055,b-0.11,t+0.055,b,z+0.04,ribs)
  }
  const bays = [1.36,3.02,5.48,7.44,9.4,11.78,13.44]
  // Rectification gives a roughly 4.35 m repeat between the small relief
  // panels, resolving two side bays either side of three wider middle bays.
  const row = 4.36
  for (const [i,x] of bays.entries()) {
    const r = i < 2 || i > 4 ? 0.59 : 0.69
    pane(x-r-0.1,base,x+r+0.1,78.9,0.05,shadow)
    for (let j = 0; j < 14; j++) {
      const y = base + row*j
      bay(x,y+0.26,2.74,0.096,r,0.05)
      // Join each narrow light face to its wider shadow at the panel.
      // The lower returns are visible from the sidewalk.
      rectReveal(frame,x-r,y+3.09,x+r,y+3.96,{
        from: 0.05, to: 0.112, color: shadow,
      })
      pane(x-r,y+3.09,x+r,y+3.96,0.112,buff)
      for (const dx of [-0.37,0,0.37]) {
        const strip = (r,b,t,z) => [
          [x+dx-r,y+b,z],[x+dx+r,y+b,z],[x+dx+r,y+t,z],[x+dx-r,y+t,z],
        ]
        const foot = strip(0.116,3.14,3.86,0.112), top = strip(0.052,3.17,3.77,0.19)
        for (let k = 0; k < 4; k++) {
          const next = (k+1)%4
          face([foot[k],foot[next],top[next],top[k]],shadow)
        }
        face(top,ribs)
      }
    }
    bay(x,80.64,5.86,0.096,r,0)
    box(x-r,87.03,0.03,x+r,88.6,0.24,stone)
    for (const dx of [-0.36,0,0.36]) pane(x+dx-0.1,87.36,x+dx+0.1,88.27,0.28,shadow)
  }
  for (const x of [2.19,6.46,8.42,12.61]) {
    box(x-0.15,base,0,x+0.15,87.43,0.37,stone)
    box(x-0.08,79.46,0.33,x+0.08,87.74,0.54,ribs)
  }
  for (const y of [base,79.46,88.82]) {
    box(0,y-0.4,0,w,y,0.46,shadow)
    box(0,y,0,w,y+0.32,0.58,ribs)
  }
  for (const x of [0.29,4.16,10.52,w-0.29]) {
    box(x-0.38,base,0,x+0.38,shoulder,0.57,stone)
    box(x-0.2,base,0.5,x+0.2,shoulder+0.32,0.74,ribs)
    for (const y of [79.5,88.86]) box(x-0.5,y-0.18,0,x+0.5,y+0.31,0.88,ribs)
    if (x < 1 || x > w-1) {
      box(x-0.43,shoulder,-0.64,x+0.43,shoulder+1.05,0.39,buff)
      for (const dx of [-0.22,0.22])
        box(x+dx-0.14,shoulder+1,-0.46,x+dx+0.14,shoulder+2.28,0.18,copper)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = w/2 + (i-2)*1.94
    pane(x-0.76,shoulder,x+0.76,110.62,-1.19,shadow)
    for (let j = 0; j < 5; j++) bay(x,91.1+j*4.08,3.02,-1.15,0.64,-1.19)
    for (const dx of [-0.32,0.32]) pane(x+dx-0.2,111.35,x+dx+0.2,112.28,-1.17,metal)
  }
  for (let i = 0; i < 6; i++) {
    const x = w/2 + (i-2.5)*1.94
    box(x-0.22,shoulder,-1.27,x+0.22,deck,-0.72,ribs)
    box(x-0.35,110.4,-1.27,x+0.35,110.87,-0.59,buff)
  }
  box(2.11,deck-0.32,-1.25,w-2.11,deck,-0.54,ribs)
}

function flank({ face, box }, base, shoulder, deck) {
  const sheet = (l,b,r,t,x,c,k=0) => face([[x,b,-l],[x,b,-r],[x,t,-r],[x,t,-l]],c,k)
  // East light strip, in shadow behind the two flanking screens. Model
  // the visible bars but do not infer the interior arrangement behind them.
  const l = 13.85, r = 18.38, m = (l+r)/2
  for (const [s,e] of [[0,l],[r,28.97]]) sheet(s,base,e,shoulder,0,stone)
  for (const d of [l,r])
    face([[0,base,-d],[1,base,-d],[1,78.11,-d],[0,78.11,-d]],shadow)
  sheet(l,base,r,78.11,1,metal)
  for (const y of [base,78.11]) face([[0,y,-l],[0,y,-r],[1,y,-r],[1,y,-l]],shadow)
  for (let j = 0; j < 6; j++) {
    const y = 27.64 + 8.72*j
    box(0.16,y,-r-0.04,1.02,y+0.47,-l+0.04,shadow)
    box(0.12,y+0.45,-r-0.02,0.98,y+0.62,-l+0.02,0x627071)
  }
  for (const d of [2.66,4.87,5.64,7.17,11.74,12.9,l,r,19.24,20.04,24.8,26.31,28.49]) {
    box(-0.23,base,-d-0.115,0.14,shoulder,-d+0.115,buff)
    sheet(d-0.08,base,d+0.08,shoulder,-0.246,ribs)
  }
  for (const d of [6.4,25.51]) {
    for (const y of [21.2,25.56,43,47.36,51.72,76.5,81.4]) {
      sheet(d-0.58,y,d+0.58,y+2.84,-0.05,metal)
      sheet(d-0.49,y+0.09,d+0.49,y+2.75,-0.08,glass,9.375)
      sheet(d-0.55,y+1.34,d+0.55,y+1.48,-0.12,metal)
    }
  }
  sheet(l,78.11,r,shoulder,0,stone)
  for (const d of [l+0.75,m,r-0.75]) sheet(d-0.47,81.2,d+0.47,87.61,-0.1,metal)
  for (const y of [79.46,88.82]) {
    box(-0.38,y-0.56,-29,0.06,y,0,shadow)
    box(-0.55,y,-29,0.12,y+0.34,0,ribs)
  }
  // Continue the lower strip's inferred metre of depth above the setback.
  // In this frame the arch runs along building depth; +z projects east.
  const inset = 2.1, spring = 107.76
  const east = {
    face: (points,c) => face(points.map(([d,y,z]) => [inset-z,y,-d]),c,0,c === stone ? 0.74 : 1),
  }
  for (const [s,e] of [[1.25,l],[r,27.75]])
    east.face([[s,shoulder,0],[e,shoulder,0],[e,deck,0],[s,deck,0]],stone)
  sheet(l,shoulder,r,spring,inset+1,metal)
  for (const d of [l,r])
    east.face([[d,shoulder,0],[d,spring,0],[d,spring,-1],[d,shoulder,-1]],shadow)
  archHead(east,{ x: m, spring, radius: (r-l)/2, rise: 3.5, segments: 16 }, arc => {
    arc.fan(-1,metal)
    arc.band(0,-1,0,0,shadow)
    arc.spandrel(deck,stone)
  })
  for (const d of [2.26,4.25,6.4,8.55,10.7,12.85,l,r,19.38,21.53,23.68,25.83,27.38])
    box(1.84,shoulder,-d-0.1,2.12,deck,-d+0.1,ribs)
  for (const y of [94.7,103.4]) box(1.89,y,-r-0.04,inset+1.02,y+0.46,-l+0.04,shadow)
  box(1.72,deck-0.32,-27.75,2.14,deck,-1.25,ribs)
}
