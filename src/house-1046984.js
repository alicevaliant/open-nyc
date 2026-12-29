import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

// 1261 Madison Avenue. Both street faces use the same course heights.
const stone = 0xd5c5ae, ashlar = 0xc8b69c, edge = 0xeee0c6, shadow = 0x917960
const slate = 0x645e59, tile = 0x814b4a, iron = 0x29272b, reveal = 0x57473f
const halfHeight = [1.29, 1.21, 1.12, 1.12, 1.03, 0.92, 0.83]

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l,b,z], [r,b,z], [r,t,z], [l,t,z]], color, kind)
}

// Segmental head above a rectangular recess, also used for curved dormer caps.
function head(f, x, w, y, rise, z, glass) {
  const at = (i, extra, d) => {
    const a = i * Math.PI / 12
    return [x + (w + extra) * Math.cos(a), y + (rise + extra) * Math.sin(a), d]
  }
  for (let i = 0; i < 12; i++) {
    const p = at(i, 0, z), q = at(i + 1, 0, z)
    f.face([p, q, at(i + 1, 0.17, z), at(i, 0.17, z)], i % 2 ? edge : stone)
    f.face([at(i, 0.17, z), at(i + 1, 0.17, z), at(i + 1, 0.17, -0.05), at(i, 0.17, -0.05)], ashlar)
    if (glass) {
      f.face([p, q, at(i + 1, 0, -0.17), at(i, 0, -0.17)], reveal)
      f.face([[x,y,-0.17], at(i,0,-0.17), at(i + 1,0,-0.17)], 0x49505a, 9.375)
      const [lx, ly] = p, [rx, ry] = q
      f.face([[lx,ly,0], [rx,ry,0], [rx,y + rise + 0.2,0], [lx,y + rise + 0.2,0]], stone)
    } else f.face([[x,y,z-0.05], at(i,0,z-0.05), at(i + 1,0,z-0.05)], ashlar)
  }
  f.box(x - 0.13, y + rise - 0.07, -0.08, x + 0.13, y + rise + 0.23, z + 0.05, edge)
}

function opening(f, x, y, half, row, wide, door, overHood) {
  const { face, box } = f
  const l = x - half, r = x + half, b = door ? 0 : overHood ? 5.55 : y - halfHeight[row], t = y + halfHeight[row]
  const rise = wide && row === 4 ? 0.78 : wide && row === 1 ? 0.29 : 0
  const h = rise ? t - rise - 0.2 : t
  const rect = [[l,b], [r,b], [r,h], [l,h]]
  for (let i = 0; i < 4; i++) {
    const a = rect[i], c = rect[(i + 1) % 4]
    face([[...a,0], [...c,0], [...c,-0.25], [...a,-0.25]], reveal, 0, [1.2,0.85,0.56,0.9][i])
  }
  if (rise) head(f, x, half, h, rise, 0.12, true)
  panel(f, l, b, r, h, -0.25, iron)
  const n = wide ? 3 : 2, step = (r - l) / n, rail = door ? 2.72 : (b + h) / 2
  for (let i = 0; i < n; i++) {
    const left = l + i * step
    panel(f, left + 0.053, b + 0.083, left + step - 0.053, rail - 0.043, -0.17, door ? reveal : 0x41444a, door ? 0 : 9.375)
    panel(f, left + 0.053, rail + 0.043, left + step - 0.053, h - 0.071, -0.187, 0x505b64, 9.375)
    if (i) panel(f, left - 0.054, b, left + 0.054, h + (rise ? rise * 0.89 : 0), -0.1, iron)
  }
  panel(f, l, rail - 0.045, r, rail + 0.045, -0.088, iron)
  box(l - 0.13, b - 0.098, -0.21, r + 0.13, b, 0.18, edge)
  if (door) {
    for (const x of [l - 0.2, r + 0.2]) box(x - 0.14, 0, -0.04, x + 0.14, 4.29, 0.36, stone)
    box(l - 0.61, 4.23, -0.06, r + 0.61, 4.47, 0.54, edge)
    head(f, x, 1.42, 4.47, 0.7, 0.46, false)
  } else if (row >= 2 || wide) {
    for (const p of [l - 0.142,r + 0.018]) box(p, b, -0.018, p + 0.124, h, 0.072, stone)
    if (!rise) box(l - 0.17, h, -0.06, r + 0.17, h + 0.12, 0.1, edge)
    if (row === 3 || row === 4) {
      panel(f,l + 0.06,b - 0.83,r - 0.06,b - 0.17,0.017,shadow)
      panel(f,l + 0.115,b - 0.77,r - 0.115,b - 0.21,0.03,stone)
      for (const p of [l,r - 0.15]) box(p,b - 0.35,0,p + 0.15,b - 0.1,0.123,ashlar)
    }
  }
  if (row === 6) {
    for (const p of [l - 0.4, r + 0.17]) box(p,b - 0.17,-1.04,p + 0.23,t + 0.23,0.14,ashlar)
    box(l - 0.47, t + 0.11, -1.22, r + 0.47, t + 0.27, 0.21, edge)
    head(f,x,half + 0.24,t + 0.27,wide ? 0.96 : 0.47,0.19,false)
    if (wide) {
      const crest = t + 0.73
      face([[x-0.39,crest,0.22],[x,crest-0.37,0.22],[x+0.39,crest,0.22],[x,crest+0.38,0.22]],edge)
    }
  }
}

function ledge(f) {
  const { length:w, box, face } = f
  for (const [y,h,z] of [[7.78,0.14,0.15],[7.94,0.21,0.28],[18.36,0.12,0.15],[18.85,0.17,0.45],
    [19.18,0.24,0.69],[19.44,0.08,0.78],[22.54,0.17,0.19],[22.78,0.13,0.24]])
    box(-z, y, -0.02, w + z, y + h, z, edge)
  const n = Math.round(w / 0.6)
  for (let i = 0; i < n; i++) {
    const x = w * (i + 0.5) / n
    box(x-0.105,18.74,0,x+0.105,19.18,0.52,ashlar)
  }
  for (const y of [19.58,19.74,20.28]) box(0,y,0.52,w,y + 0.052,0.62,iron)
  const span = Math.round(w / 0.43), step = w / span
  for (let i = 0; i < span; i++) {
    const l = i * step, r = l + step
    panel(f,l,19.5,l + 0.039,20.29,0.55,iron)
    for (const [a,b] of [[l,r],[r,l]])
      face([[a,19.74,0.59],[a,19.8,0.59],[b,20.32,0.59],[b,20.26,0.59]],iron)
  }
}

function street(f, axes, levels, side) {
  const { length:w, box, face } = f
  let last = -0.57
  for (const [row,y] of levels.entries()) {
    const b = row ? y - halfHeight[row] : 0, t = y + halfHeight[row]
    const color = row < 2 ? ashlar : stone
    panel(f,0,last,w,b,0,color)
    let prev = 0
    for (const [i,x] of axes.entries()) {
      const wide = !side && (i === 0 || i === 5), half = wide ? 1.25 : 0.78
      const door = !side && row === 0 && i === 2
      panel(f,prev,b,x-half,t,0,color)
      if (!row && !door) panel(f,x-half,b,x+half,y-halfHeight[row],0,color)
      const overHood = !side && row === 1 && i === 2
      if (overHood) panel(f,x-half,b,x+half,5.55,0,color)
      opening(f,x,y,half,row,wide,door,overHood)
      prev = x + half
    }
    panel(f,prev,b,w,t,0,color)
    last = t
  }
  panel(f,0,last,w,26.2,0,ashlar)
  // Raked roof strip covers only the spaces between upright dormers.
  const bounds = [0,...axes.flatMap((x,i) => {
    const half = !side && (i === 0 || i === 5) ? 1.62 : 1.15
    return [x-half,x+half]
  }),w]
  for (let i=0;i<bounds.length;i+=2) {
    const l = bounds[i], r = bounds[i+1]
    face([[l,22.92,0.15],[r,22.92,0.15],[r,26.19,0.045],[l,26.19,0.045]],tile)
  }
  if (!side) {
    face([[0,26.2,0],[w,26.2,0],[w,27.51,-1.92],[0,27.51,-1.92]],tile)
    face([[0,27.51,-1.92],[w,27.51,-1.92],[w,26.2,-2.36],[0,26.2,-2.36]],slate)
    for (const x of [0,w]) face([[x,26.2,0],[x,27.51,-1.92],[x,26.2,-2.36]],stone)
    for (const x of [0.72,5.48,23.55,w-0.8]) {
      box(x-0.23,17.61,-0.04,x+0.23,18.91,0.32,ashlar)
      box(x-0.34,18.13,-0.02,x+0.34,18.66,0.49,stone)
      box(x-0.39,18.67,-0.02,x+0.39,18.84,0.57,edge)
    }
  }
  for (let i=1;i<=16;i++) {
    const y = i * 0.48
    const gaps = [0,...axes.flatMap((x,j) => {
      const half = !side && (j === 0 || j === 5) ? 1.25 : 0.78
      return [x-half,x+half]
    }),w]
    for (let j=0;j<gaps.length;j+=2) {
      const a = gaps[j], b = gaps[j+1], x = a + (b-a)*(i%2 ? 0.27 : 0.72)
      panel(f,a,y,b,y + 0.033,0.009,shadow)
      panel(f,x,y-0.445,x+0.023,y,0.009,shadow)
    }
  }
  ledge(f)
}

function roof(ring, front) {
  const [a, b] = ring, { face, box } = front
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = front.length / (dx * dx + dz * dz)
  const plan = ring.map(([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) * scale,
    ((x - a[0]) * dz - (z - a[1]) * dx) * scale])
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3)
    face(ids.slice(i, i + 3).map(j => [plan[j][0], 26.2, -plan[j][1]]), slate, 5)
  box(12.35, 26.18, -11.18, 17.79, 30.01, -6.33, stone)
  box(13.75, 26.18, -16.53, 16.78, 29.19, -11.16, stone)
  box(12.26, 29.92, -11.26, 17.88, 30.04, -6.25, slate)
}

export function draw(m, { ring, fit }) {
  const frame = i => rowFrame(m, ring[i], ring[(i+1)%ring.length], -0.68)
  const front = frame(0)
  street(front,fit.axes,fit.levels,false)
  street(frame(1),fit.sideAxes,fit.levels,true)
  for (let i=2;i<ring.length;i++) {
    const f = frame(i)
    panel(f,0,-0.57,f.length,26.2,0,ashlar)
  }
  roof(ring,front)
}
