import { rowFrame } from '../../row-frame.js'

const wall = 0x514a47, base = 0x413c3a, stone = 0x675d55, shadow = 0x292728
const slate = 0x525964, copper = 0x57837a, cream = 0xe2d7bf, sash = 0xc9c5b9
const glass = 0x676b70, brick = 0x844639

function volume({ face }, points, y, h, color, cap) {
  const p = (i, t) => [points[i][0], t, points[i][1]]
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length
    face([p(i, y), p(j, y), p(j, h), p(i, h)], color, 0, 1 - 0.06 * (i % 3))
    if (i > 0 && j) face([p(0, h), p(i, h), p(j, h)], cap)
  }
}

function wings(f) {
  const { box, face } = f
  box(-7.3, -0.44, -19.56, 12.29, 4.92, -2.52, base)
  box(-1.27, -0.46, -23.15, 4.8, 4.94, -19.44, wall)
  box(-1.37, 4.93, -23.24, 4.9, 5.02, -19.42, slate)
  volume(f, [[-7.23,-2.6],[-8.71,-4.95],[-7.27,-8.07],[0,-8.06],[0,-2.54]], 0.04, 5.54, wall, slate)
  volume(f, [[-7.23,-2.6],[-8.71,-4.95],[-7.27,-8.07],[-6.9,-8],[-6.9,-2.65]], -0.46, 0.04, base, stone)
  box(-7.35, 5.34, -8.08, 0.75, 5.53, -2.35, copper)
  box(5.2, -0.48, -10.04, 12.3, 8.06, -2.43, wall)
  box(5.24, -0.4, -2.46, 12.35, 0.68, -2.36, base)
  box(5.33, 7.91, -8.37, 12.55, 8.1, -2.04, shadow)
  box(5.3, 8.08, -8.4, 12.63, 8.2, -1.98, copper)
  for (let x = 5.76; x < 12.45; x += 0.55) box(x, 7.66, -2.45, x + 0.13, 7.97, -2.13, stone)
  box(5.3, 8.16, -8.45, 12.37, 8.62, -2.4, slate)
  volume(f, [[-6.95,-7.52],[12.3,-7.94],[12.3,-15.36],[9.45,-19.93],[-3.68,-19.56],[-6.94,-14.42]], 4.9, 10.03, wall, slate)
  volume(f, [[12.18,-8.65],[13.59,-8.58],[15,-11.07],[15.14,-13.62],[13.62,-15.31],[12.16,-15.37]], -0.44, 10.1, wall, slate)

  // Gables cross above the deeper core; the ridge lines diverge slightly from the tower axes.
  function gable(a, b, c, d, e, g) {
    face([a, b, e, d], slate)
    face([b, c, g, e], 0x444952)
    face([a, b, c], wall)
    face([d, e, g], wall)
  }
  const cross = (x, offset) => [x, 12.33 - 0.77 * Math.abs(offset), -11.31 - 0.06 * x + offset]
  const spine = (z, offset) => [2.93 + 0.05 * z + offset, 12.22 - 0.56 * Math.abs(offset), z]
  gable(...[-7.12, 14.98].flatMap(x => [3.8, 0, -3.8].map(o => cross(x, o))))
  gable(...[-5.62, -19.93].flatMap(z => [-4.25, 0, 4.25].map(o => spine(z, o))))
  for (const [x, z, y] of [[10.54,-3.48,9.58],[8.18,-6.47,12.75]]) {
    box(x, 8.47, z, x + 0.6, y, z + 0.65, brick)
    box(x - 0.09, y, z - 0.07, x + 0.69, y + 0.14, z + 0.74, base)
  }
}

function lantern({ face }) {
  const p = (i, r, y) => [3 + r * Math.sin(i * Math.PI / 4), y, -3 + r * Math.cos(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) {
    const course = (r, y, s, h, color) => face([p(i, r, y), p(i + 1, r, y), p(i + 1, s, h), p(i, s, h)], color)
    course(1.52, 15.2, 1.52, 17.82, base)
    for (let j = 0; j < 7; j++) course(1.54, 15.68 + j * 0.25, 1.56, 15.73 + j * 0.25, stone)
    course(1.52, 17.75, 1.84, 17.96, sash)
    course(1.84, 17.96, 1.84, 18.23, cream)
    face([p(i, 1.84, 18.23), p(i + 1, 1.84, 18.23), [3, 18.79, -3]], slate)
  }
}

function tower(f) {
  const { box } = f
  box(0.31, -0.42, -6.52, 5.69, 14.87, -0.28, wall)
  box(0.2, 9.04, -6.59, 5.8, 9.22, -0.13, base)
  box(0.07, 9.22, -6.64, 5.93, 9.34, -0.03, stone)
  for (let i = 0; i < 11; i++) {
    const x = 0.35 + i * 0.52
    box(x, 14.25, -0.32, x + 0.14, 14.79, 0.08, base)
    for (const s of [0.04, 5.64]) box(s, 14.23, -x - 0.16, s + 0.31, 14.8, -x, base)
  }
  box(-0.08, 14.73, -6.78, 6.08, 14.93, 0.15, shadow)
  box(-0.23, 14.93, -6.91, 6.23, 15.12, 0.28, stone)
  box(-0.32, 15.12, -6.98, 6.32, 15.31, 0.34, copper)
  lantern(f)
}

function opening({ box, face }, x, z, y, h, r, type) {
  const arch = type === 'arch', door = type === 'door'
  const l = x - r, b = x + r, t = h - (arch ? r : 0)
  function pane(a, low, right, high, d, color, kind = 0) {
    face([[a, low, z+d], [right, low, z+d], [right, high, z+d], [a, high, z+d]], color, kind)
  }
  pane(l - 0.12, y - 0.12, b + 0.12, t, 0.015, shadow)
  pane(l, y, b, t, 0.041, door ? sash : glass, door ? 9.25 : 9.375)
  for (const j of [l - 0.075, b]) box(j, y, z, j + 0.075, t, z + 0.11, sash)
  box(l - 0.13, y - 0.09, z, b + 0.13, y, z + 0.17, cream)
  if (door) {
    pane(l+0.08, 1.29, b-0.08, 2.32, 0.066, 0x393537, 9.375)
    pane(l, 2.51, b, 2.86, 0.066, shadow)
    pane(l-0.13, 2.31, b+0.13, 2.44, 0.11, stone)
  } else pane(l, (t+y)*0.5 - 0.03, b, (t+y)*0.5 + 0.03, 0.076, cream)
  if (arch) {
    const p = (i, radius, d) => [x + radius*Math.cos(i*Math.PI/12), t + radius*Math.sin(i*Math.PI/12), z + d]
    for (let i = 0; i < 12; i++) {
      face([p(i, r, 0.041), p(i+1, r, 0.041), [x,t,z+0.041]], glass, 9.375)
      face([p(i,r,0.11), p(i+1,r,0.11), p(i+1,r+0.078,0.11), p(i,r+0.078,0.11)], sash)
      face([p(i,r,0.11), p(i+1,r,0.11), p(i+1,r,0.041), p(i,r,0.041)], stone)
    }
  } else {
    box(l - 0.12, h, z, b + 0.12, h + 0.14, z + 0.15, sash)
    if (type === 'hood') {
      box(l - 0.18, h + 0.14, z, b + 0.18, h + 0.24, z + 0.22, cream)
      box(l - 0.25, h + 0.24, z, b + 0.25, h + 0.31, z + 0.29, cream)
      for (const s of [l - 0.13, b]) box(s, h - 0.09, z, s + 0.13, h+0.16, z + 0.19, cream)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  wings(f)
  tower(f)
  // Shallow staggered joints in the dark stone; keep the sash reveals forward of these.
  for (const [l,r,z,top] of [[5.7,12.29,-2.421,7.84],[0.33,5.69,-0.271,14.35]]) {
    for (let i = 0; i < top / 0.39; i++) {
      const y = i * 0.39
      f.face([[l,y,z], [r,y,z], [r,y+0.016,z], [l,y+0.016,z]], stone)
      for (let x = l + 0.36 + (i%2)*0.41; x < r - 0.04; x += 0.9) {
        f.face([[x,y+0.016,z], [x+0.018,y+0.016,z], [x+0.018,y+0.39,z], [x,y+0.39,z]], stone)
      }
    }
  }
  for (const x of [1.8, 2.75, 3.7, 4.65]) opening(f, x, -0.28, 12.64, 13.99, 0.248, 'arch')
  opening(f, 3.11, -0.28, 10.06, 11.17, 0.505, 'square')
  opening(f, 3.05, -0.28, 6.38, 8.0, 0.48, 'hood')
  for (const x of [6.55, 10.85]) opening(f, x, -2.43, 5.26, 6.86, 0.445, 'hood')
  opening(f, 6.55, -2.43, 0.12, 2.9, 0.5, 'door')
  opening(f, 10.85, -2.43, 1.34, 3.42, 0.455, 'hood')
  opening(f, 10.85, -2.36, 0.15, 0.5, 0.48, 'square')
  f.box(5.8, -0.3, -2.51, 7.28, 0.12, -2.07, stone)
  f.box(12.13, 0.08, -2.47, 12.22, 8.05, -2.31, sash)
  const side = { face: (points, ...rest) => f.face(points.map(([x,y,z]) => [12.3+z,y,-x]), ...rest),
    box: (l,y,z,r,h,d,...rest) => f.box(12.3+z,y,-r,12.3+d,h,-l,...rest) }
  opening(side, 6.95, 0, 5.13, 6.79, 0.52, 'hood')
  opening(side, 6.95, 0, 1.3, 3.4, 0.52, 'hood')
}
