import { rowFrame } from '../../row-frame.js'

// Billiou-Stillwell-Perine House. x runs southwest and d inland, both
// from the east end of the long white facade. The four ridges run along x.
const lime = 0xece8dc, clap = 0xeeeae0, trim = 0xfffbef, joint = 0xb2aea3,
  shutter = 0x762d27, glass = 0x53616a, stone = 0xbcb6a8, brick = 0x944f3e

// In a wall elevation u runs to the right, z outward. On the exposed
// gable ends u is depth in the building frame rather than x.
function elevation(face, at, end = false) {
  const patch = (points, ...style) => face(
    points.map(([u, y, z]) => end ? [at + z, y, u] : [u, y, at - z]), ...style)
  const rect = (a, b, c, h, z, ...style) =>
    patch([[a, b, z], [c, b, z], [c, h, z], [a, h, z]], ...style)
  function relief(a, b, c, h, z, t, color) {
    rect(a, b, c, h, t, color)
    const edge = [[a, b], [c, b], [c, h], [a, h]]
    for (let i = 0; i < 4; i++) {
      const p = edge[i], q = edge[(i + 1) % 4]
      patch([[...p,z],[...q,z],[...q,t],[...p,t]], color, 0, [.54,.75,1,.83][i])
    }
  }
  return { patch, rect, relief }
}

function opening({rect, relief}, [x, w, b, h, type]) {
  const a = x - w/2, c = x + w/2
  const door = type === 'door', tiny = type === 'slit'
  const z = door || type === 'recess' ? -.18 : -.107
  for (const u of [a-.052,c]) relief(u,b,u+.052,h,z,.047,trim)
  relief(a-.09,h,c+.09,h+.075,z,.09,trim)
  relief(a-.075,b-.057,c+.075,b,z,.111,trim)
  if (type === 'recess') {
    rect(a,b,c,h,z,0x302c28)
    return
  }
  if (door) {
    rect(a,b,c,h,z,0xc1bdb2)
    for (let j=0;j<6;j++) {
      const u = a + j*w/6
      rect(u+.008,b+.01,u+w/6-.008,h-.015,z+.016,clap)
    }
    relief(c-.13,b+.91,c-.077,b+1.04,z,-.063,0x494438)
    return
  }
  rect(a,b,c,h,z,tiny ? 0x302d27 : glass,9.375)
  if (tiny) return
  for (const u of [x-w/6,x+w/6]) rect(u-.014,b,u+.014,h,z+.022,trim)
  for (let i=1;i<4;i++) {
    const y = b + i*(h-b)/4, t = i===2 ? .027 : .012
    rect(a,y-t,c,y+t,z+.036,trim)
  }
  if (type !== 'shutter' && type !== 'left-shutter') return
  const sw = w*.46
  const leaves = type === 'left-shutter' ? [a-sw-.068] : [a-sw-.068,c+.068]
  for (const u of leaves) {
    relief(u,b,u+sw,h,-.008,.084,shutter)
    for (let y=b+.057;y<h-.04;y+=.057)
      rect(u+.027,y,u+sw-.027,y+.022,.097,0x4d211f)
    rect(u,(b+h)/2-.025,u+sw,(b+h)/2+.025,.109,0x893730)
  }
}

// Make actual gaps: each wall band can have a different row of lights.
function wall(f, left, right, base, top, lights, finish) {
  const levels = [...new Set([base,top,...lights.flatMap(([, ,b,h])=>[b,h])])].sort((a,b)=>a-b)
  for (let i=1;i<levels.length;i++) {
    const y = levels[i-1], h = levels[i], edges = [left]
    for (const [x,w,b,t] of lights) if (t>y && b<h) edges.push(x-w/2,x+w/2)
    edges.push(right)
    for (let k=1;k<edges.length;k+=2) {
      const l=edges[k-1], r=edges[k]
      if (finish) finish(f,l,y,r,h)
      else f.rect(l,y,r,h,0,lime)
    }
  }
  for (const light of lights) opening(f,light)
}

// The same coursing follows both the long low backslope and the much
// steeper shingled roof over the brick gable. Keep shadow lines in-plane.
function roof(face, left, right, profile) {
  const tones = [0x6b6458,0x726b5f,0x5b554d,0x665e52,0x786f5f]
  for (let i=1;i<profile.length;i++) {
    const [d,b]=profile[i-1], [e,h]=profile[i]
    const rows=Math.ceil(Math.hypot(e-d,h-b)/.182)
    const n=Math.ceil((right-left)/1.26)
    const at=(u,t)=>[left+(right-left)*u/n,b+(h-b)*t/rows,d+(e-d)*t/rows]
    for (let j=0;j<rows;j++) for (let k=0;k<n;k++) {
      const strip = (a,t,color) => face([at(k,a),at(k+1,a),at(k+1,t),at(k,t)],color,5,
        color === 0x39352f ? .32 : .5 + ((j*7+k*3+k*j)%5)*.034)
      strip(j,j+.89,tones[(j*7+k*3+k*j)%tones.length])
      strip(j+.89,j+1,0x39352f)
    }
    for (const x of [left,right]) {
      const p=(v,y)=>[x,y,v]
      face([p(d,b),p(e,h),p(e,h-.14),p(d,b-.14)],trim)
    }
  }
}

function dormer(face,x) {
  const f=elevation(face,.61), w=.62
  wall(f,x-w,x+w,3.88,5.33,[[x,.67,4.22,5.16,'plain']],(f,l,y,r,h)=>{
    f.rect(l,y,r,h,0,clap)
    for (let t=Math.ceil(y/.203)*.203; t<h-.018; t+=.203) f.rect(l,t,r,t+.014,.012,joint)
  })
  f.patch([[x-w,5.33,0],[x,5.92,0],[x+w,5.33,0]],clap)
  for (const s of [-1,1]) {
    const a=x+s*w, e=x+s*.715
    face([[a,3.88,.61],[a,5.33,.61],[a,5.33,2.48],[a,4.52,2.48]],clap)
    face([[e,5.25,.49],[x,5.95,.49],[x,5.95,3.21],[e,5.25,3.21]],0x594f45,5,.58)
    f.patch([[e,5.25,.12],[x,5.95,.12],[x,5.85,.12],[e,5.15,.12]],trim)
  }
}

function street(face, box) {
  const front=elevation(face,0), end=elevation(face,16.12,true)
  const windows=[10.03,11.59,13.1,14.68].map(x=>[x,.645,1.18,2.43,'shutter'])
  wall(front,0,16.12,-.02,3.56,[[8.07,1.08,.14,2.48,'recess'],...windows])
  // The hood and its supports leave the walk open underneath. Only a
  // dark recess is legible beyond the hedge; do not invent a door leaf.
  face([[5.81,3.26,0],[8.69,3.26,0],[8.69,3.04,-1.94],[5.81,3.04,-1.94]],0x625a51,5,.61)
  box(5.79,2.88,-1.95,8.71,3.04,-1.83,trim)
  for (const x of [5.94,8.56]) box(x-.065,-.12,-1.84,x+.065,2.94,-1.71,trim)
  front.relief(-.08,3.31,16.19,3.45,0,.18,trim)
  front.relief(16.015,0,16.19,3.4,0,.065,trim)
  // Broad plaster gable with two short upper openings and two longer lights.
  wall(end,0,6.4,-.02,3.53,[[1.53,.72,.86,2.11,'plain'],[5.1,.68,.86,2.11,'plain']])
  const a=1.24,b=5.21
  wall(end,a,b,3.53,4.52,[[2.12,.258,3.72,4.28,'slit'],[4.6,.258,3.72,4.28,'slit']])
  end.patch([[0,3.53,0],[a,3.53,0],[a,4.52,0]],lime)
  end.patch([[b,3.53,0],[6.4,3.53,0],[b,4.52,0]],lime)
  end.patch([[a,4.52,0],[3.32,6.13,0],[b,4.52,0]],lime)
  // Closed back and far end; the rear roof changes pitch behind the dormers.
  box(0,-1.42,0,16.12,-.02,4.36,stone)
  box(5.35,-1.42,4.36,16.12,-.02,6.4,stone)
  box(5.35,-1.42,6.4,12.3,-.02,9.91,stone)
  box(.02,-.02,.24,5.38,3.5,4.36,lime)
  box(5.35,-.02,.24,15.86,3.48,6.4,lime)
  box(5.35,-.02,6.4,12.32,2.36,9.91,lime)
  for (const x of [0,5.35]) {
    face([[x,-.02,0],[x,-.02,4.36],[x,3.57,4.36],[x,3.57,0]],lime)
    face([[x,3.56,0],[x,5.48,2.28],[x,3.57,4.36]],lime)
  }
  for (const x of [5.35,12.3]) {
    face([[x,2.34,4.36],[x,2.34,9.91],[x,4.06,6.4],[x,5.32,4.36]],lime)
    face([[x,3.52,0],[x,6.13,3.32],[x,5.32,4.36],[x,3.52,4.36]],lime)
  }
  roof(face,-.08,5.35,[[-.14,3.47],[2.28,5.48],[4.5,3.45]])
  roof(face,5.35,16.24,[[-.14,3.42],[3.32,6.13]])
  roof(face,5.35,12.3,[[3.32,6.13],[4.36,5.32],[9.99,2.3]])
  roof(face,12.3,16.24,[[3.32,6.13],[6.45,3.48]])
  for (const x of [8.94,13.44]) dormer(face,x)
  box(15.48,5.38,3.21,16.02,6.92,3.94,brick)
  box(15.44,6.84,3.17,16.06,6.98,4,0x6e4234)
}

function steep(face, box) {
  const front=elevation(face,6.4)
  wall(front,16.12,21.92,-.02,3.54,[[18.48,.68,.64,2.08,'shutter']])
  front.relief(21.75,0,21.87,3.36,0,.065,trim)
  box(12.3,-1.42,6.4,21.92,-.45,12.43,stone)
  box(12.3,-.45,6.4,21.92,-.02,12.43,lime)
  box(12.3,-.02,6.63,21.92,3.53,12.43,lime)
  box(21.86,-.02,6.4,21.92,3.53,6.65,lime)
  for (const x of [12.3,21.92]) {
    face([[x,3.49,6.4],[x,8.09,9.46],[x,3.49,12.43]],x===12.3?lime:brick)
  }
  // Mortar lines end at the rakes; the end stack straddles the ridge.
  const end=elevation(face,21.92,true)
  for (let y=4;y<7.93;y+=.113) {
    const l=6.4+(y-3.49)/1.5, r=12.43-(y-3.49)/1.55
    end.rect(l,y,r,y+.015,.012,0xc29b7e)
    for(let d=l+.12;d<r-.02;d+=.32) end.rect(d,y,d+.013,y+.1,.014,0xbb9378)
  }
  roof(face,12.3,22.04,[[6.23,3.34],[9.46,8.09],[12.62,3.35]])
  box(21.04,6.3,8.99,21.96,8.78,10.03,brick)
  for (let y=7.21;y<8.72;y+=.113) box(21.033,y,8.982,21.967,y+.013,10.038,0xbc8c70)
  box(21,8.74,8.95,22,8.84,10.07,0x6d4338)
}

// The two low walls share a lap line at the sash heads. About 10 px at
// the far end and 12 near the corner both give ~.226 m exposure. Clip a
// single profile to the wall bands, not a fresh run above each opening.
function clapboards(f, l, y, r, h, gable) {
  const pitch = .226, head = 1.86, shadow = .05
  function edge(t, z) {
    let a=l, b=r
    if (gable) {
      const [[u,p],[x,q],[v,s]]=gable
      a=Math.max(l,x-(q-t)*(x-u)/(q-p))
      b=Math.min(r,x+(q-t)*(v-x)/(q-s))
    }
    return [[a,t,z],[b,t,z]]
  }
  function strip([a,b],[c,d],color) {
    f.patch(d[0]-c[0] < .0001 ? [a,b,c] : [a,b,d,c],color)
  }
  for (let i=Math.floor((y-head)/pitch); head+i*pitch<h; i++) {
    const base=head+i*pitch, top=base+pitch
    if (base>=y) strip(edge(base,.005),edge(base,.034),joint)
    const depth=t=>.005+.029*(top-t)/pitch
    // Recessed shadow on the top edge, below the next overhang.
    for (const [start,stop,color] of [[base,top-shadow,clap],[top-shadow,top,0xc7c3b9]]) {
      const a=Math.max(start,y), b=Math.min(stop,h)
      if (b-a>.0001) strip(edge(a,depth(a)),edge(b,depth(b)),color)
    }
  }
}

function low(face, box) {
  const front=elevation(face,6.58), end=elevation(face,27.58,true)
  const profile=[[6.46,3.14],[9.77,5.37],[12.6,3.34]]
  wall(front,21.92,27.58,-.52,3.22,[
    [23.98,.69,.6,1.86,'left-shutter'],[25.98,.69,.6,1.86,'shutter'],
  ],clapboards)
  wall(end,6.58,12.45,-.52,profile[1][1],[
    [9.78,1,.045,2.06,'door'],
    [8.93,.57,3.29,4.16,'shutter'],[10.51,.57,3.29,4.16,'shutter'],
  ],(f,l,y,r,h)=>clapboards(f,l,y,r,h,profile))
  // White corner board, stepped gutter and narrow leader just beside it.
  box(27.5,-.51,6.53,27.63,3.22,6.69,trim)
  front.relief(21.92,3.04,27.65,3.145,0,.14,trim)
  front.relief(21.92,3.115,27.65,3.16,.14,.17,trim)
  box(27.36,-.49,6.435,27.46,3.06,6.535,trim)
  end.relief(9.13,-.07,10.43,.035,0,.16,stone)
  // Continue the siding below the sill towards the lower lot surface.
  front.relief(21.92,-.54,27.58,-.47,0,.036,joint)
  end.relief(6.58,-.54,12.45,-.47,0,.036,joint)
  box(21.9,-1.42,6.58,27.58,-.52,12.45,stone)
  box(21.9,-.52,6.67,27.49,-.02,12.45,clap)
  box(21.9,-.02,6.83,27.35,3.23,12.45,clap)
  box(27.35,-.02,12.28,27.58,3.26,12.45,clap)
  box(21.9,3.23,12.27,27.58,3.46,12.45,clap)
  face([[27.58,-.52,12.45],[27.614,-.52,12.45],[27.614,3.45,12.45],[27.58,3.45,12.45]],clap)
  roof(face,21.92,27.71,profile)
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-.68)
  const face=(points,...style)=>f.face(points.map(([x,y,d])=>[x,y,-d]),...style)
  const box=(x,y,d,r,h,t,color)=>f.box(x,y,-t,r,h,-d,color)
  street(face,box)
  steep(face,box)
  low(face,box)
}
