import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xc57d65, clay = 0xa56253, stone = 0xe8d9c4, edge = 0xffefd6,
  shadow = 0xab8f79, wood = 0x643b25, iron = 0x3c3532, ash = 0x70695e

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// The western return is open to a garden. Its low roof is not a separate
// building, nor does the full-height rear bar continue to the sidewalk.
function shell(f, ring, { main, ledge, setback, bulkhead, rim }) {
  const [[a, b], [c, d]] = ring
  const span = Math.hypot(c - a, d - b), k = TILE / (4096 * span)
  const plan = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * k,
    ((z - b) * (c - a) - (x - a) * (d - b)) * k,
  ])
  const at = ([x, z], y) => [x, y, z]
  function wall(p, q, lo, hi) {
    f.face([at(p, lo), at(q, lo), at(q, hi), at(p, hi)], clay)
  }
  function roof(outline, y) {
    const idx = earcut(outline.flat())
    for (let i = 0; i < idx.length; i += 3)
      f.face(idx.slice(i, i + 3).map(j => at(outline[j], y)), 0x817973, 5)
  }
  for (let i = 1; i < plan.length - 1; i++) wall(plan[i], plan[i + 1], -0.65, main)
  const A = plan[0], H = plan.at(-1), P = [setback, 0], Q = [H[0] + setback, H[1]]
  wall(H, Q, ledge, main)
  roof([A, H, Q, P], ledge)
  roof([P, ...plan.slice(1), Q], main)
  const [l, r, near, far, high] = bulkhead
  f.box(l, main - 0.06, -far, r, high, -near, 0x97897b, 5)
  f.box(setback + 0.3, main - 0.02, -16, 2.98, rim, -0.08, 0xaea092, 5)
  f.box(3, main - 0.02, -1.08, 9.25, rim, -0.04, 0xaea092, 5)
}

function arc(x, w, y, h, b, type = 'light') {
  const curve = (i, offset = 0) => [x + (w + offset) * Math.cos(i * Math.PI / 16),
    y + (h + offset) * Math.sin(i * Math.PI / 16)]
  const arch = Array.from({ length: 17 }, (_, i) => curve(i))
  return { x, w, y, h, b, curve, arch, type, loop: [[x - w, b], [x + w, b], ...arch] }
}

function glazing(f, { x, w, b, y, arch, curve, type }) {
  const { box, face } = f, l = x - w, r = x + w
  const door = type === 'door', back = door ? -0.42 : -0.23
  const glass = type === 'lower' ? 0x464044 : 0x625e58
  panel(f, l, b, r, y, back, door ? wood : glass, door ? 0 : 9.375)
  for (let i = 0; i < 16; i++) {
    face([[x, y, back], [...arch[i], back], [...arch[i + 1], back]], glass, 9.375)
    const outer = door ? 0.59 : 0.18
    const z = door ? (i === 7 || i === 8 ? 0.183 : 0.137) : 0.086
    const tint = door && i % 2 ? stone : edge
    face([[...arch[i], z], [...arch[i + 1], z], [...curve(i + 1, outer), z], [...curve(i, outer), z]], tint)
    face([[...arch[i], back], [...arch[i + 1], back], [...arch[i + 1], z], [...arch[i], z]], shadow)
    face([[...curve(i, outer), 0], [...curve(i + 1, outer), 0], [...curve(i + 1, outer), z], [...curve(i, outer), z]], stone)
    if (!door && i % 4 !== 0) continue
    const [u, v] = arch[i]
    face([[x - 0.015, y, back + 0.05], [x + 0.015, y, back + 0.05],
      [u + 0.014, v + 0.015, back + 0.05], [u - 0.014, v + 0.015, back + 0.05]], ash)
  }
  for (const u of [l, r]) {
    face([[u, b, back], [u, y, back], [u, y, 0], [u, b, 0]], shadow)
    const p = u === l ? l - 0.16 : r
    box(p, b, -0.01, p + 0.16, y, 0.086, stone)
  }
  box(l, b - 0.07, back, r, b, 0.107, stone)
  box(l, y - 0.07, back, r, y, back + 0.09, door ? wood : ash)
  if (door) {
    for (const u of [l, x]) {
      for (const [lo, hi] of [[0.32, 1.2], [1.37, 3.19], [3.34, 3.7]]) {
        box(u + 0.07, lo, back, u + w - 0.07, hi, back + 0.045, 0x925330)
        panel(f, u + 0.13, lo + 0.06, u + w - 0.13, hi - 0.06, back + 0.051, wood)
      }
      box(u + w - 0.15, 1.24, back, u + w - 0.11, 1.54, back + 0.126, 0xcf9952)
    }
  } else {
    for (const u of [l, x - 0.038, r - 0.076]) box(u, b, back, u + 0.076, y, back + 0.06, ash)
    for (const v of [b + (y - b) * 0.33, b + (y - b) * 0.66])
      box(l, v, back, r, v + 0.032, back + 0.041, ash)
    box(x - 0.087, arch[8][1] - 0.015, 0, x + 0.087, arch[8][1] + 0.26, 0.14, stone)
  }
}

function skin(f, l, b, r, t, openings) {
  const wall = [[l, b], [r, b], [r, t], [l, t]], holes = []
  for (const o of openings) {
    holes.push(wall.length)
    wall.push(...o.loop)
  }
  const idx = earcut(wall.flat(), holes)
  for (let i = 0; i < idx.length; i += 3)
    f.face(idx.slice(i, i + 3).map(j => [...wall[j], 0]), brick)
}

function rail(f, { x, w, b }) {
  const { box, face } = f
  const l = x - w, r = x + w
  panel(f, l, 6.82, r, b - 0.06, 0.012, 0x625043)
  box(l - 0.18, b - 0.118, -0.01, r + 0.18, b - 0.04, 0.224, stone)
  for (let j = 0; j < 4; j++) {
    const c = l + w * (j + 0.5) / 2
    const ring = (i, y, radius) => [c + radius * Math.cos(i * Math.PI / 3), y, 0.124 + radius * Math.sin(i * Math.PI / 3)]
    const levels = [[6.81, 0.09], [6.96, 0.052], [7.13, 0.105], [b - 0.21, 0.052], [b - 0.09, 0.082]]
    for (let i = 0; i < 6; i++) for (let p = 1; p < levels.length; p++) {
      const lo = levels[p - 1], hi = levels[p]
      face([ring(i, ...lo), ring(i + 1, ...lo), ring(i + 1, ...hi), ring(i, ...hi)], stone, 0, 0.87 + 0.14 * Math.sin(i))
    }
  }
}

function arcade(f, garden, ledge) {
  const { box, length: w } = f
  const row = garden ? [[2.32, 0.8, 9.69], [5.43, 0.8, 9.69], [8.37, 0.8, 9.86], [11.52, 0.8, 9.86], [14.54, 0.85, 9.7]]
    : [[1.36, 0.56, 9.78], [4.28, 0.64, 9.71], [7.38, 0.64, 9.71]]
  const lights = row.map(([x, radius, spring]) => arc(x, radius, spring, garden ? 0.62 : 0.56, garden ? 7.49 : 7.63))
  const lower = garden ? [11.07, 14.45].map(x => arc(x, 0.83, 4.08, 0.84, 0.6, 'lower'))
    : [arc(1.5, 0.76, 3.92, 1.02, 0.1, 'door')]
  // The dark street bays behind the branches have visible jambs and a
  // projecting sill. The heads are masked: use a plain return above.
  const sills = []
  if (!garden) for (const [l, r] of [[3.94, 5.08], [7.36, 8.33]]) {
    const b = 2.09, t = 4.62
    sills.push({ loop: [[l, b], [r, b], [r, t], [l, t]] })
    panel(f, l, b, r, t, -0.25, 0x423e3e, 9.375)
    for (const u of [l - 0.16, r]) box(u, b, -0.26, u + 0.16, t, 0.065, stone)
    box(l, t, -0.26, r, t + 0.08, 0.043, shadow)
    box(l - 0.25, b - 0.18, -0.26, r + 0.25, b, 0.214, stone)
  }
  const all = [...lower, ...lights]
  skin(f, 0, -0.65, w, ledge, [...all, ...sills])
  for (const opening of all) glazing(f, opening)
  let left = 0
  for (const o of lights) {
    rail(f, o)
    box(left, 6.8, -0.01, o.x - o.w, o.b - 0.08, 0.101, stone)
    left = o.x + o.w
    if (!garden && o.x > 2) {
      for (const u of [o.x - 1, o.x + 0.83]) box(u, 7.5, -0.015, u + 0.17, 11.14, 0.061, stone)
      for (const y of [11.08, 11.23]) box(o.x - 1.08, y, 0, o.x + 1.08, y + 0.14, 0.124, edge)
    }
  }
  box(left, 6.8, -0.01, w, 7.41, 0.101, stone)
  for (const [y, h, d] of [[6, 0.1, 0.19], [6.1, 0.49, 0.129], [6.59, 0.23, 0.27]])
    box(0, y, -0.015, w, y + h, d, stone)
  const piers = garden ? [0.34, 3.84, 6.91, 9.91, 13, w - 0.24] : [0.23, 2.53, w - 0.29]
  for (const x of piers) {
    box(x - 0.185, 7.41, -0.02, x + 0.185, 11.38, 0.112, stone)
    for (let i = 0; i < 13; i++) {
      const y = 0.46 * i
      box(x - 0.223, y, -0.018, x + 0.223, y + 0.438, 0.096, stone)
    }
  }
  const end = garden ? w : 2.73
  for (const [y, t, d] of [[11.32, 11.48, 0.146], [11.48, 11.75, 0.177], [11.75, ledge, 0.32]])
    box(0, y, -0.018, end, t, d, stone)
  if (garden) return
  for (const x of [0.44, 2.55]) {
    box(x - 0.04, 2.25, 0.05, x + 0.04, 2.89, 0.176, iron)
    box(x - 0.102, 2.48, 0.16, x + 0.102, 2.85, 0.315, 0xe0c49a)
    for (const y of [2.46, 2.83]) box(x - 0.13, y, 0.142, x + 0.13, y + 0.054, 0.344, iron)
    for (const u of [x - 0.108, x + 0.087]) box(u, 2.46, 0.285, u + 0.021, 2.85, 0.321, iron)
  }
}

function upper(f, garden, { main, ledge, setback }) {
  const { face, box, length: w } = f, start = garden ? 0 : setback
  const slots = (garden ? [11.24, 13.85] : [4.28, 7.38]).map(x => {
    const b = garden ? 12.04 : 12.19, t = garden ? 13.79 : 13.09
    const l = x - 0.62, r = x + 0.62
    panel(f, l, b, r, t, -0.15, 0x5c5554, 9.375)
    for (const u of [l - 0.16, r]) box(u, b, -0.16, u + 0.16, t, 0.074, stone)
    for (const y of [b - 0.15, t]) box(l - 0.16, y, -0.16, r + 0.16, y + 0.15, 0.094, stone)
    box(x - 0.03, b, -0.15, x + 0.03, t, -0.088, ash)
    return { loop: [[l, b], [r, b], [r, t], [l, t]] }
  })
  if (garden) {
    for (const x of [8.12, 10.05, 11.93, 13.76]) {
      const loop = []
      const p = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 8), 15.09 + radius * 0.89 * Math.sin(i * Math.PI / 8), z]
      for (let i = 0; i < 16; i++) {
        loop.push(p(i, 0.36, 0).slice(0, 2))
        face([[x, 15.09, -0.16], p(i, 0.36, -0.16), p(i + 1, 0.36, -0.16)], 0x413e3e, 9.375)
        face([p(i, 0.36, -0.16), p(i + 1, 0.36, -0.16), p(i + 1, 0.36, 0.09), p(i, 0.36, 0.09)], shadow)
        face([p(i, 0.36, 0.09), p(i + 1, 0.36, 0.09), p(i + 1, 0.49, 0.09), p(i, 0.49, 0.09)], stone)
      }
      slots.push({ loop })
    }
    for (let x = 0.26; x < w - 0.2; x += 0.48) box(x, 15.99, -0.03, x + 0.16, 16.29, 0.32, shadow)
  }
  skin(f, start, ledge, w, 16.52, slots)
  panel(f, start, 16.52, w, main, 0, 0xb7947e)
  for (const [y, h, d] of [[14.18, 0.138, 0.11], [15.92, 0.12, 0.15], [16.29, 0.23, 0.36]])
    box(start, y, -0.01, w, y + h, d, stone)
}

export function draw(m, { ring, fit }) {
  const front = rowFrame(m, ring[0], ring[1], -0.68)
  const side = rowFrame(m, ring.at(-1), ring[0], -0.68)
  const shift = point => point.map((p, i) => p + (ring[1][i] - ring[0][i]) * fit.setback / front.length)
  const inset = rowFrame(m, shift(ring.at(-1)), shift(ring[0]), -0.68)
  shell(front, ring, fit)
  arcade(front, false, fit.ledge)
  arcade(side, true, fit.ledge)
  upper(front, false, fit)
  upper(inset, true, fit)
}
