import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Vanderzee-Harper House. x runs south along Westervelt, z projects west.
// Independent frames keep the three lights of the bow and those of the
// octagonal turret normal to their own walls. Heights are above sidewalk.
const cedar = 0xa47c6c,
  lap = 0x906c5f,
  clap = 0xd9dace,
  cream = 0xe7e3ce,
  ivory = 0xf5f0df,
  sage = 0xb9be9e,
  bronze = 0x55423b,
  shadow = 0x433939,
  cornice = 0x45443b,
  roof = 0xb08d72

function panel({ face }, l, y, r, h, z, color, kind = 0, light = 1) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind, light)
}

// Each strip ends at the opening, including the little offset shoulders
// in the alternating courses. The glass isn't applied to an opaque wall.
function siding(f, low, high, lights, material, light = 1) {
  const rows = Math.round((high - low) / (material === clap ? 0.116 : 0.148))
  const step = (high - low) / rows
  const breaks = new Set(lights.flatMap(([, b, , t]) => [b, t]))
  for (let i = 0; i <= rows; i++) breaks.add(low + i * step)
  const levels = [...breaks].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], h = levels[i]
    if (h - y < 1e-6) continue
    const j = Math.floor(((y + h) * 0.5 - low) / step)
    const joint = Math.abs(low + j * step - y) < 1e-6
    const cuts = [0, f.length]
    for (const [l, b, r, t] of lights) if (b < h - 1e-6 && t > y + 1e-6) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    for (let k = 1; k < cuts.length; k += 2) {
      const l = cuts[k - 1], r = cuts[k]
      panel(f, l, y, r, h, 0, material, 0, light * (j % 3 === 0 ? 0.968 : 1))
      if (!joint || j === 0 || material === sage) continue
      const color = material === clap ? 0xc5c6b9 : lap
      panel(f, l, y, r, Math.min(h, y + 0.014), 0.008, color)
      if (material === clap) continue
      for (let a = 0.12 + (j % 2) * 0.136; a < r - 0.02; a += 0.272) {
        if (a < l + 0.02) continue
        f.face([[a - 0.025, y + 0.012, 0.009], [a, y + 0.045, 0.009],
          [a + 0.025, y + 0.012, 0.009]], color)
      }
    }
  }
  for (const light of lights) sash(f, ...light)
}

function sash(f, l, y, r, h, type) {
  const { box, face } = f
  const tall = type === 'parlor', dark = tall || type === 'shutters' || type === 'shade'
  const fan = type === 'transom', shade = type === 'shade'
  const wood = dark ? bronze : type === 'bow' ? sage : ivory
  const z = shade ? -0.36 : dark ? -0.142 : -0.104
  const ring = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4]
    face([[...a, z], [...b, z], [...b, 0.043], [...a, 0.043]], wood, 0, i === 0 ? 0.84 : 0.55)
  }
  for (const a of [l - 0.056, r]) box(a, y, -0.015, a + 0.056, h, 0.052, wood)
  box(l - 0.074, h, -0.012, r + 0.074, h + 0.058, 0.071, wood)
  box(l - 0.076, y - 0.056, -0.014, r + 0.076, y, 0.099, wood)
  if (shade) {
    // Only the shadow and upper rectangle are legible behind the posts.
    panel(f, l, y, r, h, z, 0x302827)
    panel(f, l + 0.11, h - 0.85, r - 0.11, h - 0.16, z + 0.02, 0x394442)
    return
  }
  const lit = type === 'dormer' || type === 'bow' || fan
  panel(f, l, y, r, h, z, lit ? 0x96a8ad : 0x66787e, lit ? 9.25 : 9.375)
  const trim = dark ? 0x442e27 : cream
  for (const a of [l, r - 0.03]) panel(f, a, y, a + 0.03, h, z + 0.027, trim)
  if (fan) {
    for (const x of [l + 0.57, r - 0.57]) box(x - 0.035, y, z, x + 0.035, h, 0.042, cream)
    return
  }
  const mid = y + (h - y) * (type === 'shutters' ? 0.31 : 0.5)
  box(l, mid - 0.026, z - 0.006, r, mid + 0.026, z + 0.048, trim)
  if (type !== 'turret') {
    const n = type === 'bow' ? 3 : 5
    const rail = type === 'bow' ? (mid + h) / 2 : h - 0.14
    for (let i = 1; i < n; i++) {
      const a = l + ((r - l) * i) / n
      panel(f, a - 0.009, type === 'bow' ? mid : rail, a + 0.009, h, z + 0.014, trim)
    }
    panel(f, l, rail - 0.01, r, rail + 0.01, z + 0.02, trim)
    if (type === 'dormer' || tall) {
      for (const a of [l + 0.1, r - 0.1]) panel(f, a - 0.009, mid, a + 0.009, rail, z + 0.012, trim)
    }
  }
  if (type !== 'shutters') return
  for (const a of [l - 0.54, r + 0.099]) {
    box(a, y - 0.14, -0.01, a + 0.44, h + 0.105, 0.08, sage)
    for (const b of [y - 0.054, y + 0.68]) {
      panel(f, a + 0.044, b, a + 0.396, b + 0.57, 0.087, 0x858970)
      for (let i = 0; i < 13; i++) {
        const t = b + 0.043 * i
        panel(f, a + 0.046, t, a + 0.394, t + 0.016, 0.096, 0x9fa389)
      }
    }
  }
}

const radial = (angle, r, y) => [2.54 + r * Math.sin(angle), y, 0.08 + r * Math.cos(angle)]

// Continuous curved shingle skirts above and below a short three-flat
// window band. The upstairs octagon, including its eaves, is separate.
function bow({ face }, frame) {
  const r = 1.365, step = Math.PI / 18
  for (let i = -9; i < 9; i++) {
    const a = step * i, b = a + step
    const band = (l, y, t, h, color) =>
      face([radial(a, l, y), radial(b, l, y), radial(b, t, h), radial(a, t, h)], color)
    for (const [lo, hi, n] of [[3.44, 4.43, 7], [5.93, 7.19, 9]]) {
      for (let j = 0; j < n; j++) {
        const y = lo + ((hi - lo) * j) / n, h = lo + ((hi - lo) * (j + 1)) / n
        band(r + 0.021, y, r, h - 0.013, j % 3 ? cedar : 0xab8270)
        band(r, h - 0.013, r + 0.021, h, lap)
      }
    }
    band(r, 4.428, r + 0.032, 4.469, lap)
    band(r + 0.032, 5.89, r, 5.933, cedar)
    if (i < -5 || i >= 7) band(r, 4.43, r, 5.93, cedar)
    for (const y of [4.45, 5.91, 7.19]) {
      face([radial(a, r + 0.025, y), radial(b, r + 0.025, y), [2.54, y, 0.08]], lap)
    }
  }
  for (let i = -1; i <= 1; i++) {
    const a = (i * 4 + 1) * step
    const f = frame(radial(a - 2 * step, r, 0), radial(a + 2 * step, r, 0))
    const mid = f.length / 2, w = i === 0 ? 0.315 : 0.259
    siding(f, 4.43, 5.93, [[mid - w, 4.54, mid + w, 5.795, 'bow']], sage)
  }
}

function turret({ face }, frame) {
  const step = Math.PI / 4
  const profile = [
    [1.31, 7.135, cornice], [1.58, 7.185, cornice], [1.63, 7.26, cream],
    [1.63, 7.316, cornice], [1.43, 7.52, cedar], [1.43, 7.61, shadow],
    [1.382, 7.65, cream], [1.382, 9.29, null], [1.48, 9.35, cornice],
    [1.59, 9.39, cream], [1.59, 9.47, cornice], [1.42, 9.64, roof],
    [1.24, 9.93, roof], [1.07, 10.43, roof], [0.81, 10.95, roof],
    [0.54, 11.27, roof], [0.18, 11.58, roof],
  ]
  for (let i = -3; i <= 4; i++) {
    const a = (i - 0.5) * step + (8 * Math.PI) / 180, b = a + step
    const f = frame(radial(a, 1.382, 0), radial(b, 1.382, 0))
    if (Math.abs(i) < 2) siding(f, 7.65, 9.29, [[0.207, 7.747, 0.85, 8.804, 'turret']], 0xb9917f)
    else panel(f, 0, 7.65, f.length, 9.29, 0, cedar)
    for (let j = 1; j < profile.length; j++) {
      const [r, h, color] = profile[j], [l, y] = profile[j - 1]
      if (!color) continue
      const top = color === roof
      const light = 0.96 + 0.10 * Math.cos(a)
      face([radial(a, l, y), radial(b, l, y), radial(b, r, h), radial(a, r, h)], color,
        top ? 5 : 0, light)
      if (!top) continue
      const steps = Math.max(1, Math.round(Math.hypot(h - y, r - l) / 0.137))
      for (let k = 1; k <= steps; k++) {
        const edge = (angle, t) => radial(angle, l + t * (r - l) + 0.008, y + t * (h - y) + 0.009)
        const t = k / steps
        face([edge(a, t), edge(b, t), edge(b, t - 0.09 / steps), edge(a, t - 0.09 / steps)], 0x907059)
      }
      // Rolled seams run up the bend, not straight from eave to apex.
      face([radial(a, l + 0.01, y + 0.01), radial(a + 0.017 / l, l + 0.01, y + 0.01),
        radial(a + 0.017 / r, r + 0.01, h + 0.01), radial(a, r + 0.01, h + 0.01)], lap)
    }
    face([radial(a, 0.18, 11.58), radial(b, 0.18, 11.58), radial(0, 0, 11.6)], roof, 5)
  }
}

// Boxed, two-color rakes and clipped shingle courses on both little peaks.
function peak({ face }, x, span, y, h, z, back, trim, color) {
  const at = (s, t, depth) => [x + s * span, h - (h - y) * Math.abs(s) - t, depth]
  const rows = Math.ceil((h - y) / 0.135)
  const a = (i) => i / rows
  for (let i = 1; i <= rows; i++) {
    const l = a(i - 1), r = a(i)
    const band = [at(-l, 0, z), at(-r, 0, z), at(r, 0, z)]
    if (i > 1) band.push(at(l, 0, z))
    face(band, i % 2 ? cedar : 0xaf8573)
    face([at(-r, 0, z + 0.008), at(r, 0, z + 0.008), at(r, -0.018, z + 0.008),
      at(-r, -0.018, z + 0.008)], lap)
  }
  for (const s of [-1, 1]) {
    const front = z + 0.108
    face([at(0, 0, front), at(s, 0, front), at(s, 0, back), at(0, 0, back)], color, 5,
      s > 0 ? 0.93 : 1.06)
    let t = 0
    for (const [u, tint] of [[0.28, shadow], [0.57, cream], [1, cornice]]) {
      face([at(0, t, front), at(s, t, front), at(s, trim * u, front), at(0, trim * u, front)], tint)
      t = trim * u
    }
    face([at(s, t, front), at(0, t, front), at(0, t, z), at(s, t, z)], shadow)
  }
}

function dormer(f, frame) {
  const { face, box } = f
  const front = frame([5.75, 0, 0.23], [7.15, 0, 0.23])
  siding(front, 7.43, 9.115, [[0.236, 7.91, 1.164, 8.88, 'dormer']], 0xbf9b8a)
  // Paired gold discs visible behind the small dormer sash.
  for (const x of [0.634, 0.845]) {
    const petal = (i, r) => [x + r * Math.cos(i * Math.PI / 6), 8.522 + r * Math.sin(i * Math.PI / 6), -0.075]
    for (let i = 0; i < 12; i++) {
      front.face([petal(i, 0.099), petal(i + 1, 0.099), petal(i + 1, 0.05), petal(i, 0.05)], 0xe8bf4c)
      front.face([petal(i, 0.05), petal(i + 1, 0.05), petal(i, 0)], bronze)
    }
  }
  box(5.69, 7.768, 0.21, 7.21, 7.842, 0.324, cornice)
  for (const x of [5.75, 7.15]) {
    const outer = x === 5.75 ? x - 0.008 : x + 0.008
    for (let i = 1; i <= 10; i++) {
      const y = 7.43 + 0.15 * i
      face([[outer, y, 0.23], [outer, y, -2.17], [outer, y + 0.017, -2.17],
        [outer, y + 0.017, 0.23]], lap)
    }
    face([[x, 7.43, 0.23], [x, 7.43, -2.17], [x, 9.115, -2.17], [x, 9.115, 0.23]], cedar, 0, 0.78)
  }
  peak(f, 6.45, 0.81, 9.08, 9.68, 0.23, -2.84, 0.125, roof)
  box(5.64, 8.994, 0.22, 7.26, 9.087, 0.34, cornice)
}

// The gable is offset left of the turret. The pale hip behind it reaches
// around the projecting bow to meet the shingled second story.
function porch(f) {
  const { face, box } = f
  const timber = 0xa35842, taupe = 0xb9ad9c
  box(0.11, -0.44, 0.19, 5.83, 0.298, 2.04, 0x82766a)
  box(0.09, 0.298, 0.18, 5.84, 0.356, 2.06, taupe)
  for (const x of [0.285, 2.52, 3.935, 5.685]) {
    box(x - 0.079, 0.35, 1.85, x + 0.079, 2.82, 2.007, timber)
    for (const [y, h, r, tint] of [
      [0.36, 0.49, 0.139, sage], [0.49, 0.88, 0.105, cream], [0.88, 0.96, 0.122, sage],
      [1.79, 1.93, 0.09, sage], [1.93, 1.985, 0.102, cream], [2.705, 2.82, 0.108, bronze],
    ]) box(x - r, y, 1.928 - r, x + r, h, 1.928 + r, tint)
  }
  box(0.015, 2.79, 0.16, 5.91, 2.941, 2.108, cornice)
  box(-0.015, 2.941, 0.15, 5.94, 3.002, 2.147, sage)
  box(-0.04, 3.002, 0.15, 5.96, 3.107, 2.158, cornice)
  const ridge = [4.64, 4.34, 0.19], right = [5.96, 3.107, 2.158]
  face([[-0.04, 3.107, 2.158], right, ridge, [-0.04, 4.34, 0.19]], taupe, 5)
  face([right, ridge, [5.96, 3.107, 0.19]], taupe, 5, 0.9)
  face([[-0.04, 3.107, 2.158], [-0.04, 4.34, 0.19], [-0.04, 3.107, 0.19]], cedar)
  for (let i = 1; i < 13; i++) {
    const point = (t, offset) => [-0.04 + (6 - 1.32 * t) * offset, 3.118 + 1.233 * t, 2.158 - 1.968 * t]
    const t = i / 13
    face([point(t, 0), point(t, 1), point(t + 0.009, 1), point(t + 0.009, 0)], 0x8d8072)
  }
  // Curved shoulder where the shingled bow sheds onto the porch hip.
  const rake = [[3.68, 5.26], [3.875, 5.07], [4.13, 4.73], [4.52, 4.365], [5.1, 3.875]]
  for (let i = 1; i < rake.length; i++) {
    const [x, y] = rake[i - 1], [u, t] = rake[i]
    const a = [x, y, 0.247], b = [u, t, 0.247]
    const lip = (p) => [p[0] - 0.07, p[1] - 0.012, 0.29]
    face([a, b, lip(b), lip(a)], cream)
    face([lip(a), lip(b), [u - 0.48, t - 0.94, 0.976], [x - 0.48, y - 0.94, 0.976]], taupe, 5)
  }
  peak(f, 2.24, 2.07, 3.08, 4.53, 2.164, 0.18, 0.235, 0x857a6c)
}

// The June view has high leaves to the left of the gate, lower mounds
// below the sash and a little hanging bowl. Leave the shaded walk open.
function garden({ face }) {
  function leaves(x, z, base, height, radius, seed) {
    for (let j = 0; j < 9; j++) {
      const a = seed + j * 2 * Math.PI / 9
      const y = base + height * (0.69 + 0.14 * Math.sin(4 * a + seed))
      const point = (angle, r, h) => [x + radius * r * Math.cos(angle), h, z + radius * r * Math.sin(angle)]
      const l = point(a - 0.48, 0.69, y), r = point(a + 0.48, 0.69, y)
      const tip = point(a, 1, y - 0.12 * height)
      face([[x, base + height, z], l, tip, r], j % 2 ? 0x879846 : 0x697e38)
      face([l, tip, [x, base, z]], 0x4a662f)
      face([tip, r, [x, base, z]], 0x405b32)
    }
  }
  for (const [l, r] of [[0.14, 2.84], [4.92, 8.75]]) {
    face([[l, 0, 2.14], [r, 0, 2.14], [r, 0, 4.22], [l, 0, 4.22]], 0x506036, -1)
  }
  for (const [x, z, h, r] of [
    [0.93, 2.82, 1.34, 0.72], [1.85, 2.74, 1.28, 0.67], [2.43, 3.22, 1.06, 0.49],
    [0.62, 3.68, 0.85, 0.49], [1.39, 3.55, 1.18, 0.59], [2.04, 3.82, 0.67, 0.41],
    [5.49, 3.39, 1.14, 0.53], [5.99, 3.79, 0.62, 0.39], [6.41, 2.93, 0.78, 0.73],
    [7.19, 3.44, 0.56, 0.65], [8.06, 3.32, 0.91, 0.67],
  ]) leaves(x, z, 0, h, r, x * 7)
  const edge = (j, radius, y) => {
    const a = j * Math.PI / 8
    return [3.88 + radius * Math.cos(a), y, 4.3 + radius * 0.65 * Math.sin(a)]
  }
  for (let j = 0; j < 8; j++) {
    face([edge(j, 0.24, 1.07), edge(j + 1, 0.24, 1.07), edge(j + 1, 0.15, 0.89), edge(j, 0.15, 0.89)], 0x9c693a)
  }
  leaves(3.88, 4.34, 1.04, 0.14, 0.125, 2)
}

function gate({ box, face }) {
  const brick = 0xa45e47, iron = 0x39373a
  for (const x of [2.97, 4.805]) {
    box(x - 0.198, -0.35, 4.04, x + 0.198, 1.161, 4.44, brick)
    for (let i = 1; i < 14; i++) {
      const y = i * 0.081
      face([[x - 0.198, y, 4.446], [x + 0.198, y, 4.446],
        [x + 0.198, y + 0.014, 4.446], [x - 0.198, y + 0.014, 4.446]], 0xca9980)
    }
    box(x - 0.23, 1.161, 4.015, x + 0.23, 1.24, 4.47, cream)
  }
  for (const [l, r, n, h] of [[0.12, 2.78, 17, 0.83], [3.16, 4.63, 10, 1.18], [4.99, 8.78, 23, 0.83]]) {
    for (const y of [0.108, h - 0.09]) box(l, y, 4.253, r, y + 0.034, 4.289, iron)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = l + t * (r - l)
      const y = h > 1 ? h + 0.192 * Math.sin(t * Math.PI) : h
      box(x - 0.013, 0.017, 4.233, x + 0.013, y, 4.264, iron)
    }
  }
  for (const x of [0.134, 8.766]) box(x - 0.027, -0.133, 4.219, x + 0.027, 0.88, 4.278, iron)
  for (const x of [3.7, 3.88, 4.06]) {
    const eye = (i, r) => [x + r * Math.cos(i * Math.PI / 6), 1.258 + r * Math.sin(i * Math.PI / 6), 4.298]
    for (let i = 0; i < 12; i++) {
      face([eye(i, 0.084), eye(i + 1, 0.084), eye(i + 1, 0.062), eye(i, 0.062)], iron)
    }
  }
  const crest = (i, y) => [3.178 + (i * 1.43) / 12, 1.157 + 0.22 * Math.sin((i * Math.PI) / 12) + y, 4.27]
  for (let i = 0; i < 12; i++) {
    face([crest(i, 0), crest(i + 1, 0), crest(i + 1, 0.029), crest(i, 0.029)], iron)
  }
}

function stack({ box }, x, d, bottom, top, color) {
  box(x - 0.345, bottom, -d - 0.455, x + 0.345, top - 0.255, -d + 0.455, color)
  for (const a of [x - 0.296, x + 0.193]) {
    box(a, bottom, -d + 0.445, a + 0.103, top - 0.24, -d + 0.508, color)
  }
  box(x - 0.374, top - 0.46, -d - 0.49, x + 0.374, top - 0.401, -d + 0.516, color)
  box(x - 0.397, top - 0.255, -d - 0.52, x + 0.397, top, -d + 0.53, color)
}

function body(f, frame) {
  const { face, box } = f
  const front = frame([0, 0, 0.24], [8.79, 0, 0.24])
  siding(front, -0.48, 3.63, [
    [3.194, 0.355, 4.117, 2.575, 'shade'], [4.616, 1.112, 5.419, 2.803, 'parlor'],
    [6.405, 1.112, 7.225, 2.803, 'parlor'], [7.925, 1.112, 8.53, 2.803, 'parlor'],
  ], clap)
  siding(front, 3.63, 7.28, [
    [6.258, 4.56, 7.108, 5.729, 'shutters'], [5.51, 5.93, 7.831, 6.274, 'transom'],
  ], cedar)
  box(7.568, -0.08, 0.226, 7.637, 3.618, 0.294, 0x798070)
  box(0, 3.581, 0.211, 8.79, 3.639, 0.319, sage)
  box(-0.105, 7.09, 0.208, 8.967, 7.172, 0.414, shadow)
  box(-0.114, 7.172, 0.205, 8.986, 7.223, 0.464, cream)
  box(-0.143, 7.223, 0.211, 9.01, 7.311, 0.534, cornice)

  const side = (a, b, y, h, bottom = -0.48, tint = cedar) => {
    const point = ([x, d], t) => [x, t, -d]
    face([point(a, bottom), point(b, bottom), point(b, h), point(a, y)], tint, 0, 0.86)
  }
  const plan = [[0, -0.24], [0, 4.77], [0, 9.8], [9.47, 9.8], [9.47, 4.77],
    [9.31, 1.95], [8.79, 1.62], [8.79, -0.24]]
  const ridge = (d) => d < 4.77 ? 7.69 + 0.715 * d : 11.1 - 0.719 * (d - 4.77)
  for (let i = 1; i < plan.length; i++) {
    const a = plan[i - 1], b = plan[i]
    side(a, b, 3.63, 3.63, -0.48, clap)
    side(a, b, ridge(a[1]), ridge(b[1]), 3.63)
  }
  // The west plane follows the notch in the south wall. The east plane
  // runs behind the peak of the lower cross roof rather than through it.
  const eave = (x, d) => [x, ridge(d), -d]
  const left = eave(-0.145, 4.77), right = eave(9.604, 4.77)
  face([eave(-0.145, -0.53), eave(9.01, -0.53), eave(9.01, 1.48), eave(-0.145, 1.48)], roof, 5)
  face([eave(-0.145, 1.48), eave(9.01, 1.48), eave(9.48, 1.84), eave(-0.145, 1.84)], roof, 5)
  face([eave(-0.145, 1.84), eave(9.48, 1.84), right, left], roof, 5)
  face([left, right, eave(9.604, 9.92), eave(-0.145, 9.92)], 0x957661, 5)
  box(-0.145, 11.036, -4.847, 9.604, 11.129, -4.697, 0x8d6d59)

  // On the far side the scan resolves a low, almost level wing and a
  // higher cross gable. No windows inferred on either unseen elevation.
  const rear = [[0, 9.8], [0, 11.636], [2.183, 12.974], [5.12, 12.925],
    [10.527, 12.833], [10.351, 8.221], [9.47, 8.432], [9.47, 9.8]]
  const shelf = ([x, d]) => [x, 3.815, -d]
  for (let i = 1; i < rear.length; i++) side(rear[i - 1], rear[i], 3.815, 3.815, -0.48, clap)
  for (const ids of [[0, 1, 2, 3], [0, 3, 4, 7], [7, 4, 5, 6]]) {
    face(ids.map((i) => shelf(rear[i])), 0x766963, 5)
  }
  // The high returns stop abruptly around d=11.6. A short, much
  // shallower tail continues behind this cross pitch down to the bevel.
  const high = (x) => 9.1 - 0.71 * Math.abs(x - 2.91)
  const tail = (d) => 6.86 - 0.33 * (d - 11.66)
  for (const x of [0.65, 5.12]) {
    side([x, 7.51], [x, 11.66], high(x), high(x), 3.815)
    side([x, 11.66], [2.91, 11.66], high(x), 9.1, 3.815)
    face([[x, high(x), -7.51], [x, high(x), -11.66], [2.91, 9.1, -11.66],
      [2.91, 9.1, -7.51]], roof, 5)
  }
  const end = [[0.65, 11.66], [0.65, 12], [2.18, 12.88], [5.12, 12.82], [5.12, 11.66]]
  for (let i = 1; i < end.length; i++) {
    const a = end[i - 1], b = end[i]
    side(a, b, tail(a[1]), tail(b[1]), 3.815)
  }
  for (const ids of [[0, 1, 2], [0, 2, 3, 4]]) {
    face(ids.map((i) => [end[i][0], tail(end[i][1]), -end[i][1]]), 0x887160, 5)
  }
  stack(f, 8.19, 2.79, 9.11, 12.28, 0xddd6c7)
  stack(f, 4.85, 8.59, 7.9, 11.8, 0xa98b7b)
}

export function draw(m, { ring }) {
  const [a] = ring, b = ring.at(-1)
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const unit = (4096 / TILE) / Math.hypot(dx, dz)
  function map([x, , z]) {
    return [a[0] - (dz * x + dx * z) * unit, a[1] + (dx * x - dz * z) * unit]
  }
  const frame = (p, q) => rowFrame(m, map(p), map(q), -0.68)
  const f = frame([0, 0, 0], [1, 0, 0])
  body(f, frame)
  bow(f, frame)
  turret(f, frame)
  dormer(f, frame)
  porch(f)
  gate(f)
  garden(f)
}
