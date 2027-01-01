import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'

const brick = 0xa55040, returnBrick = 0x843e32, red = 0xb75b4b
const stone = 0xb6967f, shade = 0x765c54, trim = 0xd4bba1
const slate = 0x636474, metal = 0x484650, lead = 0x32333c
const wood = 0x56302b, blue = 0x425671, gold = 0xedc367
const tau = 2 * Math.PI

// x along the chord of the two tower fronts, z positive towards 42nd Street.
function body(f, ring, fit) {
  const { length, face } = f
  const [a, b] = [ring[0], ring[5]], k = (TILE / 4096) ** 2 / length
  const u = (b[0] - a[0]) * k, v = (b[1] - a[1]) * k
  const p = ring.map(([x, z]) => [u * (x - a[0]) + v * (z - a[1]), u * (z - a[1]) - v * (x - a[0])])
  const point = ([x, z], y) => [x, y, z]
  function wall(a, b, h, t) {
    face([point(a, -1), point(b, -1), point(b, t), point(a, h)], returnBrick)
  }
  const left = [5.78, -5.82], right = [20.73, -6.03]
  function tower(loop, apex) {
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length]
      if (i) wall(a, b, 23.32, 23.32)
      face([point(a, 23.32), point(b, 23.32), apex], 0x838791, 5, 1 - 0.07 * i)
    }
  }
  tower([p[0], p[1], left, p[20], p[21]], [3.01, 27.51, -2.77])
  tower([p[4], p[5], p[6], p[7], right], [23.57, 27.08, -3.45])

  // Cut each section on its ridge before triangulation. The crossing falls
  // toward the nave and apse rather than toward the two side streets.
  function section(loop, [peak, fall, mid], across = false) {
    const offset = ([x, z]) => (across ? -z : x) - mid
    const roof = p => peak - fall * Math.abs(offset(p))
    const halves = [[], []]
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length]
      const l = offset(a), r = offset(b), screen = a === p[2]
      halves[l < 0 ? 0 : 1].push(a)
      if (l * r < 0) {
        const h = l / (l - r), cut = a.map((x, j) => x + (b[j] - x) * h)
        for (const half of halves) half.push(cut)
        if (!screen) {
          wall(a, cut, roof(a), peak)
          wall(cut, b, peak, roof(b))
        }
      } else if (!screen) wall(a, b, roof(a), roof(b))
    }
    for (const half of halves) {
      const ids = earcut(half.flat())
      for (let i = 0; i < ids.length; i += 3) {
        face(ids.slice(i, i + 3).map(j => point(half[j], roof(half[j]))), slate, 5)
      }
    }
  }
  section([p[20], left, p[2], p[3], right, p[7], p[8], p[19]], fit.nave)
  const at27 = ([x, z], [r, s]) => [x + (r - x) * (-27 - z) / (s - z), -27]
  const east = at27(p[9], p[10]), west = at27(p[18], p[17])
  section([p[19], p[8], p[9], east, west, p[18]], fit.crossing, true)
  const westRear = [9.1, -39.07], eastRear = [18.6, -39.24]
  const line = x => [x, p[14][1] + (x - p[14][0]) * (p[11][1] - p[14][1]) / (p[11][0] - p[14][0])]
  section([west, east, p[10], p[11], ...p.slice(14, 18)], fit.rear)
  section([p[14], line(9.1), westRear, p[13]], [6.47, 0, 0])
  section([line(9.1), line(18.6), eastRear, westRear], [17.87, 0, 0])
  section([line(18.6), p[11], p[12], eastRear], [9.51, 0, 0])
  cupola(f, fit.dome)
}

function cupola({ face }, [high, fall, x, d]) {
  const rings = [[6.02, 17], [6.02, 22.2], [3.74, 25.47], [3.47, 25.47], [3.47, 30.54], [3.6, 30.66]]
  for (const r of [3.39, 3.1, 2.8, 2.45, 2, 1.5, 1.17]) rings.push([r, high - fall * r * r])
  rings.push([1.17, 37.18], [1.3, 37.4], [0.68, 38.33], [0.39, 40.97])
  const at = (i, [r, y]) => [x + r * Math.cos(i * tau / 24), y, -d + r * Math.sin(i * tau / 24)]
  for (let i = 0; i < 24; i++) {
    for (let j = 1; j < rings.length; j++) {
      const a = rings[j - 1], b = rings[j]
      face([at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], j === 4 ? stone : slate, 5, 0.82 + 0.15 * Math.cos(i * tau / 24))
    }
    face([at(i, rings.at(-1)), at(i + 1, rings.at(-1)), [x, 40.97, -d]], metal, 5)
  }
}

// Match the opening chords exactly. Step the stone back between mouldings
// and line both edges, including the underside seen from the stairs.
function archivolt(f, x, spring, radius, courses, rise = radius, back = 0) {
  archHead(f, { x, spring, radius, rise, segments: 16 }, ({ band }) => {
    let offset = 0, depth = back
    for (const [width, z, color] of courses) {
      band(offset, depth, offset, z, shade)
      band(offset, z, offset + width, z, color)
      offset += width
      depth = z
    }
    band(offset, depth, offset, back, shade)
  })
}

function surround(f, x, bottom, spring, radius, rise, courses) {
  archivolt(f, x, spring, radius, courses, rise)
  let offset = radius
  for (const [w, z, color] of courses) {
    for (const l of [x - offset - w, x + offset]) f.box(l, bottom, 0, l + w, spring, z, color)
    offset += w
  }
}

function rim(f, x, y, r, w, z, color, back = 0) {
  roundel(f, { x, y, segments: 24 }, ({ band }) => {
    band(r, back, r, z, shade)
    band(r, z, r + w, z, color)
    band(r + w, z, r + w, back, shade)
  })
}

// The two towers project in front of the middle wall. Cut openings in each
// wall's own plane and return the jambs to its inset doors or glass.
function screen(f, silhouette) {
  const wall = [...silhouette], cuts = []
  function hole(loop, z, color, kind) {
    cuts.push(wall.length)
    wall.push(...loop)
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i], q = loop[(i + 1) % loop.length]
      f.face([[...p, 0], [...q, 0], [...q, z], [...p, z]], shade, 0, i === 0 ? 1 : 0.72)
      if (i && i < loop.length - 1) f.face([[...loop[0], z], [...p, z], [...q, z]], color, kind)
    }
  }
  return {
    arch(x, y, r, b, z, color, kind = 0, rise = r) {
      const loop = [[x - r, b], [x + r, b]]
      for (let i = 0; i <= 16; i++) loop.push([x + r * Math.cos(i * Math.PI / 16), y + rise * Math.sin(i * Math.PI / 16)])
      hole(loop, z, color, kind)
    },
    round(x, y, r) {
      hole(Array.from({ length: 24 }, (_, i) => [x + r * Math.cos(i * tau / 24), y + r * Math.sin(i * tau / 24)]), -0.25, shade, 0)
      rim(f, x, y, r, 0.21, 0.024, stone)
    },
    finish() {
      const ids = earcut(wall.flat(), cuts)
      for (let i = 0; i < ids.length; i += 3) f.face(ids.slice(i, i + 3).map(j => [...wall[j], 0]), brick, brickFace)
    },
  }
}

function belfry(f) {
  const { length: w, box } = f, x = w / 2
  const wall = screen(f, [[0, -1], [w, -1], [w, 23.32], [0, 23.32]])
  for (const [y, b, r] of [[19.57, 17.36, 0.58], [14.43, 11.84, 0.57]]) {
    const vent = y > 17
    wall.arch(x, y, r, b, -0.35, vent ? lead : blue, vent ? 0 : 9.375)
    archivolt(f, x, y, r, [[0.17, 0.08, stone]])
    for (const a of [x - r - 0.12, x + r]) box(a, b, -0.1, a + 0.12, y, 0.1, stone)
    box(x - r - 0.17, b - 0.1, -0.13, x + r + 0.17, b, 0.15, trim)
    if (vent) {
      for (let i = 0; i < 12; i++) box(x - r, b + 0.14 + i * 0.19, -0.29, x + r, b + 0.21 + i * 0.19, -0.04, 0xaba29c)
    } else {
      box(x - 0.04, b, -0.25, x + 0.04, y + 0.49, -0.17, stone)
      box(x - r, y - 0.2, -0.25, x + r, y - 0.11, -0.17, stone)
    }
  }
  for (const a of [x - 0.35, x + 0.35]) wall.arch(a, 6.63, 0.25, 5.33, -0.3, lead, 9.375, 0.04)
  for (const y of [5.19, 6.73]) box(x - 0.84, y, 0, x + 0.84, y + 0.12, 0.1, stone)
  for (const l of [0, w - 0.8]) box(l, 0, 0, l + 0.8, 19.5, 0.11, red)
  for (const y of [14.35, 19.52]) {
    for (const l of [0, x + 0.78]) box(l, y, 0, l + x - 0.78, y + 0.13, 0.13, stone)
  }
  archivolt(f, x, 19.55, 1.8, [[0.27, 0.07, stone]], 1.46)
  for (const y of [2, 9.62, 16.83, 22.18, 23.05]) {
    box(-0.03, y - 0.1, 0, w + 0.03, y + 0.06, 0.19, shade)
    box(-0.12, y + 0.06, 0, w + 0.12, y + 0.19, 0.29, trim)
  }
  for (let i = 0; i < 15; i++) box(x - 2.6 + i * 0.36, 22.4, 0, x - 2.42 + i * 0.36, 22.93, 0.15, stone)
  wall.finish()
}

function tracery(f, wall, x) {
  const { box } = f
  wall.arch(x, 15.66, 2, 10.31, -0.42, blue, 9.375, 2.15)
  surround(f, x, 10.31, 15.66, 2, 2.15, [[0.08, 0.09, trim], [0.12, 0.05, shade], [0.13, 0.12, stone]])
  // Pointed outer archivolt and alternating joints above the round opening.
  for (const sign of [-1, 1]) {
    const at = (i, outer) => {
      const t = i / 12
      const u = outer ? 2.51 * Math.sin(t * 1.34) : 2.33 * Math.sin(t * Math.PI / 2)
      const v = outer ? 3.27 * (Math.cos(t * 1.34) - 0.23 * t) : 2.48 * Math.cos(t * Math.PI / 2)
      return [x + sign * u, 15.66 + v, 0.08]
    }
    for (let i = 0; i < 12; i++) f.face([at(i, false), at(i + 1, false), at(i + 1, true), at(i, true)], i % 2 ? stone : 0xaf8c74)
  }
  for (const v of [x - 1.19, x, x + 1.19]) {
    archivolt(f, v, 14.68, 0.525, [[0.116, -0.165, stone]], 0.525, -0.42)
    for (let j = 1; j < 8; j++) {
      const y = 10.31 + j * 0.56
      box(v - 0.54, y, -0.37, v + 0.54, y + 0.038, -0.32, lead)
    }
  }
  for (const v of [-1.78, -0.595, 0.595, 1.78]) {
    box(x + v - 0.071, 10.31, -0.42, x + v + 0.071, 14.71, -0.13, stone)
    box(x + v - 0.11, 14.54, -0.18, x + v + 0.11, 14.68, -0.09, trim)
  }
  for (const v of [x - 1.21, x + 1.21]) rim(f, v, 15.59, 0.34, 0.082, -0.15, stone, -0.42)
  rim(f, x, 16.14, 0.831, 0.116, -0.128, trim, -0.42)
  const spoke = i => [x + 0.84 * Math.sin(i * tau / 6), 16.14 + 0.84 * Math.cos(i * tau / 6)]
  for (let i = 0; i < 6; i++) {
    traceryBar(f, spoke(i), spoke(i + 2), 0.066, -0.106, stone, { back: -0.42, shade })
  }
  box(x - 2.31, 10.18, -0.4, x + 2.31, 10.31, 0.18, trim)
}

function doorway(f, wall, x, main) {
  const { box } = f
  const r = main ? 1.41 : 1, spring = main ? 4.78 : 4.94
  wall.arch(x, spring, r, 1.85, -0.43, wood, 0, r + 0.12)
  surround(f, x, 1.85, spring, r, r + 0.12, [[0.1, 0.1, stone], [0.07, 0.05, shade], [main ? 0.34 : 0.14, 0.14, stone]])
  for (const i of [-1, 1]) {
    const a = x + i * (r + 0.14)
    box(a - 0.098, 1.85, 0, a + 0.098, spring, 0.27, trim)
    for (const y of [2.1, spring - 0.13]) box(a - 0.19, y, 0, a + 0.19, y + 0.13, 0.31, stone)
  }
  for (let i = 1; i < 6; i++) {
    const t = i * Math.PI / 6
    traceryBar(f, [x, spring], [x + r * Math.cos(t), spring + (r + 0.12) * Math.sin(t)], 0.035, -0.33, lead)
  }
  box(x - r, spring - 0.12, -0.41, x + r, spring + 0.05, -0.18, wood)
  const count = main ? 4 : 2, width = 2 * r / count
  for (let i = 0; i < count; i++) {
    const u = x - r + i * width
    box(u + 0.02, 1.85, -0.43, u + width - 0.02, spring - 0.12, -0.24, wood)
    box(u + 0.13, 2.76, -0.24, u + width - 0.13, spring - 0.41, -0.21, lead, 9.375)
    box(u + 0.08, 2.09, -0.24, u + width - 0.08, 2.59, -0.19, 0x683f32)
  }
  if (!main) return
  for (const dir of [-1, 1]) {
    const end = x + dir * 2.3
    f.face([[x, 8.68, 0.026], [end, 6.74, 0.026], [x, 6.74, 0.026]], stone)
    // Plumb mitre at the peak; close the underside of each projecting step.
    const rake = [[-0.48, -0.29, 0.16, stone], [-0.29, -0.1, 0.18, shade], [-0.1, 0.1, 0.24, trim]]
    rakeBands(f, [end, 6.74], [x, 8.68], rake)
    f.face([[end, 6.84, 0], [x, 8.78, 0], [x, 8.78, 0.24], [end, 6.84, 0.24]], trim)
    let back = 0
    for (const [low, high, z] of rake) {
      const left = [end, 6.74 + low], right = [x, 8.68 + low]
      f.face([[...left, back], [...right, back], [...right, z], [...left, z]], shade)
      f.face([[...left, 0], [...left, z], [end, 6.74 + high, z], [end, 6.74 + high, 0]], stone)
      back = z
    }
    const u = x + dir * 2.93
    box(u - 0.06, 5.04, 0, u + 0.06, 6.32, 0.67, metal)
    box(u - 0.12, 5.65, 0.61, u + 0.12, 6.05, 0.86, 0xf3cc90, 9.25)
    for (const y of [5.59, 6.05]) box(u - 0.18, y, 0.57, u + 0.18, y + 0.08, 0.9, lead)
  }
}

function facade(f) {
  const { length: w, box, face } = f, x = w / 2
  const ridge = [[w, 17.62], [x + 4.31, 19.97], [x + 4.31, 22.67], [x, 27.18], [x - 4.31, 22.67], [x - 4.31, 19.97], [0, 17.62]]
  const wall = screen(f, [[0, -1], [w, -1], ...ridge])
  for (let i = 1; i < ridge.length; i++) {
    const a = ridge[i - 1], b = ridge[i]
    face([[...a, 0], [...b, 0], [...b, -0.81], [...a, -0.81]], slate, 5)
    if (a[0] === b[0]) continue
    face([[...a, -0.81], [...b, -0.81], [b[0], 15, -0.81], [a[0], 15, -0.81]], returnBrick)
    const reveal = { back: 0, shade: lead }
    traceryBar(f, a, b, 0.38, 0.16, slate, reveal)
    traceryBar(f, [a[0], a[1] - 0.42], [b[0], b[1] - 0.42], 0.26, 0.24, metal, reveal)
    const n = Math.round(Math.abs(a[0] - b[0]) * 2)
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, u = a[0] + t * (b[0] - a[0]), y = a[1] + t * (b[1] - a[1])
      box(u - 0.097, y - 0.97, 0, u + 0.097, y - 0.45, 0.29, slate)
    }
  }
  doorway(f, wall, x, true)
  tracery(f, wall, x)
  wall.round(x - 0.09, 22.39, 1.31)
  box(x - 0.22, 21.18, -0.22, x + 0.04, 23.45, 0.03, gold)
  box(x - 0.87, 22.42, -0.19, x + 0.69, 22.67, 0.054, gold)
  for (const dir of [-1, 1]) {
    const u = x + (dir < 0 ? -6.15 : 6.04)
    doorway(f, wall, u, false)
    wall.arch(u, 14.49, 0.5, 11.97, -0.38, returnBrick)
    archivolt(f, u, 14.49, 0.5, [[0.14, 0.01, stone]])
    wall.round(x + dir * 2.42, 18.84, 0.51)
    const v = x + dir * 4.39
    box(v - 0.46, 0, -0.43, v + 0.46, 23.89, 0.32, red)
    for (const y of [9.49, 9.92, 20.48, 20.88]) box(v - 0.53, y, -0.44, v + 0.53, y + 0.14, 0.45, stone)
    box(v - 0.45, 23.89, -0.42, v + 0.45, 24.53, 0.29, stone)
    box(v - 0.32, 24.53, -0.31, v + 0.32, 26.32, 0.22, shade)
    box(v - 0.47, 26.18, -0.47, v + 0.47, 26.42, 0.4, metal)
    const tip = i => [v + 0.5 * Math.cos(i * tau / 8), 26.42, 0.5 * Math.sin(i * tau / 8)]
    for (let i = 0; i < 8; i++) face([tip(i), tip(i + 1), [v, 28.04, 0]], slate, 5, 0.72 + i / 24)
  }
  box(x - 0.055, 27, -0.12, x + 0.055, 28.67, 0.02, stone)
  box(x - 0.41, 28.09, -0.09, x + 0.41, 28.2, 0.04, stone)
  for (const y of [9.42, 9.91]) box(0, y, 0, w, y + 0.13, 0.21, trim)
  for (const y of [20.48, 20.88]) box(x - 4.21, y, 0, x + 4.21, y + 0.13, 0.19, shade)
  wall.finish()

  box(0, -0.62, -0.41, w, 1.85, 1.42, shade)
  for (let i = 1; i < 11; i++) {
    const y = 1.85 * (1 - i / 11), z = 1.42 + i * 0.35
    box(0, -0.62, z - 0.35, w, y, z, 0x8b8078)
    box(x - 1.61, y - 0.03, z - 0.06, x + 1.61, y + 0.013, z + 0.01, gold)
  }
  for (const u of [x - 5, x, x + 5]) {
    for (let i = 0; i < 5; i++) {
      const y = 1.85 * (1 - i / 4), z = 1.42 + i * 0.875
      box(u - 0.033, y - 0.19, z - 0.03, u + 0.033, y + 0.97, z + 0.03, lead)
    }
    const rail = (v, y) => [[v, y, 1.42], [v, y - 1.85, 4.92]]
    for (const v of [u - 0.036, u + 0.036]) face([...rail(v, 2.78), ...rail(v, 2.86).reverse()], lead)
    face([...rail(u - 0.036, 2.86), ...rail(u + 0.036, 2.86).reverse()], lead)
  }
}

export function draw(batch, { ring, fit }) {
  const frame = (a, b) => rowFrame(batch, ring[a], ring[b], -0.68)
  body(frame(0, 5), ring, fit)
  belfry(frame(0, 1))
  belfry(frame(4, 5))
  facade(frame(2, 3))
}
