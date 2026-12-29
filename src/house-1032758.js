import { rowFrame } from './row-frame.js'

const brick = 0x945a46, red = 0x713f31, ochre = 0xbe9162
const light = 0xe6cc9b, trim = 0xd5ae79, shade = 0x855d49, stone = 0xc2b99e
const voidColor = 0x261f21, pane = 0x423c39, slate = 0x767772, copper = 0x62927e
const axis = 11.72

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
}

// Rings of revolution, including shallow caps. Each pair is radius and elevation.
function lathe({ face }, x, z, profile, color, n = 20) {
  const p = (i, r, h) => [x + r*Math.cos(i*Math.PI*2/n), h, z + r*Math.sin(i*Math.PI*2/n)]
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < profile.length; j++) {
      const [a,y] = profile[j-1], [b,h] = profile[j]
      const q = [p(i,a,y), p(i+1,a,y), p(i+1,b,h)]
      if (b) q.push(p(i,b,h))
      face(q, color, 0, 0.93 + 0.09*Math.cos(i*Math.PI*2/n))
    }
  }
}

function sanctuary(f) {
  const { box, face } = f
  box(4.72,0,-5.1,18.78,13.54,-1.23,red)
  box(2.58,-0.5,-35.81,19.52,13.32,-4.74,red)
  box(-1.22,-0.49,-27.56,25.17,13.27,-8.33,brick)
  box(-2.82,-0.48,-32.12,26.95,9.83,-27.41,red)
  box(5.88,9.76,-36.8,19.39,13.4,-30.71,brick)
  box(-1.29,13.21,-27.66,25.25,13.57,-8.26,slate)
  box(2.56,13.19,-35.42,19.54,13.52,-4.79,slate)
  for (const along of [true, false]) {
    const end = along ? [-0.93,-35.46] : [-1.25,25.19]
    function point(i, d) {
      const theta = (i / 24 - 0.5) * 2.3
      const v = Math.sin(theta) * 7.96, h = 10.53 + Math.cos(theta) * 7.4
      return along ? [11.96+v,h,d] : [d,h,-17.9+v]
    }
    for (let i = 0; i < 24; i++) {
      const [a,b] = end
      face([point(i,a), point(i,b), point(i+1,b), point(i+1,a)], slate)
      for (const d of end) face([point(i,d), point(i+1,d), along ? [11.96,13.34,d] : [d,13.34,-17.9]], brick)
    }
  }
  // Upper envelope of intersecting vaults and the shallow crossing dome.
  const rings = [[10.15,13.48]]
  for (let i = 10; i >= 1; i--) rings.push([i,3.85 + 19.07*Math.sqrt(1 - (i/14.5)**2)])
  lathe(f,11.96,-17.9,rings,0x8a8b86,36)
  lathe(f,11.96,-17.9,[[2.81,22.37],[2.81,24.65],[3,24.79],[3,24.92],[0,25.9]], copper,28)
  lathe(f,11.96,-17.9,[[0.41,25.68],[0.33,26.83],[0,27.71]], slate,12)
}

function band({ face }, x, y, r, s, z, color, n = 16, full = false, back = null) {
  const p = (i, a, d) => [x + a*Math.cos(i*Math.PI/n), y + a*Math.sin(i*Math.PI/n), d]
  for (let i = 0; i < n*(full ? 2 : 1); i++) {
    if (r) face([p(i,r,z), p(i,s,z), p(i+1,s,z), p(i+1,r,z)], color)
    else face([[x,y,z], p(i,s,z), p(i+1,s,z)], color, color === trim ? 0 : 9.375)
    if (back != null) face([p(i,r,z), p(i+1,r,z), p(i+1,r,back), p(i,r,back)], shade)
  }
}

function arch(f, x, y, h, r, z, color, edge = trim, n = 9) {
  panel(f,x-r,y,x+r,h,z,color,9.375)
  band(f,x,h,0,r,z,color,n)
  band(f,x,h,r,r+0.085,z+0.08,edge,n,false,z)
  for (const dx of [-r-0.085,r]) panel(f,x+dx,y,x+dx+0.085,h,z+0.08,edge)
  panel(f,x-r-0.1,y-0.08,x+r+0.1,y,z+0.11,light)
}

function tower(f, l, r, depth) {
  const { box, face } = f, x = (l+r)/2
  box(l,-0.46,-depth,r,19.27,0.11,brick)
  for (let i = 0; i < 14; i++) {
    const y = 0.54 + 1.34*i
    box(l-0.024,y,-depth-0.02,r+0.024,y+0.34,0.15,trim)
    for (let j = 0; j < 5; j++) {
      const a = l + (j+0.5)*(r-l)/5
      face([[a-0.054,y+0.17,0.16],[a,y+0.11,0.16],[a+0.054,y+0.17,0.16],[a,y+0.23,0.16]], ochre)
    }
  }
  panel(f,x-0.57,0.24,x+0.57,4.85,0.16,shade)
  panel(f,x-0.43,0.28,x+0.43,2.96,0.18,voidColor,9.25)
  panel(f,x-0.4,3.49,x+0.4,4.71,0.18,pane,9.375)
  box(x-0.54,2.96,0.17,x+0.54,3.49,0.29,trim)
  box(x-0.075,3.46,0.18,x+0.075,4.72,0.27,light)
  arch(f,x,10.92,16.19,0.38,0.17,voidColor,light)
  lathe(f,x,0.28,[[0.16,10.99],[0.14,15.87],[0.22,16.04]],light,10)
  box(x-0.52,10.45,0.13,x+0.52,10.98,0.4,trim)
  for (const [y,h,d,c] of [[18.79,19.05,0.17,light],[19.15,19.37,0.32,shade],
    [19.37,19.62,0.44,light],[19.62,19.81,0.29,ochre],[20.54,20.79,0.27,light]]) {
    box(l-d/2,y,-depth-d/2,r+d/2,h,d+0.08,c)
  }
  box(l,19.79,-depth,r,20.59,0.15,trim)
  for (let i = 0; i < 7; i++) {
    const s = (r-l)/7, a = l+i*s
    box(a+0.12,18.94,0.09,a+0.33,19.22,0.46,trim)
    panel(f,a+0.045,19.84,a+s-0.045,20.5,0.166,shade)
    for (const d of [1,-1]) {
      const u = d === 1 ? a : a+s
      face([[u,19.83,0.2],[u+d*0.13,19.83,0.2],[u+d*s,20.51,0.2],[u+d*(s-0.13),20.51,0.2]],light)
    }
  }
  lathe(f,x,-depth/2,[[1.95,20.63],[1.95,21.91],[2.04,22.07]],light)
  lathe(f,x,-depth/2,[[2.1,21.96],[2.11,22.31],[1.84,22.42],[0,23.2]],copper)
}

function rose(f) {
  const { face } = f, y = 13.4
  for (const [r,s,z,color] of [[0,2.22,-0.21,pane],[2.2,2.4,-0.03,light],[2.4,2.51,0.09,shade],
    [2.51,2.62,0.11,trim],[2.62,2.77,0.16,light],[2.77,2.84,0.09,shade],[2.84,2.95,0.17,trim],[0.47,0.69,0.2,light],[0.84,1.02,0.09,trim]]) {
    band(f,axis,y,r,s,z,color,28,true)
  }
  // Sixteen radial lights, divided into quarters by heavier stone ribs.
  for (let i = 0; i < 16; i++) {
    const theta = i*Math.PI/8
    const p = (a,b,d) => [axis + a*Math.cos(theta) - b*Math.sin(theta), y + a*Math.sin(theta) + b*Math.cos(theta), d]
    const width = i%4 ? 0.04 : 0.083, low = i%4 ? 1 : 0.66
    face([p(low,-width,0.14),p(2.27,-width,0.14),p(2.27,width,0.14),p(low,width,0.14)],light)
    const u = theta + Math.PI/16
    const tip = (j, r) => [axis + 1.86*Math.cos(u)+r*Math.cos(u+(j/7-0.5)*Math.PI),
      y + 1.86*Math.sin(u)+r*Math.sin(u+(j/7-0.5)*Math.PI), 0.1]
    for (let j = 0; j < 7; j++) face([tip(j,0.306),tip(j,0.39),tip(j+1,0.39),tip(j+1,0.306)], trim)
  }
  for (const side of [-1,1]) {
    for (const [x,h,r] of [[3.68,11.85,0.69],[3.34,13.26,0.55],[4.92,11.51,0.36],[4.35,12.8,0.31]]) {
      band(f,axis+x*side,h,r-0.047,r,-0.204,ochre,10,true)
    }
  }
}

function gable(f) {
  const { box, face } = f
  box(4.59,5.82,-1.34,18.87,18.91,-0.25,brick)
  const vertices = (z) => [[4.59,18.91,z],[axis,22.42,z],[18.87,18.91,z]]
  face(vertices(-0.25),brick)
  face(vertices(-1.34),red)
  for (const i of [0,1]) {
    const a = vertices(-0.25)[i], b = vertices(-0.25)[i+1]
    face([a,b,vertices(-1.34)[i+1],vertices(-1.34)[i]],slate)
    for (const [d,t,z,c] of [[0,0.18,0.16,light],[0.18,0.39,0.09,trim],[0.39,0.56,0.044,shade]]) {
      const q = (v,dy) => [v[0],v[1]-dy,z]
      face([q(a,d),q(b,d),q(b,t),q(a,t)],c)
    }
  }
  for (let i = -6; i <= 6; i++) {
    const x = axis + 1.035*i, fall = Math.abs(i)*0.492
    arch(f,x,18.47-fall*0.86,20.68-fall,0.31,-0.21,0x55312a,light)
    band(f,x,20.68-fall,0.42,0.505,-0.08,trim,9)
  }
  for (let i = -11; i <= 11; i++) {
    const x = axis + i*0.6, y = 21.96 - Math.abs(i)*0.295
    box(x-0.083,y-0.27,-0.26,x+0.083,y,0.13,light)
  }
  box(axis-0.34,21.91,-1.05,axis+0.34,23.57,-0.1,trim)
  box(axis-0.17,23.5,-0.83,axis+0.17,25.82,-0.37,light)
  box(axis-0.89,24.61,-0.82,axis+0.89,24.96,-0.36,light)
  panel(f,axis-6.26,9.9,axis+6.26,10.54,-0.231,trim)
  band(f,axis,10.49,0,6.25,-0.229,trim,36)
  for (const [r,s,z,c] of [[6.18,6.35,-0.07,shade],[6.35,6.97,0.21,light],[6.97,7.07,0.26,trim],[7.07,7.17,0.21,light]]) {
    band(f,axis,10.49,r,s,z,c,40,false,-0.238)
  }
  rose(f)
}

function grille(f,x) {
  const { face } = f
  // Chords clipped to the semicircular transom.
  for (const s of [-1,1]) for (let j = -3; j <= 3; j++) {
    const offset = 0.61*j
    const chord = (k, end) => {
      const m = offset + k
      const r = Math.sqrt(2*1.528**2 - m*m)
      const y = end ? (m+r)/2 : Math.max(0,(m-r)/2)
      return [x + s*(y-m),3.59+y,0.029]
    }
    if (offset < -1.5) continue
    face([chord(-0.049,0),chord(-0.049,1),chord(0.049,1),chord(0.049,0)],trim)
  }
}

function portals(f) {
  const { box, face } = f
  box(4.69,-0.41,-5.01,18.86,5.97,-0.58,shade)
  box(4.68,5.79,-0.62,18.85,6.9,0.1,ochre)
  for (const [h,c] of [[5.71,trim],[5.92,light],[6.64,shade],[6.79,trim],[9.63,shade],[9.84,light]]) {
    box(4.63,h,-0.61,18.86,h+0.14,0.32,c)
  }
  for (const x of [axis-4.46,axis,axis+4.46]) {
    panel(f,x-1.61,0.29,x+1.61,3.48,-0.547,voidColor,9.25)
    for (const sign of [-1,1]) {
      const a = x + sign*1.62
      face([[a,0.29,-0.56],[a,0.29,0.17],[a,3.54,0.17],[a,3.54,-0.56]],red)
    }
    box(x-1.71,3.33,-0.57,x+1.71,3.59,0.24,trim)
    band(f,x,3.59,0,1.57,-0.19,voidColor,20)
    grille(f,x)
    for (const [r,s,z,c] of [[1.55,1.74,0.14,trim],[1.74,1.85,0.21,light],[1.85,2.08,0.1,shade],[2.08,2.17,0.29,trim]]) {
      band(f,x,3.59,r,s,z,c,20,false,-0.27)
    }
    for (const dx of [-1.09,0,1.09]) {
      const a = x+dx
      arch(f,a,7.02,8.66,0.436,-0.128,pane,trim)
      for (const g of [-0.16,0.16]) panel(f,a+g-0.052,7.02,a+g+0.052,8.75,0.019,light)
      panel(f,a-0.43,8.15,a+0.43,8.26,0.028,trim)
      band(f,a,8.41,0.11,0.23,0.08,light,10,true)
    }
  }
  for (const side of [-1,1]) {
    const x = axis + 2.23*side
    box(x-0.53,0.22,-0.64,x+0.53,5.72,-0.15,red)
    for (const dx of [-0.25,0.25]) {
      lathe(f,x+dx,0.19,[[0.262,0.28],[0.24,5.28]],stone,14)
      lathe(f,x+dx,0.19,[[0.24,5.28],[0.39,5.54],[0.39,5.71]],trim,14)
    }
    box(x-0.65,5.68,-0.25,x+0.65,6.71,0.5,trim)
    arch(f,x,7.1,9.09,0.41,0.16,voidColor,light)
    for (const s of [-1,1]) {
      const a = x+s*0.48
      box(a-0.095,6.97,-0.29,a+0.095,9.24,0.35,trim)
      face([[x,10.39,0.49],[x+s*0.63,9.83,0.49],[x+s*0.63,9.58,0.49],[x,10.13,0.49]],light)
    }
  }
  for (let i = 0; i < 30; i++) {
    const x = 4.91+i*0.47
    box(x,9.43,-0.27,x+0.16,9.65,0.27,trim)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  sanctuary(f)
  tower(f,0,4.85,5.43)
  tower(f,18.59,f.length,4.79)
  gable(f)
  portals(f)
  f.box(0,-0.42,-0.72,f.length,0.14,0.91,stone)
  f.box(0,0.14,-0.71,f.length,0.29,0.62,light)
}
