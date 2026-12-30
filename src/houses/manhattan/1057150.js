import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { corniceBands } from '../../kit/cornice.js'
import { bars } from '../../kit/bars.js'

const buff = 0xd0a77e, stone = 0xbdb8a9, slate = 0x888d91, pale = 0xd5d2c9
const dark = 0x49423d, glass = 0x586e82, ash = 0x948b7f

function shell(f, ring) {
  const { face, box, length } = f
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / length, v = (b[1] - a[1]) * unit / length
  const roof = (x, d) => [x, 21.327 + 0.03757 * Math.abs(d - 13.163), -d]
  const p = ring.map(([x, z]) => roof(((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((x - a[0]) * v - (z - a[1]) * u) * unit))
  // Intersect the valley with the long walls of the two light courts.
  function valley(i) {
    const [x, , z] = p[i], [r, , d] = p[i + 1]
    return roof(x + (r - x) * (-13.163 - z) / (d - z), 13.163)
  }
  p.push(valley(3), valley(9))
  const outline = [1, 2, 3, 12, 4, 5, 6, 7, 8, 9, 13, 10, 11, 0]
  for (let j = 1; j < outline.length; j++) {
    const l = p[outline[j - 1]], r = p[outline[j]]
    face([[l[0], -0.48, l[2]], [r[0], -0.48, r[2]], r, l], 0xb4916e)
  }
  for (const ids of [[0,1,3,10], [0,10,11], [1,2,3], [10,3,12,13], [13,12,4,9],
    [9,4,6,7], [4,5,6], [7,8,9]]) face(ids.map(i => p[i]), 0x807c78, 5)
  box(5, 21.3, -9.1, 9.15, 24.4, -4.05, 0x967966, 5)
  corniceBands(f, 0, length, 21.8, [[22.9, -0.27, 0, buff], [22.95, -0.31, 0.045, ash]])
}

function facade(f, { pairs, attic, tiers }) {
  const { box, face, length } = f
  function panel(a, y, b, h, z, color, kind = 0) {
    face([[a,y,z], [b,y,z], [b,h,z], [a,h,z]], color, kind)
  }
  const cap = (a, y, b, h, d, color) => box(a, y, -0.02, b, h, d, color)
  function light(x, r, y, t, z, curved) {
    const l = x - r, b = x + r, pane = z - 0.18
    panel(l, y, b, t, pane, glass, 9.375)
    for (const a of [l, b]) {
      face([[a,y,pane], [a,t,pane], [a,t,z], [a,y,z]], ash)
      panel(a - (a === b ? 0.055 : 0), y, a + (a === l ? 0.055 : 0), t, pane + 0.025, dark)
    }
    const bar = y + (t - y) * 0.48
    box(l, bar, pane, b, bar + 0.055, pane + 0.072, dark)
    box(l - 0.085, y - 0.085, pane, b + 0.085, y, z + 0.091, slate)
    if (!curved) box(l, t, pane, b, t + 0.08, z, ash)
  }
  function row(xs, y, t, radius, color, bottom, top, curved = false) {
    let left = 0
    for (const x of xs) {
      const a = x - radius, b = x + radius
      panel(left, bottom, a, top, 0, color)
      panel(a, bottom, b, y, 0, color)
      light(x, radius, y, t, 0, curved)
      if (curved) {
        const arch = (i, r, z) => [x - r*Math.cos(i*Math.PI/12), t + r*Math.sin(i*Math.PI/12), z]
        for (let i = 0; i < 12; i++) {
          const a = arch(i, radius, 0), b = arch(i+1, radius, 0)
          face([a, b, [b[0],top,0], [a[0],top,0]], color)
          face([[x,t,-0.18], arch(i,radius,-0.18), arch(i+1,radius,-0.18)], glass, 9.375)
          for (const [r,z,s,d,c] of [[radius,-0.18,radius,0.091,ash], [radius,0.091,radius+0.16,0.091,pale],
            [radius+0.16,0.091,radius+0.21,0,slate]]) {
            face([arch(i,r,z), arch(i+1,r,z), arch(i+1,s,d), arch(i,s,d)], c)
          }
        }
        for (const m of [a, b]) {
          cap(m-0.125,t-0.09,m+0.125,t+0.04,0.135,pale)
          const l = m === b ? m : m - 0.118
          cap(l,y,l+0.118,t-0.09,0.081,stone)
        }
      } else panel(a, t, b, top, 0, color)
      left = b
    }
    panel(left, bottom, length, top, 0, color)
  }
  function balustrade(l,r,y) {
    cap(l,y-0.155,r,y,0.46,stone)
    box(l,y+0.48,0.243,r,y+0.568,0.465,pale)
    const profile = half => [
      [half, y, y + 0.48, 0.271, 0.413, stone],
      [half + 0.018, y + 0.245, y + 0.355, 0.255, 0.43, pale],
    ]
    const baluster = profile(0.043), post = profile(0.106)
    bars(f, { x: l + 0.1, count: 17, span: r - l - 0.2, divisions: 16 },
      i => i % 8 ? baluster : post)
  }
  const outer = pairs.filter((_,i) => i !== 2 && i !== 3)
  row(outer, 0.94, 2.82, 0.559, stone, -0.48, 3.25)
  row(pairs, 3.45, 5.18, 0.607, stone, 3.25, 6.21, true)
  for (const [a, b] of [[0,0.87], [2.33,2.75], [4.23,5.22], [9.84,10.79], [12.31,12.6], [14.19,length]]) {
    for (let y = 1.08; y < 6.2; y += 0.308) panel(a,y,b,y+0.024,0.012,ash)
  }
  for (const x of [2.54, 12.47]) {
    for (const m of [x-1.8,x,x+1.8]) cap(m-0.12,2.84,m+0.12,3.294,0.341,ash)
    balustrade(x-1.93,x+1.93,3.41)
  }
  cap(0,0.775,length,0.935,0.136,pale)
  cap(5.98,0.8,9.12,3.19,0.155,dark)
  for (const m of [6.19,7.61]) {
    panel(m,1.12,m+1.288,2.916,0.19,0x35404a,9.375)
    cap(m+0.617,1.12,m+0.675,2.916,0.221,dark)
    cap(m,2.541,m+1.288,2.608,0.221,dark)
    for (const l of [m+0.042, m+0.694]) {
      cap(l,1.02,l+0.55,1.428,0.225,dark)
      panel(l+0.041,1.076,l+0.511,1.376,0.233,0x604832)
    }
    cap(m+0.99,1.715,m+1.04,1.986,0.256,0xbfa070)
  }
  for (const m of [5.59,9.48]) {
    cap(m-0.216,0.6,m+0.216,3.45,0.427,stone)
    cap(m-0.268,3,m+0.268,3.31,0.484,pale)
  }
  for (const m of [5.53, 7.57, 9.69]) {
    cap(m-0.123,3.4,m+0.123,5.122,0.226,slate)
    cap(m-0.19,5.048,m+0.19,5.204,0.29,pale)
  }
  cap(5.19,3.27,9.97,3.471,0.562,pale)
  for (let i = 0; i < 6; i++) box(5.87, -0.41, 0.23+i*0.265, 9.28, 0.9-i*0.15, 0.495+i*0.265, ash)
  for (const x of [5.21, 9.28]) cap(x,-0.42,x+0.66,1.077,1.86,stone)
  cap(0,6.079,length,6.25,0.242,pale)
  balustrade(5.26,9.94,6.367)
  for (const [i,[y,t]] of tiers.entries()) {
    row(pairs.slice(2,4), y, t, 0.576, buff, [6.21,9.61,12.91][i], [9.61,12.91,17.29][i])
    for (const x of pairs.slice(2,4)) {
      cap(x-0.729,t,x+0.729,t+0.299,0.121,stone)
      cap(x-0.779,t+0.287,x+0.779,t+0.37,0.173,slate)
      if (!i) face([[x-0.643,t+0.37,0.05],[x,t+0.803,0.05],[x+0.643,t+0.37,0.05]],stone)
    }
  }
  for (let i=0; i<16; i++) {
    const rim = j => [7.58+0.326*Math.sin(j*Math.PI/8),7.882+0.468*Math.cos(j*Math.PI/8),0.048]
    face([rim(i),rim(i+1),[7.58,7.882,0.137]],stone)
  }
  row(attic, 17.47, 18.875, 0.713, buff, 17.29, 21.8, true)
  corniceBands(f, 0, length, 17.13, [[17.35, -0.02, 0.184, slate], [17.467, -0.02, 0.258, pale]])
  for (const x of [2.61,12.42]) {
    // A shallow bow with two inset lights. Curve the spandrel and its two lips separately.
    const relief = s => 0.54-0.117*s*s
    for (let i=0; i<12; i++) {
      const a = -2 + i/3, b = a+1/3
      for (const [y,t] of [[6.16,6.93],[8.94,9.96],[12.19,13.33],[15.79,16.69]]) {
        const strip = (h,d,k,q,c) => face([[x+a,h,relief(a)+d],[x+b,h,relief(b)+d],
          [x+b,k,relief(b)+q],[x+a,k,relief(a)+q]],c)
        strip(y,0,y,0.112,ash)
        strip(y,0.112,y+0.15,0.04,pale)
        strip(y+0.15,0.04,t-0.131,0.04,slate)
        strip(t-0.131,0.04,t,0.104,pale)
        strip(t,0.104,t,-0.59,ash)
        const m=(a+b)/2, k=(y+t)/2
        face([[x+a,k,relief(a)+0.055],[x+m,k-0.157,relief(m)+0.072],
          [x+b,k,relief(b)+0.055],[x+m,k+0.157,relief(m)+0.072]],stone)
      }
    }
    for (const [y,t] of tiers) {
      cap(x-0.34,y,x+0.34,t+0.15,0.536,stone)
      for (const sign of [-1,1]) {
        const m=x+sign*1.065, edge=x+sign*1.93
        light(m,0.67,y,t+0.15,0.34,false)
        const l=m+sign*0.67, r=m-sign*0.67
        face([[edge,y,0],[l,y,0.34],[l,t+0.15,0.34],[edge,t+0.15,0]],slate)
        face([[r,y,0.34],[x+sign*0.32,y,0.536],[x+sign*0.32,t+0.15,0.536],[r,t+0.15,0.34]],slate)
      }
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  facade(f, fit)
}
