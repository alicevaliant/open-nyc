import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Plan in metres along Union Turnpike and inward. The two long ridges
// run a little obliquely to the short wall used for the coordinate frame.
function school(batch, ring) {
  const { face } = rowFrame(batch, ring[0], ring[1], -0.68)
  const plan = ring.map(([x, z]) => {
    x = (x - ring[0][0]) * TILE / 4096
    z = (z - ring[0][1]) * TILE / 4096
    return [0.8 * x - 0.6 * z, -0.6 * x - 0.8 * z]
  })
  function wing(ids, h, color, ridge, slope, crown) {
    const points = ids.map(i => plan[i])
    const section = ([x, d]) => d + 0.031 * x - ridge
    const height = p => slope ? h - slope * Math.abs(section(p)) : h
    const top = p => [p[0], height(p), -p[1]]
    const sides = [[], []]
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length]
      const base = p => [p[0], -0.96, -p[1]]
      const light = 0.82 + 0.14 * (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1])
      if (ids[0] === 0 && i <= 8 && i % 2 === 0) {
        // The photo study closes these five faces below the cornice.
        face([[a[0], 5.55, -a[1]], [b[0], 5.55, -b[1]], top(b), top(a)], brick)
      } else face([base(a), base(b), top(b), top(a)], brick, 0, light)
      if (crown) {
        face([top(a), top(b), crown], color, 5, light)
        continue
      }
      sides[slope && section(a) > 0 ? 1 : 0].push(a)
      if (slope && section(a) * section(b) < 0) {
        const t = section(a) / (section(a) - section(b))
        const crest = a.map((v, j) => v + t * (b[j] - v))
        face([top(a), top(b), top(crest)], brick, 0, light)
        for (const side of sides) side.push(crest)
      }
    }
    for (const side of sides) {
      if (!side.length) continue
      const tris = earcut(side.flat())
      for (let i = 0; i < tris.length; i += 3) {
        face(tris.slice(i, i + 3).map(j => top(side[j])), color, slope ? 0 : 5)
      }
    }
  }
  wing([0,1,2,3,4,5,6,7,8,9,10,22,23,30,31,63], 8.15, tile, 5.22, 0.433)
  wing([10,11,20,21,22], 9.05, felt)
  wing([11,12,13,14,15,16,17,18,19,20], 13.13, tile, 10.65, 0.38)
  wing([23,24,25,26,27,28,29,30], 7.26, felt)
  wing([32,33,34,35,36], 8.28, felt)
  wing([31,32,36,37,38,39,40,41,42,43,44,45,46,47,48,63], 7.66, felt)
  wing([48,49,58,59,60,61,62,63], 8.43, felt)
  wing([49,50,51,54,55,56,57,58], 9, tile, null, null, [-21.8, 12.25, -7.6])
  wing([51,52,53,54], 6.65, felt)
}

const brick = 0x764236, tile = 0x445843, felt = 0x625e56
const trim = 0xf0ebdd, shadow = 0x9f9f98, ash = 0xb5aa95, dark = 0x383739

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
}

function sash(f, l, r, y, h, z, rows, cols) {
  panel(f, l, y, r, h, z, 0x465969, 9.375)
  for (let j = 1; j < cols; j++) {
    const x = l + (r - l) * j / cols
    panel(f, x - 0.013, y, x + 0.013, h, z + 0.024, trim)
  }
  for (let j = 1; j < rows; j++) {
    const a = y + (h - y) * j / rows
    const t = j * 2 === rows ? 0.032 : 0.013
    panel(f, l, a - t, r, a + t, z + 0.04, trim)
  }
}

function bank(f, coolers) {
  const { box, length: w } = f
  const bays = [[0.24,1.25], [1.89,2.9], [3.14,4.15], [4.39,5.4], [6.07,7.08]]
  panel(f, 0, -0.96, w, 1.68, 0, ash)
  panel(f, 0, 1.68, w, 2.74, 0, brick)
  panel(f, 0, 5.36, w, 5.55, 0, brick)
  let start = 0
  for (const [i, [l,r]] of bays.entries()) {
    panel(f, start, 2.74, l, 5.36, 0, brick)
    start = r
    sash(f, l, r, 2.74, 5.36, -0.126, 6, 3)
    for (const x of [l-0.105, r]) box(x, 2.68, -0.145, x+0.105, 5.41, 0.085, trim)
    for (const y of [2.63, 5.36]) box(l-0.12, y, -0.145, r+0.12, y+0.11, 0.136, trim)
    if (coolers.includes(i)) {
      const x = (l+r)/2
      box(x-0.36, 2.76, -0.12, x+0.36, 3.24, 0.26, ash)
      panel(f, x-0.31, 2.81, x+0.31, 3.19, 0.28, dark)
      for (let j = 0; j < 5; j++) panel(f, x-0.18, 2.83+j*0.07, x+0.29, 2.86+j*0.07, 0.304, shadow)
    }
  }
  panel(f, start, 2.74, w, 5.36, 0, brick)
  for (const x of [2.48, 4.94]) panel(f, x-0.22, 1.9, x+0.22, 2.03, 0.023, dark)
}

function arch(f, x, y, r, rise, z, depth, color) {
  const { face } = f
  const point = (t, offset, d) => [x + (r+offset)*Math.cos(t), y + (rise+offset)*Math.sin(t), d]
  for (let j = 0; j < 20; j++) {
    const a = j * Math.PI / 20, b = (j+1) * Math.PI / 20
    const p = point(a,0,z), q = point(b,0,z), u = point(a,0,depth), v = point(b,0,depth)
    face([[x,y,z],p,q],color)
    face([p,q,v,u],shadow)
    face([u,v,point(b,0.1,depth),point(a,0.1,depth)],trim)
  }
}

function pilaster({ box }, x, y, h, z) {
  box(x-0.105,y,0,x+0.105,h,z,trim)
  box(x-0.14,h-0.16,0,x+0.14,h,z+0.055,trim)
  box(x-0.14,y,0,x+0.14,y+0.105,z+0.04,shadow)
}

function end(f, right) {
  const { box, length: w } = f
  const x = w/2 + (right ? 0.1 : -0.26)
  panel(f, 0, -0.96, w, 1.68, 0, ash)
  panel(f, 0, 1.68, w, 5.55, 0, brick)
  for (const s of [-1,1]) {
    for (const d of [1.32,1.57,2.18]) pilaster(f,x+s*d,1.68,5.55,0.15)
  }
  box(x-0.44, 2.83, 0, x+0.44, 4.08, 0.034, trim)
  arch(f,x,4.08,0.44,0.45,0.034,0.147,trim)
  for (const l of [x-0.54,x+0.44]) box(l,2.82,0,l+0.1,4.08,0.145,trim)
  box(x-0.57,2.76,0,x+0.57,2.85,0.19,trim)
  box(x-0.075,4.47,0,x+0.075,4.73,0.184,trim)
  if (right) for (const a of [x-1.21,x,x+1.21]) {
    sash(f,a-0.36,a+0.36,0.8,1.49,0.023,2,3)
    box(a-0.42,1.49,0,a+0.42,1.57,0.14,trim)
  }
  arch(f,x,6,1.86,0.56,0.107,0.31,shadow)
  box(x-1.91,5.95,0,x+1.91,6.03,0.333,trim)
}

function entrance(f) {
  const { face, box, length: w } = f
  const x = w/2 + 0.074
  panel(f, 0, -0.96, w, 1.8, 0, brick)
  panel(f, 0, 1.8, w, 5.55, 0, trim)
  box(0, 1.68, 0, w, 1.8, 0.34, shadow)
  for (const s of [-1,1]) {
    const l = x + s*0.4
    sash(f,l-0.306,l+0.306,2.04,3.8,0.026,7,3)
    const side = x + s*1.23
    sash(f,side-0.107,side+0.107,1.91,3.85,0.026,9,1)
    pilaster(f,x+s*0.932,1.8,4.12,0.174)
    for (const off of [1.74,2.09]) pilaster(f,x+s*off,1.8,5.57,0.305)
  }
  box(x-1.47,4.01,0,x+1.47,4.11,0.218,trim)
  arch(f,x,4.11,0.942,0.864,0.039,0.169,0x283039)
  for (let j = 1; j < 14; j++) {
    const ray = t => [x+0.942*Math.cos(t),4.11+0.864*Math.sin(t),0.082]
    const t = j * Math.PI / 14
    face([[x,4.11,0.082],ray(t-0.016),ray(t+0.016)],shadow)
  }
  box(x-0.09,5.02,0,x+0.09,5.45,0.2,trim)
  face([[0,5.98,0.1],[w,5.98,0.1],[x,7.087,0.1]],trim)
  for (const edge of [0,w]) {
    face([[edge,6,0.24],[x,7.12,0.24],[x,7.25,0.24],[edge,6.13,0.24]], trim)
    face([[edge,6,0.12],[x,7.12,0.12],[x,7.12,0.24],[edge,6,0.24]], shadow)
    face([[edge,6.13,0.24],[x,7.25,0.24],[x,7.25,-3],[edge,6.13,-3]], tile)
  }
}

function lantern({ box, face }) {
  const x = 16.55, z = -4.72
  box(x-0.48,7.86,z-0.48,x+0.48,8.37,z+0.48,trim)
  for (const u of [-0.34,0.34]) for (const v of [-0.34,0.34]) {
    box(x+u-0.076,8.37,z+v-0.076,x+u+0.076,9.71,z+v+0.076,trim)
  }
  box(x-0.5,9.67,z-0.5,x+0.5,9.8,z+0.5,trim)
  const corners = [[-0.5,-0.5],[-0.5,0.5],[0.5,0.5],[0.5,-0.5]]
  for (let i = 0; i < 4; i++) {
    const point = ([u,v]) => [x+u,9.8,z+v]
    face([point(corners[i]),point(corners[(i+1)%4]),[x,10.14,z]],shadow,5)
  }
}

export function draw(batch, { ring }) {
  school(batch,ring)
  for (const i of [0,2,4,6,8]) {
    const f = rowFrame(batch,ring[i],ring[i+1],-0.68)
    const w = f.length
    if (i === 4) entrance(f)
    else if (i === 2 || i === 6) bank(f,i === 2 ? [2,4] : [0,3])
    else end(f,i === 8)
    const recess = i === 2 || i === 6 ? 1.23 : 0.22
    f.box(0,5.47,-0.03,w,5.64,0.09,shadow)
    f.box(0,5.63,-0.03,w,5.89,recess,trim)
    f.box(-0.046,5.89,-0.27,w+0.046,6.01,recess+0.08,trim)
  }
  lantern(rowFrame(batch,ring[0],ring[1],-0.68))
}
