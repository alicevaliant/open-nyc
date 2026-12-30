import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xc3896d, pier = 0xd79b7b, base = 0x906958, shadow = 0x704236
const terra = 0x994e39, clay = 0xd19069, pale = 0xe8ded2
const black = 0x22232e, iron = 0x373946, steel = 0x656573, glass = 0x6a809a
const grade = -0.68

function panel({ face }, [l, b, r, t], z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// A cut in the outer brick can in turn have a cut in its backing wall.
// Each carries its own visible returns, right down to the glazing plane.
function masonry(m, f, [a, b]) {
  const { length, face } = f
  const u = (b[0] - a[0]) * TILE / 4096 / length, v = (b[1] - a[1]) * TILE / 4096 / length
  const bond = wallPlan(length, 23.25, 1, length, 5, 0, 'blank').code
  return ([left, bottom, right, top], z, color, openings = []) => {
    const vertex = (x, h) => m.vertex(a[0] * TILE / 4096 + u * x - v * z, h + grade,
      a[1] * TILE / 4096 + v * x + u * z, color, 3, bond, x / 2.39)
    let y = bottom
    const cuts = new Set([top, ...openings.flatMap(([[, low, , high]]) => [low, high])])
    for (const h of [...cuts].sort((p, q) => p - q)) {
      const xs = [left, right]
      for (const [[l, low, r, high]] of openings) if (low <= y && h <= high) xs.push(l, r)
      xs.sort((p, q) => p - q)
      for (let j = 0; j < xs.length; j += 2) {
        const l = xs[j], r = xs[j + 1]
        m.quad(vertex(l, y), vertex(r, y), vertex(r, h), vertex(l, h))
      }
      y = h
    }
    for (const [[l, s, r, t], back] of openings) {
      const corners = [[l, s], [r, s], [r, t], [l, t]]
      corners.forEach((p, j) => {
        const q = corners[(j + 1) % 4]
        face([[...p, z], [...q, z], [...q, back], [...p, back]], shadow, 0, [1.12, 0.83, 0.53, 0.69][j])
      })
    }
  }
}

function roof(f, fit) {
  const { face, box, length: w } = f
  const [a, b, c] = fit.roof
  const surface = (x, d) => [x, a + b * x + c * d, -d]
  const ring = [surface(0, 0), surface(w, 0), surface(15.46809, 27.7414), surface(0.26623, 28.35373)]
  face(ring, 0x77737a, 5)
  for (let i = 1; i < 4; i++) {
    const p = ring[i], q = ring[(i + 1) % 4]
    face([p, q, [q[0], -0.53, q[2]], [p[0], -0.53, p[2]]], base)
  }
  for (const [l, near, r, far, top] of fit.raised) {
    box(l, 21.24, -far, r, top - 0.074, -near, 0x766e69)
    box(l - 0.037, top - 0.074, -far - 0.045, r + 0.037, top, -near + 0.045, 0x999393, 5)
  }
  // Masonry parapet rises gently over the central bay.
  const crest = [[0, 23.2], [3.7, 23.2], [3.7, 23.36], [7.7, 23.67], [11.59, 23.36], [11.59, 23.2], [w, 23.2]]
  for (const [x, y] of [[0, a], [w, a + b * w]]) {
    face([[x, y, 0], [x, y, -0.352], [x, 23.2, -0.352], [x, 23.2, 0]], base)
  }
  for (let j = 1; j < crest.length; j++) {
    const [l, y] = crest[j - 1], [r, t] = crest[j]
    if (r === l) {
      face([[l, y, 0], [l, t, 0], [l, t, -0.352], [l, y, -0.352]], shadow)
      continue
    }
    face([[l, 21.87, 0], [r, 21.87, 0], [r, t, 0], [l, y, 0]], brick)
    face([[l, 21.23, -0.352], [r, 21.23, -0.352], [r, t, -0.352], [l, y, -0.352]], base)
    face([[l, y, 0], [r, t, 0], [r, t, -0.352], [l, y, -0.352]], pale)
    face([[l, y - 0.054, 0.012], [r, t - 0.054, 0.012], [r, t, 0.012], [l, y, 0.012]], pale)
  }
}

// A raised diagonal course has a warm face, dark return and brighter top bevel.
function diagonal({ face }, p, q, z, width, tint) {
  const line = (off, depth) => [[p[0], p[1] + off, depth], [q[0], q[1] + off, depth]]
  const band = (a, b, c, d, color) => face([...line(a, b), ...line(c, d).reverse()], color)
  band(-width, z, -width, z + 0.046, shadow)
  band(-width, z + 0.046, width, z + 0.046, tint)
  band(width, z + 0.046, width, z, clay)
}

function lozenge(f, x, y, u, v, z) {
  const points = [[x, y - v], [x + u, y], [x, y + v], [x - u, y]]
  points.forEach((p, j) => diagonal(f, p, points[(j + 1) % 4], z, 0.047, j % 2 ? 0xb26345 : shadow))
}

function ornament(f, panels) {
  const { box, length: w } = f
  for (const [k, [l, , r, t]] of panels.entries()) {
    for (const dy of [0.035, 0.105, 0.45, 0.528]) box(l, t - dy - 0.043, -0.191, r, t - dy, -0.066, terra)
    const count = k === 1 ? 11 : 5
    for (let j = 0; j < count; j++) {
      const a = l + (r - l) * j / count, b = l + (r - l) * (j + 1) / count
      const peak = [(a + b) / 2, t - 0.204]
      diagonal(f, [a, t - 0.396], peak, -0.181, 0.049, shadow)
      diagonal(f, peak, [b, t - 0.396], -0.181, 0.049, shadow)
    }
  }
  for (let j = 0; j < 13; j++) for (let k = 0; k < 7; k++) {
    lozenge(f, 5.78 + k * 0.667, 8.212 + j * 0.861, 0.3335, 0.4305, -0.181)
  }
  for (const k of [-1, 0, 1]) lozenge(f, 7.7 + 0.476 * k, 22.604, k ? 0.151 : 0.325, k ? 0.15 : 0.273, 0)
  for (const [y, t, z, color] of [
    [6.421, 6.545, 0.103, pale], [6.545, 6.61, 0.142, 0xcabdb4], [6.61, 6.687, 0.194, pale],
    [20.756, 20.839, 0.068, terra], [21.23, 21.365, 0.079, shadow], [21.365, 21.491, 0.142, pale],
    [21.491, 21.637, 0.227, 0xb9aea3], [21.637, 21.84, 0.305, pale], [21.84, 21.926, 0.337, 0xf3ece3],
  ]) box(0, y, -0.01, w, t, z, color)
  for (let j = 0; j < 75; j++) {
    const l = j * w / 75
    box(l + 0.015, 20.846, -0.011, l + w / 75 - 0.013, 21.204, 0.036, j % 3 ? brick : clay)
  }
}

function lights(f, [l, y, r, t], upper) {
  const { box } = f, mid = (l + r) / 2
  const low = upper ? 15.78 : y
  panel(f, [l, low, r, t], -0.416, upper ? 0x62769a : glass, 9.375)
  box(l - 0.047, y - 0.065, -0.428, r + 0.047, y, -0.114, steel)
  for (const a of [l + 0.034, r - 0.034]) box(a - 0.034, y, -0.431, a + 0.034, t, -0.253, iron)
  box(l, t - 0.078, -0.413, r, t, -0.236, black)
  if (upper) {
    box(l + 0.045, y, -0.423, r - 0.045, low, -0.26, iron)
    box(mid - 0.453, 16.432, -0.422, mid + 0.453, 16.508, -0.269, black)
    panel(f, [mid - 0.41, 16.5, mid + 0.41, t - 0.066], -0.38, 0x7999c1, 9.375)
    for (const a of [mid - 0.452, mid + 0.452]) box(a - 0.043, low, -0.422, a + 0.043, t, -0.278, black)
  } else {
    for (let i = 1; i <= 3; i++) {
      const x = l + (r - l) * i / 4, b = y + (t - y) * i / 4
      box(x - 0.022, y, -0.426, x + 0.022, t, -0.292, steel)
      box(l + 0.06, b - 0.016, -0.426, r - 0.06, b + 0.016, -0.322, iron)
    }
  }
}

function grille(f, x, y, w, h, z) {
  f.box(x, y, z - 0.08, x + w, y + h, z, black)
  for (const a of [x, x + w]) f.box(a - 0.016, y, z, a + 0.016, y + h, z + 0.033, steel)
  for (let i = 0; i < 5; i++) {
    const t = y + (h - 0.034) * i / 4
    f.box(x, t, z - 0.027, x + w, t + 0.034, z + 0.042, 0xb4b3ac)
  }
}

function arm({ box, face }) {
  box(10.926, 8.976, -0.03, 11.184, 9.198, 0.128, iron)
  box(11.019, 9.05, 0.124, 11.095, 9.122, 2.39, black)
  for (const x of [10.644, 11.512]) {
    box(x - 0.049, 9.837, -0.04, x + 0.049, 9.931, 0.066, black)
    const anchor = [x, 9.88, 0.062], tip = [11.057, 9.113, 1.535]
    face([anchor, tip, [tip[0], tip[1] + 0.022, tip[2]], [x, 9.902, 0.062]], steel)
  }
  for (const z of [0.41, 2.23]) box(11.031, 8.971, z, 11.082, 9.05, z + 0.042, iron)
}

function gradeOpenings(f, { portal, smallDoor }) {
  const { box } = f
  panel(f, portal, -0.492, 0x333141)
  const [l, , r, h] = smallDoor, mid = (l + r) / 2
  panel(f, smallDoor, -0.385, iron)
  for (const a of [l, mid, r - 0.053]) box(a, 0, -0.396, a + 0.053, h, -0.24, black)
  panel(f, [l + 0.05, 0.065, mid, h - 0.049], -0.344, 0x885c47)
  box(mid + 0.09, 0.932, -0.411, mid + 0.146, 1.048, -0.197, pale)
  // Tall opening with a separate pedestrian entrance, roller and projecting hood.
  box(5.288, 0, -0.505, 6.505, 2.316, -0.369, black)
  panel(f, [5.389, 0.151, 6.393, 2.188], -0.353, 0x151620)
  box(6.199, 0.926, -0.363, 6.245, 1.196, -0.286, steel)
  box(5.871, 2.326, -0.518, 6.102, 2.707, -0.202, black)
  box(6.669, 0.961, -0.504, 6.958, 1.734, -0.386, black)
  box(6.744, 1.921, -0.5, 6.866, 2.043, -0.397, pale)
  grille(f, 5.705, 3.37, 0.551, 0.263, -0.374)
  for (const x of [5.883, 7.944, 8.833, 9.701]) box(x - 0.086, 4.128, -0.498, x + 0.086, 4.264, -0.246, black)
  box(7.067, 0, -0.501, 10.03, 2.949, -0.354, 0x777683)
  for (let i = 0; i < 37; i++) {
    const y = 0.051 + i * 0.078
    box(7.071, y, -0.362, 10.02, y + 0.019, -0.332, steel)
  }
  for (const x of [7.028, 10.052]) box(x - 0.043, 0, -0.474, x + 0.043, 3.057, -0.232, iron)
  box(6.816, 2.948, -0.52, 10.101, 3.289, 0.147, iron)
  box(6.786, 3.111, -0.054, 10.105, 3.275, 0.207, 0x575773)
  box(9.477, 3.265, -0.46, 10.113, 3.776, 0.263, black)
  // Framed sheets, no invented event copy.
  for (const x of [3.764, 4.356]) {
    box(x, 1.213, -0.019, x + 0.583, 2.074, 0.058, pale)
    panel(f, [x + 0.049, 1.278, x + 0.534, 2.023], 0.063, 0x343752)
    for (const y of [1.404, 1.793]) panel(f, [x + 0.084, y, x + 0.492, y + 0.043], 0.072, 0xacafcf)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], grade)
  const lay = masonry(m, f, ring)
  const { lowerLight, topLight, upperPanels, portal, smallDoor } = fit
  const left = [1.36, 2.088, 3.622, 5.344], right = [11.799, 2.267, 14.088, 5.308]
  lay([0, -0.53, f.length, 6.51], 0, base, [[portal, -0.492], [smallDoor, -0.385], [left, -0.12], [right, -0.12]])
  for (const inset of [left, right]) lay(inset, -0.12, 0x785446)
  lay([0, 6.51, f.length, 21.87], 0, pier, upperPanels.map(p => [p, -0.18]))
  lay(upperPanels[0], -0.18, brick)
  lay(upperPanels[1], -0.18, brick)
  lay(upperPanels[2], -0.18, 0xa56853, [[lowerLight, -0.416], [topLight, -0.416]])
  lights(f, lowerLight, false)
  lights(f, topLight, true)
  grille(f, 12.054, 7.082, 0.451, 0.521, -0.087)
  for (const [l, r] of [[0, portal[0]], [portal[2], smallDoor[0]], [smallDoor[2], f.length]]) {
    f.box(l, -0.12, -0.01, r, 1.048, 0.051, 0x423e49)
  }
  gradeOpenings(f, fit)
  arm(f)
  ornament(f, upperPanels)
  roof(f, fit)
}
