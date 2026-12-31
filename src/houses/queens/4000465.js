import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { sweptRail, turned } from '../../kit/profiles.js'
import { roundel } from '../../kit/roundels.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const brick = 0xb7a58a, stone = 0xe2d5bb, trim = 0xcebea4, dark = 0x423d39, glass = 0x47525a

// Keep the glass plane fixed. The outer brick leaf wraps into each opening.
const wall = 0.25
function openings(f) {
  const { length: width, box } = f
  const pitch = width / 15
  const masonry = (l, y, r, h) => panel(f, l, y, r, h, wall, brick, brickFace)
  rectReveal(f, 0, 1.14, width, 10, { from: 0, to: wall, color: brick })
  masonry(0, 5.63, width, 7.02)
  masonry(0, 9.58, width, 10)
  for (let i = 0; i <= 15; i++) {
    const l = i === 0 ? 0 : (i - 0.5) * pitch + 0.9
    const r = i === 15 ? width : (i + 0.5) * pitch - 0.9
    masonry(l, 1.14, r, 5.63)
    masonry(l, 7.02, r, 9.58)
  }
  // Interrupt the two plinth courses across the three entrances.
  const side = width / 2 - pitch - 0.9
  for (const [l, r] of [[0, side], [width - side, width]]) {
    box(l, -0.5, -0.29, r, 1.35, 0.29, trim)
    box(l, 1.35, -0.29, r, 1.48, 0.35, stone)
  }
  for (let i = -7; i <= 7; i++) {
    const x = width / 2 + i * pitch, l = x - 0.9, r = x + 0.9
    const entry = Math.abs(i) < 2
    if (!entry) {
      panel(f, l, 1.48, r, 2.32, wall, stone)
      box(l - 0.12, 5.63, 0.22, r + 0.12, 5.92, 0.36, stone)
    }
    for (const [y, h] of [[entry ? 1.14 : 2.42, 5.63], [7.02, 9.58]]) {
      rectReveal(f, l, y, r, h, { from: wall, to: 0.055, color: brick, light: [1, 0.69, 0.5, 0.76] })
      panel(f, l, y, r, h, 0.055, dark)
      if (y < 2) {
        // One tall, unbroken light above each dark pair of leaves.
        panel(f, l + 0.12, 3.67, r - 0.12, h - 0.12, 0.067, glass, 9.5)
        box(l, 3.51, 0.04, r, 3.67, 0.27, dark)
        for (const dx of [-0.41, 0.41]) panel(f, x + dx - 0.33, 1.39, x + dx + 0.33, 3.43, 0.067, 0x302e29)
      } else {
        box(l - 0.08, y - 0.1, wall, r + 0.08, y, 0.34, stone)
        panel(f, l + 0.12, y + 0.11, r - 0.12, h - 0.12, 0.067, glass, 9.5)
        const rise = h - y
        sashFrame(f, l, y, r, h, {
          rails: [0.07, 0.086, dark], inset: 0.09,
          at: [0.16, 0.33, 0.65].map(t => y + rise * t - 0.035),
        })
      }
    }
  }
}

// Two bars follow the nosings, turning level over the lowest tread.
function stairRail(f, x) {
  for (const y of [1.72, 2]) {
    sweptRail(f, x, {
      path: [[2.17, y], [3.72, y - 0.825], [4.01, y - 0.825]],
      section: [[-0.025, 0, dark], [0.025, 0, dark], [0.025, 0.05, dark], [-0.025, 0.05, dark]],
    })
  }
  f.box(x - 0.025, 1.54, 2.15, x + 0.025, 2.05, 2.17, dark)
  f.box(x - 0.025, 0.17, 3.76, x + 0.025, 1.175, 3.81, dark)
  f.box(x - 0.025, 0.895, 4.01, x + 0.025, 1.225, 4.06, dark)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: width } = f, mid = width / 2
  // The scan rises from both eaves toward a shallow transverse crown.
  const left = [[0,11.6,0],[0,11.87,-15],[0,11.53,-36.44]]
  const right = [[width,11.6,0],[54.62,11.87,-15],[54.55,11.53,-36.88]]
  const foot = ([x,,z]) => [x,-0.6,z]
  for (const edge of [left, right]) {
    for (let i = 0; i < 2; i++) {
      const a = edge[i], b = edge[i+1]
      face([foot(a),foot(b),b,a], brick, 0, 0.82)
    }
  }
  for (let i = 0; i < 2; i++) face([left[i],right[i],right[i+1],left[i+1]], 0x827f76, 5)
  face([foot(right[2]),foot(left[2]),left[2],right[2]], brick)
  for (const [l, r, d, h] of [[12,27,18,13.5],[30,42,18,13.5],[12,16,28,14.3],[24,28,29,14.5],[37,44,25,12.8]]) {
    box(l,11.3,-d-4,r,h,-d,0x938f82)
  }
  box(0,-0.6,-0.25,width,11.59,0,brick)
  for (const [lo,hi,z,col] of [[10,10.24,0.35,trim],[10.24,11.1,0.29,stone],[11.1,11.43,0.42,trim],[11.43,11.62,0.53,stone],[11.62,12,0.04,trim],[12.93,13.05,0.12,stone]]) {
    box(0,lo,-0.29,width,hi,z,col)
  }
  for (let i = 0; i <= 15; i++) {
    const x = i * width / 15
    box(Math.max(0,x-0.63),12,-0.28,Math.min(width,x+0.63),12.93,0.09,brick)
    if (i === 15) break
    const pitch = (width / 15 - 1.26) / 7
    for (let k = 0; k < 7; k++) {
      turned(f, x + 0.63 + (k + 0.5) * pitch, -0.08, {
        color: stone, segments: 4,
        profile: [[12, 0.075], [12.31, 0.145], [12.49, 0.07], [12.93, 0.07]],
      })
    }
  }
  openings(f)
  for (let i = 0; i < 7; i++) box(mid-6.4,-0.4,0,mid+6.4,1.16-i*0.165,2.2+i*0.31,stone)
  for (const n of [-1.5,-0.5,0.5,1.5]) {
    const x = mid + 3.55*n
    box(x-0.86,1.16,0.62,x+0.86,1.54,2.17,trim)
    const point = (i,y,r) => [x+r*Math.sin(i*Math.PI/8),y,1.42+r*Math.cos(i*Math.PI/8)]
    for (let i=0;i<16;i++) face([point(i,1.54,0.67),point(i+1,1.54,0.67),point(i+1,10,0.53),point(i,10,0.53)],stone,0,0.91+0.11*Math.cos(i*Math.PI/8))
    box(x-0.87,9.9,0.6,x+0.87,10.32,2.25,trim)
    for (const s of [-0.63, 0.63]) {
      roundel(f, { x: x + s, y: 9.92, segments: 8 }, ({ disc, band }) => {
        disc(0.25, 2.33, stone)
        band(0.25, 2.33, 0.25, 2.03, trim)
        disc(0.25, 2.03, trim)
      })
    }
    stairRail(f, x)
  }
  box(mid-6.38,10.32,-0.1,mid+6.38,11.96,2.27,stone)
  box(mid-6.59,11.96,-0.24,mid+6.59,12.2,2.52,trim)
  lettering(f,'UNITED STATES POST OFFICE',mid,11,2.29,10.8,0.57,dark)
  lettering(f,'11101',mid,10.46,2.29,1.6,0.33,dark)
  const tri = z => [[mid-6.6,12.2,z],[mid+6.6,12.2,z],[mid,14.31,z]]
  const a = tri(2.5), b = tri(-0.33)
  face(a,trim)
  face(b,trim)
  for (const i of [0,1,2]) {
    const j = (i+1)%3
    face([a[i],a[j],b[j],b[i]],stone)
  }
  // Rakes taper to the horizontal bed; the inner return shades the tympanum.
  for (const side of [-1, 1]) {
    const rim = z => [[mid+6.6*side,12.2,z], [mid,14.31,z], [mid,14.03,z], [mid+5.72*side,12.2,z]]
    const lip = rim(2.73), back = rim(2.5)
    face(lip, stone)
    for (let i = 0; i < 4; i++) {
      if (i === 1) continue // shared apex
      const j = (i+1)%4
      face([lip[i], lip[j], back[j], back[i]], trim, 0, i === 2 ? 0.55 : 1)
    }
  }
  face([[mid-5.4,12.43,2.54],[mid+5.4,12.43,2.54],[mid,14.02,2.54]],stone)
}
