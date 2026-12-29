import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xd1c2aa, light = 0xeadcc5, reveal = 0x998772, bronze = 0x60564b
const glass = 0x433f3a, slate = 0x5c616c, copper = 0x679d91

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function fill(face, loop, holes, color, kind = 0) {
  const points = loop.slice(), cuts = []
  for (const path of holes) {
    cuts.push(points.length)
    points.push(...path)
  }
  const indices = earcut(points.flatMap(([x, y]) => [x, y]), cuts)
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(k => points[k]), color, kind)
}

// Curved stone mouldings on the entry and the attic lights.
function bow({ face }, x, y, half, rise, band, z, color) {
  const point = (i, dy) => {
    const u = i / 6 - 1
    return [x + half * u, y + rise * (1 - u * u) + dy, z]
  }
  for (let i = 0; i < 12; i++)
    face([point(i, 0), point(i + 1, 0), point(i + 1, band), point(i, band)], color)
}

function recess({ face }, holes, x, half, b, top, rise, z, color, kind) {
  const path = [[x-half, b, 0], [x+half, b, 0]]
  const n = rise ? 12 : 1
  for (let i = 0; i <= n; i++) {
    const u = 1 - 2 * i / n
    path.push([x+half*u, top+rise*(1-u*u), 0])
  }
  holes.push(path)
  const back = path.map(([x, y]) => [x, y, z])
  fill(face, back, [], color, kind)
  path.forEach((p, i) => {
    const j = (i + 1) % path.length
    face([p, path[j], back[j], back[i]], reveal, 0, i === 0 ? 1.14 : 0.84)
  })
}


function lightwell(f, holes, x, w, b, h, n, arch = false) {
  const z = -0.275
  recess(f, holes, x, w, b, h, arch ? w : 0, z, glass, 9.375)
  for (let i = 0; i <= n; i++) {
    const u = x + (i * 2 / n - 1) * (w - 0.064)
    f.box(u-0.067, b, z, u+0.067, h, -0.076, light)
    const c = u + (w - 0.064) / n
    if (i < n) panel(f, c-0.022, b, c+0.022, h, -0.209, bronze)
    if (i > 0 && i < n) {
      f.box(u-0.117, h-0.29, -0.11, u+0.117, h-0.04, 0.062, stone)
      f.box(u-0.154, h-0.08, -0.14, u+0.154, h+0.032, 0.128, light)
    }
  }
  for (const y of [b, h-(h-b)*0.25, h-0.085])
    f.box(x-w, y, z, x+w, y+0.085, -0.087, light)
  for (const sign of [-1, 1]) {
    const u = x + sign * (w + 0.113)
    f.box(u-0.111, b-0.05, -0.01, u+0.111, h, 0.15, stone)
  }
  f.box(x-w-0.27, b-0.126, -0.023, x+w+0.27, b, 0.259, light)
  if (!arch) {
    f.box(x-w-0.24, h, -0.01, x+w+0.24, h+0.201, 0.205, light)
    return
  }
  for (const [delta, band, z, color] of [[0, 0.166, 0.16, light], [0.19, 0.277, 0.109, stone], [0.43, 0.113, 0.235, light]])
    bow(f, x, h, w+delta, w+delta, band, z, color)
  for (let i = 1; i < 10; i++) {
    const a = Math.PI * i / 10, dx = w*Math.cos(a), dy = w*Math.sin(a)
    f.face([[x, h, -0.17], [x+dx, h+dy, -0.17], [x+dx-0.056, h+dy+0.035, -0.17]], light)
  }
}

function balcony({ box }, x, y, w) {
  box(x-w, y-0.266, -0.03, x+w, y, 0.64, stone)
  box(x-w-0.092, y-0.08, -0.034, x+w+0.092, y+0.058, 0.715, light)
  for (const side of [-1, 1]) {
    const u = x + side*(w-0.38)
    box(u-0.177, y-0.953, 0, u+0.177, y-0.21, 0.274, reveal)
    box(u-0.213, y-0.703, 0.193, u+0.213, y-0.23, 0.482, stone)
    box(u-0.252, y-0.427, 0.244, u+0.252, y-0.211, 0.632, light)
  }
}

function arcade(f, x, y, w) {
  f.box(x-w, y+0.667, 0.426, x+w, y+0.78, 0.644, light)
  for (let i = 0; i <= 16; i++) {
    const u = x - w + i*w/8
    panel(f, u-0.044, y, u+0.044, y+0.67, 0.588, stone)
    panel(f, u-0.073, y+0.277, u+0.073, y+0.521, 0.594, light)
  }
}

function entrance(f, holes, x) {
  const { box, face } = f
  recess(f, holes, x, 1.205, -0.08, 4.32, 0, -0.58, 0x674329, 0)
  for (const side of [-1, 1]) {
    const c = x + side * 0.592, l = x + side * 1.52
    box(c-0.54, 0.29, -0.58, c+0.54, 4.14, -0.513, 0x825337)
    for (const [b, h] of [[0.47, 1.15], [1.29, 3.67]])
      panel(f, c-0.38, b, c+0.38, h, -0.496, 0x50362c)
    box(l-0.25, 0, -0.04, l+0.25, 4.51, 0.516, stone)
    box(l-0.37, 4.17, 0, l+0.37, 4.5, 0.675, light)
    box(l-0.32, 0, -0.02, l+0.32, 0.75, 0.59, light)
    // Short diagonal poles visible over the entrance. Cloth only, no emblems.
    const tip = [x+side*2.31, 10.18, 3.22]
    face([[l, 6.41, 0.48], [l+0.076, 6.41, 0.48], [tip[0]+0.076, tip[1], tip[2]], tip], bronze)
    const hem = (j, k) => [tip[0]-side*j*0.21, tip[1]-j-k*3.01, tip[2]-j*0.727+k*0.39]
    for (let i = 0; i < 2; i++)
      face([hem(0, i/2), hem(2, i/2), hem(2, (i+1)/2), hem(0, (i+1)/2)],
        side > 0 ? 0x354f8e : i ? 0xb12535 : 0xf5eee2)
  }
  box(x-1.97, 4.5, 0, x+1.97, 4.88, 0.744, light)
  box(x-1.75, 4.88, 0, x+1.75, 5.23, 0.586, stone)
  for (let i = 0; i < 3; i++) box(x-1.26, -0.1, -0.42, x+1.26, 0.15+0.141*i, 0.8-i*0.34, stone)
}

function bay(f, holes, edge, x, w) {
  const narrow = edge === 0 && x < 7
  if (edge === 4) {
    entrance(f, holes, x)
    lightwell(f, holes, x, 1.52, 6.7, 9.62, 3, true)
    for (const sign of [-1, 1]) lightwell(f, holes, x+sign*2.71, 0.443, 13.44, 16.37, 1)
  } else {
    const count = narrow ? 2 : 3
    for (let i = 0; i < count; i++) {
      const l = x + 1.47 * (i-(count-1)/2)
      lightwell(f, holes, l, 0.54, 1.48, 4.17, 1)
      for (let j = -2; j <= 2; j++) {
        const u = l + j*0.196
        panel(f, u-0.019, 1.48, u+0.019, 4.17, 0.035, bronze)
      }
    }
    lightwell(f, holes, x, narrow ? 0.899 : w-0.225, 6.69, edge ? 10.44 : 10.62, 2)
  }
  lightwell(f, holes, x, w-0.223, edge ? 13.07 : 12.64, edge ? 15.83 : 16.22, 2)
  if (!narrow && edge !== 4) lightwell(f, holes, x, w-0.06, edge ? 19.18 : 18.86, edge ? 21.26 : 21.53, 3)
  balcony(f, x, 12.38, w+0.447)
  if (edge === 4) arcade(f, x, 12.38, w+0.042)
  if (!narrow) {
    balcony(f, x, 5.71, w+0.434)
    arcade(f, x, 5.74, w+0.28)
  }
}

function attic(f, holes, x, b, w) {
  const { box } = f, h = b + 2.655
  lightwell(f, holes, x, w, b, h, 1)
  for (const side of [-1, 1]) {
    const u = x + side * (w+0.29)
    box(u-0.204, b-0.076, 0, u+0.204, h+0.038, 0.364, stone)
    box(u-0.266, h-0.268, 0.035, u+0.266, h+0.086, 0.462, light)
    box(u-0.28, b, 0.047, u+0.28, b+0.325, 0.453, light)
  }
  for (const [height, rise, z, color] of [[h, 1.014, 0.333, reveal], [h+0.186, 1.134, 0.444, light], [h+0.334, 1.208, 0.476, stone]])
    bow(f, x, height, w+0.74, rise, 0.158, z, color)
  box(x-0.17, h+0.96, 0.142, x+0.17, h+1.75, 0.526, light)
}

// The pale areaway rail crosses the foot of the first 37th Street bay.
function areaway({ box, face, length:w }) {
  const left = 0.48, end = w-0.56
  box(left, -0.33, 0.16, end, 0.41, 0.82, stone)
  for (const y of [0.65, 0.95, 2.64, 2.88]) box(left, y, 0.639, end, y+0.049, 0.71, light)
  for (let i = 0; i <= 35; i++) {
    const x = left + (end-left)*i/35
    const h = i%5 ? 3.04 : 3.24
    panel({ face }, x-0.028, 0.41, x+0.028, h, 0.715, light)
    face([[x-0.061, h, 0.715], [x+0.061, h, 0.715], [x, h+0.16, 0.715]], light)
  }
  box(end-0.27, -0.09, 0.24, end+0.27, 3.31, 0.894, stone)
  for (const [y, r] of [[3.31, 0.36], [3.46, 0.44], [3.61, 0.25], [3.76, 0.16], [3.91, 0.22], [4.06, 0.12]])
    box(end-r, y, 0.56-r, end+r, y+0.15, 0.56+r, light)
}

function elevation(f, edge, fit) {
  const { length:w, face, box } = f, holes = []
  const cap = fit.courses[3]
  const bays = fit.bays.filter(([i]) => i === edge)
  for (const [, x, r] of bays) {
    bay(f, holes, edge, x, r)
    if ((edge === 0 && x < 7) || edge === 4) attic(f, holes, x, 18.86, 1.047)
  }
  fill(face, [[0, -0.72, 0], [w, -0.72, 0], [w, cap, 0], [0, cap, 0]], holes, stone)
  if (edge === 2) areaway(f)
  if (edge > 8) return
  // Horizontal rustication on the blind piers; keep the sight lines through the reveals open.
  let start = 0.02
  for (const [, x, r] of [...bays, [edge, w+0.03, 0]]) {
    const end = x-r-0.419
    if (end-start > 0.06 && edge !== 4) {
      for (let y = 0.55; y < 22.74; y += 0.593) panel(f, start, y, end, y+0.038, 0.025, reveal)
    }
    start = x+r+0.419
  }
  for (const [y, h, z, color] of [[0.58, 0.18, 0.143, light], [4.86, 0.206, 0.252, light],
    [5.204, 0.391, 0.279, stone], [6.48, 0.16, 0.372, light], [16.79, 0.173, 0.27, light],
    [17.06, 0.914, 0.228, stone], [17.94, 0.355, 0.574, stone], [18.295, 0.26, 0.743, light],
    [22.19, 0.441, 0.261, stone], [22.63, 0.23, 0.411, light], [22.86, 0.33, 0.548, stone]])
    box(-0.044, y, -0.06, w+0.044, y+h, z, color)
  for (let x = 0.229; x < w; x += 0.47) box(x-0.117, 17.69, 0.182, x+0.117, 17.99, 0.49, light)
  for (const l of [0.56, w-0.56]) {
    if (w < 2.5) break
    for (let i = -1; i <= 1; i++) {
      const x = l + i*0.278
      box(x-0.105, 16.45, 0.024, x+0.105, 17.8, 0.381, stone)
      box(x-0.13, 17.21, 0.26, x+0.13, 17.642, 0.554, light)
    }
  }
}

function dormer(f, x) {
  const holes = [], b = 23.24, top = 26.03
  attic(f, holes, x, b, 0.991)
  const outline = [[x-1.43, b-0.21, 0], [x+1.43, b-0.21, 0], [x+1.43, top, 0]]
  for (let i = 1; i <= 10; i++) {
    const u = 1 - i/5
    outline.push([x+1.43*u, top+1.23*(1-u*u), 0])
  }
  fill(f.face, outline, holes, stone)
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i], b = outline[(i+1)%outline.length]
    f.face([a, b, [b[0], b[1], -1.5], [a[0], a[1], -1.5]], slate, 5)
  }
}

function mansard({ face, box }, base, levels, tower, rim) {
  const [x0, x1, d0, d1, l, r, s, t, h] = levels
  const corners = (a, b, c, d, y) => [[a, y, -c], [b, y, -c], [b, y, -d], [a, y, -d]]
  const bottom = corners(x0, x1, d0, d1, base), top = corners(l, r, s, t, h)
  face(top, 0x726c65, 5)
  for (let i = 0; i < 4; i++) {
    const j = (i+1)%4
    face([bottom[i], bottom[j], top[j], top[i]], slate, 5, [0.90, 1, 0.87, 0.83][i])
    if (!tower) continue
    // Metal strips follow each hip. A narrow crest stands above the flat inner roof.
    const [a, , b] = bottom[i], [x, , z] = top[i], [u, , v] = top[j]
    const dx = Math.sign(a-x)*0.094, dz = Math.sign(b-z)*0.094
    face([[a+2*dx, base, b], [a, base, b+2*dz], [x, h, z+2*dz], [x+2*dx, h, z]], copper, 5)
    box(Math.min(x, u)-0.111, h-0.173, Math.min(z, v)-0.111,
      Math.max(x, u)+0.111, rim, Math.max(z, v)+0.111, copper, 5)
    box(x-0.126, rim-0.031, z-0.126, x+0.126, rim+0.391, z+0.126, copper, 5)
  }
}

function roof(f, ring, fit) {
  const { face, length:w } = f, base = fit.courses[3]
  const [[a, b], [c, d]] = ring, scale = (TILE/4096) ** 2 / w
  const path = ring.map(([x, z]) => [
    ((x-a)*(c-a)+(z-b)*(d-b))*scale,
    ((x-a)*(d-b)-(z-b)*(c-a))*scale,
  ])
  const indices = earcut(path.flat())
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i+3).map(k => [path[k][0], base, -path[k][1]]), slate, 5)
  fit.masses.forEach((levels, i) => mansard(f, base, levels, i >= 3, i === 3 ? 33.05 : 31.51))
  const [h, u, v] = fit.slope
  const north = [[0.67, 8.27], [5.76, 8.27], [5.76, 18.89], [0.67, 18.89]].map(([x, d]) => [x, h+u*x+v*d, -d])
  face(north, 0x7f7771, 5)
  for (let i = 0; i < 4; i++) {
    const a = north[i], b = north[(i+1)%4]
    face([a, b, [b[0], base, b[2]], [a[0], base, a[2]]], 0x968574)
  }
}

export function draw(batch, { ring, fit }) {
  ring.forEach((a, i) => {
    const f = rowFrame(batch, a, ring[(i+1)%ring.length], -0.68)
    elevation(f, i, fit)
    if (!i) roof(f, ring, fit)
    for (const [edge, x] of fit.bays) {
      if (i === edge && (i === 2 || i === 7 || (i === 0 && x > 7))) dormer(f, x)
    }
  })
}
