import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const brick = 0x926452, stone = 0xd4bfa6, band = 0xb59b82, dark = 0x523b33
const green = 0x66817b, glass = 0x536572, slate = 0x695457

// The two side pitches follow the cross streets, not a perpendicular to the avenue.
function shell(m, ring, { eave, ridge, deck }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const [[x, z], [X, Z]] = ring, k = TILE / 4096
  const u = (X - x) * k / f.length, v = (Z - z) * k / f.length
  const p = ring.map(([a, b]) => [k * ((a - x) * u + (b - z) * v), k * ((b - z) * u - (a - x) * v)])
  const at = ([x, z], h) => [x, h, z]
  function panel(a, b, y, h, c) {
    f.face([at(a, y), at(b, y), at(b, h), at(a, h)], c)
  }
  function hip(i, j, edge, sign) {
    const a = p[i], b = p[j], tail = p[edge]
    const run = 7.82, slope = (b[0] - a[0]) / -b[1]
    const start = [a[0] + run * (slope + sign * Math.hypot(1, slope)), -run]
    const t = run / Math.hypot(tail[0] - b[0], tail[1] - b[1])
    const end = b.map((v, i) => v + t * (tail[i] - v))
    f.face([at(a, eave), at(b, eave), at(end, ridge), at(start, ridge)], slate, 5, 0.8)
    panel(start, end, deck, ridge, dark)
    panel(b, end, -0.6, eave, brick)
    f.face([at(b, eave), at(end, eave), at(end, ridge)], brick)
    panel(end, tail, -0.6, deck, brick)
    return [start, end]
  }
  const [left, backL] = hip(0, 21, 20, 1), [right, backR] = hip(1, 2, 3, -1)
  f.face([at(p[0], eave), at(p[1], eave), at(right, ridge), at(left, ridge)], slate, 5)
  panel(left, right, deck, ridge, dark)
  const inner = [left, right, backR, ...p.slice(3, 21), backL]
  const ids = earcut(inner.flat())
  for (let i = 0; i < ids.length; i += 3) {
    f.face(ids.slice(i, i + 3).map(j => at(inner[j], deck)), 0x8c8077, 5)
  }
  for (let i = 3; i < 20; i++) panel(p[i], p[i + 1], -0.6, deck, brick)
  panel(p[21], p[0], -0.6, eave, brick)
}

function elevation({ length, box, face }, avenue, eave) {
  const axis = length / 2
  const sheet = (l, y, r, h, z, c, kind) => face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], c, kind)
  const holes = []
  function opening(x, y, h, width, arch = false, door = false) {
    const r = width / 2, spring = h - (arch ? r : 0), depth = door ? -0.48 : -0.15
    const arc = (radius, i) => [x - radius * Math.cos(Math.PI * i / 8), spring + radius * Math.sin(Math.PI * i / 8)]
    const profile = [[x-r, y], [x-r, spring]]
    if (arch) for (let i = 1; i < 8; i++) profile.push(arc(r, i))
    profile.push([x+r, spring], [x+r, y])
    holes.push(profile)
    for (let i = 0; i < profile.length; i++) {
      const a = profile[i], b = profile[(i + 1) % profile.length]
      face([[...a, 0], [...b, 0], [...b, depth], [...a, depth]], dark)
      if (arch && i > 0 && i <= 8) {
        face([[...a, depth], [...b, depth], [x, spring, depth]], door ? dark : glass, 9.375)
        face([[...a, 0.08], [...b, 0.08], [...arc(r+0.14, i), 0.08], [...arc(r+0.14, i-1), 0.08]], stone)
      }
    }
    sheet(x-r, y, x+r, spring, depth, door ? 0x693d2b : glass, door ? 0 : 9.375)
    const bar = depth + 0.022
    for (let i = 1; i < 4; i++) {
      const t = y + (spring - y) * i / 4
      sheet(x-r, t-0.018, x+r, t+0.018, bar, dark)
    }
    sheet(x-0.03, y, x+0.03, spring, bar+0.01, dark)
    if (door) {
      for (const dx of [-0.54, 0.54]) sheet(x+dx-0.38, 0.62, x+dx+0.38, 2.41, bar+0.04, 0x393638, 9.375)
      box(x-r, 0, depth, x+r, 0.15, 0.29, stone)
    } else {
      box(x-r-0.08, y-0.12, -0.03, x+r+0.08, y, 0.15, band)
      if (!arch) sheet(x-r-0.08, h, x+r+0.08, h+0.18, 0.06, stone)
    }
  }
  for (const sign of [-1, 1]) {
    // Outer pairs change to triples of round heads on the upper course.
    const group = (offset, spacing, count) => Array.from({length:count}, (_, i) =>
      axis + sign * (offset + (i - (count-1)/2) * spacing))
    const ends = group(axis - 5.1, 3.08, 2)
    const banks = avenue ? [group(12, 1.57, 3), group(19, 1.57, 3)] : []
    for (const center of avenue ? [12, 19, 25.7] : [12]) {
      for (const x of group(center, 1.73, 3)) opening(x, 15.82, 19.22, 1.33, true)
    }
    const middle = avenue ? [...group(1.96, 1.42, 2), axis + sign * 6.05] : [1.33, 3.68, 6.1].map(t => axis + sign*t)
    for (const x of middle) opening(x, 15.82, 19.34, 1.2)
    for (const [y, h] of [[5.95, 9.11], [10.93, 14.24]]) {
      for (const x of [...middle, ...banks.flat(), ...ends]) opening(x, y, h, 1.24)
    }
    const lower = avenue ? [12, 19].flatMap(t => group(t, 3.11, 2)) : [axis + sign * 6.2]
    for (const x of [...ends, ...lower]) opening(x, 1.04, 4.33, 1.32)
    if (avenue) {
      opening(axis + sign * 1.82, 0.14, 4.56, 2.99, true, true)
      opening(axis + sign * 4.98, 0.92, 4.26, 1.04, true)
    } else for (const x of group(2.16, 1.96, 2)) opening(x, 1.12, 4.26, 1.37, true)
    for (const edge of [axis - 0.22, 8.37]) {
      const x = axis + edge * sign
      for (let i = 0; i < 27; i++) {
        const w = i % 2 ? 0.13 : 0.22
        sheet(x-w, 5.8 + i*0.55, x+w, 6.29 + i*0.55, 0.045, band)
      }
    }
    const x = axis + 1.97 * sign
    box(x-1.65, 14.57, 0, x+1.65, 15.52, 0.14, dark)
    for (let i = 0; i < 10; i++) {
      const cap = (j, h) => [x-1.55+0.31*j, 14.7+h+0.52*Math.sin(Math.PI*j/10), 0.19]
      face([cap(i,0),cap(i+1,0),cap(i+1,0.14),cap(i,0.14)], band)
    }
  }
  function wall(a, b, c) {
    const points = [[0,a],[length,a],[length,b],[0,b]], starts = []
    for (const hole of holes) if (hole[0][1] >= a && hole[0][1] < b) {
      starts.push(points.length)
      points.push(...hole)
    }
    const ids = earcut(points.flat(), starts)
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i,i+3).map(j => [...points[j],0]), c)
  }
  wall(-0.6,5.55,stone)
  wall(5.55,eave,brick)
  // Split the scored joints at each opening. The two entrance arches rise higher.
  for (let y = 0.81; y < 5.15; y += 0.44) {
    const cut = holes.filter(h => h[0][1] <= y && h.some(p => p[1] >= y))
      .map(h => [h[0][0], h.at(-1)[0]]).sort(([a],[b]) => a-b)
    let start = 0
    for (const [l,r] of cut) {
      sheet(start, y, l, y+0.034, 0.012, band)
      start = r
    }
    sheet(start, y, length, y+0.034, 0.012, band)
  }
  for (const h of holes) {
    if (h.length !== 4 || h[1][1] > 5) continue
    const x = (h[1][0] + h[2][0]) / 2
    face([[x-0.21,4.33,0.13],[x+0.21,4.33,0.13],[x+0.31,4.77,0.13],[x-0.31,4.77,0.13]],band)
  }
  for (const [y,h,z,c] of [[0.46,0.69,0.1,band],[5.16,5.31,0.13,band],[5.44,5.75,0.3,stone],
    [15.51,15.69,0.14,stone],[20,20.47,0.17,stone],[20.59,21.09,0.39,dark],[21.09,21.42,0.57,green]]) {
    box(0,y,-0.06,length,h,z,c)
  }
  for (let x = 0.45; x < length; x += 0.91) box(x-0.083,20.69,0.38,x+0.083,20.88,0.47,band)
  // Street-facing dormers and central cross gable, embedded into the main slope.
  function crest(x, large) {
    const r = large ? 7.91 : 2.42, z = large ? 0.31 : -0.06, h = large ? 29.7 : 25.53
    const top = (t, off, d) => [x+r*t, h + off - (large ? Math.abs(t)*7.77 : t*t*0.97), d]
    if (large) {
      for (const t of [-2.03,0,2.03]) box(x+t-0.15,21.37,0.27,x+t+0.15,25.39,0.64,stone)
      box(x-2.62,25.48,0.24,x+2.62,25.95,0.71,band)
      box(x-2.44,26.5,0.25,x+2.44,26.66,0.59,stone)
      face([[x-1.99,26.67,0.39],[x+1.99,26.67,0.39],[x,28.73,0.39]], band)
      face([[x-1.52,26.76,0.41],[x+1.52,26.76,0.41],[x,28.31,0.41]], brick)
    }
    const N = large ? 2 : 10
    for (let j = 0; j < N; j++) {
      const a = j*2/N-1, b = (j+1)*2/N-1
      face([top(a,0,z),top(b,0,z),[x+r*b,eave,z],[x+r*a,eave,z]], large ? brick : band)
      face([top(a,0,z),top(b,0,z),top(b,-0.27,z+0.08),top(a,-0.27,z+0.08)],stone)
      face([top(a,0,z),top(b,0,z),top(b,-0.58,-r),top(a,-0.58,-r)],slate,5)
    }
    for (const s of [-1,1]) {
      face([top(s,0,z),top(s,-0.58,-r),[x+r*s,eave,-r],[x+r*s,eave,z]],brick)
      const c = x + s*(large ? 1.09 : 0.84), base = 21.53, high = large ? 25.16 : 24.08
      sheet(c-0.76,base,c+0.76,high,z+0.04,dark)
      sheet(c-0.59,base,c+0.59,high-0.14,z+0.07,glass,9.375)
      sheet(c-0.59,base+1.33,c+0.59,base+1.42,z+0.1,stone)
      box(c-0.95,high,-0.27,c+0.95,high+0.18,z+0.23,stone)
    }
  }
  crest(axis,true)
  for (const x of avenue ? [4.96,18.68,42.53,56.12] : [5.37,28.61]) crest(x,false)
}

export function draw(batch, { ring, fit }) {
  shell(batch, ring, fit)
  for (const i of [0,1]) elevation(rowFrame(batch, ring[i], ring[i+1], -0.68), i === 0, fit.eave)
}
