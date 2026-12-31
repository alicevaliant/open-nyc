import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'

const stone = 0xaea89e, ashlar = [0xa69f97, 0xb7b3aa, 0xada9a3, 0xb0aaa0, 0xa8a39a]
const coping = 0xd4cec1, slate = 0x5c6267, shade = 0x736d67, bronze = 0x392e27
const pane = 0x3f5060, lead = 0x383e47, gold = 0xe0b578

// x increases toward the drive. d is inward from the gable at the head of Woodycrest.
function roofs({ face, box }, { ridge, slope, peak, drift, crosses }) {
  const top = (d) => [ridge + drift * d, peak, -d]
  const eave = (x, d) => [x, peak - slope * Math.abs(x - ridge - drift * d), -d]
  const a = eave(0, 0), b = eave(14.6, 0), c = eave(14.6, 52.2), e = eave(0.95, 52.2)
  const l = eave(0, 50.1), j = eave(0.95, 50.1)
  face([a, top(0), top(50.1), l], slate, 5, 0.89)
  face([j, top(50.1), top(52.2), e], slate, 5, 0.89)
  face([top(0), b, c, top(52.2)], slate, 5)
  function wall(u, v) {
    face([u, v, [v[0], -0.55, v[2]], [u[0], -0.55, u[2]]], stone, 0, 0.83)
  }
  wall(a, l)
  wall(l, j)
  wall(j, e)
  wall(e, top(52.2))
  wall(top(52.2), c)
  wall(c, eave(14.6, 17.3))
  // The nave continues between two lower double gables. The outermost low
  // masses remain plain where the image gives no openings.
  box(-1.55, -0.55, -18.6, 0, 8.2, -14.65, stone)
  box(-3.27, -0.55, -20.2, 0, 8.2, -17.94, stone)
  box(-7.44, -0.55, -41.05, 0, 8.13, -20.2, stone)
  box(-7.5, -0.55, -44.24, 0, 9.33, -41.05, stone)
  box(-10.2, -0.55, -50.1, 0.95, 9.33, -44.24, stone)
  box(14.6, -0.55, -18.57, 15.64, 8.16, -17.3, stone)
  box(14.6, -0.55, -52.25, 18.78, 8.2, -18.57, stone)
  for (const [x, r, first, second] of crosses) {
    function section(d, h) { return [[x, h, -d], [r, h, -d]] }
    const ends = [section(18.6, 13.09), section(first, 16.39), section(29.04, 13.06),
      section(second, 16.48), section(39.65, 13.04)]
    for (let i = 1; i < ends.length; i++) {
      const [a, b] = ends[i - 1], [c, d] = ends[i]
      face([a, b, d, c], slate, 5, i % 2 ? 1 : 0.86)
      wall(a, c)
      wall(b, d)
    }
    wall(...ends[0])
    wall(...ends[4])
  }
}

// Varied stone courses within the visible bays, not a citywide wall treatment.
function blocks(f, l, b, r, h, z = 0) {
  const count = Math.max(1, Math.round((h - b) / 0.52))
  for (let j = 0; j < count; j++) {
    let x = l, n = j * 3 + Math.round(l)
    const y = b + (h - b) * j / count
    while (x < r) {
      const end = Math.min(r, x + (j % 2 && x === l ? 0.69 : 1.18 + (n % 3) * 0.19))
      panel(f, x, y, end, b + (h - b) * (j + 1) / count, z, ashlar[n % 5])
      n++
      x = end
    }
  }
}

// Two curved shoulders meet at the point. Use the same section for the
// reveal and its concentric orders, and for the tracery within the glass.
function lancet(f, x, b, y, r, rise, z, head, door = false) {
  const { face } = f
  const count = 16, recess = door ? -0.62 : -0.26
  const p = (i, offset) => {
    const t = -Math.cos(i * Math.PI / count)
    return [x + (r + offset) * t, y + (rise + offset) * Math.sqrt((1 - Math.abs(t)) * (1 + 0.28 * Math.abs(t)))]
  }
  const fill = door ? bronze : pane
  panel(f, x - r, b, x + r, y, recess, fill, door ? 0 : 9.375)
  for (const a of [x - r, x + r]) {
    face([[a, b, z], [a, y, z], [a, y, recess], [a, b, recess]], shade)
  }
  for (let i = 0; i < count; i++) {
    const a = p(i, 0), u = p(i + 1, 0)
    face([[...a, z], [...u, z], [u[0], head, z], [a[0], head, z]], stone)
    face([[...a, z], [...u, z], [...u, recess], [...a, recess]], shade, 0, 0.74)
    face([[...a, recess], [...u, recess], [x, y, recess]], door ? lead : pane, door ? 0 : 9.375)
    if (!door && r > 3) {
      // Shadowed inner order just behind the broad stone hood.
      const l = p(i, -0.14), r = p(i + 1, -0.14)
      face([[...a, -0.05], [...u, -0.05], [...r, -0.05], [...l, -0.05]], stone)
      face([[...l, -0.05], [...r, -0.05], [...r, recess], [...l, recess]], shade, 0, 0.62)
    }
    for (let n = 0; n < (door ? 4 : 1); n++) {
      const t = n * 0.098, d = z + 0.072 + n * 0.048
      const l = p(i, t), r = p(i + 1, t)
      face([[...l, d], [...r, d], [...p(i + 1, t + 0.098), d], [...p(i, t + 0.098), d]], coping)
      face([[...l, d], [...r, d], [...r, d - 0.09], [...l, d - 0.09]], shade)
    }
  }
}

function tracery(f, x, width, bottom, spring, rise, lights) {
  const { box, face } = f, step = width / lights
  function limit(q) {
    const t = Math.abs(q - x) * 2 / width
    return spring + rise * Math.sqrt(Math.max(0, (1 - t) * (1 + 0.28 * t)))
  }
  for (let j = 0; j <= lights; j++) {
    const a = x - width / 2 + j * step
    const u = j === 0 || j === lights ? 0.08 : lights === 7 ? 0.074 : 0.057
    box(a - u, bottom, -0.28, a + u, limit(a), -0.095, coping)
    if (j === lights) continue
    const mid = a + step / 2, head = limit(mid)
    panel(f, mid - 0.012, bottom, mid + 0.012, head - 0.18, -0.215, lead)
    // The two rows in the gable are level, not concentric with the outer head.
    const rows = lights === 7 ? [13.9, 15.35] : [spring - 0.65]
    for (const y of rows) {
      for (const s of [-1, 1]) {
        const point = (d, t, z = -0.118) => [mid + s * d * step, y - t * step, z]
        const tip = point(0, 0.105), knee = point(0.27, 0.28), foot = point(0.4, 0.6)
        face([point(0, 0), point(0.32, 0.22), knee, tip], coping)
        face([point(0.32, 0.22), point(0.5, 0.59), foot, knee], coping)
        if (lights === 7) {
          const back = point(0.27, 0.28, -0.26)
          face([tip, knee, back, point(0, 0.105, -0.26)], shade, 0, 0.7)
          face([knee, foot, point(0.4, 0.6, -0.26), back], shade, 0, 0.7)
        }
      }
    }
  }
  if (lights === 7) {
    // Above the second tier the outer pairs turn back into the arch.
    for (const s of [-1, 1]) {
      traceryBar(f, [x + s * 1.5 * step, 15.78], [x + s * 2.6 * step, 17.01],
        0.13, -0.119, coping, { back: -0.26, shade })
    }
    for (const y of [9.8, 11.46, 13.08]) panel(f, x - width / 2, y, x + width / 2, y + 0.07, -0.18, lead)
  } else {
    for (let y = bottom + 0.7; y < spring; y += 1.56) panel(f, x - width / 2, y, x + width / 2, y + 0.035, -0.18, lead)
  }
}

function doors(f, x) {
  const { box } = f
  lancet(f, x, 3.1, 5.54, 1.13, 1.44, 0, 7.7, true)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = x + s * (1.18 + 0.098 * i)
      box(a - 0.05, 3.1, -0.02, a + 0.05, 5.54, 0.072 + i * 0.048, coping)
    }
    const a = x + s * 0.55
    box(a - 0.42, 3.22, -0.63, a + 0.42, 5.32, -0.59, 0x241f21)
  }
  box(x - 1.13, 5.41, -0.62, x + 1.13, 5.56, -0.48, bronze)
  box(x - 0.048, 3.27, -0.59, x + 0.048, 5.27, -0.49, gold)
  box(x - 0.93, 4.77, -0.59, x + 0.93, 4.86, -0.49, gold)
}

// One shaft at either end of the gable. Each sloping weathering runs from
// a projecting lip back to the next step; close its two visible returns.
function buttress(f, x, width, side) {
  const { face } = f, l = x - width, r = x + width
  let bottom = side ? 8.26 : -0.55
  const stages = side ? [[9.1, 0.86, 3], [12.04, 0.53, 2], [15.25, 0.28, 1]] :
    [[9.1, 1.48, 3], [12.04, 1.02, 2], [15.66, 0.59, 1], [17.96, 0.3, 1]]
  function returns(y, z, h, d) {
    for (const a of [l, r]) {
      face([[a, y, z], [a, h, d], [a, h, -0.035], [a, y, -0.035]], stone, 0, a === l ? 0.74 : 0.83)
    }
  }
  if (side && x < 6.6) {
    const d = stages[0][1]
    face([[l, bottom, 0.45], [r, bottom, 0.45], [r, bottom, d], [l, bottom, d]], shade)
  }
  for (const [i, [h, d, count]] of stages.entries()) {
    blocks(f, l, bottom, r, h, d)
    returns(bottom, d, h, d)
    const retreat = (d - (stages[i + 1]?.[1] ?? 0)) / count
    const rise = count === 1 ? 0.22 : 0.28
    for (let j = 0; j < count; j++) {
      const y = h + j * rise, z = d - j * retreat, lip = z + 0.075, back = z - retreat
      face([[l, y, z], [r, y, z], [r, y, lip], [l, y, lip]], shade)
      panel(f, l, y, r, y + 0.085, lip, shade)
      returns(y, lip, y + 0.085, lip)
      face([[l, y + 0.085, lip], [r, y + 0.085, lip], [r, y + rise, back], [l, y + rise, back]], coping)
      returns(y + 0.085, lip, y + rise, back)
    }
    bottom = h + count * rise
  }
}

function front(f, { portals, window }) {
  const { box, face, length } = f
  let last = 0
  for (const x of portals) {
    blocks(f, last, 3.1, x - 1.13, 7.7)
    doors(f, x)
    last = x + 1.13
  }
  blocks(f, last, 3.1, length, 7.7)
  blocks(f, 0, -0.55, length, 3.1)
  blocks(f, 0, 7.7, length, 9.1)
  const [x, width, spring, rise] = window
  blocks(f, 0, 9.1, x - width / 2, 18.19)
  blocks(f, x + width / 2, 9.1, length, 18.19)
  lancet(f, x, 9.1, spring, width / 2, rise, 0, 18.19)
  tracery(f, x, width, 9.1, spring, rise, 7)
  box(3.83, 7.65, -0.05, 11.61, 7.78, 0.19, coping)
  box(3.82, 7.78, -0.03, 11.62, 8.96, 0.115, 0xc5c0b9)
  lettering(f, 'SACRED HEART CHURCH', 7.73, 8.15, 0.14, 5.26, 0.32, 0x292729, 0.97, 0)
  box(3.72, 8.96, -0.07, 11.72, 9.1, 0.23, coping)
  for (const a of [1.85, 13.7]) {
    buttress(f, a, 0.56, false)
    box(a - 0.16, 6.62, 1.48, a + 0.16, 7.3, 1.75, bronze)
    panel(f, a - 0.12, 6.7, a + 0.12, 7.19, 1.77, 0xba9556)
  }
  // Ashlar courses taper up to the parapet cross.
  for (let i = 0; i < 8; i++) {
    const row = (j) => [7.78 * j / 8, 18.19 + 4.15 * j / 8, length + (7.78 - length) * j / 8]
    const [l, b, r] = row(i), [u, h, v] = row(i + 1)
    const points = [[l, b, 0], [r, b, 0], [v, h, 0]]
    if (i < 7) points.push([u, h, 0])
    face(points, ashlar[(i * 2) % 5])
  }
  face([[0, 18.19, -0.52], [length, 18.19, -0.52], [7.78, 22.34, -0.52]], stone)
  panel(f, 0, 16.12, length, 18.19, -0.52, stone)
  for (const a of [0, length]) {
    face([[a, 18.19, 0], [7.78, 22.34, 0], [7.78, 22.34, -0.52], [a, 18.19, -0.52]], coping)
    face([[a, 16.24, 0], [a, 18.19, 0], [a, 18.19, -0.52], [a, 16.24, -0.52]], stone)
  }
  box(7.49, 22.14, -0.52, 8.07, 22.47, 0, stone)
  box(7.705, 22.47, -0.29, 7.855, 23.63, -0.13, shade)
  box(7.33, 23.08, -0.29, 8.23, 23.22, -0.13, shade)
}

function drive(f, { flank, peak, slope, ridge, drift }) {
  const { box, face } = f
  const eave = (t) => peak - slope * (14.6 - ridge - t * drift)
  let last = 0
  for (const x of flank) {
    blocks(f, last, 8.26, x - 1.12, 16.32)
    lancet(f, x, 8.26, 13.93, 1.12, 1.76, 0, 16.32)
    tracery(f, x, 2.24, 8.26, 13.93, 1.76, 3)
    last = x + 1.12
  }
  blocks(f, last, 8.26, f.length, 16.32)
  face([[0, 16.32, 0], [f.length, 16.32, 0], [f.length, eave(f.length), 0], [0, eave(0), 0]], stone)
  box(0, 16.49, -0.03, f.length, 16.63, 0.14, slate)
  for (const a of [0.46, 4.58, 9, 13.47, 16.94]) buttress(f, a, 0.32, true)
  for (const [l, r, proj] of [[0, 6.6, 0.33], [6.6, f.length, 1.62]]) {
    box(l, -0.6, -0.05, r, 8.26, proj, stone)
    blocks(f, l, 0, r, 8.08, proj + 0.02)
    box(l, 8.08, 0, r, 8.26, proj + 0.12, slate)
    const x = (l + r) / 2
    panel(f, x - 0.42, 4.33, x + 0.42, 6.95, proj + 0.05, pane, 9.375)
    for (let t = -2; t <= 2; t++) {
      const a = x + t * 0.17
      panel(f, a - 0.018, 4.33, a + 0.018, 6.95, proj + 0.075, lead)
    }
  }
}

function stairs({ box, face }, { landing, run }) {
  box(1.53, -0.6, 0, 13.43, landing, 1.67, stone)
  const n = 17, step = run / n
  for (let i = 0; i < n; i++) {
    const t = 1.67 + i * step, y = landing * (1 - i / n)
    box(1.53, -0.48, t, 13.43, y, t + step, stone)
    box(1.53, y - 0.04, t + step, 13.43, y, t + step + 0.025, coping)
  }
  for (const a of [1.89, 4.7, 7.51, 10.32, 13.13]) {
    for (const i of [0, 4, 8, 12, 16]) {
      const t = 1.67 + i * step, y = landing * (1 - i / n)
      box(a - 0.028, y - 0.08, t, a + 0.028, y + 0.97, t + 0.06, lead)
    }
    for (const x of [a - 0.029, a + 0.029]) {
      face([[x, landing + 0.91, 1.67], [x, 0.91, run + 1.67],
        [x, 0.986, run + 1.67], [x, landing + 0.986, 1.67]], lead)
    }
    face([[a - 0.029, landing + 0.986, 1.67], [a - 0.029, 0.986, run + 1.67],
      [a + 0.029, 0.986, run + 1.67], [a + 0.029, landing + 0.986, 1.67]], lead)
  }
  for (const a of [1.16, 13.79]) {
    box(a - 0.4, -0.6, 0, a + 0.4, 3.95, 2.12, stone)
    box(a - 0.47, 3.95, 0, a + 0.47, 4.11, 2.18, coping)
    for (let j = 0; j < 4; j++) {
      const t = 2.12 + j * 1.01, y = 3.21 - 0.79 * j
      box(a - 0.4, -0.6, t, a + 0.4, y, t + 1.01, stone)
      box(a - 0.44, y, t, a + 0.44, y + 0.13, t + 1.01, coping)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  roofs(f, spec.fit)
  front(f, spec.fit)
  // Keep the upper wall on the same line as the straightened eave.
  const side = {
    length: 17.3,
    face(points, ...args) {
      f.face(points.map(([d, y, out]) => [14.6 + out, y, -d]), ...args)
    },
    box(l, y, back, r, h, front, color) {
      f.box(14.6 + back, y, -r, 14.6 + front, h, -l, color)
    },
  }
  drive(side, spec.fit)
  stairs(f, spec.fit)
}
