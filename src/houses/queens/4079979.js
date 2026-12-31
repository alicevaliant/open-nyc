import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'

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
        // Over the recessed banks the green edge continues out to the
        // white cornice. Keep the surveyed slope up to the wall.
        if (i === 2 || i === 6) {
          const eave = p => [p[0], 6.01, 1.23-p[1]]
          face([top(a), top(b), eave(b), eave(a)], tile)
          for (const p of [a,b]) face([top(p), eave(p), [p[0],6.01,-p[1]]], tile)
        }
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

// The blind openings cut into the brick. Keep the sill and key proud
// of the rim, and carry the recess around the curved head.
function niche(f, x) {
  const { box, length: w } = f
  const l = x - 0.39, r = x + 0.39
  panel(f, 0, 1.68, w, 2.83, 0, brick)
  panel(f, 0, 2.83, l, 5.55, 0, brick)
  panel(f, r, 2.83, w, 5.55, 0, brick)
  panel(f, l, 2.83, r, 4.08, -0.24, 0xd9d7cc)
  for (const a of [l-0.08, r]) box(a,2.83,-0.24,a+0.08,4.08,0.09,trim)
  archHead(f, { x, spring: 4.08, radius: 0.39, rise: 0.42, segments: 14 }, head => {
    head.fan(-0.24, 0xd9d7cc)
    head.band(0, -0.24, 0, 0.09, shadow)
    head.band(0, 0.09, 0.08, 0.09, trim)
    head.band(0.08, 0.09, 0.08, 0, shadow)
    head.spandrel(5.55, brick)
  })
  box(x-0.54,2.76,-0.24,x+0.54,2.85,0.19,trim)
  box(x-0.075,4.47,0,x+0.075,4.73,0.184,trim)
}

// Unlike the niches, the shallow end pediments have sloping shoulders
// at the spring. Return their moulding into the green roof.
function pediment({ face, box }, x) {
  const at = (t, y, z) => [x + t*1.88, 6 + 0.55*(1-t*t) + y, z]
  for (let i = -6; i < 6; i++) {
    const a = i/6, b = (i+1)/6
    const strip = (y, z, h, d, color) => face([at(a,y,z), at(b,y,z), at(b,h,d), at(a,h,d)], color)
    face([[x,5.97,0.1], at(a,0,0.1), at(b,0,0.1)], 0xd1cfc2)
    strip(0,0.1,0,0.32,shadow)
    strip(0,0.32,0.11,0.32,trim)
    strip(0.11,0.32,0.11,-2,tile)
  }
  for (const t of [-1,1]) {
    face([at(t,0,0.32), at(t,0.11,0.32), at(t,0.11,-2), at(t,0,-2)], tile)
  }
  box(x-1.91,5.95,0,x+1.91,6.03,0.333,trim)
}

function pilaster({ box }, x, y, h, z, back = 0) {
  box(x-0.105,y,back,x+0.105,h,z,trim)
  box(x-0.14,h-0.16,back,x+0.14,h,z+0.055,trim)
  box(x-0.14,y,back,x+0.14,y+0.105,z+0.04,shadow)
}

function end(f, right) {
  const { box, length: w } = f
  const x = w/2 + (right ? 0.1 : -0.26)
  panel(f, 0, -0.96, w, 1.68, 0, ash)
  niche(f, x)
  for (const s of [-1,1]) {
    for (const d of [1.32,1.57,2.18]) pilaster(f,x+s*d,1.68,5.55,0.15)
  }
  if (right) for (const a of [x-1.21,x,x+1.21]) {
    sash(f,a-0.36,a+0.36,0.8,1.49,0.023,2,3)
    box(a-0.42,1.49,0,a+0.42,1.57,0.14,trim)
  }
  pediment(f, x)
}

function entrance(f) {
  const { face, box, length: w } = f
  const x = w/2 + 0.074
  panel(f, 0, -0.96, w, 1.8, 0, brick)
  panel(f, 0, 1.8, x-1.39, 4.02, 0, trim)
  panel(f, x+1.39, 1.8, w, 4.02, 0, trim)
  panel(f, 0, 4.02, w, 5.55, 0, trim)
  box(0, 1.68, 0, w, 1.8, 0.34, shadow)
  // Paired glazed leaves and narrow sidelights set back under a common hood.
  rectReveal(f, x-1.39, 1.8, x+1.39, 4.02, { to: -0.16, color: shadow })
  panel(f, x-1.39, 1.8, x+1.39, 4.02, -0.16, 0xd8d6cc)
  for (const s of [-1,1]) {
    const l = x + s*0.4
    sash(f,l-0.306,l+0.306,2.04,3.8,-0.14,7,3)
    const side = x + s*1.23
    sash(f,side-0.107,side+0.107,1.91,3.85,-0.14,9,1)
    pilaster(f,x+s*0.932,1.8,4.12,0.174,-0.16)
    for (const off of [1.74,2.09]) pilaster(f,x+s*off,1.8,5.57,0.305)
  }
  box(x-0.067,1.8,-0.16,x+0.067,3.88,-0.072,trim)
  box(x-1.4,3.89,-0.16,x+1.4,4.01,0.14,trim)
  box(x-1.47,4.01,-0.16,x+1.47,4.19,0.26,trim)
  archHead(f, { x, spring: 4.19, radius: 0.8, rise: 0.78, segments: 20 }, head => {
    head.fan(0.039, 0x283039)
    head.band(0, 0.039, 0, 0.17, shadow)
    head.band(0, 0.17, 0.09, 0.17, trim)
    head.band(0.09, 0.17, 0.15, 0.09, shadow)
    head.band(0.15, 0.09, 0.19, 0.22, trim)
    head.band(0.19, 0.22, 0.26, 0.22, trim)
    head.band(0.26, 0.22, 0.26, 0, shadow)
  })
  for (let j = 1; j < 14; j++) {
    const ray = t => [x+0.8*Math.cos(t),4.19+0.78*Math.sin(t),0.082]
    const t = j * Math.PI / 14
    face([[x,4.19,0.082],ray(t-0.016),ray(t+0.016)],shadow)
  }
  box(x-0.09,5.02,0,x+0.09,5.45,0.275,trim)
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
