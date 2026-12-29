import { rowFrame } from './row-frame.js'

const clay = 0xae7053, buff = 0xc08460, base = 0x867467, joint = 0x744932
const steel = 0x98a2a4, shade = 0x51433c, cap = 0x554640, deck = 0x645d59
const lights = [0x536875, 0x78858a, 0x93a1a8, 0x647987]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function unit(f, x, y) {
  f.box(x - 0.32, y - 0.5, -0.16, x + 0.32, y, 0.37, steel)
  panel(f, x - 0.27, y - 0.46, x + 0.27, y - 0.04, 0.38, 0x2e3036)
  for (let j = 1; j < 4; j++) panel(f, x - 0.24, y - j * 0.11, x + 0.24, y - j * 0.11 + 0.018, 0.39, steel)
}

// Depths are relative to the brick pier face on each of the three wall runs.
function sash(f, x, y, h, w, cols, rows, units, seed) {
  const l = x - w / 2, r = x + w / 2
  for (const a of [l, r]) f.face([[a, y, 0], [a, h, 0], [a, h, -0.2], [a, y, -0.2]], joint)
  for (const a of [y, h]) f.face([[l, a, 0], [r, a, 0], [r, a, -0.2], [l, a, -0.2]], shade)
  const width = w / cols, rise = (h - y) / rows
  for (let i = 0; i < cols; i++) {
    const a = l + i * width
    panel(f, a, y, a + width, h, -0.2, lights[(seed + i) % 4], 9.375)
    if (cols > 1 && (seed + i) % 3 === 0) {
      const b = y + rise * ((i + seed) % rows)
      panel(f, a, b, a + width, b + rise, -0.19, lights[0], 9.375)
    }
    panel(f, a, y, a + 0.07, h, -0.125, steel)
    if (units.includes(i)) unit(f, a + width / 2, h - 0.04)
  }
  panel(f, r - 0.07, y, r, h, -0.125, steel)
  for (let i = 0; i < rows; i++) {
    const a = y + rise * i
    panel(f, l, a, r, a + 0.07, -0.112, steel)
  }
  panel(f, l, h - 0.07, r, h, -0.112, steel)
  f.box(l - 0.04, y - 0.055, -0.21, r + 0.04, y + 0.035, 0.065, base)
}

function door(f, x, canopy) {
  const w = canopy ? 1.92 : 1.09, h = canopy ? 3.81 : 2.36
  const l = x - w, r = x + w
  for (const a of [l, r]) f.face([[a, 0, 0], [a, h, 0], [a, h, -0.5], [a, 0, -0.5]], joint)
  f.face([[l, h, 0], [r, h, 0], [r, h, -0.5], [l, h, -0.5]], shade)
  f.box(l, -0.1, -0.5, r, 0.08, 0.09, base)
  panel(f, l, 0, r, h, -0.5, 0x262a31, 9.375)
  for (const u of [l + 0.05, x, r - 0.05]) f.box(u - 0.05, 0, -0.51, u + 0.05, h, -0.44, cap)
  for (const y of [0.2, 1, 2.12]) panel(f, l, y, r, y + 0.08, -0.43, cap)
  if (!canopy) return
  f.box(l - 0.22, 3.42, -0.14, r + 0.22, 3.83, 2.12, 0x15323a)
  f.face([[l, 3.83, 2.12], [r, 3.83, 2.12], [r, 4.82, 0], [l, 4.82, 0]], 0x19383d)
  for (const u of [l, r]) f.box(u - 0.045, 0, 1.96, u + 0.045, 3.45, 2.05, 0x463236)
}

function dado(f, a, b, y, h) {
  panel(f, a, y, b, 1.15, 0, base)
  panel(f, a, 1.15, b, h, 0, clay)
  const n = Math.round((b - a) / 0.22)
  for (let j = 1; j < n; j++) {
    const u = a + j * (b - a) / n
    panel(f, u, 1.18, u + 0.035, h, 0.012, joint)
  }
}

function foot(f, a, b, axes, side) {
  let left = a
  for (const x of axes) {
    const canopy = !side && x < 9, rear = side && x > 18
    const w = canopy ? 1.92 : rear ? 1.09 : 2
    dado(f, left, x - w, -0.48, 5.5)
    if (canopy || rear) {
      door(f, x, canopy)
      panel(f, x - w, canopy ? 3.81 : 2.36, x + w, 5.5, 0, clay)
    } else {
      panel(f, x - w, -0.48, x + w, 1.15, 0, base)
      sash(f, x, 1.15, 3.79, 4, side || x > 24 ? 4 : 5, 4, [], Math.floor(x))
      panel(f, x - w, 3.79, x + w, 5.5, 0, joint)
      for (let j = 0; j < 4; j++) {
        const l = x - w + j
        f.box(l + 0.045, 3.95, -0.01, l + 0.955, 5.46, 0.07, buff)
      }
      if (side && x < 6) {
        for (const u of [x - 1.06, x + 1.06]) {
          panel(f, u - 0.78, 0.21, u + 0.78, 0.92, 0.024, shade)
          for (let j = 0; j < 4; j++) panel(f, u - 0.77, 0.27 + j * 0.16, u + 0.77, 0.35 + j * 0.16, 0.04, steel)
        }
      }
    }
    left = x + w
  }
  dado(f, left, b, -0.48, 5.5)
}

// The upper units at the south end crowd the window heads, sometimes in pairs.
const frontAC = [ [[3],[4],[4],[]], [[3],[4],[],[]], [[3],[4],[4],[3]], [[3],[0],[0,4],[3]], [[],[4],[4],[3]] ]
const sideAC = [ [[0],[3],[3],[3]], [[0,3],[],[],[2]], [[3],[3],[0,3],[3]], [[3],[0],[0,2],[3]], [[3],[1,3],[0,3],[3]] ]

function elevation(f, a, b, axes, levels, offset) {
  const side = offset >= 0
  foot(f, a, b, axes, side)
  for (const [j, [y, h]] of levels.entries()) {
    let left = a
    for (const [k, x] of axes.entries()) {
      const i = side ? k + offset : k
      const w = side ? 3.84 : i === 1 || i === 2 ? 4.48 : 3.92
      panel(f, left, y, x - w/2, h, 0, clay)
      sash(f, x, y, h, w, w > 4 ? 5 : 4, j === 4 ? 4 : 3, (side ? sideAC : frontAC)[j][i], i + j)
      // Short horizontal joints return across each pier, unlike the plain spandrels.
      for (let z = y + 0.34; z < h; z += 0.34) panel(f, left, z, x - w/2, z + 0.027, 0.012, joint)
      left = x + w/2
    }
    panel(f, left, y, b, h, 0, clay)
    for (let z = y + 0.34; z < h; z += 0.34) panel(f, left, z, b, z + 0.027, 0.012, joint)
    const next = levels[j + 1]?.[0] ?? 23.33
    panel(f, a, h, b, next, 0, clay)
    f.box(a, h, -0.05, b, h + 0.068, 0.052, joint)
  }
}

function attic(f, l, r, y, h, axes, ac) {
  let left = l
  for (const x of axes) {
    panel(f, left, y, x - 0.46, y + 1.55, 0, clay)
    sash(f, x, y, y + 1.55, 0.92, 1, 2, ac.includes(x) ? [0] : [], 1)
    left = x + 0.46
  }
  panel(f, left, y, r, y + 1.55, 0, clay)
  panel(f, l, y + 1.55, r, h, 0, clay)
  f.box(l, h - 0.14, -0.27, r, h, 0.045, cap)
}

function side(f, x) {
  return {
    box: (l, y, z, r, h, w, c) => f.box(x + z, y, -r, x + w, h, -l, c),
    face: (points, ...style) => f.face(points.map(([d, y, z]) => [x + z, y, -d]), ...style),
  }
}

function terraces(f) {
  // The two high wings are distinct in the laser returns. A trough between
  // them runs back almost 14 m before rising to the rear tower.
  for (const [l, r, h, d] of [[3.9,14.25,26.17,5.72],[14.25,20.35,23.02,13.6],[20.35,29.59,26.18,5.72]]) {
    f.face([[l,h,0],[r,h,0],[r,h,-d],[l,h,-d]], deck)
    f.box(l, h, -0.24, r, h + 1.17, -0.01, clay)
  }
  for (const [l, r] of [[3.9,14.25],[20.35,30.25]]) {
    const d = r < 20 ? 17.42 : 24.7
    panel(f, l, 23.02, Math.min(29.59, r), 31.12, -5.72, clay)
    const end = Math.min(29.59, r)
    f.face([[l,29.88,-5.72],[end,29.88,-5.72],[end,29.88,-d],[l,29.88,-d]], deck)
    if (r > end) f.face([[end,29.88,-6.18],[r,29.88,-6.18],[r,29.88,-d],[end,29.88,-d]], deck)
    f.box(l, 29.88, -5.98, end, 31.12, -5.73, clay)
    f.box(l, 30.99, -6, end, 31.15, -5.65, cap)
  }
  for (const x of [14.25,20.35]) {
    panel(side(f,x), 0, 23.02, 5.72, 27.46, 0, clay)
    panel(side(f,x), 5.72, 23.02, 17.42, 31.12, 0, clay)
    f.box(x - 0.1, 29.87, -17.42, x + 0.1, 31.12, -5.98, clay)
  }
  f.box(14.25, 22.98, -17.42, 20.35, 26.27, -13.6, deck)
  panel(side(f,3.9), 0, -0.48, 5.72, 27.46, 0, clay)
  panel(side(f,3.9), 5.72, -0.48, 17.42, 31.12, 0, clay)
  panel(f, 20.35, -0.48, 30.25, 31.12, -24.7, clay)
  panel(side(f,20.35), 17.42, -0.48, 24.7, 31.12, 0, clay)
  // Low connection on the northern lot line and two taller, partly obscured rear blocks.
  f.box(0, -0.5, -17.42, 3.9, 4.67, 0, clay)
  f.box(1.07, 4.67, -17.42, 3.9, 20.98, -11.44, clay)
  for (const [l,r,h] of [[-0.32,8.98,41.77],[8.98,20.57,37.19]]) {
    f.box(l, -0.5, -24.7, r, h, -17.42, clay)
    for (const x of [l,r-0.23]) f.box(x, h, -24.7, x + 0.23, h + 1.12, -17.42, clay)
    for (const d of [17.42,24.47]) {
      f.box(l, h, -d - 0.23, r, h + 1.12, -d, clay)
      f.box(l, h + 1.12, -d - 0.25, r, h + 1.2, -d + 0.02, cap)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { front, south, levels } = spec.fit
  elevation(f, 3.9, 29.59, front, levels, -1)
  attic(f, 3.9, 14.25, 23.33, 27.46, [6.4,9.18,11.79], [6.4,9.18])
  panel(f, 14.25, 23.33, 20.35, 24.19, 0, clay)
  f.box(14.25, 24.11, -0.25, 20.35, 24.22, 0.036, cap)
  attic(f, 20.35, 29.59, 23.33, 27.46, [22.16,24.9,27.52], [])
  const corner = side(f, 29.59), run = side(f, 30.25)
  elevation(corner, 0, 6.18, south.slice(0,1), levels, 0)
  elevation(run, 6.18, 24.7, south.slice(1), levels, 1)
  panel(f, 29.59, -0.48, 30.25, 31.12, -6.18, clay)
  attic(corner, 0, 6.18, 23.33, 27.46, [2.17,5.06], [2.17,5.06])
  panel(corner, 5.72, 27.46, 6.18, 31.12, 0, clay)
  attic(run, 6.18, 24.7, 23.33, 27.15, [7.24,9.94,12.74,15.58,18.32,21.17], [7.24,9.94,12.74,15.58,18.32,21.17])
  attic(run, 6.18, 24.7, 27.15, 31.12, [9.94,12.74,15.58,18.32,21.17], [9.94,18.32,21.17])
  terraces(f)
  f.box(26.12, 26.18, -0.52, 26.21, 35.52, -0.43, steel)
}
