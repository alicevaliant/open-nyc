import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { sashFrame } from '../../kit/sash.js'

const common = 0xb7997c, buff = 0xd6b48a, limestone = 0xeadbc2, trim = 0xffedd0,
  shade = 0xad9277, dark = 0x54413a, iron = 0x483f3b

// West 93rd Street. Retain both side courts and the offset rear bar.
function shell({ face, box, length }, { ring, fit }) {
  const [[a, b], [c, d]] = ring
  const k = length / ((c - a) ** 2 + (d - b) ** 2)
  const plan = ring.map(([x, z]) => [
    k * ((x - a) * (c - a) + (z - b) * (d - b)),
    k * ((z - b) * (c - a) - (x - a) * (d - b)),
  ])
  const at = ([x, z], y) => [x, y, z]
  const { roof, parapet, bulkhead, tank } = fit
  for (let i = 1; i < plan.length; i++) {
    const p = plan[i], q = plan[(i + 1) % plan.length]
    face([at(p, -0.7), at(q, -0.7), at(q, roof), at(p, roof)], common)
  }
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(j => at(plan[j], roof)), 0x877b72, 5)
  box(0, roof, -0.32, length, parapet, 0, common)
  box(6.36, roof, -21.69, 10.53, bulkhead, -15.45, common, 5)
  box(6.2, bulkhead - 0.14, -21.79, 10.68, bulkhead + 0.04, -15.3, 0x796e61, 5)
  // Cone measured; tank drum, banding and supporting frame inferred.
  const [x, depth, radius, high, pitch] = tank
  const rim = high - radius * pitch
  for (const u of [x - 1, x + 1]) for (const v of [-depth - 1, -depth + 1])
    box(u - 0.1, roof, v - 0.1, u + 0.1, 31.325, v + 0.1, 0x574b43)
  box(x - 1.56, 31.125, -depth - 1.56, x + 1.56, 31.335, -depth + 1.56, 0x4c4440)
  const point = (i, h, r) => [x + r * Math.cos(i * Math.PI / 10), h, r * Math.sin(i * Math.PI / 10) - depth]
  for (let i = 0; i < 20; i++) {
    const sleeve = (l, h, r, color) => face([point(i, l, r), point(i + 1, l, r),
      point(i + 1, h, r), point(i, h, r)], color)
    sleeve(31.335, rim, 1.49, i % 2 ? 0x806251 : 0x89715e)
    for (const y of [31.515, 32.305, 33.095, 33.885, 34.675]) sleeve(y, y + 0.06, 1.52, 0x524841)
    face([point(i, rim, radius), point(i + 1, rim, radius), [x, high, -depth]], 0x5d5855, 5)
  }
}

function pane(f, x, y, top, half, floor) {
  const { face, box } = f
  const l = x - half, r = x + half, wide = half > 1
  const panel = (a, b, u, v, z, color, kind = 0) =>
    face([[a,b,z], [u,b,z], [u,v,z], [a,v,z]], color, kind)
  for (const p of [l, r]) face([[p,y,0], [p,y,-0.23], [p,top,-0.23], [p,top,0]], shade)
  face([[l,top,0], [r,top,0], [r,top,-0.23], [l,top,-0.23]], shade)
  panel(l, y, r, top, -0.23, floor < 2 ? 0x4b4b4c : 0x525862, 9.375)
  sashFrame(f, l, y, r, top, {
    stiles: [0.09, -0.19, dark],
    rails: [0.08, -0.18, dark], at: [y, (y + top) / 2, top - 0.08],
  })
  if (wide) for (const p of [x - 0.74, x + 0.74])
    box(p - 0.085, y, -0.23, p + 0.085, top, -0.05, limestone)
  box(l - 0.2, y - 0.13, -0.25, r + 0.2, y, 0.23, trim)
  if (floor < 7) {
    box(l - 0.26, top, -0.01, r + 0.26, top + 0.13, 0.176, limestone)
    box(x - 0.18, top - 0.04, 0, x + 0.18, top + 0.31, 0.23, trim)
  }
  if (floor === 1) {
    box(l - 0.05, y + 0.31, 0, r + 0.05, y + 0.358, 0.21, iron)
    for (let a = l; a < r; a += 0.17) panel(a, y, a + 0.036, y + 0.33, 0.19, iron)
  }
}

function crown({ face, box }, x, width) {
  const p = (i, w, h, z) => [x + w * Math.cos(i * Math.PI / 16),
    28.28 + h * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    face([[x,28.28,0.02], p(i,width,1.13,0.02), p(i+1,width,1.13,0.02)], shade)
    face([p(i,width,1.13,0.18), p(i+1,width,1.13,0.18),
      p(i+1,width+0.25,1.43,0.18), p(i,width+0.25,1.43,0.18)], i % 2 ? trim : limestone)
    face([p(i,width,1.13,0.18), p(i+1,width,1.13,0.18),
      p(i+1,width,1.13,0.01), p(i,width,1.13,0.01)], common)
  }
  box(x - 0.15, 29.29, 0, x + 0.15, 29.92, 0.24, trim)
  box(x - width, 28.28, 0, x + width, 28.39, 0.22, limestone)
}

function balcony({ box, face }, x) {
  const l = x - 2.4, r = x + 2.4
  box(l, 12.36, 0, r, 12.61, 1.02, limestone)
  box(l, 13.45, 0, r, 13.53, 1.01, iron)
  for (const a of [l, r - 0.07]) box(a, 12.61, 0, a + 0.07, 13.46, 1.01, iron)
  for (let i = 0; i < 26; i++) {
    const a = l + (i + 0.5) * (r - l) / 26
    face([[a,12.61,0.98], [a+0.04,12.61,0.98], [a+0.04,13.46,0.98], [a,13.46,0.98]], iron)
  }
  for (const a of [l + 0.25, x, r - 0.25]) {
    box(a - 0.1, 11.94, 0, a + 0.1, 12.36, 0.34, shade)
    box(a - 0.14, 12.16, 0, a + 0.14, 12.36, 0.74, trim)
  }
}

function portico({ box, face }, x) {
  const block = (l, b, z, r, t, d, color) => box(x + l, b, z, x + r, t, d, color)
  block(-1.65, 0, -0.56, 1.65, 4.14, -0.48, dark)
  for (const a of [-1.65, 1.65]) block(a - 0.12, 0, -0.56, a + 0.12, 4.14, 0.01, shade)
  for (const a of [-0.79, 0.79]) {
    block(a - 0.65, 1.03, -0.48, a + 0.65, 3.18, -0.46, 0x343234)
    block(a - 0.68, 0.34, -0.48, a + 0.68, 0.93, -0.43, 0x715243)
  }
  block(-2.94, -0.6, -0.57, 2.94, 0.24, 1.8, limestone)
  for (const a of [-2.53, -1.93, 1.93, 2.53]) {
    block(a - 0.22, 0.24, 0, a + 0.22, 4.13, 0.88, limestone)
    block(a - 0.27, 0.24, 0, a + 0.27, 0.62, 1.04, trim)
    block(a - 0.29, 3.76, 0, a + 0.29, 4.11, 1.1, trim)
  }
  block(-3.13, 4.06, -0.54, 3.13, 4.46, 1.24, trim)
  for (const z of [0, 1.2]) face([[x-3.2,4.46,z], [x+3.2,4.46,z], [x,6.16,z]], limestone)
  for (const s of [-1, 1]) {
    const a = x + s * 3.35
    face([[a,4.38,1.36], [a,4.65,1.36], [x,6.39,1.36], [x,6.12,1.36]], trim)
    face([[a,4.65,1.36], [a,4.65,0], [x,6.39,0], [x,6.39,1.36]], limestone)
  }
  const q = (i, r, z) => [x + r * Math.cos(i * Math.PI / 9), 5.04 + r * Math.sin(i * Math.PI / 9), z]
  for (let i = 0; i < 18; i++) {
    face([[x,5.04,1.26], q(i,0.44,1.26), q(i+1,0.44,1.26)], trim)
    face([q(i,0.44,1.26), q(i+1,0.44,1.26), q(i+1,0.57,1.29), q(i,0.57,1.29)], shade)
  }
}

export function draw(batch, spec) {
  const local = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(local, spec)
  // Scale the rectified drawing to the measured frontage, retaining relief in metres.
  const { bays, floors, drawing, parapet } = spec.fit
  const [w, h] = drawing, u = local.length / w, v = parapet / h
  const frame = {
    face: (points, ...args) => local.face(points.map(([x,y,z]) => [x*u,y*v,z]), ...args),
    box: (l, b, z, r, t, d, ...args) => local.box(l*u, b*v, z, r*u, t*v, d, ...args),
  }
  const { face, box } = frame
  for (const base of [true, false]) {
    const bottom = base ? -0.7 : 8.36, top = base ? 8.36 : spec.fit.roof / v
    const points = [[0,bottom], [w,bottom], [w,top], [0,top]], holes = []
    function opening(l, y, r, t) {
      holes.push(points.length)
      points.push([l,y], [r,y], [r,t], [l,t])
    }
    if (base) opening(13.35, 0.18, 16.65, 4.1)
    floors.forEach(([y, h], floor) => {
      if ((floor < 2) !== base) return
      bays.forEach((x, j) => {
        if (!floor && (j === 3 || j === 4)) return
        const half = j === 0 || j === 7 ? 1.39 : 0.71
        opening(x - half, y, x + half, h)
        pane(frame, x, y, h, half, floor)
      })
    })
    const triangles = earcut(points.flat(), holes)
    for (let i = 0; i < triangles.length; i += 3)
      face(triangles.slice(i, i + 3).map(j => [...points[j], 0]), base ? limestone : buff, 0.25)
  }
  for (const [y,h,z] of [[0.23,0.5,0.13],[1.03,1.17,0.18],[4.58,4.7,0.11],
    [8,8.36,0.48],[8.36,8.54,0.64],[8.54,9.02,0.14],[25.22,25.53,0.28],
    [29.96,30.18,0.32],[30.5,30.84,0.81],[30.84,31.02,0.94]]) box(0, y, 0, w, h, z, limestone)
  for (const [l, r] of [[0,1.65],[4.45,6.66],[8.1,9.34],[10.78,12],[18,19],[20.44,21.7],[23.14,25.42],[28.22,w]])
    for (let y = 0.75; y < 7.9; y += 0.38)
      face([[l,y,0.012], [r,y,0.012], [r,y+0.032,0.012], [l,y+0.032,0.012]], shade)
  for (const x of [0.51,5.55,11.76,18.18,24.4,29.4]) {
    box(x - 0.17, 7.38, 0, x + 0.17, 8.37, 0.38, shade)
    box(x - 0.28, 7.87, 0, x + 0.28, 8.3, 0.56, trim)
    box(x - 0.22, 28.18, 0, x + 0.22, 30.58, 0.32, limestone)
    box(x - 0.31, 29.87, 0, x + 0.31, 30.5, 0.73, trim)
  }
  for (let x = 0.25; x < w - 0.12; x += 0.46) box(x - 0.11, 30.32, 0, x + 0.11, 30.5, 0.58, trim)
  for (const x of [3.05,8.72,14.88,21.07,26.82]) crown(frame, x, x < 4 || x > 25 ? 1.85 : 2.47)
  for (const x of [8.72,21.07]) balcony(frame, x)
  portico(frame, 15)
}
