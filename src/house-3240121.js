import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Along the veranda, from the shed at the East 36th Street end. Laser
// sections are [depth, height]; each has its own eaves and ridge line.
const east = [[0.68, 4.39], [5.13, 7.96], [9.45, 4.37]]
const center = [[0, 5.45], [4.07, 9.25], [6, 9.97], [8.25, 9.02], [13.35, 5.09]]
const west = [[0.85, 4.55], [5.15, 7.88], [9.5, 4.51]]
const paint = 0xf6f2e9, wall = 0xe8e6db, seam = 0xc8c6bd, shade = 0xc2beb4
const roof = 0x675e5a, edge = 0x524b48, stone = 0x75645a, green = 0x263632

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function boards(f, l, r, low, high) {
  panel(f, l, low, r, high, 0, wall)
  for (let y = low + 0.27; y < high - 0.02; y += 0.29) {
    panel(f, l, y, r, y + 0.017, 0.009, shade)
  }
  for (const x of [l, r - 0.097]) f.box(x, low, -0.02, x + 0.097, high, 0.036, paint)
}

// Solid casings, inset muntins and projecting shutters. The two small
// lights at the base of the end gable have neither shutters nor bars.
function sash(f, l, r, low, high, shutters = 'both', panes = 3) {
  const { box } = f, w = r - l, h = high - low
  for (const x of [l, r - 0.069]) box(x, low, -0.01, x + 0.069, high, 0.106, paint)
  box(l - 0.037, low, -0.012, r + 0.037, low + 0.073, 0.155, paint)
  box(l - 0.037, high - 0.074, -0.012, r + 0.037, high, 0.131, paint)
  panel(f, l + 0.069, low + 0.073, r - 0.069, high - 0.074, 0.039,
    panes ? 0x394144 : 0x6c5c67, 9.375)
  if (panes) {
    for (let i = 1; i < panes; i++) {
      const x = l + 0.069 + (w - 0.138) * i / panes
      panel(f, x - 0.011, low + 0.073, x + 0.011, high - 0.074, 0.059, paint)
    }
    const rows = panes === 2 ? 3 : 6
    for (let i = 1; i < rows; i++) {
      const y = low + 0.073 + (h - 0.147) * i / rows, t = i * 2 === rows ? 0.029 : 0.011
      panel(f, l + 0.069, y - t, r - 0.069, y + t, 0.064, paint)
    }
  }
  const span = 0.4 * w
  for (const x of shutters === 'both' ? [l - span - 0.015, r + 0.015] : shutters ? [r + 0.015] : []) {
    box(x, low + 0.055, 0.031, x + span, high - 0.04, 0.117, green)
    for (let j = 1; j < 14; j++) {
      const y = low + 0.073 + (h - 0.136) * j / 14
      panel(f, x + 0.027, y, x + span - 0.027, y + 0.015, 0.129, 0x4d5b52)
    }
  }
}

// A section of the roof skin. The joints follow the slope, not the ground.
function pitch({ face }, l, r, [d, y], [e, h]) {
  const strip = (a, b, lift, color) => {
    const point = (x, t) => [x, y + (h - y) * t + lift, -d + (d - e) * t]
    face([point(l, a), point(r, a), point(r, b), point(l, b)], color)
  }
  strip(0, 1, 0, roof)
  const n = Math.ceil(Math.hypot(e - d, h - y) / 0.164)
  for (let i = 0; i < n; i++) strip(i / n, (i + 0.16) / n, 0.009, edge)
  for (const x of [l, r]) {
    face([[x, y, -d], [x, h, -e], [x, h - 0.121, -e], [x, y - 0.121, -d]], paint)
  }
  strip(0, 1, -0.12, shade)
}

function endWall(f, profile, low) {
  // Clip horizontal shingle courses against the changing rake of the roof.
  for (let i = 1; i < profile.length; i++) {
    const [d, y] = profile[i - 1], [e, h] = profile[i]
    f.face([[-e, low, 0], [-d, low, 0], [-d, y - 0.048, 0], [-e, h - 0.048, 0]], wall)
    for (let level = 0.33; level < Math.max(y, h) - 0.1; level += 0.283) {
      if (level <= low) continue
      const cut = d + (e - d) * Math.min(1, Math.max(0, (level + 0.085 - y) / (h - y)))
      const l = h > y ? -e : -cut, r = h > y ? -cut : -d
      panel(f, l, level, r, level + 0.014, 0.009, seam)
      for (let x = l + 0.13; x < r - 0.04; x += 0.207) {
        if (level > 4.3) panel(f, x, level - 0.27, x + 0.009, level, 0.009, 0xd9d7d0)
      }
    }
  }
}

function section(f, side, front, l, r, profile, setback, low) {
  const [d, y] = profile[0], [e, h] = profile.at(-1)
  f.box(l, -1.42, -e, r, low, -d, stone)
  boards(front(setback), l, r, low, y - 0.05)
  panel(f, l, low, r, h - 0.05, -e, wall)
  // Use the taller center walls at the two shared gables.
  if (profile !== west) endWall(side(l), profile, low)
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = profile[i - 1], [c, t] = profile[i]
    if (profile !== east) f.face([[r, low, -a], [r, low, -c], [r, t, -c], [r, b, -a]], wall)
    pitch(f, l - 0.073, r + 0.07, [a, b], [c, t])
  }
  f.box(l - 0.073, y - 0.17, -setback - 0.031, r + 0.07, y, -d + 0.035, paint)
  f.box(l - 0.073, h - 0.135, -e - 0.038, r + 0.07, h, -e + 0.063, paint)
}

function chimney(f, x, d, w, deep, top) {
  const { box } = f, a = x - w/2, b = x + w/2, l = -d - deep/2, r = -d + deep/2
  box(a, top - 2.45, l, b, top - 0.14, r, 0x8b4e40)
  box(a - 0.038, top - 0.17, l - 0.038, b + 0.038, top, r + 0.038, 0x784c44)
  panel(f, a + 0.045, top - 0.091, b - 0.045, top - 0.079, r + 0.05, seam)
  for (let j = 2; j < 22; j++) {
    const y = top - j * 0.085
    panel(f, a, y, b, y + 0.01, r + 0.009, 0xd1bcae)
    f.face([[a-0.009,y,l], [a-0.009,y,r], [a-0.009,y+0.01,r], [a-0.009,y+0.01,l]], 0xd1bcae)
    for (let t = l + (j % 2) * 0.12; t < r - 0.01; t += 0.24) {
      f.face([[a-0.009,y,t], [a-0.009,y,t+0.009], [a-0.009,y+0.075,t+0.009], [a-0.009,y+0.075,t]], 0xc9ad98)
    }
  }
}

function shed(f, side, front) {
  // The low end roof falls across the street-facing gable, perpendicular
  // to both longer wings. Its wall drops below the first wing's foundation.
  const { face, box } = f
  const near = 0.84, far = 9.45
  box(0, -1.4, -far, 4.4, 0.12, -near, stone)
  boards(side(0), -far, -near, 0.12, 2.64)
  boards(front(near), 0, 4.4, 0.12, 2.64)
  panel(f, 0, 0.12, 4.4, 2.64, -far, wall)
  for (const z of [-near, -far]) {
    face([[0,2.64,z], [4.4,2.64,z], [4.4,4.4,z]], wall)
    face([[-0.07,2.61,z+0.015], [4.4,4.4,z+0.015], [4.4,4.26,z+0.015], [-0.07,2.47,z+0.015]], paint)
    for (let y = 2.73; y < 4.18; y += 0.29) panel(f, (y - 2.48)/0.4, y, 4.4, y + 0.017, z + 0.008, shade)
  }
  pitch(side(0), -far - 0.035, -near + 0.094, [-0.07, 2.61], [4.4, 4.4])
  box(-0.094, 2.44, -far, 0.03, 2.61, -near + 0.094, paint)
  sash(front(near), 2.85, 3.67, 0.91, 2.26)
}

function dormer(f, x, d, back, top, w) {
  const { face, box } = f
  const low = top - 2.01, shoulder = top - 1.16
  box(x - w, low, -Math.max(back,d), x + w, shoulder, -Math.min(back,d), wall)
  face([[x-w, shoulder, -d], [x+w, shoulder, -d], [x,top,-d]], wall)
  for (const k of [-1,1]) {
    const a = x + k * (w + 0.064)
    face([[x,top,-d], [a,shoulder,-d], [a,shoulder,-back], [x,top,-back]], roof)
    face([[x,top,-d], [a,shoulder,-d], [a,shoulder-0.105,-d], [x,top-0.105,-d]], paint)
  }
}

function veranda(f, front) {
  const { box } = f
  const board = front(0.23)
  for (const x of [12.36, 14.01, 17.67]) sash(board, x - 0.4, x + 0.4, 1.68, 3.52)
  box(15.27, 0.8, -0.24, 16.48, 3.48, -0.135, paint)
  panel(f, 15.36, 0.8, 16.39, 3.38, -0.115, green)
  box(10.95, 4.31, -0.27, 19.24, 4.53, 1.5, paint)
  box(11, 4.53, -0.23, 19.2, 5.35, -0.015, wall)
  box(10.89, 4.47, -0.27, 19.32, 4.55, 1.55, shade)
  box(10.98, 4.19, -0.23, 19.22, 4.32, 1.34, seam)
  box(10.99, 0.62, -0.26, 19.23, 0.8, 1.31, seam)
  for (const x of [11.1, 14.62, 16.8, 18.98]) {
    box(x - 0.137, -1.4, 0.9, x + 0.137, 0.62, 1.22, stone)
    box(x - 0.095, 0.8, 1.05, x + 0.095, 4.2, 1.25, paint)
    for (const y of [0.8, 4.08]) box(x - 0.128, y, 1.023, x + 0.128, y + 0.12, 1.282, wall)
  }
  for (let i = 0; i < 4; i++) {
    const x = 19.23 + i * 0.295
    box(x, -1.4, -0.178, x + 0.295, 0.64 - 0.16 * i, 1.28, concreteStep)
  }
}
const concreteStep = 0xb4aca1

export function draw(batch, { ring }) {
  // Use the long wall datum across both porch notches; the scan is
  // displaced by about one metre from the parallel map outline.
  const [x, z] = ring[0], [r, t] = ring[5]
  const k = 4096 / TILE / Math.hypot(r - x, t - z), u = (r - x) * k, v = (t - z) * k
  const point = (a, d) => [x + a * u + (d - 1) * v, z + a * v - (d - 1) * u]
  const front = d => rowFrame(batch, point(0, d), point(1, d), -0.68)
  const side = a => rowFrame(batch, point(a, 0), point(a, -1), -0.68)
  const f = front(0)
  section(f, side, front, 4.4, 11, east, 0.84, 0.52)
  section(f, side, front, 11, 19.2, center, 0.23, 0.8)
  section(f, side, front, 19.2, 25.78, west, 1.04, 0.49)
  shed(f, side, front)
  const gable = side(4.4)
  sash(gable, -7.63, -6.81, 4.48, 5.1, null, 0)
  sash(gable, -3.43, -2.44, 4.49, 5.23, null, 0)
  sash(side(11), -1.72, -1.28, 5.47, 6.45, 'right', 2)
  sash(front(0.84), 6.19, 7.33, 1.74, 3.25)
  sash(front(0.84), 8.94, 10.04, 1.74, 3.28)
  dormer(f, 15.08, 0, 2.27, 7.3, 1.54)
  sash(f, 14.77, 15.39, 5.67, 6.61, null, 2)
  // Two raised areas on the back slope, not visible in the photograph.
  for (const x of [13.36, 16.73]) dormer(f, x, 11.94, 9.88, 7.39, 0.94)
  veranda(f, front)
  chimney(f, 5.05, 5.15, 0.71, 0.68, 9.23)
  chimney(f, 11.35, 6.18, 0.78, 1.26, 11.3)
}
