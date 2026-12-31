import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { sweptRail, turned } from '../../kit/profiles.js'
import { traceryBar } from '../../kit/rake.js'
import { rectReveal } from '../../kit/sash.js'

const brick = 0xe3c9a3, joint = 0xc7af8f, limestone = 0xe4d6b9, edge = 0xf6e7cc
const reveal = 0x847565, shadow = 0x524942, iron = 0x302e30, lead = 0x5a6266
const roof = 0x696865, glass = 0x293039, oak = 0xb17743, brass = 0xe9bd77
const pi = Math.PI

// Faces and relief in the west elevation. The arch bands return at both radii.
function arc({ face }, x, y, r, R, z, Z, color, sweep = pi, n = 14) {
  const point = (i, a, d) => [x + a * Math.cos(i * sweep / n), y + a * Math.sin(i * sweep / n), d]
  for (let i = 0; i < n; i++) {
    const j = i + 1
    if (r) face([point(i, r, Z), point(i, R, Z), point(j, R, Z), point(j, r, Z)], color)
    else face([[x, y, Z], point(i, R, Z), point(j, R, Z)], color)
    if (z !== Z) {
      for (const a of [r, R]) if (a) face([point(i, a, z), point(j, a, z), point(j, a, Z), point(i, a, Z)], color, 0, a === r ? 0.64 : 0.84)
    }
  }
}

// Two light divisions in the outer arch, not a sunburst across the glass.
function fanlight(f, x, y, r, main) {
  const radius = r * (main ? 0.82 : 0.74)
  archHead(f, { x, spring: y, radius, segments: 14 }, ({ band }) => {
    band(-0.04, 0.04, -0.04, 0.113, oak)
    band(-0.04, 0.113, 0.018, 0.113, brass)
    band(0.018, 0.113, 0.018, 0.04, oak)
  })
  for (const k of [-1, 1]) {
    const point = a => [x + k * a / 2, y + a * Math.sqrt(3) / 2]
    traceryBar(f, point(radius), point(r), 0.052, 0.103, brass, { back: 0.04, shade: oak })
  }
  if (main) {
    for (let j = -3; j <= 3; j++) {
      const u = j * 0.15
      panel(f, x + u - 0.012, y, x + u + 0.012, y + Math.sqrt(radius ** 2 - u ** 2), 0.051, lead)
    }
    for (const h of [0.19, 0.39]) {
      const a = Math.sqrt(radius ** 2 - h ** 2)
      panel(f, x - a, y + h, x + a, y + h + 0.022, 0.06, lead)
    }
  } else {
    arc(f, x, y + 0.178, 0.094, 0.123, 0.056, 0.056, lead, 2 * pi, 12)
  }
}

function portal(f, x, main) {
  const { box } = f, s = main ? 3.53 : 3.24, r = main ? 0.78 : 0.566
  box(x - r, 1.02, 0, x + r, s, 0.035, shadow)
  arc(f, x, s, 0, r, 0, 0.04, glass)
  for (const [a, b, z, color] of [[0, 0.06, 0.145, brass], [0.06, 0.12, 0.12, reveal],
    [0.12, 0.205, 0.235, limestone], [0.205, 0.255, 0.28, edge], [0.255, 0.318, 0.17, limestone]]) {
    arc(f, x, s, r + a, r + b, 0.01, z, color)
    for (const k of [-1, 1]) box(x + k * r - (k < 0 ? b : -a), 1.02, 0.003,
      x + k * r + (k < 0 ? -a : b), s, z, color)
  }
  const leaves = main ? 2 : 1
  for (let i = 0; i < leaves; i++) {
    const l = x - r + 0.025 + 2 * r * i / leaves, u = l + 2 * r / leaves - 0.05
    box(l, 1.075, 0.031, u, s - 0.04, 0.085, oak)
    box(l + 0.095, 1.24, 0.077, u - 0.095, s - 0.17, 0.094, 0x211f21, 9.25)
    box(l + 0.08, 2.12, 0.088, u - 0.08, 2.185, 0.107, iron)
    const grip = i === 0 ? u - 0.062 : l + 0.062
    box(grip - 0.021, 1.98, 0.085, grip + 0.021, 2.27, 0.145, brass)
  }
  box(x - r, s - 0.095, 0.04, x + r, s + 0.04, 0.126, oak)
  fanlight(f, x, s, r, main)
  box(x - 0.105, s + r + 0.11, 0.14, x + 0.105, s + r + 0.39, 0.315, edge)
}

function rose(f, x, y) {
  const ring = (r, R, z, Z, c) => arc(f, x, y, r, R, z, Z, c, 2 * pi, 32)
  ring(0, 0.8, 0.026, 0.026, 0x737773)
  ring(0.77, 0.86, 0, 0.103, iron)
  ring(0.86, 1.07, 0, 0.224, edge)
  ring(1.07, 1.12, 0, 0.162, limestone)
  ring(1.12, 1.15, 0, 0.067, reveal)
  // Each pair of adjacent petals shares one straight bar. Their rounded
  // ends meet it tangentially, halfway between the eight petal centres.
  const half = pi / 8, d = 0.536, radius = d * Math.sin(half)
  for (let i = 0; i < 8; i++) {
    const t = i * pi / 4, angle = t + half
    const end = d * Math.cos(half)
    const spoke = r => [x + r * Math.cos(t), y + r * Math.sin(t)]
    traceryBar(f, spoke(0.14), spoke(end), 0.044, 0.067, iron)
    const point = (j, r) => {
      const a = angle + (j / 8 - 0.5) * (pi + 2 * half)
      return [x + d * Math.cos(angle) + r * Math.cos(a), y + d * Math.sin(angle) + r * Math.sin(a), 0.067]
    }
    for (let j = 0; j < 8; j++) f.face([point(j, radius - 0.022), point(j + 1, radius - 0.022),
      point(j + 1, radius + 0.022), point(j, radius + 0.022)], iron)
  }
  ring(0.105, 0.161, 0.033, 0.078, iron)
}

function globe(f, x) {
  f.box(x - 0.07, 4.1, 0.205, x + 0.07, 4.4, 0.295, iron)
  f.box(x - 0.046, 4.14, 0.29, x + 0.046, 4.23, 0.625, iron)
  f.box(x - 0.09, 4.07, 0.48, x + 0.09, 4.15, 0.66, iron)
  turned(f, x, 0.57, { segments: 10, color: 0xffefcc, profile: [
    [3.64, 0.045], [3.71, 0.162], [3.87, 0.222], [4.02, 0.162], [4.09, 0.054],
  ] })
  f.box(x - 0.048, 3.602, 0.52, x + 0.048, 3.66, 0.62, iron)
}

function pilaster(f, x) {
  const { box, face } = f
  for (const [y, h, w, z, color] of [[1, 1.67, 0.67, 0.31, limestone], [1.67, 1.8, 0.68, 0.355, edge],
    [1.8, 1.89, 0.59, 0.3, reveal], [1.89, 1.965, 0.605, 0.339, limestone],
    [10.01, 10.11, 0.564, 0.275, edge],
    [10.11, 11.27, 0.533, 0.245, reveal], [11.14, 11.27, 0.69, 0.34, limestone],
    [11.27, 11.38, 0.741, 0.412, edge]]) box(x - w, y, 0.004, x + w, h, z, color)
  panel(f, x - 0.526, 1.965, x + 0.526, 10.01, 0.21, brick, brickFace)
  rectReveal(f, x - 0.526, 1.965, x + 0.526, 10.01, { from: 0, to: 0.21, color: joint })
  // Two overlapping registers of folded leaves, below paired volutes.
  for (let row = 0; row < 2; row++) for (let j = -2; j <= 2; j++) {
    const u = x + j * 0.218, y = 10.12 + row * 0.421
    const tip = [u + j * 0.06, y + 0.515, 0.406], root = [u, y, 0.297]
    for (const k of [-1, 1]) face([root, [u + 0.127 * k, y + 0.349, 0.252], tip], k < 0 ? limestone : edge)
  }
  for (const k of [-1, 1]) {
    arc(f, x + k * 0.454, 10.99, 0.085, 0.181, 0.24, 0.458, limestone, 2 * pi, 10)
    arc(f, x + k * 0.454, 10.99, 0, 0.056, 0.25, 0.455, edge, 2 * pi, 8)
  }
}

function pediment(f, c) {
  const { face, box, length: w } = f
  for (const [y, h, z, material] of [[11.38, 11.5, 0.34, limestone], [11.5, 11.61, 0.39, edge],
    [11.61, 11.8, 0.24, limestone], [11.8, 11.86, 0.327, edge], [11.86, 12.69, 0.24, 0xb5ae99],
    [12.69, 12.784, 0.414, shadow], [12.784, 13, 0.493, lead], [13, 13.73, 0.413, 0x434749],
    [13.73, 13.95, 0.69, lead], [13.95, 14.086, 0.748, 0x9d9c94], [14.086, 14.27, 0.8, lead]]) {
    const end = y < 12.7 ? 0.04 : 0.39
    box(-end, y, -0.11, w + end, h, z, material)
  }
  for (let i = 0; i < 100; i++) box(i * w / 100, 12.68, 0.295, i * w / 100 + 0.079, 12.815, 0.478, limestone)
  for (let i = 0; i < 20; i++) box(0.19 + i * 0.844, 13.31, 0.405, 0.338 + i * 0.844, 13.79, 0.71, lead)
  face([[c - 6.02, 14.16, 0.365], [c + 6.02, 14.16, 0.365], [c, 17.26, 0.365]], 0x96948a)
  arc(f, c, 14.63, 0.338, 0.42, 0.36, 0.429, limestone, 2 * pi, 20)
  for (const k of [-1, 1]) {
    const p = (t, y, z) => [c + t * k, 17.39 - 0.514 * t + y, z]
    for (const [lo, hi, z, color] of [[-1.25, -1.13, 0.424, lead], [-1.13, -1.01, 0.48, shadow],
      [-1.01, -0.89, 0.565, lead], [-0.89, -0.3, 0.587, 0x353b41], [-0.3, -0.14, 0.815, lead], [-0.14, 0, 0.897, 0xa9b0ac]]) {
      const t = (3.25 + hi) / 0.514
      face([p(0, lo, z), p(t, lo, z), p(t, hi, z), p(0, hi, z)], color)
      face([p(0, hi, -0.46), p(t, hi, -0.46), p(t, hi, z), p(0, hi, z)], color, 0, 0.85)
      face([p(0, lo, 0.36), p(t, lo, 0.36), p(t, lo, z), p(0, lo, z)], color, 0, 0.62)
    }
    for (let i = 1; i <= 6; i++) {
      const x = c + k * i * 0.864, y = 16.58 - i * 0.444
      box(x - 0.077, y, 0.4, x + 0.077, y + 0.557, 0.77, lead)
    }
  }
  box(c - 0.35, 17.16, -0.28, c + 0.35, 17.56, 0.33, lead)
  box(c - 0.093, 17.56, -0.04, c + 0.093, 18.88, 0.161, brass)
  box(c - 0.468, 18.21, -0.035, c + 0.468, 18.39, 0.173, brass)
}

function steps(f, c) {
  const { box } = f
  for (let i = 0; i <= 6; i++) {
    const h = 1.05 - i * 0.15, z = 0.823 + i * 0.294
    const back = i ? z - 0.294 : 0
    box(c - 6.26, -0.36, back, c + 6.26, h - 0.046, z, 0xbfb19b)
    box(c - 6.279, h - 0.046, back, c + 6.279, h, z + 0.023, edge)
  }
  // Wide outside guards with closely spaced pickets; the two handrails
  // down the middle read as much lighter against the steps.
  for (const offset of [-6.19, -1.71, 1.71, 6.19]) {
    const x = c + offset, outer = Math.abs(offset) > 6
    const path = [[0.32, 1.98], [0.823, 1.98], [2.587, 1.08]]
    const top = sweptRail(f, x, { path, section: [
      [-0.032, 0, iron], [0.032, 0, iron], [0.032, -0.065, iron], [-0.032, -0.065, iron],
    ] })
    const post = (z, w) => {
      const y = z <= 0.823 ? 1.05 : 1.05 - Math.ceil((z - 0.823) / 0.294) * 0.15
      box(x - w, y - 0.025, z - w, x + w, top(z) - 0.016, z + w, iron)
    }
    post(0.35, 0.03)
    post(0.803, 0.03)
    post(2.557, 0.03)
    if (outer) {
      sweptRail(f, x, { path, section: [
        [-0.021, -0.194, iron], [0.021, -0.194, iron], [0.021, -0.231, iron], [-0.021, -0.231, iron],
      ] })
      post(0.573, 0.018)
      for (let i = 1; i < 9; i++) post(0.823 + i * 0.196, 0.018)
    }
  }
}

function nave({ face, box, length: w }, c) {
  // Slight skew of the long walls; register the scanned pitch about the mapped centre.
  const left = z => 0.004 * z
  const row = (z, lift) => [[left(z), 12.65 + lift, z], [c + left(z), 16.65 + lift, z], [w + left(z), 12.65 + lift, z]]
  const rear = row(-27.44, 0), front = row(-2.65, 0), crest = row(0, 0.66)
  for (let i = 0; i < 2; i++) {
    face([rear[i], rear[i+1], front[i+1], front[i]], roof, 5, i ? 0.93 : 1.05)
    face([front[i], front[i+1], crest[i+1], crest[i]], lead, 5)
  }
  for (const i of [0, 2]) {
    face([rear[i], front[i], [front[i][0], -0.65, -2.65], [rear[i][0], -0.65, -27.44]], joint)
    face([front[i], crest[i], [crest[i][0], -0.65, 0], [front[i][0], -0.65, -2.65]], joint)
    const x = front[i][0]
    box(x - 0.12, 12.44, -27.49, x + 0.13, 12.67, -2.61, lead)
  }
  face(rear, joint)
  face(crest, joint)
  box(-0.109, -0.63, -27.44, w - 0.11, 12.65, -27.37, brick)
  face([[0, -0.67, 0], [w, -0.67, 0], [w, 13.32, 0], [0, 13.32, 0]], 0xd6b992, brickFace)
  // Low chancel roof and the offset, nearly level east block.
  function annex(points, h) {
    const tri = earcut(points.flat()), top = points.map(([x,z]) => [x,h,z])
    for (let i = 0; i < tri.length; i += 3) face(tri.slice(i, i+3).map(j => top[j]), roof, 5)
    for (let i = 0; i < top.length; i++) {
      const a = top[i], b = top[(i+1) % top.length]
      face([a,b,[b[0],-0.65,b[2]],[a[0],-0.65,a[2]]],joint)
    }
  }
  annex([[-0.11,-27.42],[16.34,-27.42],[16.31,-35.2],[12.66,-35.25],[2.55,-34.83],[-0.14,-35.2]],6.48)
  box(0.68, 6.46, -32.82, 4.33, 8.64, -28.48, joint)
  const hip = [[4.44, 11.1, -27.41], [12.04, 11.1, -27.41], [10.21, 11.1, -33.08], [6.28, 11.1, -33.08]]
  for (let i = 0; i < 4; i++) {
    const a = hip[i], b = hip[(i + 1) % 4]
    face([a,b,[b[0],6.4,b[2]],[a[0],6.4,a[2]]],brick)
    face([a,b,[8.23,13.47,-28.08]],lead,5)
  }
  annex([[2.55,-34.83],[12.66,-35.25],[12.98,-37.49],[14.77,-37.25],[14.48,-45.05],[-4.27,-44.92],[-3.92,-37.56],[2.48,-37.58]],12.11)
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68), { box, length: w } = f, c = w / 2
  nave(f, c)
  for (const y of [7.317, 7.557]) box(0, y, 0, w, y + 0.081, 0.115, limestone)
  for (const x of [c - 6.1, c + 6.1]) {
    box(x - 0.627, 3.75, 0, x + 0.627, 6.87, 0.045, reveal)
    box(x - 0.48, 3.85, 0.038, x + 0.48, 6.72, 0.073, glass, 9.25)
    box(x - 0.042, 3.85, 0.062, x + 0.042, 6.78, 0.113, iron)
    box(x - 0.725, 3.707, 0, x + 0.725, 3.843, 0.165, limestone)
    box(x - 0.975, -0.44, 0, x + 0.975, 1.65, 0.097, limestone)
  }
  for (const u of [-7.67,-4.62,-1.71,1.71,4.62,7.67]) pilaster(f, c + u)
  for (const u of [-2.97,0,2.97]) portal(f, c + u, u === 0)
  globe(f, c - 1.71)
  rose(f, c, 9.46)
  steps(f, c)
  pediment(f, c)
}
