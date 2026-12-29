import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'

// Avenue B at East 9th. The low rear wing drops out of the plan above 17.5 m.
const brick = 0xa78e72, course = 0x956c54, pale = 0xd4c4a7, stone = 0xbaa995
const bronze = 0x544133, reveal = 0x493533, metal = 0x242428, roof = 0x726b65
const bond = wallPlan(20.88, 45.4, 1, 17, 13, 1928, 'blank').code

function wall(m, a, b) {
  const f = rowFrame(m, a, b, -0.68)
  function corner(x, y) {
    const u = x / f.length, s = TILE / 4096
    return m.vertex((a[0] + (b[0] - a[0]) * u) * s, y - 0.68,
      (a[1] + (b[1] - a[1]) * u) * s, brick, 3, bond, x / 2.48)
  }
  f.band = (l, y, r, h) => m.quad(corner(l,y), corner(r,y), corner(r,h), corner(l,h))
  return f
}

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l,b,z], [r,b,z], [r,t,z], [l,t,z]], color, kind)
}

function recess(f, l, b, r, t, z) {
  const rect = [[l,b], [r,b], [r,t], [l,t]]
  for (let i = 0; i < 4; i++) {
    const a = rect[i], c = rect[(i+1) % 4]
    f.face([[...a,0], [...c,0], [...c,z], [...a,z]], reveal, 0, [1.23,0.86,0.48,0.74][i])
  }
  panel(f,l,b,r,t,z,metal)
}

function sash(f, x, y, half, height, row) {
  const l = x-half, r = x+half, b = y-height, t = y+height
  recess(f,l,b,r,t,-0.225)
  panel(f,l+0.065,b+0.075,r-0.065,y-0.044,-0.134,0x414a52,9.375)
  panel(f,l+0.065,y+0.044,r-0.065,t-0.075,-0.165,0x59636b,9.375)
  panel(f,l,y-0.043,r,y+0.043,-0.11,metal)
  for (const p of [x-0.21,x+0.21]) panel(f,p-0.015,b,p+0.015,t,-0.124,metal)
  f.face([[l,b,0.071],[r,b,0.071],[r,b,-0.214],[l,b,-0.214]],stone)
  panel(f,l,b-0.067,r,b,0.071,row < 2 ? pale : course)
  panel(f,l-0.047,t,r+0.047,t+0.096,0.014,course)
  if (row < 2) {
    for (let j = 1; j < 8; j++) {
      const u = l + (r-l) * j / 8
      panel(f,u-0.028,b,u+0.028,t,-0.038,metal)
    }
  }
}

function light(f, x, y) {
  f.box(x-0.16,y,-0.04,x+0.16,y+0.27,0.21,bronze)
  f.box(x-0.112,y+0.02,0.18,x+0.112,y+0.175,0.24,0xffda8a)
}

function entrance(f) {
  const { box, face } = f
  const a = 7.64, b = 13.30, c = 10.47
  recess(f,a,0,b,7.94,-0.73)
  for (const sign of [-1,1]) {
    const x = c + sign * 2.39
    box(x-0.44,0,-0.68,x+0.44,7.88,0.034,stone)
    for (let i = 0; i < 4; i++) {
      const p = x + sign * (i-1.5) * 0.192
      box(p-0.06,0,-0.04,p+0.06,7.16,0.16-i*0.034,pale)
    }
    box(x-0.35,7.15,0,x+0.35,7.88,0.153,bronze)
    face([[x,7.23,0.162],[x-0.26,7.54,0.162],[x,7.83,0.162],[x+0.26,7.54,0.162]],pale)
  }
  box(a,7.87,-0.55,b,7.96,0.19,pale)
  box(8.52,7.02,-0.6,12.42,7.87,-0.025,bronze)
  for (let i = 0; i < 10; i++) {
    const x = 8.72 + 0.39 * i
    face([[x,7.14,0],[x-0.163,7.44,0],[x,7.76,0],[x+0.163,7.44,0]],course)
  }
  panel(f,8.51,4.51,12.43,7.02,-0.44,metal)
  for (let i = 0; i < 3; i++) {
    const x = 8.58 + 1.284 * i
    for (let col = 0; col < 3; col++) {
      const l = x + 0.394 * col
      for (const [y,h] of [[4.61,5.04],[5.09,6.2],[6.27,6.9]])
        panel(f,l,y,l+0.35,h,-0.384,0x3b4346,9.375)
    }
    box(x-0.091,4.51,-0.426,x-0.006,7.02,-0.31,bronze)
  }
  for (const [l,r] of [[8.51,9.63],[11.31,12.43]]) {
    box(l,0,-0.55,r,4.51,-0.19,pale)
    const x = (l+r)/2
    box(x-0.122,1.07,-0.22,x+0.122,2.08,-0.15,bronze)
  }
  box(9.63,3.03,-0.56,11.31,4.51,-0.19,pale)
  for (const [l,r] of [[9.63,c],[c,11.31]]) {
    panel(f,l,0,r,3.03,-0.68,bronze)
    panel(f,l+0.086,0.29,r-0.086,2.79,-0.57,0x363739,9.375)
  }
  light(f,c,3.51)
}

function elevation(f, fit, side) {
  const axes = side ? fit.sideAxes : fit.axes, w = f.length
  const half = side ? 0.565 : 0.663
  let last = 1.77
  const spans = side ? [[0,w]] : [[0,7.64],[13.3,w]]
  for (const [l,r] of spans) {
    f.box(l,-0.6,-0.42,r,1.77,0.041,stone)
    f.box(l,1.73,-0.095,r,1.77,0.084,pale)
  }
  for (let j = 0; j < 13; j++) {
    const y = fit.levels[j], h = j < 5 ? 1.053 : 0.812
    const rows = j < 2 ? spans : [[0,w]]
    for (const [l,r] of rows) {
      f.band(l,last,r,y-h)
      let prev = l
      for (const [i,x] of axes.entries()) {
        if (x < l || x > r || (side && !j && ![0,1,4].includes(i))) continue
        // Upper side rows close three axes of the wide lower run.
        if (side && ((j >= 5 && [3,7,9].includes(i)) || (j === 3 && i === 2))) continue
        f.band(prev,y-h,x-half,y+h)
        sash(f,x,y,half,h,j)
        prev = x+half
      }
      f.band(prev,y-h,r,y+h)
    }
    last = y+h
    if (!side && j === 1) {
      f.band(0,last,7.64,7.94)
      f.band(13.3,last,w,7.94)
      last = 7.94
    }
  }
  f.band(0,last,w,45.4)
  if (side) {
    for (const x of [5.4,10,14.9,23.8]) light(f,x,4.03)
    for (const x of [9.32,16.83]) {
      f.box(x-0.72,0,-0.04,x+0.72,3.04,0.1,stone)
      panel(f,x-0.6,0,x+0.6,2.8,0.132,metal)
    }
  } else {
    entrance(f)
    light(f,3.86,4.06)
    light(f,17.09,4.06)
  }
  // Higher shoulders interrupt the parapet; no extra continuous top row.
  const raised = side ? [[0,6.25,0],[14.42,18.77,5],[24.29,w,9]] : [[0,5.01,0],[15.85,w,5]]
  let prev = 0
  for (const [l,r,i] of raised) {
    const x = axes[i]
    if (l > prev) f.box(prev,45.4,-0.22,l,46.31,0,brick)
    f.band(l,45.4,r,46.704)
    f.band(l,46.704,x-half,48.328)
    sash(f,x,fit.levels[13],half,0.812,13)
    f.band(x+half,46.704,r,48.328)
    f.band(l,48.328,r,49.55)
    f.box(l,48.63,-0.28,r,49.48,-0.012,brick)
    f.box(l,49.48,-0.28,r,49.56,0.08,stone)
    for (let p = l+0.28; p < r-0.16; p += 0.44)
      f.face([[p,48.82,0.016],[p-0.155,49.01,0.016],[p,49.2,0.016],[p+0.155,49.01,0.016]],stone)
    prev = r
  }
}

function tower(f, ring) {
  const { face, box } = f, [a,b] = ring
  const dx = b[0]-a[0], dz = b[1]-a[1], k = f.length/(dx*dx+dz*dz)
  const points = ring.map(([x,z]) => [((x-a[0])*dx+(z-a[1])*dz)*k, ((x-a[0])*dz-(z-a[1])*dx)*k])
  const [nw,sw,se,ne] = points
  const corner = [8.24,12.35], end = [8.24,28.5]
  function plate(loop, bottom, top, skip = 0) {
    const ids = earcut(loop.flat())
    for (let i=0; i<ids.length; i+=3)
      face(ids.slice(i,i+3).map(v => [loop[v][0],top,-loop[v][1]]),roof,5)
    for (let i=skip; i<loop.length; i++) {
      const [x,d] = loop[i], [X,D] = loop[(i+1)%loop.length]
      face([[x,bottom,-d],[X,bottom,-D],[X,top,-D],[x,top,-d]],course)
    }
  }
  plate([nw,sw,se,end,corner,points[7]],17.5,45.4,2)
  plate([corner,end,ne,...points.slice(4)],-0.6,17.5,2)
  // Rear wall below the terrace and the short north return below the upper plate.
  for (const [[x,d],[X,D]] of [[se,ne],[points[7],nw]])
    face([[x,-0.6,-d],[X,-0.6,-D],[X,17.5,-D],[x,17.5,-d]],course)
  const at = d => sw[0]+(se[0]-sw[0])*d/se[1]
  plate([nw,[5.01,0],[5.01,2.39],[0,2.39]],45.4,48.64,1)
  plate([[15.85,0],sw,[at(6.25),6.25],[18.74,6.25],[18.74,2.39],[15.85,2.39]],45.4,48.64,2)
  for (const [d,D] of [[14.42,18.77],[24.29,28.54]])
    plate([[at(d),d],[at(D),D],[18.74,D],[18.74,d]],45.4,48.64,1)
  plate([[0.09,2.36],[18.84,2.36],[18.84,28.33],[8.38,28.33],[8.38,12.08],[0.09,12.08]],45.4,53.05)
  plate([[0.44,7.1],[9.7,7.1],[9.7,5.94],[18.37,5.94],[18.37,22.02],[8.7,22.02],[8.7,12],[0.44,12]],53.05,57)
  box(0.42,57,-11.96,12.27,58.93,-7.34,brick)
  box(8.75,57,-17.84,11.95,60.88,-11.83,course)
  box(8.43,58.86,-14.68,12.45,62.15,-8.08,brick)
  box(4.14,58.92,-12,11.29,64.4,-7.97,course)
}

export function draw(m, { ring, fit }) {
  const front = wall(m,ring[0],ring[1])
  elevation(front,fit,false)
  elevation(wall(m,ring[1],ring[2]),fit,true)
  tower(front,ring)
}
