import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const brick = 0xb5614d, red = 0x944436, shadow = 0x633431, cap = 0xedd9b5,
  stone = 0xc0af94, iron = 0x353336, roof = 0x7e7266, dark = 0x2e2f37

// West approach; positive plan depth is east, away from the stairs.
function shell({ face, box, length }, { ring }) {
  const [a, b] = ring[0], [c, d] = ring[5]
  const k = length / ((c-a) ** 2 + (d-b) ** 2)
  const p = ring.map(([x,z]) => [k * ((c-a)*(x-a) + (d-b)*(z-b)), k * ((d-b)*(x-a) - (c-a)*(z-b))])
  const point = ([x,d], y) => [x,y,-d]
  function mass(plan, h) {
    for (let i = 0; i < plan.length; i++) {
      const a = plan[i], b = plan[(i + 1) % plan.length]
      face([point(a,-0.68), point(b,-0.68), point(b,h), point(a,h)], red, 0.25)
    }
    const indices = earcut(plan.flat())
    for (let i = 0; i < indices.length; i += 3)
      face(indices.slice(i, i + 3).map(j => point(plan[j], h)), roof, 5)
  }
  mass([p[32], p[33], [0.11,8.8], p[31]], 6.17)
  mass([p[6], p[7], p[13], p[14], [20.03,8.65]], 6.15)
  mass(p.slice(7,14), 5.39)
  mass([p[30], [0,8.76], [20.09,8.76], p[15], p[16], p[17], p[28], p[29]], 9.3)
  mass([p[28], p[17], p[18], p[27]], 7.39)
  mass([p[27], ...p.slice(18,21), ...p.slice(24,27)], 9.26)
  mass(p.slice(21,25), 7.13)
  // Two long roof ridges separated by a lower central trough.
  for (const x of [-1.5, 12.8]) box(x, 7.36, -46.05, x + 9.9, 9.31, -16.94, roof, 5)
}

function panel(face, l, y, r, h, d, color) {
  face([[l,y,d], [r,y,d], [r,h,d], [l,h,d]], color)
}

function scallops({ face, box }, x, y, d, count) {
  const l = x - count * 0.31, r = x + count * 0.31
  for (const b of [y, y + 0.94]) box(l - 0.15, b, d - 0.1, r + 0.15, b + 0.09, d + 0.18, cap)
  for (let j = 0; j < 3; j++) {
    const center = y + 0.12 + j * 0.28
    for (let a = l + (j % 2) * 0.31; a < r + 0.01; a += 0.62) {
      const p = (i, radius) => [a + radius * Math.cos(i * Math.PI / 8),
        center + radius * Math.sin(i * Math.PI / 8), d]
      for (let i = 0; i < 8; i++) {
        if ((i >= 4 && a < l + 0.1) || (i < 4 && a > r - 0.1)) continue
        face([p(i,0.243), p(i+1,0.243), p(i+1,0.329), p(i,0.329)], i % 2 ? brick : 0xd6966d)
      }
    }
  }
}

function pavilion(frame, l, r, x) {
  const { face, box } = frame
  // Pierced west wall with a solid return into the court.
  const points = [[l,-0.66], [r,-0.66], [r,9.9], [l,9.9]], holes = []
  for (const [y, h] of [[3.2,5.28], [6.34,9.05]]) {
    const arch = (i, f = 0) => {
      const t = (i - 6) / 6
      return [x + (0.61 + f * 0.53) * t, h + f + 0.12 * (1 - t * t)]
    }
    const opening = [[x-0.61,y], [x+0.61,y], ...Array.from({length:13}, (_, i) => arch(12-i))]
    holes.push(points.length)
    points.push(...opening)
    for (let j = 0; j < opening.length; j++) {
      const p = opening[j], q = opening[(j+1) % opening.length]
      face([[...p,0], [...q,0], [...q,-0.58], [...p,-0.58]], shadow)
      face([[x,y+0.65,-0.58], [...p,-0.58], [...q,-0.58]], dark)
    }
    for (let i = 0; i < 12; i++)
      face([[...arch(i),0.021], [...arch(i+1),0.021], [...arch(i+1,0.54),0.021], [...arch(i,0.54),0.021]], i % 2 ? red : 0xcd7957)
    if (y > 6) {
      scallops(frame, x, y, 0.1, 2)
      for (const a of [x-0.83, x+0.6]) box(a, y, 0, a+0.23, y+1.02, 0.22, brick)
    } else {
      for (let i = -4; i <= 4; i++) panel(face, x+i*0.125-0.017, y, x+i*0.125+0.017, h, -0.12, iron)
      box(x-0.71, y-0.12, -0.1, x+0.71, y, 0.11, stone)
    }
  }
  const ids = earcut(points.flat(), holes)
  for (let i = 0; i < ids.length; i += 3)
    face(ids.slice(i,i+3).map(j => [...points[j],0]), brick, 0.25)
  for (const a of [l, r]) face([[a,-0.66,0], [a,-0.66,-8.81], [a,9.32,-8.81], [a,9.9,0]], red)
  box(l, 9.22, -8.8, r, 9.32, -0.12, roof, 5)
  box(l, 9.31, -0.29, r, 9.9, -0.015, brick)
  box(l-0.02, 9.88, -0.31, r+0.02, 10, 0.05, cap)
  for (const a of [l+0.12, r-0.12]) box(a-0.018, 10, -0.1, a+0.018, 10.83, -0.06, iron)
  box(l+0.09, 10.82, -0.1, r-0.09, 10.86, -0.06, iron)
}

function lantern({ face, box }, x, outer) {
  const l = x - 1.52, r = x + 1.52
  box(l, 9.31, -4.35, r, 14.24, -1.14, red)
  box(l - 0.06, 14, -4.42, r + 0.06, 14.15, -1.09, iron)
  box(l - 0.08, 14.22, -4.45, r + 0.08, 14.32, -1.06, stone)
  box(x - 0.37, 9.31, -1.2, x + 0.37, 14.44, -0.98, brick)
  for (const p of [x - 0.38, x + 0.34]) box(p, 9.32, -1.15, p + 0.04, 14.46, -0.94, shadow)
  box(x - 0.4, 14.41, -1.18, x + 0.4, 14.49, -0.96, cap)
  box(x - 1.18, 14.32, -4.16, x + 1.18, 15.47, -1.31, 0x547885, 9.375)
  for (const p of [x - 1.22, x + 1.1]) box(p, 14.32, -4.2, p + 0.12, 15.51, -1.26, cap)
  box(x - 1.27, 15.47, -4.24, x + 1.27, 15.51, -1.22, cap, 5)
  for (let i = 1; i < 10; i++) {
    const p = x - 1.1 + i * 0.22
    panel(face, p - 0.015, 14.32, p + 0.015, 15.47, -1.29, stone)
  }
  for (let i = 1; i <= 4; i++) {
    const y = 14.32 + i * 0.23
    panel(face, x - 1.12, y, x + 1.12, y + 0.025, -1.275, stone)
  }
  const pier = outer ? l : r - 0.91
  box(pier, 2.62, -4.28, pier + 0.91, 9.34, -1.16, red)
}

function arcade(frame) {
  const { face, box } = frame
  lantern(frame, 5.84, false)
  lantern(frame, 14.46, true)
  const spring = x => 10.16 - 0.091 * (x - 10.15) ** 2
  const arch = (x, z) => [x, spring(x), z]
  for (let i = 0; i < 30; i++) {
    const x = 7.35 + i * 5.6 / 30, u = x + 5.6 / 30
    face([arch(x,-1.32), arch(u,-1.32), [u,11.32,-1.32], [x,11.32,-1.32]], brick)
    face([arch(x,-1.32), arch(u,-1.32), arch(u,-4.35), arch(x,-4.35)], shadow)
    face([arch(x,-4.35), arch(u,-4.35), [u,11.32,-4.35], [x,11.32,-4.35]], red)
    if (i % 2) face([arch(x,-1.3), arch(u,-1.3), [u,spring(u)+0.89,-1.3], [x,spring(x)+0.89,-1.3]], 0xc27559)
  }
  const curved = { face: (points, color) => face(points.map(([x,y,z]) => [x,spring(x)+y,z]), color) }
  lettering(curved, 'CROTONA PLAY CENTER', 10.15, 0.32, -1.25, 5.33, 0.341, 0x272324)
  box(7.34, 11.3, -4.35, 12.95, 11.48, -1.26, stone, 5)
  for (const y of [11.76,12.08]) box(7.31, y, -1.65, 13, y+0.036, -1.61, iron)
  for (let a = 7.48; a < 13; a += 0.94) box(a, 11.48, -1.66, a+0.036, 12.12, -1.61, iron)
  box(6.49, -0.7, -8.82, 13.29, 2.62, 0.21, stone)
  panel(face, 6.5, 2.62, 13.27, 8.92, -8.63, dark)
  scallops(frame, 9.96, 5.99, -8.4, 10)
  for (const p of [6.48,10.94,12.98]) box(p, 2.62, -8.65, p + 0.32, 8.92, -8.19, brick)
  for (const y of [2.69,4.91,5.32]) box(6.49, y, -4.59, 13.29, y+0.064, -4.54, iron)
  for (let a = 6.57; a < 13.29; a += 0.159) panel(face, a, 2.62, a+0.031, 5.46, -4.51, iron)
}

function medallion({ face }) {
  const x = 14.45, y = 5.65
  const p = (i, r) => [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16)]
  for (let i = 0; i < 32; i++) {
    face([[x,y,0.1], [...p(i,0.57),0.1], [...p(i+1,0.57),0.1]], 0xfff8df)
    face([[...p(i,0.57),0.1], [...p(i+1,0.57),0.1], [...p(i+1,0.62),0.08], [...p(i,0.62),0.08]], iron)
  }
  const side = [[0,0.46],[0.11,0.23],[0.22,0.32],[0.19,0.026],[0.38,0.16],
    [0.35,0],[0.43,-0.09],[0.21,-0.19],[0.25,-0.27],[0,-0.21]]
  for (const sign of [-1,1]) for (let i = 1; i < side.length; i++) {
    const v = j => [x + sign * side[j][0], y + side[j][1], 0.13]
    face([[x,y,0.13], v(i-1), v(i)], 0x314b39)
  }
  panel(face, x-0.024, y-0.42, x+0.024, y-0.17, 0.14, 0x314b39)
}

function stairs({ box, face }) {
  for (const l of [4.98,13.28]) {
    box(l, -0.7, -0.03, l+1.52, 3.08, 4, red)
    box(l-0.05, 3.08, 0, l+1.57, 3.23, 4.05, cap)
  }
  for (const [l,r] of [[0,4.98],[14.8,20.09]]) {
    box(l, -0.7, 0, r, 1.97, 3.36, red)
    box(l, 1.97, 0, r, 2.09, 3.4, stone)
  }
  for (let i = 0; i < 11; i++) {
    const z = 0.21 + 0.27 * i, y = 2.62 - i * 1.86 / 11
    box(6.5, -0.65, z, 13.28, y, z + 0.27, i % 2 ? stone : 0xc9b99f)
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.76 - i * 0.19, z = 4.78 + i * 0.34
    box(5, -0.65, 3.18, 14.78, y, z, stone)
    for (const [x,sign] of [[5,-1],[14.78,1]]) {
      const p = (j, b) => [x + sign * (z - 4) * Math.sin(j * Math.PI / 16), b, 4 + (z - 4) * Math.cos(j * Math.PI / 16)]
      for (let j = 0; j < 8; j++) {
        face([[x,y,4], p(j,y), p(j+1,y)], stone)
        face([p(j,y), p(j+1,y), p(j+1,-0.67), p(j,-0.67)], 0xa39886)
      }
    }
  }
  function rail(x, z, y, end, low) {
    for (const [d,h] of [[z,y], [(z+end)/2,(y+low)/2], [end,low]])
      box(x-0.025, h-0.19, d-0.025, x+0.025, h+0.91, d+0.025, iron)
    for (const a of [x-0.025, x+0.025])
      face([[a,y+0.86,z], [a,low+0.86,end], [a,low+0.92,end], [a,y+0.92,z]], iron)
    face([[x-0.025,y+0.92,z], [x+0.025,y+0.92,z], [x+0.025,low+0.92,end], [x-0.025,low+0.92,end]], iron)
  }
  for (const x of [8.37,9.88,11.39]) {
    rail(x, 0.18, 2.62, 3.2, 0.76)
    rail(x, 4.43, 0.76, 5.91, 0)
  }
}

export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[5], -0.68)
  shell(frame, spec)
  pavilion(frame, 0, 6.5, 3.23)
  pavilion(frame, 13.28, frame.length, 16.93)
  arcade(frame)
  medallion(frame)
  stairs(frame)
}
