import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const stone = 0x94887d, ashlar = 0xafa293, trim = 0xded0ac, light = 0xf1e2be
const shadow = 0x5d534c, lead = 0x343339, glass = 0x344557, plum = 0x532631, roof = 0x625d62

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
  // The nave ridge follows the lot all the way to the rear wall. The two
  // shoulders projecting beyond it belong only to the square west/east towers.
  const { decks, ridge } = spec.fit
  const centre = w / 2
  const peak = (x) => ridge - Math.abs(x - centre)
  const at = ([x, z], y = peak(x)) => [x, y, z]
  function wall(p, q, l = peak(p[0]), r = peak(q[0])) {
    face([at(p, -0.7), at(q, -0.7), at(q, r), at(p, l)], stone)
  }
  const tip = [centre, 0], back = [centre, (plan[4][1] + plan[5][1]) / 2]
  for (let side = 0; side < 2; side++) {
    const [p, q, r, s] = (side ? [1, 2, 3, 4] : [0, 7, 6, 5]).map(i => plan[i])
    const x = side ? w - 5.85 : 5.85
    const front = [x, 0], rear = [x, r[1]], h = decks[side]
    for (const [a, b] of [[front, p], [p, q], [q, r], [r, rear], [rear, front]]) wall(a, b, h, h)
    face([at(p, h), at(q, h), at(r, h), at(front, h)], roof, 5)
    face([at(front, h), at(r, h), at(rear, h)], roof, 5)
    wall(front, tip)
    wall(s, back)
    wall(r, s)
    face([at(tip), at(front), at(rear), at(back)], roof, 5)
    face([at(back), at(rear), at(r), at(s)], roof, 5)
  }
  const panel = (l, b, r, t, z, color, kind) =>
    face([[l,b,z], [r,b,z], [r,t,z], [l,t,z]], color, kind)
  function disc(x, y, rad, z, color, n = 16) {
    const point = a => [x + rad * Math.cos(a), y + rad * Math.sin(a), z]
    for (let i = 0; i < n; i++)
      face([[x, y, z], point(i * 2 * Math.PI / n), point((i + 1) * 2 * Math.PI / n)], color)
  }
  // Nested pointed lights: the two quadratic halves meet at a cusp.
  function lancet(x, r, b, spring, tip, z, color, kind = 0) {
    panel(x - r, b, x + r, spring, z, color, kind)
    const point = (t, sign) => [x + sign * r * (1 - t*t), spring + (tip - spring) * t * (1.6 - 0.6*t), z]
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 8; i++)
        face([[x, spring, z], point(i / 8, sign), point((i + 1) / 8, sign)], color, kind)
    }
  }
  function rake(x, y, half, rise, width, z, color) {
    for (const sign of [-1, 1]) {
      const e = x + sign * half
      face([[e,y,z],[x,y+rise,z],[x,y+rise+width,z],[e,y+width,z]], color)
    }
  }
  // Broad steps end short of the mapped sidewalk path. Side doors stay at grade.
  for (let i = 0; i < 12; i++) {
    box(4.69, i / 6 - 0.07, 0, w - 4.69, (i + 1) / 6, 3.54 - i * 0.25, trim)
    panel(4.69, i / 6, w - 4.69, i / 6 + 0.04, 3.56 - i * 0.25, shadow)
  }
  for (const x of [4.7, 9.75, 12.93, w - 4.7]) {
    for (const z of [0.64, 1.72, 2.97, 3.49]) {
      const y = Math.min(2, (3.85 - z) / 1.5)
      box(x-0.035, y-0.24, z-0.035, x+0.035, y+0.85, z+0.035, lead)
    }
    for (const dx of [-0.04, 0.04])
      face([[x+dx,2.82,0.64],[x+dx,1.06,3.54],[x+dx,1.15,3.54],[x+dx,2.91,0.64]],lead)
  }
  for (const x of [centre - 3.17, centre, centre + 3.17]) {
    for (const [r, h, z, color] of [[1.64,8.27,0.08,shadow], [1.54,8.15,0.12,trim],
      [1.43,7.96,0.16,stone], [1.35,7.84,0.2,light], [1.25,7.7,0.24,lead]])
      lancet(x, r, 2, 5.55, h, z, color)
    for (const dx of [-0.6,0.6]) {
      const m = x + dx
      panel(m-0.57,2.03,m+0.57,5.02,0.27,plum)
      for (const j of [-0.26,0.26]) for (let i = 0; i < 4; i++) {
        const l = m+j-0.21, y = 2.21 + i*0.69
        panel(l,y,l+0.42,y+0.56,0.29,0x391d24)
        panel(l+0.05,y+0.05,l+0.37,y+0.48,0.31,plum)
      }
    }
    box(x-1.24,5.05,0.23,x+1.24,5.19,0.35,plum)
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI / 6, dx = Math.cos(angle), dy = Math.sin(angle)
      face([[x-0.02,5.2,0.27],[x+0.02,5.2,0.27],
        [x+dx*1.17+0.04,5.35+dy*1.75,0.27],[x+dx*1.17-0.04,5.35+dy*1.75,0.27]],plum)
    }
    rake(x,6.57,1.74,2.79,0.35,0.28,shadow)
    rake(x,6.68,1.74,2.79,0.18,0.32,light)
  }
  for (const x of [6.58, 9.75, 12.93, 16.1]) {
    box(x-0.19,2,0,x+0.19,5.7,0.52,ashlar)
    for (const y of [2.05,5.39]) box(x-0.27,y,0,x+0.27,y+0.23,0.59,trim)
  }
  // Wheel in a deep stepped archivolt. Use solid coloured facets for the
  // stained petals so the pattern remains legible at street distance.
  for (const [r,h,z,c] of [[4.87,21.68,0.04,shadow], [4.74,21.53,0.07,light],
    [4.46,21.23,0.1,stone], [3.68,20.13,0.13,trim], [3.42,19.84,0.16,shadow],
    [3.22,19.61,0.19,light], [2.98,19.34,0.22,ashlar]])
    lancet(centre,r,12.91,14.61,h,z,c)
  const cy = 15.45
  disc(centre,cy,2.34,0.25,trim,40)
  disc(centre,cy,2.17,0.27,lead,40)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, u = Math.sin(a), v = Math.cos(a)
    const point = (r, s, z) => [centre + u*r + v*s, cy + v*r - u*s, z]
    for (const [r,z,c] of [[0.69,0.29,light],[0.56,0.32,0x183647],[0.39,0.35,0x388399]]) {
      disc(centre+1.51*u,cy+1.51*v,r,z,c,12)
      face([point(0.32,-r/3,z),point(1.51,-r,z),point(1.51,r,z),point(0.32,r/3,z)],c)
    }
    disc(centre+1.52*u,cy+1.52*v,0.12,0.37,0xb4d3ce,8)
  }
  for (const [r,z,c] of [[0.64,0.39,trim],[0.49,0.42,lead],[0.32,0.44,0x5797a7],[0.13,0.46,light]])
    disc(centre,cy,r,z,c)
  for (const [dx,y] of [[-2.13,13.65],[2.13,13.65],[0,18.03]]) {
    disc(centre+dx,y,0.37,0.28,light)
    disc(centre+dx,y,0.24,0.3,glass)
  }
  for (const [y, h, depth, c] of [[9.23,0.15,0.26,shadow], [9.39,0.12,0.34,trim],
    [12.51,0.18,0.31,shadow], [12.69,0.11,0.36,ashlar]])
    box(0,y,0,w,y+h,depth,c)
  const lights = [2.13, 3.74, 7.31, 8.92, 10.54, 12.15, 13.76, 15.37, w-3.74, w-2.13]
  for (const x of lights) {
    lancet(x,0.81,9.51,11.08,12.41,0.07,shadow)
    lancet(x,0.72,9.51,11.08,12.26,0.11,trim)
    lancet(x,0.49,9.51,11.03,11.97,0.15,ashlar)
    lancet(x,0.32,9.51,10.61,11.04,0.2,glass,9.375)
    disc(x,11.41,0.15,0.22,shadow,8)
    box(x-0.52,9.51,0.16,x+0.52,9.62,0.27,ashlar)
  }
  rake(centre,19.12,6.04,6.17,0.58,0.22,trim)
  rake(centre,19.57,6.04,6.17,0.24,0.29,roof)
  for (let i = -10; i <= 10; i++) {
    const x = centre + i * 0.5, y = 24.93 - Math.abs(i * 0.51)
    box(x-0.1,y,0,x+0.1,y+0.37,0.25,light)
  }
  disc(centre,23.17,0.56,0.1,trim)
  disc(centre,23.17,0.31,0.14,lead)
  box(centre-0.07,25.77,-0.05,centre+0.07,26.76,0.23,0x66968c)
  box(centre-0.27,26.41,-0.05,centre+0.27,26.55,0.23,0x66968c)
  for (const x of [2.93,w-2.93]) {
    lancet(x,1.16,0,1.66,2.46,0.04,trim)
    lancet(x,0.89,0,1.44,2.11,0.08,lead)
    for (const dx of [-0.44,0.44]) panel(x+dx-0.4,0,x+dx+0.4,1.49,0.11,plum)
    lancet(x,1.29,3.27,5.61,7.68,0.06,shadow)
    lancet(x,1.17,3.27,5.61,7.52,0.1,trim)
    lancet(x,0.99,3.27,5.61,7.28,0.14,ashlar)
    for (const dx of [-0.4,0.4]) lancet(x+dx,0.31,3.46,5.16,5.9,0.19,glass,9.375)
    disc(x,6.29,0.31,0.19,lead)
    box(x-1.57,3.16,0,x+1.57,3.44,0.29,shadow)
    lancet(x,0.53,13.03,15.68,16.23,0.07,trim)
    lancet(x,0.29,13.17,15.6,15.97,0.1,glass,9.375)
    lancet(x,1.24,16.84,17.75,19.25,0.06,trim)
    lancet(x,0.92,16.84,17.75,18.84,0.11,ashlar)
    disc(x,17.61,0.51,0.14,light)
    disc(x,17.61,0.34,0.16,glass)
    for (const dx of [-0.8,0.8]) {
      const m = x+dx
      lancet(m,0.92,20.86,24.28,25.97,0.07,shadow)
      lancet(m,0.83,20.86,24.28,25.8,0.11,trim)
      lancet(m,0.52,20.91,24.06,25.16,0.16,lead)
      for (let i = 0; i < 9; i++)
        box(m-0.51,21.1+i*0.37,0.15,m+0.51,21.2+i*0.37,0.26,0x786f7b)
    }
    for (const y of [16.62,19.72,20.75,26.98,27.42]) {
      box(x-2.91,y-0.12,0,x+2.91,y,0.26,shadow)
      box(x-2.91,y,0,x+2.91,y+0.14,0.29,ashlar)
    }
    for (let i = -4; i <= 4; i++) for (const y of [20.38,26.76])
      box(x+i*0.39-0.13,y,0,x+i*0.39+0.13,y+0.21,0.23,trim)
    for (const m of [x-2.36,x+2.36]) {
      for (const [y,h,r,z] of [[0,9.38,0.57,0.46],[9.38,16.77,0.52,0.43],
        [16.77,20.78,0.47,0.4],[20.78,27.53,0.42,0.38]]) {
        box(m-r,y,0,m+r,h,z,ashlar)
        box(m-r-0.06,h-0.24,0,m+r+0.06,h-0.12,z+0.14,shadow)
        box(m-r-0.11,h-0.12,0,m+r+0.11,h+0.04,z+0.19,trim)
        for (let t = y+0.4; t < h-0.37; t += 1.19)
          panel(m-r,t,m+r,t+0.31,z+0.012,0xa49583)
      }
      for (const z of [-4.13,-0.43]) {
        box(m-0.45,27.37,z-0.45,m+0.45,27.84,z+0.45,trim)
        const p = [[-1,-1], [1,-1], [1,1], [-1,1]].map(([a,b]) => [m+a*0.36,27.84,z+b*0.36])
        for (let i = 0; i < 4; i++) face([p[i], p[(i+1)%4], [m,29.38,z]],ashlar)
      }
    }
  }
}
