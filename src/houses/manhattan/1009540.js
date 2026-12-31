import { rowFrame } from '../../row-frame.js'
import { lancetHalf } from '../../kit/lancet.js'
import { rakeBands } from '../../kit/rake.js'
import { panel } from '../../kit/panel.js'

const stone = 0xaa7768, pier = 0xb3806d, trim = 0x724d44, shade = 0x483839,
  sill = 0x675554, slate = 0x514d4f, bead = 0xbe9876, glass = 0x404355

// Metres along Fifth Avenue and back from the tower, heights above the walk.
function church(f, fit) {
  const { box, face } = f
  const [top, fall, ridge, slope] = fit.roof
  const profile = (x, d) => top - fall * Math.abs(x - ridge) + slope * d
  const plan = [
    // x, depth at front, depth at rear
    [-8.093, 6.437, 37.428], [-2.67, 6.34, 37.4], [ridge, 6.3, 37.37],
    [9.48, 6.24, 37.34], [15.204, 6.131, 37.31],
  ]
  function block(a, b, height, light) {
    const edge = ([x, d, t]) => [[x, height(x, d), -d], [x, height(x, t), -t]]
    const [l, p] = edge(a), [r, q] = edge(b)
    face([l, r, q, p], slate, 5)
    const bottom = ([x, , z]) => [x, -0.65, z]
    for (const [u, v] of [[l, r], [p, q], [r, q], [l, p]]) {
      if (u[0] === ridge && v[0] === ridge) continue // The nave is open under the ridge.
      face([bottom(u), bottom(v), v, u], stone, -1, light)
    }
  }
  block(plan[0], plan[1], () => 10.68, 0.94)
  block(plan[1], plan[2], profile, 1)
  block(plan[2], plan[3], profile, 1)
  block(plan[3], plan[4], () => 10.71, 1)
  block([15.204, 11.18, 37.31], [18.81, 11.1, 37.28], () => 3.69, 0.89)
  block([18.81, 29.73, 37.28], [20.55, 29.58, 37.275], () => 3.69, 0.9)

  // Seven intervals between the high copings, repeated below on West 10th.
  for (const [x, h, low] of [[-2.67, 16.29, 11.24], [-8.093, 10.72, 2.62]]) {
    const high = low > 10
    box(x - 0.18, h - 0.28, -37.4, x + 0.19, h - 0.12, -6.35, trim)
    box(x - 0.24, h - 0.12, -37.4, x + 0.19, h + 0.13, -6.28, sill)
    const wall = elevation(f, x, 0, true)
    for (const [j, d] of fit.buttresses.entries()) {
      box(x - 0.4, high ? 10.62 : -0.65, -d - 0.36, x + 0.28, h + 0.6, -d + 0.36, pier, -1)
      box(x - 0.46, h + 0.47, -d - 0.43, x + 0.32, h + 0.61, -d + 0.43, trim)
      peak(f, x - 0.07, -d, 0.5, h + 0.61, h + 1.66, sill)
      if (!j) continue
      const mid = -(d + fit.buttresses[j - 1]) / 2
      lancet(wall, mid - (high ? 0.33 : 0), low, high ? 15.61 : 9.69, high ? 0.92 : 0.98)
    }
  }
  box(-8.25, 0.32, -37.37, -7.99, 0.65, -6.4, trim)
}

// Local elevation, looking either west at the front or north at the south wall.
function elevation(f, x, z, side = false) {
  const point = ([u, y, v]) => side ? [x - v, y, z + u] : [x + u, y, z + v]
  return {
    face: (pts, ...args) => f.face(pts.map(point), ...args),
    box: (l, y, s, r, h, t, ...args) => side
      ? f.box(x - t, y, z + l, x - s, h, z + r, ...args)
      : f.box(x + l, y, z + s, x + r, h, z + t, ...args),
  }
}

function peak({ face }, x, z, half, base, top, color) {
  const p = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * half, base, z + b * half])
  p.forEach((v, i) => face([v, p[(i + 1) % 4], [x, top, z]], color, 5, [1, 1.2, 0.74, 0.86][i]))
  face(p, shade)
}

// Ribbed surround with dark inner return. The apex and spring are shared
// across the two halves; keep each curved triangle clear of the wall.
function arch(f, x, y, top, r, color, edge, z, width, kind = 0) {
  const spring = top - 1.47 * r
  panel(f, x - r, y, x + r, spring, z, color, kind)
  for (const s of [-1, 1]) {
    const trace = (t, w, v) => [x + s * (r + w) * (1 - t ** 2), spring + t * (top - spring + w), v]
    let a = [x + s * r, y, z], b = [x + s * r, y, z + width], c = [x + s * (r + width), y, z + width]
    for (const t of [0, 0.34, 0.61, 0.83, 1]) {
      const u = trace(t, 0, z), v = trace(t, 0, z + width), w = trace(t, width, z + width)
      if (t) f.face([[x, spring, z], a, u], color, kind)
      f.face([a, b, v, u], shade)
      f.face([b, c, w, v], edge)
      a = u; b = v; c = w
    }
  }
}

function lancet(f, x, base, top, r) {
  arch(f, x, base, top, r, glass, trim, 0.036, 0.135, 9.375)
  f.box(x - r - 0.16, base - 0.16, -0.02, x + r + 0.16, base, 0.25, sill)
  for (const s of [-1, 0, 1]) panel(f, x + s * r * 0.5 - 0.027, base, x + s * r * 0.5 + 0.027,
    top - (s ? r : 0.14), 0.07, shade)
  for (let y = base + 0.73; y < top - r * 1.45; y += 0.73) panel(f, x - r, y, x + r, y + 0.04, 0.08, trim)
}

// The tower lights sit behind deep splays. Build the wall up to the opening
// rather than drawing the glass on top, so the arch occludes it at an angle.
function towerLight(f, x, base, top, r, ceiling, glazed) {
  const rise = 1.47 * r, spring = top - rise
  const inset = glazed ? 0.42 : 0.3, splay = glazed ? 0.13 : 0.09
  const fill = glazed ? glass : shade, kind = glazed ? 9.375 : 0
  panel(f, x - r + splay, base, x + r - splay, spring, -inset, fill, kind)
  for (const side of [-1, 1]) {
    const jamb = x + side * r
    const section = [[-splay, -inset], [0, -0.07], [0, 0.09], [0.1, 0.15], [0.14, 0]]
    const colors = [side < 0 ? trim : 0x593b36, shade, trim, pier]
    const edge = ([offset, z], y) => [jamb + side * offset, y, z]
    for (let j = 0; j < colors.length; j++) {
      const a = section[j], b = section[j + 1]
      f.face([edge(a, base), edge(b, base), edge(b, spring), edge(a, spring)], colors[j])
    }
    lancetHalf(f, { x, spring, side, radius: r - splay, rise: rise - splay, segments: 5 }, arc => {
      arc.fan(-inset, fill, kind)
      arc.band(0, -inset, splay, -0.07, shade)
      arc.band(splay, -0.07, splay, 0.09, 0x382b2c)
      arc.band(splay, 0.09, splay + 0.1, 0.15, trim)
      arc.band(splay + 0.1, 0.15, splay + 0.14, 0, pier)
    })
    lancetHalf(f, { x, spring, side, radius: r, rise, segments: 5 }, arc => arc.spandrel(ceiling, 0, stone))
  }
  if (glazed) {
    for (let h = base + 0.74; h < spring; h += 0.74) {
      panel(f, x - r + splay, h, x + r - splay, h + 0.05, 0.035 - inset, shade)
    }
  }
  f.box(x - r - 0.14, base - 0.14, -inset, x + r + 0.14, base, 0.22, sill)
}

function towerWall(f, left, right, lights, slit) {
  panel(f, left, -0.65, right, 6.58, 0, stone, -1)
  let start = left
  for (const [x, r, top] of lights) {
    panel(f, start, 6.58, x - r, 14.4, 0, stone, -1)
    towerLight(f, x, 6.58, top, r, 14.4, true)
    start = x + r
  }
  panel(f, start, 6.58, right, 14.4, 0, stone, -1)
  panel(f, left, 14.4, right, 15.08, 0, stone, -1)
  panel(f, left, 15.08, slit - 0.36, 17.7, 0, stone, -1)
  panel(f, slit + 0.36, 15.08, right, 17.7, 0, stone, -1)
  towerLight(f, slit, 15.08, 17.07, 0.36, 17.7, false)
  panel(f, left, 17.7, right, 27.78, 0, stone, -1)
  belfry(f)
}

function belfry(f) {
  const { box } = f
  // A single low, three-lobed hood spans all four louvres. Its two
  // shallow cusps are over the inner lights, not at the centre mullion.
  const hood = [[0, 24.51], [0.25, 24.48], [0.49, 24.39], [0.86, 24.51], [1.24, 24.52],
    [1.58, 24.43], [1.86, 24.21], [2.05, 23.88], [2.12, 23.35]]
  panel(f, -2.12, 18.57, 2.12, 23.35, 0.025, shade)
  for (const side of [-1, 1]) {
    let a
    for (const [x, y] of hood) {
      const b = (offset, z) => [side * x * (1 + offset / 2.12), y + (y - 23.35) * offset, z]
      if (a) {
        f.face([[0, 23.35, 0.025], a(0, 0.025), b(0, 0.025)], shade)
        f.face([a(0, 0.025), b(0, 0.025), b(0, 0.24), a(0, 0.24)], 0x37292c)
        f.face([a(0, 0.24), b(0, 0.24), b(0.1, 0.29), a(0.1, 0.29)], sill)
        f.face([a(0.1, 0.29), b(0.1, 0.29), b(0.17, 0), a(0.17, 0)], trim)
      }
      a = b
    }
    const x = side * 2.12
    f.face([[x, 18.57, 0.025], [x, 18.57, 0.18], [x, 23.35, 0.24], [x, 23.35, 0.025]], trim)
    f.face([[x, 18.57, 0.18], [x, 23.35, 0.24], [side * 2.23, 23.35, 0], [side * 2.23, 18.57, 0]], stone)
    box(x - 0.12, 23.22, 0, x + 0.12, 23.4, 0.32, sill)
  }
  box(-2.25, 18.14, -0.05, 2.25, 18.27, 0.4, trim)
  f.face([[-2.25, 18.27, 0.4], [2.25, 18.27, 0.4], [2.25, 18.57, 0.14], [-2.25, 18.57, 0.14]], slate)
  f.face([[-2.25, 18.57, 0], [2.25, 18.57, 0], [2.25, 18.57, 0.14], [-2.25, 18.57, 0.14]], sill)
  for (const x of [-2.25, 2.25]) {
    f.face([[x, 18.27, 0], [x, 18.27, 0.4], [x, 18.57, 0.14], [x, 18.57, 0]], sill)
  }
  for (const x of [-1.44, -0.48, 0.48, 1.44]) {
    arch(f, x, 18.57, 23.84, 0.38, 0x261e22, 0xd4b690, 0.075, 0.1)
    for (let i = 0; i < 28; i++) {
      const y = 18.65 + i * 0.165
      panel(f, x - 0.38, y, x + 0.38, y + 0.067, 0.11, 0x867063)
    }
  }
  for (let i = 0; i < 8; i++) arch(f, (i - 3.5) * 0.59, 25.62, 26.47, 0.157, shade, trim, 0.036, 0.055)
  box(-2.6, 26.75, -0.025, 2.6, 26.9, 0.29, shade)
  box(-2.6, 26.9, -0.03, 2.6, 27.06, 0.35, sill)
  box(-2.58, 27.71, -0.05, 2.58, 27.84, 0.16, trim)
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.31
    box(x - 0.37, 27.8, -0.34, x + 0.37, 28.29, 0.05, stone)
    box(x - 0.41, 28.29, -0.4, x + 0.41, 28.4, 0.14, sill)
  }
}

// A stone gable rises into each visible face of the slate pinnacle.
function pinnacle(f, x, z) {
  const tip = [x, 33.42, z]
  const base = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * 0.72, 30.08, z + b * 0.72])
  for (const i of [1, 2]) f.face([base[i], base[i + 1], tip], slate)
  f.face(base, shade)
  for (const wall of [elevation(f, x, z), elevation(f, x, z, true)]) {
    const crest = [0, 31.51, 0.72], apex = [0, 33.42, 0]
    wall.face([[-0.72, 30.08, 0.72], [0.72, 30.08, 0.72], crest], pier)
    for (const side of [-1, 1]) {
      wall.face([[side * 0.72, 30.08, 0.72], crest, apex], slate, 0, side < 0 ? 0.75 : 1.14)
      rakeBands(wall, [side * 0.72, 30.08], [0, 31.51], [[-0.12, 0.08, 0.78, slate]], { back: 0.68 })
    }
  }
}

function tower(f) {
  const { box } = f
  panel(f, 0.06, -0.65, 6.62, 27.78, -6.93, stone, -1)
  panel(elevation(f, 6.62, 0, true), -6.93, -0.65, -0.09, 27.78, 0, stone, -1)
  for (const y of [-0.65, 27.78]) {
    f.face([[0.06, y, -0.09], [6.62, y, -0.09], [6.62, y, -6.93], [0.06, y, -6.93]], stone, -1)
  }
  for (const x of [0.37, 6.3]) for (const d of [0.45, 6.68]) {
    box(x - 0.59, -0.67, -d - 0.59, x + 0.59, 30.08, -d + 0.59, pier, -1)
    for (let y = 0.5; y < 30; y += 1.1) {
      panel(f, x - 0.59, y, x + 0.59, y + 0.14, -d + 0.6, 0x916153)
      panel(elevation(f, x - 0.59, -d, true), -0.59, y, 0.59, y + 0.14, 0.01, 0x956354)
    }
    box(x - 0.63, 29.88, -d - 0.63, x + 0.63, 30.08, -d + 0.63, trim)
    pinnacle(f, x, -d)
    box(x - 0.082, 33.13, -d - 0.082, x + 0.082, 34.18, -d + 0.082, trim)
    box(x - 0.28, 33.65, -d - 0.064, x + 0.28, 33.79, -d + 0.064, bead)
  }
  const front = elevation(f, 3.34, -0.09), south = elevation(f, 0.06, -3.57, true)
  towerWall(front, -3.28, 3.28, [[-1.71, 0.47, 11.72], [-0.12, 0.87, 13.8], [1.47, 0.47, 11.72]], 0)
  towerWall(south, -3.36, 3.48, [[-0.27, 0.87, 13.8]], -0.27)
  // The canopy hides the threshold. Represent the entry only as a shadow.
  arch(front, 0, 0, 5.74, 1.53, shade, trim, 0.046, 0.17)
  front.box(-2.44, 6.11, 0, 2.44, 6.37, 0.29, trim)
}

export function draw(batch, { ring, fit }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  church(frame, fit)
  tower(frame)
}
