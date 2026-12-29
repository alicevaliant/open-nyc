import { lettering } from './lettering.js'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68,
  iron = 0x26252c,
  brownstone = 0x94625b,
  belt = 0xc1aca0,
  shadow = 0x69403b,
  unit = TILE / 4096

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// The shader supplies only the running bond (about 76 mm per course).
// Split the brick at the real openings, including the low lights behind the rail.
const bond = wallPlan(6.304, 8.68, 1, 6.304, 3, 1832, 'blank')
function wall(m, a, b, height, holes, light) {
  const f = rowFrame(m, a, b, grade)
  function brick(x, y, base) {
    return m.vertex(
      unit * (a[0] + (b[0] - a[0]) * x / f.length), y + grade,
      unit * (a[1] + (b[1] - a[1]) * x / f.length),
      base ? 0xb76c64 : 0xdc777a, 2 + light, bond.code, x / 2.39,
    )
  }
  const cuts = new Set([-0.65, 0.97, height])
  for (const [, y, , h] of holes) {
    cuts.add(y)
    cuts.add(h)
  }
  const levels = [...cuts].sort((p, q) => p - q)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], h = levels[i]
    const ends = [0, f.length]
    for (const [l, sill, r, head] of holes) if (y >= sill && h <= head) ends.push(l, r)
    ends.sort((p, q) => p - q)
    for (let j = 0; j < ends.length; j += 2) {
      const l = ends[j], r = ends[j + 1], base = h < 1
      m.quad(brick(l, y, base), brick(r, y, base), brick(r, h, base), brick(l, h, base))
    }
  }
  return f
}

function reveal(f, [l, y, r, h], back, front = 0, color = shadow) {
  const rim = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = rim[i], b = rim[(i + 1) % 4]
    f.face([[...a, front], [...b, front], [...b, back], [...a, back]], color, 0, [1.07, 0.74, 0.48, 0.86][i])
  }
}

// A raised centre tablet, flanked by two shorter ones. The lower tier has
// a narrow row of upright bricks between the opening and the tablets.
function lintel(f, x, head, lower) {
  const y = head + (lower ? 0.105 : 0)
  if (lower) {
    for (let i = -5; i <= 5; i++) {
      const a = x + i * 0.086
      panel(f, a - 0.038, head, a + 0.038, y, 0.012, i % 2 ? 0xa14f41 : 0x994437)
    }
  }
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 0.408, h = y + (i ? 0.242 : 0.286), z = i ? 0.068 : 0.086
    f.box(a - 0.203, y, -0.008, a + 0.203, h, z, brownstone)
    panel(f, a - 0.178, y + 0.024, a + 0.178, h - 0.025, z + 0.007, shadow)
    f.box(a - 0.15, y + 0.053, z + 0.003, a + 0.15, h - 0.052, z + 0.028, 0xad7565)
  }
}

function sash(f, hole, lit, dormer = false) {
  const [l, y, r, h] = hole, x = (l + r) / 2, mid = (y + h) / 2
  const front = dormer ? 0.168 : 0
  const z = front - (dormer ? 0.112 : 0.18)
  reveal(f, hole, z - 0.035, front, dormer ? iron : shadow)
  panel(f, l, y, r, h, z - 0.035, 0x19191e)
  for (const a of [l, r - 0.056]) f.box(a, y, z - 0.04, a + 0.056, h, z + 0.071, iron)
  for (const upper of [false, true]) {
    const b = upper ? mid : y, t = upper ? h : mid, d = upper ? z - 0.022 : z
    const glass = lit ? (upper ? 0xb3a181 : 0x8f7d68) : (upper ? 0x7c8991 : 0x535967)
    panel(f, l + 0.05, b, r - 0.05, t, d, glass, lit ? 9.25 : 9.375)
    f.box(x - 0.015, b, d - 0.006, x + 0.015, t, d + 0.032, iron)
  }
  for (const t of [y, mid - 0.027, h - 0.054]) {
    f.box(l + 0.052, t, z - 0.03, r - 0.052, t + 0.054, z + 0.051, iron)
  }
  f.box(l - 0.074, y - 0.123, z - 0.01, r + 0.074, y, front + 0.086, dormer ? iron : brownstone)
  if (!dormer) {
    f.box(l - 0.043, y - 0.149, -0.008, r + 0.043, y - 0.121, 0.061, shadow)
    lintel(f, x, h, h < 4)
  }
}

function basement(f, hole) {
  const [l, y, r, h] = hole
  reveal(f, hole, -0.19)
  panel(f, l, y, r, h, -0.19, 0x24242b, 9.375)
  for (let j = 1; j < 7; j++) {
    const a = l + (r - l) * j / 7
    f.box(a - 0.012, y, -0.07, a + 0.012, h, -0.044, iron)
  }
  for (const a of [l - 0.078, r]) f.box(a, y, -0.012, a + 0.078, h, 0.038, 0xac9588)
}

function foundation(f, left, right) {
  f.box(left, 0.77, -0.01, right, 1.055, 0.088, belt)
  f.box(left, 1.055, -0.014, right, 1.08, 0.101, 0xd7c8b8)
  f.box(left, -0.12, -0.01, right, 0.17, 0.05, 0x968270)
  for (let x = 1.1; x < right; x += 1.26) {
    panel(f, x, 0.78, x + 0.012, 1.055, 0.094, 0xa58f81)
  }
}

// Both dark basement openings are inside this small planted enclosure.
// The return stops short of the broad unobstructed stone pier on the right.
function area({ face, box }) {
  box(0.34, -0.08, 0.06, 4.49, 0.09, 1.035, 0x8e8277)
  box(0.47, 0.05, 0.1, 4.36, 0.113, 0.92, 0x504139)
  for (const y of [0.17, 1.01, 1.125]) {
    box(0.405, y, 0.953, 4.425, y + 0.026, 0.988, iron)
    for (const a of [0.41, 4.39]) box(a, y, 0.03, a + 0.027, y + 0.026, 0.96, iron)
  }
  function picket(x, z, post) {
    const r = post ? 0.024 : 0.011, top = post ? 1.235 : 1.18
    box(x - r, 0.09, z - r, x + r, top, z + r, iron)
    const base = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => [x + i * r * 1.7, top, z + j * r * 1.7])
    for (let j = 0; j < 4; j++) face([base[j], base[(j + 1) % 4], [x, top + 0.058, z]], iron, 0, 0.78 + j * 0.13)
  }
  for (let i = 0; i <= 36; i++) picket(0.423 + 3.98 * i / 36, 0.97, i % 12 === 0)
  for (const x of [0.423, 4.403]) for (let j = 1; j < 9; j++) picket(x, 0.97 - j * 0.109, j === 8)

  // Keep the shrubs off the piers. Low leaves break up the soil line.
  const clumps = [
    [1.42, 0.54, 0.41, 1.52], [1.02, 0.49, 0.29, 1.08], [1.72, 0.52, 0.29, 1.21],
    [3.36, 0.52, 0.39, 1.34], [3.75, 0.57, 0.31, 1.11], [2.98, 0.51, 0.26, 0.95],
    [0.78, 0.63, 0.23, 0.46], [2.03, 0.63, 0.26, 0.39], [2.44, 0.68, 0.21, 0.25],
  ]
  for (const [x, z, radius, top] of clumps) {
    const leaf = (i, r, h) => {
      const a = i * Math.PI / 4 + x
      return [x + r * radius * Math.sin(a), h * top, z + r * radius * Math.cos(a)]
    }
    const p = (j) => leaf(j, 0.94, 0.74 + 0.12 * Math.cos(j * Math.PI / 2 + x))
    for (let i = 0; i < 8; i++) {
      face([leaf(i, 0.49, 0.08), leaf(i + 1, 0.49, 0.08), p(i + 1), p(i)], 0x283b32, 0, 0.73 + i * 0.055)
      face([p(i), p(i + 1), [x, top - 0.08, z]], i % 2 ? 0x39533b : 0x45634a)
      for (const t of [0.47, 0.74, 0.91]) {
        const a = i + t, r = t > 0.8 ? 0.7 : 0.94, h = t + 0.1 * Math.sin(17 * a + x)
        face([leaf(a - 0.35, r, h), leaf(a, r + 0.3, h - 0.052),
          leaf(a + 0.35, r, h), leaf(a, r - 0.55, h - 0.095)], i % 2 ? 0x4d6e45 : 0x335b43)
      }
    }
  }
}

// Mitre successive dark fascia, soffit and drip edges where the street
// elevation meets the two returns. No projection into the rear party wall.
function cornice(f, top, left, right) {
  const profile = [[0,-0.48],[0.09,-0.48],[0.09,-0.425],[0.052,-0.425],[0.052,-0.21],
    [0.323,-0.21],[0.323,-0.125],[0.36,-0.125],[0.36,-0.065],[0.38,-0.065],[0.38,0],[0,0]]
  const span = ([z, y]) => [[-z * left, top + y, z], [f.length + z * right, top + y, z]]
  for (let i = 1; i < profile.length; i++) {
    const [a,b] = span(profile[i - 1]), [c,d] = span(profile[i])
    f.face([a,b,d,c], i % 2 ? 0x454047 : 0x292932, 0, i === 5 ? 0.57 : 1)
  }
  const count = Math.round(f.length / 0.54)
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * f.length / count
    f.box(x - 0.05, top - 0.38, 0.046, x + 0.05, top - 0.22, 0.136, iron)
    f.box(x - 0.067, top - 0.321, 0.105, x + 0.067, top - 0.206, 0.253, 0x38343a)
  }
}

function dormer(f, x) {
  const { box } = f
  const l = x - 0.43, r = x + 0.43
  // Cheeks run into the pitch; the pane and both sashes stand clear of it.
  for (const a of [l - 0.117, r]) {
    box(a, 8.28, -0.47, a + 0.117, 9.72, 0.167, 0x54535a)
    box(a + 0.025, 8.29, 0.161, a + 0.092, 9.71, 0.194, iron)
  }
  box(l - 0.097, 8.235, -0.218, r + 0.097, 8.315, 0.15, iron)
  sash(f, [l, 8.426, r, 9.68], false, true)
  box(l - 0.14, 9.68, -0.478, r + 0.14, 9.76, 0.199, iron)
  box(l - 0.174, 9.76, -0.475, r + 0.174, 9.84, 0.245, 0x45434a)
  box(l - 0.19, 9.84, -0.48, r + 0.19, 9.905, 0.263, 0x716e73)
}

function roof(f, depth, skew, fit) {
  const w = f.length
  const [a, b, c] = fit.deck
  const deck = (x, d) => [x, a + b * x + c * d, -d]
  const low = [[0, fit.eave, 0], [w, fit.eave, 0], [w + skew, fit.eave, -depth], [skew, fit.eave, -depth]]
  const high = [deck(0.49, 0.55), deck(w - 0.49, 0.55), deck(w + skew - 0.49, depth), deck(skew + 0.49, depth)]
  f.face(high, 0x8a8281, 5)
  f.face([low[2], low[3], high[3], high[2]], shadow)
  // Staggered slate runs end at the two hipped corners. The top surface
  // alone gets the roof material; no overhead imagery on the steep sides.
  const mix = (p, q, t) => p.map((v, j) => v + (q[j] - v) * t)
  for (const [i, j, light] of [[0, 1, 1], [1, 2, 0.9], [3, 0, 0.8]]) {
    const section = (t) => [mix(low[i], high[i], t), mix(low[j], high[j], t)]
    for (let k = 0; k < 12; k++) {
      const p = section(k / 12), q = section((k + 0.93) / 12)
      const n = i === 0 ? 14 : 18
      for (let s = 0; s <= n; s++) {
        const l = Math.max(0, (s - (k % 2) * 0.5) / n)
        const r = Math.min(1, (s + 1 - (k % 2) * 0.5) / n)
        if (l === r) continue
        f.face([mix(...p, l), mix(...p, r), mix(...q, r), mix(...q, l)],
          [0x7a7c85, 0x81848b, 0x787a84, 0x82848e, 0x808089][(s * 3 + k) % 5], 0, light)
      }
      f.face([...q, ...section((k + 1) / 12).reverse()], 0x51535a, 0, light)
    }
  }
  for (const x of [1.97, 4.19]) dormer(f, x)

  const [x, dx, y, dy, pitch] = fit.monitor
  const ridge = (d, offset) => [x + dx * d + offset, y + dy * d - pitch * Math.abs(offset), -d]
  const start = 1.17, end = 3.96
  for (const d of [start, end]) f.face([ridge(d, -1.34), ridge(d, 0), ridge(d, 1.34)], 0x5e5a58)
  for (const offset of [-1.34, 1.34]) {
    f.face([ridge(start, offset), ridge(start, 0), ridge(end, 0), ridge(end, offset)],
      offset < 0 ? 0x606872 : 0x85878a)
  }
  // Seat the long edge stack inside the Barrow pitch, rather than
  // hanging a rectangular block off the slates.
  f.box(0.26, 8.63, -4.1, 0.68, 11.28, -2.34, 0x854d40)
  f.box(0.24, 11.28, -4.12, 0.7, 11.36, -2.32, 0x6e4238)
  f.box(0.22, 11.36, -4.14, 0.72, 11.45, -2.3, brownstone)
}

// The houses share one map feature but have separate selection ranges.
// Carry the garden frontage only once, from 41's right pier to 39's left.
function gardenWall(m, a, b) {
  const f = rowFrame(m, a, b, grade)
  const { length: w, box, face } = f
  // The curb strips at the bend stop short of one another below the gate.
  box(-0.47, -0.27, -0.15, 1.07, 0.007, 2.25, 0xc8c3b9)
  box(-0.19, -0.245, 2.03, 1.04, 0.015, 2.27, 0xdad9d3)
  const plaster = 0xb7afa0
  const cap = 0xbfbab0
  const gate = 0x26242b
  const left = 1.31, right = w - 1.33
  box(left, -0.04, -0.28, right, 2.12, -0.02, plaster)
  box(left, 2.12, -0.32, right, 2.19, 0.002, cap)
  // Mismatched patches of limewash; brick showing through in the middle.
  for (const [x, y, width, h, color] of [
    [1.55, 0.1, 1.19, 0.81, 0xcfcac4], [1.72, 1.22, 1.23, 0.68, 0xcac5bf],
    [3.26, 0.04, 1.39, 0.55, 0xa39a8f], [4.98, 1.03, 1.73, 0.23, 0x988273],
    [6.84, 1.47, 0.85, 0.35, 0xa49c8c], [7.15, 0.12, 0.81, 0.36, 0xc1b9ae],
  ]) {
    const patch = [[x,y+0.045], [x+width-0.085,y], [x+width,y+h-0.11], [x+0.052,y+h]]
    face(patch.map(([u,v]) => [u,v,-0.012]), color)
  }
  for (let i = 0; i < 7; i++) {
    const x = 5.06 + i * 0.23
    box(x, 1.09, -0.014, x + 0.215, 1.18, -0.005, 0xa16d5e)
  }
  for (const [start, end, jamb, number] of [
    [0.25, left, 0.13, '41'], [right, w-0.25, w-0.13, '39'],
  ]) {
    box(jamb-0.13, -0.035, -0.31, jamb+0.13, 2.22, 0, 0xad9c8b)
    box(jamb-0.13, 2.22, -0.31, jamb+0.13, 2.27, 0, cap)
    box(start, 0.015, -0.21, end, 2.18, -0.145, gate)
    for (let i = 1; i < 8; i++) {
      const x = start + (end-start) * i / 8
      box(x-0.007, 0.07, -0.15, x+0.007, 2.12, -0.125, 0x3b3940)
    }
    for (const h of [0.07, 2.07]) box(start, h, -0.16, end, h+0.075, -0.11, iron)
    box(jamb-0.09, 1.56, 0, jamb+0.09, 1.71, 0.016, 0x383539)
    lettering(f, number, jamb, 1.593, 0.022, null, 0.082, 0xe3ddcf, 1, 0)
    box(jamb-0.055, 1.13, 0, jamb+0.055, 1.32, 0.02, 0x514e4b)
    box(jamb-0.029, 1.17, 0.02, jamb+0.029, 1.22, 0.034, 0xb39d73)
  }
  // Ivy spills over the coping at the 39 end, not across the gates.
  for (let i = 0; i < 27; i++) {
    const x = right - 0.14 - 0.109 * i
    const y = 2.11 + 0.1 * Math.cos(i * 3)
    const d = 0.04 + 0.015 * (i % 3)
    face([[x-0.14,y,d], [x,y-0.24+0.14*Math.sin(i),d+0.03], [x+0.16,y+0.11,d],
      [x-0.02,y+0.19,d-0.16]], i%2 ? 0x466339 : 0x385234)
  }
}

export function draw(m, { ring: [a, b, c, d], front, fit }) {
  const [lower, upper] = front.centers.map((centers, i) => {
    const [y, h] = front.levels[i]
    return centers.map((x) => [x - front.width / 2, y, x + front.width / 2, h])
  })
  const low = [[0.73, 0.17, 1.76, 0.77], [2.66, 0.17, 3.69, 0.77]]
  const f = wall(m, a, b, fit.eave, [...low, ...lower, ...upper], 1)
  for (const hole of low) basement(f, hole)
  for (const [i, hole] of [...lower, ...upper].entries()) sash(f, hole, i === 1 || i === 5)
  foundation(f, -0.088, f.length)
  for (const x of [0, f.length - 0.49]) f.box(x, 0.13, -0.01, x + 0.49, 0.77, 0.079, 0xb19a8d)
  area(f)

  const slot = [1.13, 0.17, 2.49, 0.65]
  const barrow = [[2, 2.13, 2.98, 3.64], [2.04, 4.96, 3.02, 6.7]]
  const left = wall(m, d, a, fit.eave, [slot, ...barrow], 0.85)
  foundation(left, 0, left.length)
  basement(left, slot)
  left.box(1.05, 0.65, -0.01, 2.57, 0.775, 0.038, 0xac9588)
  left.box(left.length - 0.49, 0.14, -0.01, left.length, 0.77, 0.079, 0xa58c80)
  for (const hole of barrow) sash(left, hole, false)
  left.box(0.14, 0.3, 0.032, 0.235, fit.eave - 0.18, 0.142, 0x615d61)
  for (const y of [0.3, 1.67, 3.91, 6.33]) left.box(0.124, y, 0, 0.251, y + 0.044, 0.157, iron)
  left.box(0.154, 0.19, 0.048, 0.216, 0.34, 0.265, 0x474349)

  // Only the dark head behind the shrub is visible. Give the opening
  // depth but do not invent a stoop, duplicate the gate or bridge the garden.
  const recess = [6.09, 0.04, 7.21, 2.94]
  const right = wall(m, b, c, fit.eave, [recess], 0.94)
  reveal(right, recess, -0.395)
  panel(right, ...recess, -0.395, 0x272327)
  wall(m, c, d, fit.eave, [], 0.7)
  const skew = ((d[0] - a[0]) * (b[0] - a[0]) + (d[1] - a[1]) * (b[1] - a[1])) * unit ** 2 / f.length
  const depth = Math.sqrt(left.length ** 2 - skew ** 2)
  const west = (left.length + skew) / depth, east = (left.length - skew) / depth
  cornice(f, fit.eave, west, east)
  cornice(left, fit.eave, 0, west)
  cornice(right, fit.eave, east, 0)
  roof(f, depth, skew, fit)
  gardenWall(m, b, [-303, -4311])
}
