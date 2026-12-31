import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'

const stone = 0xc6ab8f, trim = 0xe1c6a6, pale = 0xf5e6cf, ash = 0xa28a76
const shadow = 0x716154, glass = 0x353844, slate = 0x504b47
const mid = 11.11, pi = Math.PI

function fill(f, outline, depth, color, holes = [], kind = 0) {
  const points = [...outline], starts = []
  for (const cut of holes) { starts.push(points.length); points.push(...cut) }
  const tris = earcut(points.flat(), starts)
  for (let i = 0; i < tris.length; i += 3)
    f.face(tris.slice(i, i + 3).map(j => [...points[j], depth]), color, kind)
}

function arc(x, y, r, n = 12, turn = pi) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = turn * i / n
    return [x - r * Math.cos(a), y + r * Math.sin(a)]
  })
}

function ribbon(f, inner, outer, z, out, color) {
  for (let i = 1; i < inner.length; i++) {
    f.face([[...inner[i-1], z], [...inner[i], z], [...outer[i], out], [...outer[i-1], out]], color)
  }
}

function disk(f, x, y, r, z, color, n = 12) {
  fill(f, arc(x, y, r, n, 2*pi).slice(1), z, color, [], color === glass ? 9.375 : 0)
}

function arch(f, x, bottom, spring, r, depth, color, n = 12) {
  const curve = arc(x, spring, r, n)
  const cut = [[x-r, bottom], ...curve, [x+r, bottom]]
  const edge = [...cut, cut[0]]
  fill(f, cut, depth, color, [], color === glass ? 9.375 : 0)
  ribbon(f, edge, edge, depth, 0, shadow)
  ribbon(f, curve, arc(x, spring, r + 0.12, n), 0.12, 0.16, trim)
  ribbon(f, curve, curve, 0, 0.12, ash)
  ribbon(f, arc(x, spring, r + 0.12, n), arc(x, spring, r + 0.21, n), 0.16, 0, ash)
  return cut
}

function rose(f) {
  const y = 12.8, cut = arch(f, mid, 9.76, y, 3.72, -1.04, ash, 24)
  let previous = 3.72, z = 0
  for (const [r, next, color] of [[3.53,-0.31,trim],[3.42,-0.32,shadow],[3.38,-0.28,pale],
    [3.1,-0.62,stone],[2.99,-0.72,trim],[2.86,-0.84,pale]]) {
    ribbon(f, arc(mid, y, previous, 24), arc(mid, y, r, 24), z, next, color)
    previous = r; z = next
  }
  const face = [[mid-2.86, y-2.86], ...arc(mid, y, 2.86, 24), [mid+2.86,y-2.86]]
  fill(f, face, -0.84, pale)
  disk(f, mid, y, 1.67, -0.8, ash, 36)
  disk(f, mid, y, 1.59, -0.77, pale, 36)
  for (let i = 0; i < 12; i++) {
    const a = i*pi/6, u = Math.sin(a), v = Math.cos(a)
    disk(f, mid+2.28*u, y+2.28*v, 0.43, -0.81, glass)
    const lobe = arc(0, 1.23, 0.26, 6)
    fill(f, [[-0.06,0.46], ...lobe, [0.06,0.46]].map(([x,h]) => [mid + h*u+x*v, y+h*v-x*u]), -0.74, glass, [], 9.375)
  }
  disk(f, mid, y, 0.32, -0.74, glass)
  for (const s of [-1, 1]) {
    disk(f, mid + 2.36*s, y-2.38, 0.35, -0.8, glass)
    const x = mid + s*3.12
    f.box(x-0.15, 9.76, -0.81, x+0.15, y, -0.31, pale)
    f.box(x-0.26, y-0.27, -0.77, x+0.26, y, -0.16, trim)
  }
  return cut
}

// The upper opening sits in a much wider stepped hood. Carry the same
// section down both jambs to the sill, not across the paired lights.
function towerReveal(f, x, bottom, spring) {
  const path = r => [[x-r,bottom], ...arc(x,spring,r), [x+r,bottom]]
  const cut = path(0.99)
  fill(f,cut,-0.26,trim)
  let last = cut, depth = -0.26
  for (const [radius,z,color] of [
    [0.99,-0.06,shadow], [1.12,-0.02,trim], [1.12,0.11,ash],
    [1.26,0.11,stone], [1.32,-0.04,shadow], [1.46,-0.04,ash],
    [1.5,0.15,shadow], [1.66,0.15,trim], [1.72,0,ash],
  ]) {
    const next = path(radius)
    ribbon(f,last,next,depth,z,color)
    last = next
    depth = z
  }
  for (const side of [-1,1]) {
    const m = x+side*1.56
    f.box(m-0.21,spring-0.14,-0.06,m+0.21,spring+0.04,0.23,trim)
  }
  f.box(x-1.8,bottom-0.13,-0.28,x+1.8,bottom+0.04,0.24,trim)
  return last
}

function lights(f, x, bottom, spring, split) {
  const cut = split ? towerReveal(f,x,bottom,spring) : arch(f,x,bottom,spring,0.99,-0.26,trim)
  disk(f, x, spring+0.5, 0.28, -0.22, glass)
  const pane = (m, y, h, round) => {
    const top = round ? arc(m, h, 0.317, 6) : [[m-0.317,h], [m+0.317,h]]
    fill(f, [[m-0.317,y], ...top, [m+0.317,y]], -0.22, glass, [], 9.375)
    for (const frac of [0.32, 0.68]) {
      const a = y + (h-y)*frac
      f.face([[m-0.317,a,-0.19],[m+0.317,a,-0.19],[m+0.317,a+0.04,-0.19],[m-0.317,a+0.04,-0.19]], trim)
    }
  }
  for (const m of [x-0.39,x+0.39]) {
    pane(m, split ? split+0.92 : bottom+0.12, spring-0.13, true)
    if (split) pane(m, bottom+0.12, split, false)
  }
  if (split) f.box(x-0.88, split+0.09, -0.26, x+0.88, split+0.81, -0.12, ash)
  else f.box(x-1.05, bottom-0.12, -0.26, x+1.05, bottom+0.04, 0.12, pale)
  return cut
}

function portal(f, x) {
  const cut = arch(f, x, 1.5, 4.65, 1.17, -0.42, ash)
  for (const m of [x-0.49,x+0.49]) {
    f.box(m-0.473, 1.5, -0.43, m+0.473, 4.2, -0.33, 0x4d2825)
    for (const [lo, hi] of [[1.5+0.18,1.5+1.03],[1.5+1.2,4.2-0.19]]) {
      f.box(m-0.35, lo, -0.34, m+0.35, hi, -0.29, 0x381f1e)
    }
  }
  f.box(x-1.1, 4.2, -0.42, x+1.1, 4.2+0.23, -0.12, trim)
  ribbon(f, arc(x, 4.65, 0.78), arc(x, 4.65, 0.88), -0.36, -0.28, trim)
  return cut
}

// Arcades are open through both sides. The snow line is not part of the cap.
function lantern(f, x, high) {
  const at = (i, radius, y) => {
    const a = i*pi/4
    return [x+radius*Math.cos(a), y, -3.33+radius*Math.sin(a)]
  }
  const base = high-4.51
  for (let j = 0; j < 24; j++) {
    const a = j/3, b = (j+1)/3
    for (const [y, r, h, s, color] of [
      [22.31,2.55,base-0.3,2.55,stone], [base-0.3,2.55,base,2.73,trim],
      [high-0.74,2.58,high-0.36,2.78,trim], [high-0.36,2.78,high,2.78,slate],
    ]) {
      f.face([at(a,r,y),at(b,r,y),at(b,s,h),at(a,s,h)], color, 0, 0.92+0.13*Math.sin((a+1)*pi/4))
    }
    for (const [y,r] of [[high,2.78],[base,2.73],[high-0.74,2.58]])
      f.face([at(a,r,y),at(b,r,y),at(a,0,y)], slate, 5)
  }
  for (let j = 0; j < 8; j++) {
    const pt = (t,h,r) => {
      const a = at(j,r,h), b = at(j+1,r,h)
      return [a[0]*(1-t)+b[0]*t,h,a[2]*(1-t)+b[2]*t]
    }
    const h = high - 0.74, y = h - 0.99
    const line = [[0,base],[0.16,base],[0.16,y], ...arc(0.5,0,0.34,6).slice(1).map(([u,v])=>[u,y+1.99*v]),[0.84,base],[1,base]]
    for (let k = 1; k < line.length; k++) {
      const [a,u] = line[k-1], [b,v] = line[k]
      if (Math.abs(a-b)>0.00001) for (const r of [2.59,2.13]) {
        f.face([pt(a,u,r),pt(a,h,r),pt(b,h,r),pt(b,v,r)], r > 2.5 ? trim : ash)
      }
      f.face([pt(a,u,2.59),pt(a,u,2.13),pt(b,v,2.13),pt(b,v,2.59)], ash)
    }
  }
}

// Depth increases back along the nave. The two ridges need not coincide.
function envelope(f, { ring, fit }) {
  const { face } = f, [a, b] = ring, scale = TILE / 4096
  const u = (b[0]-a[0])*scale/f.length, v = (b[1]-a[1])*scale/f.length
  const outline = ring.map(([x,z]) => {
    const i = (x-a[0])*scale, j = (z-a[1])*scale
    return [i*u+j*v, i*v-j*u]
  })
  const at = ([x,d], h) => [x,h,-d]
  const wall = (a, b, y, h) => face([at(a,-1.4),at(b,-1.4),at(b,h),at(a,y)], stone, 0, 0.89)
  function cap(plan, heights, light) {
    face(plan.map((p,i)=>at(p,heights[i])), slate, 5, light)
  }
  // The lower rear roof wraps around the apse. A shallow podium closes the exposed flank.
  const low = [outline[12], outline[11], outline[10], outline[9], outline[8], outline[7], outline[6], outline[5], outline[4], outline[3], outline[16], outline[15], outline[14], outline[13]]
  const tris = earcut(low.flat())
  for (let i = 0; i < tris.length; i += 3)
    cap(tris.slice(i,i+3).map(j=>low[j]), [fit.low,fit.low,fit.low], 0.91)
  for (const i of [6,7,8,9,10,11,12]) wall(outline[i],outline[i+1],fit.low,fit.low)
  const [l,dl,r,dr,t,dt,s,ds] = fit.planes
  const ridge = (r-l)/(dl-dr), high = l+dl*ridge, cross = (s-t)/(dt-ds), peak = t+dt*cross
  const back = 35.15, width = 5.03, left = ridge-width, right = ridge+width
  const e = l+left*dl, w = r+right*dr
  for (const [x,h,lit] of [[left,e,1.03],[right,w,0.81]]) {
    cap([[x,0.22],[ridge,0.22],[ridge,back],[x,back]], [h,high,high,h], lit)
    wall([x,0.22],[x,back],h,h)
  }
  for (let i = 0; i < 16; i++) {
    const pt = j => [ridge-width*Math.cos(pi*j/16),back+width*Math.sin(pi*j/16)]
    const a = e + (w-e)*i/16, b = e + (w-e)*(i+1)/16
    wall(pt(i),pt(i+1),a,b)
    cap([pt(i),pt(i+1),[ridge,back]], [a,b,high], 0.82+0.17*Math.cos(pi*i/16))
  }
  const near = [outline[14],outline[5]], far = [outline[13],outline[6]]
  const crowns = near.map(([x,y],i) => [x+(far[i][0]-x)*(cross-y)/(far[i][1]-y),cross])
  for (const [edge,i,j,lit] of [[near,t,dt,1],[far,s,ds,0.83]]) {
    const [a,b] = edge.map(([,d])=>i+j*d)
    cap([...edge,crowns[1],crowns[0]], [a,b,peak,peak], lit)
    if (edge === near) wall(edge[0],outline[15],a,i+j*outline[15][1])
    else wall(edge[0],edge[1],a,b)
    wall(edge[0],crowns[0],a,peak)
  }
  // North wall over the aisle, behind the twin towers.
  wall(outline[15],outline[4],t+dt*outline[15][1],t+dt*outline[4][1])
  for (const [start,end,x,i,j] of [[16,15,left,8.363,0.491],[3,4,right,18.7,-0.464]]) {
    const a = outline[start], b = outline[end], h = i+j*a[0], k = i+j*b[0]
    cap([a,b,[x,b[1]],[x,a[1]]], [h,k,i+j*x,i+j*x], 0.9)
    if (start === 16) wall(a,b,h,k)
    wall(a,[x,a[1]],h,i+j*x)
    const c = [a[0],31.32], d = [a[0],35.8]
    cap([c,d,[x,d[1]],[x,c[1]]],[h,h,i+j*x,i+j*x],0.85)
    wall(c,d,h,h); wall(d,[x,d[1]],h,i+j*x)
  }
  return { peak, h1:t+dt*near[1][1], h2:s+ds*far[1][1], cross }
}

function tower(f, x, clock) {
  const { box, face } = f
  const cap = (a,b,lo,hi,r,c) => box(x-a,lo,-6.78-r,x+b,hi,r,c)
  cap(3.07,3.07,18.3,21.44,-0.25,stone)
  cap(3.18,3.18,21.44,21.67,-0.14,trim)
  cap(2.94,2.94,21.67,22.35,-0.38,ash)
  for (const side of [-1,1]) {
    const m = x+side*2.47
    for (const z of [-5.94,-0.85]) {
      box(m-0.42,21.6,z-0.4,m+0.42,22.86,z+0.4,trim)
      box(m-0.5,22.86,z-0.5,m+0.5,23.13,z+0.5,ash)
      for (let i = 0; i < 4; i++) {
        const point = j => [m+0.49*Math.cos(pi*j/2),23.13,z+0.49*Math.sin(pi*j/2)]
        face([point(i),point(i+1),[m,23.56,z]],trim)
      }
    }
    box(m-0.21,18.43,-0.31,m+0.21,21.41,-0.09,trim)
  }
  // Only the east dial is clear in the source.
  if (clock) {
    disk(f,x,20.38,1.18,-0.19,ash,24)
    disk(f,x,20.38,1.02,-0.14,pale,24)
    disk(f,x,20.38,0.85,-0.10,shadow,24)
    for (let i = 0; i < 12; i++) disk(f,x+0.73*Math.cos(pi*i/6),20.38+0.73*Math.sin(pi*i/6),0.065,-0.06,trim,4)
    disk(f,x,20.38,0.53,-0.05,stone,16)
  }
  lantern(f,x,30.13)
  box(x-0.064,30.12,-3.4,x+0.064,32.01,-3.26,slate)
  box(x-0.42,31.32,-3.41,x+0.42,31.45,-3.25,slate)
}

function trimBay(f, a, b) {
  f.box(a,17.81,-0.16,b,18.23,0.27,stone)
  f.box(a-0.14,18.23,-0.16,b+0.14,18.46,0.46,trim)
  for (let i = 0; i < 13; i++) {
    const x = a+(b-a)*(i+0.5)/13
    f.box(x-0.12,17.37,-0.06,x+0.12,17.88,0.21,ash)
  }
  for (const x of [a+0.7,b-0.7]) {
    f.box(x-0.64,-1.31,-0.04,x+0.64,17.81,0.15,stone)
    for (let j = 0; j < 23; j++) {
      const y = 1.22+0.696*j
      panel(f,x-0.64,y,x+0.64,y+0.04,0.16,ash)
    }
  }
}

// The small arches under the brackets are clearest on the west tower.
function blindArcade(f, a, b) {
  const pitch = (b-a)/8, line = [[a,16.9]]
  for (let i = 0; i < 8; i++) {
    const x = a+(i+0.5)*pitch
    line.push(...arc(x,16.9,0.43*pitch,4))
  }
  line.push([b,16.9])
  fill(f,[...line,[b,17.81],[a,17.81]],0.13,stone)
  ribbon(f,line,line,0,0.13,shadow)
}

function frieze(f) {
  f.box(0,6.73,-0.14,f.length,7.76,0.18,ash)
  f.box(-0.12,7.76,-0.23,f.length+0.12,7.98,0.39,trim)
  for (let i = 0; i < 23; i++) {
    const x = (i+0.5)*f.length/23
    f.face([[x-0.43,7.25,0.2],[x,7.65,0.2],[x+0.43,7.25,0.2],[x,6.84,0.2]],stone)
  }
}

function facade(f) {
  const { length:w, box } = f, cuts = [rose(f)]
  for (const x of [3.46,18.94]) {
    cuts.push(lights(f,x,1.58,x < mid ? 4.95 : 5.11),lights(f,x,8.27,x < mid ? 14.45 : 14.71,11.6))
    tower(f,x,x < mid)
    const a = x < mid ? 0 : w-6.83
    trimBay(f,a,a+6.83)
    blindArcade(f,a+1.34,a+6.83-1.34)
  }
  for (const x of [8.22,mid,14]) cuts.push(portal(f,x))
  fill(f, [[0,-1.4],[w,-1.4],[w,18.38],[15.54,18.38],[mid,21.5],[6.68,18.38],[0,18.38]],0,stone,cuts)
  fill(f,[[6.68,16.1],[15.54,16.1],[15.54,18.38],[mid,21.5],[6.68,18.38]],-0.53,stone)
  frieze(f)
  for (let i = 0; i < 5; i++) {
    const x = mid+(i-2)*1.035
    box(x-0.49,8.15,-0.01,x+0.49,9.63,0.09,trim)
    box(x-0.39,8.25,0.08,x+0.39,9.51,0.13,stone)
  }
  for (let i = 0; i < 4; i++) {
    const x = mid+(i-1.5)*2.89
    box(x-0.17,1.49,-0.08,x+0.17,4.31,0.27,trim)
    box(x-0.26,4.31,-0.11,x+0.26,4.56,0.3,ash)
  }
  for (const side of [-1,1]) {
    const gable = [[mid,21.51],[mid+side*4.44,18.42]]
    ribbon(f,gable,gable,0.35,-0.53,trim)
    ribbon(f,gable,gable.map(([x,y])=>[x,y-0.56]),0.35,0.35,ash)
    const x = mid+side*3.81
    box(x-0.17,8,-0.12,x+0.17,12.61,0.18,trim)
  }
  ribbon(f,arc(mid,12.8,3.96,24),arc(mid,12.8,4.13,24),0.15,0.11,ash)
  box(6.36,-1.36,-0.5,15.86,1.5,1.81,ash)
  for (let i = 1; i <= 9; i++) box(6.36,-1.36,1.81+0.34*(i-1),15.86,1.5-i*0.15,1.81+0.34*i,trim)
}

export function draw(batch, spec) {
  // Set well back from the sidewalk, the mapped court here is the tile base.
  const frame = i => rowFrame(batch, spec.ring[i], spec.ring[(i+1)%18], -2)
  const front = frame(0), { peak,h1,h2,cross } = envelope(front, spec)
  facade(front)
  for (const i of [1,17]) {
    const f = frame(i), w = f.length
    const cuts = i===1 ? [lights(f,3.39,1.58,5.11),lights(f,3.39,8.27,14.39,11.6)] : []
    fill(f,[[0,-1.4],[w,-1.4],[w,18.36],[0,18.36]],0,stone,cuts)
    trimBay(f,0,w); frieze(f)
    f.box(-0.03,18.23,-6.87,w+0.03,18.42,-0.17,stone)
    const rear = i === 1 ? w-0.14 : 0.14
    f.box(rear-0.09,-1.4,-6.65,rear+0.09,18.3,-0.04,stone)
  }
  const aisle = frame(3)
  fill(aisle,[[0,-1.4],[aisle.length,-1.4],[aisle.length,8.96],[0,8.79]],0,stone,
    [2.12,6.49,10.93].map(x=>lights(aisle,x,1.69,6.86)))
  aisle.box(0,8.44,-0.2,aisle.length,8.81,0.21,trim)
  const arm = frame(4), w = arm.length
  const cut = arch(arm,2.25,7.2,11.98,0.93,-0.27,glass)
  fill(arm,[[0,-1.4],[w,-1.4],[w,h1],[0,h1+0.14]],0,stone,[cut])
  for (const y of [8.94,10.58,11.95]) arm.box(1.33,y,-0.28,3.17,y+0.12,-0.19,trim)
  arm.box(0,5.2,-0.2,w,5.64,0.19,trim)
  const end = frame(5), span = end.length
  fill(end,[[0,-1.4],[span,-1.4],[span,h2],[cross-19.7,peak],[0,h1]],0,stone)
  end.box(0,5.2,-0.2,span,5.64,0.2,trim)
  disk(front,16.98,12.67,0.84,-19.63,pale,16)
  for (let i=0;i<6;i++) disk(front,16.98+0.49*Math.cos(i*pi/3),12.67+0.49*Math.sin(i*pi/3),0.17,-19.59,glass,8)
}
