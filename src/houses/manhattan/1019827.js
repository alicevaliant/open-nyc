import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal } from '../../kit/sash.js'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'

// Former Engine 16. The frame starts at the west jamb on East 25th;
// distances into the lot have the opposite sign from projecting ornament.
const red = 0xb85947, shade = 0x813d32, terra = 0xd37a5d, stone = 0xe2d1b5,
  bronze = 0x335142, trim = 0x58705a, enamel = 0x405e48, deep = 0x1c3029, iron = 0x353639,
  sash = 0x281f20, roof = 0x867e77

function shell({ face, box, length: w }, { sections, bulkhead }) {
  function end([d, y]) {
    const x = -0.393 * d / sections.at(-1)[0]
    return [[x, y, -d], [x + w, y, -d]]
  }
  const base = ([x, , z]) => [x, -0.65, z]
  let [l, r] = end(sections[0])
  for (const section of sections.slice(1)) {
    const [L, R] = end(section)
    if (L[2] === l[2]) face([l, r, R, L], 0x9d6751)
    else {
      face([l, r, R, L], roof, 5)
      face([base(l), base(L), L, l], shade)
      face([base(r), base(R), R, r], shade)
    }
    l = L
    r = R
  }
  face([base(l), base(r), r, l], 0x9d6751)
  box(0, 14.08, -0.23, w - 0.005, 14.76, -0.01, red)
  const [x, right, d, back, y] = bulkhead
  box(x, 13.8, -back, right, y - 0.13, -d, 0x43625d)
  box(x - 0.08, y - 0.13, -back - 0.08, right + 0.08, y, 0.08 - d, bronze, 5)
  panel({ face }, x + 0.22, 14.5, right - 0.23, y - 0.67, 0.01 - d, 0x708581)
  for (const h of [y - 0.66, y - 0.32]) box(x + 0.07, h, -d, right - 0.07, h + 0.072, 0.065 - d, trim)
}

// True cutouts: the door leaves, lights and curved soffits are behind the masonry.
function skin(f, lo, hi, holes, back, color, reveal) {
  const wall = [[0, lo], [f.length, lo], [f.length, hi], [0, hi]], starts = []
  for (const loop of holes) {
    starts.push(wall.length)
    wall.push(...loop)
    let a = loop.at(-1)
    for (const b of loop) {
      f.face([[...a, 0], [...b, 0], [...b, back], [...a, back]], reveal)
      a = b
    }
  }
  const ix = earcut(wall.flat(), starts)
  for (let i = 0; i < ix.length; i += 3) f.face(ix.slice(i, i + 3).map(j => [...wall[j], 0]), color)
}

// A shadowed field inside a bevel, on both the iron jambs and the door leaves.
function field(f, l, b, r, t, z, color) {
  const d = 0.035
  panel(f, l + d, b + d, r - d, t - d, z, color)
  const rim = [[l, b], [r, b], [r, t], [l, t]]
  const inner = [[l + d, b + d], [r - d, b + d], [r - d, t - d], [l + d, t - d]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([[...rim[i], z + d], [...rim[j], z + d], [...inner[j], z], [...inner[i], z]],
      color, 0, [1.45, 0.87, 0.52, 1.18][i])
  }
  rectReveal(f, l, b, r, t, { from: z + d, to: z - 0.015, color, light: 0.65 })
}

function portal(f) {
  const { box, length: w } = f
  const bays = [[0.98, 2.07], [2.52, 5.15], [5.5, 6.48]]
  skin(f, -0.65, 5.04, bays.map(([l, r]) => [[l, 0.02], [r, 0.02], [r, 4.11], [l, 4.11]]),
    -0.29, bronze, deep)
  const lights = [[0x165b48, 0x502323], [0x622d2a, 0x19765c, 0xb5792c, 0x345d87, 0x52272a], [0x263966, 0x26847d]]
  for (const [i, [l, r]] of bays.entries()) {
    panel(f, l, 0.02, r, 4.11, -0.29, sash)
    const inset = i === 1 ? 0.12 : 0
    const step = (r - l - 2 * inset) / lights[i].length
    for (const [j, color] of lights[i].entries()) {
      const x = l + inset + step * j
      panel(f, x + 0.05, 3.58, x + step - 0.05, 4.02, -0.264, color, 9.25)
    }
    box(l, 3.76, -0.285, r, 3.795, -0.231, sash)
    box(l, 3.31, -0.29, r, 3.54, -0.11, deep)
    if (i !== 1) {
      for (const [b, t] of [[0.16, 0.52], [0.58, 0.93]]) field(f, l + 0.1, b, r - 0.1, t, -0.28, 0x362e2a)
      for (const [b, t] of [[1.02, 2.16], [2.35, 3.17]])
        panel(f, l + 0.1, b, r - 0.1, t, -0.264, 0x36464a, 9.375)
      box(l, 2.22, -0.29, r, 2.29, -0.21, 0x423935)
    } else {
      for (let j = 0; j < 11; j++) {
        const x = l + 0.15 + (r - l - 0.3) * j / 10
        roundel(f, { x, y: 3.39, segments: 6 }, ({ fan, radial }) => {
          fan(0.036, -0.08, trim)
          radial(0.036, -0.08, 0.06, -0.11, bronze)
        })
      }
      for (let j = 0; j < 3; j++) {
        const x = l + j * (r - l) / 3, end = x + (r - l) / 3
        field(f, x + 0.07, 0.19, end - 0.07, 0.84, -0.28, 0x362e2a)
        panel(f, x + 0.06, 2.55, end - 0.06, 3.17, -0.265, 0x384443, 9.375)
        if (j) box(x - 0.045, 2.51, -0.29, x + 0.045, 3.24, -0.23, 0x302725)
      }
      for (const h of [0.86, 2.42]) box(l, h, -0.29, r, h + 0.09, -0.216, 0x362e2a)
      for (let j = 1; j < 14; j++) {
        const x = l + (r - l) * j / 14
        panel(f, x - 0.013, 0.95, x + 0.013, 2.42, -0.268, 0x1d1918)
      }
      box(3.63, 0.9, -0.29, 4.01, 0.96, -0.19, 0xb6a887)
    }
  }
  for (const [l, r] of [[0, 0.98], [2.07, 2.52], [5.15, 5.5], [6.48, w]]) {
    box(l, -0.12, -0.02, r, 3.84, 0.075, bronze)
    for (const x of [l + 0.06, r - 0.105]) box(x, 0.64, 0.062, x + 0.045, 3.36, 0.105, trim)
    const mid = (l + r) / 2
    if (r - l > 0.5) {
      field(f, l + 0.13, 0.74, mid - 0.02, 3.27, 0.085, enamel)
      field(f, mid + 0.02, 0.74, r - 0.13, 3.27, 0.085, enamel)
    }
    for (const h of [0.54, 0.66, 3.33, 3.46, 4.05]) box(l, h, -0.015, r, h + 0.065, 0.125, trim)
    box(l + 0.02, 3.56, -0.01, r - 0.02, 4.03, 0.115, deep)
    const offset = Math.min(0.15, (r - l) / 4)
    for (const x of [mid - offset, mid + offset]) {
      roundel(f, { x, y: 3.92, segments: 8, scaleX: 0.82 }, ({ radial }) => {
        radial(0.035, 0.11, 0.083, 0.18, trim)
        radial(0.083, 0.18, 0.1, 0.11, bronze)
      })
    }
  }
  for (const x of [0.44, w - 0.4]) {
    box(x - 0.32, 4.17, 0, x + 0.32, 4.8, 0.1, deep)
    roundel(f, { x, y: 4.49, segments: 16 }, ({ fan, radial }, i) => {
      const light = 1 + Math.sin(i * Math.PI / 8) * 0.36
      fan(0.115, 0.24, trim)
      radial(0.115, 0.24, 0.172, 0.098, bronze, 0, light)
      radial(0.205, 0.098, 0.25, 0.154, trim, 0, 2 - light)
      radial(0.25, 0.154, 0.29, 0.098, bronze, 0, light)
    })
  }
  box(0, 4.12, 0, w, 4.188, 0.17, deep)
  for (const h of [4.63, 4.72, 4.87]) box(0.77, h, 0, w - 0.74, h + 0.068, 0.17, h === 4.72 ? trim : deep)
}

function storeys(f) {
  const { box, face, length: w } = f
  const openings = []
  for (const high of [false, true]) {
    const row = high ? [[1.41, 2.45], [3.36, 4.35], [5.22, 6.24]] : [[1.25, 2.35], [3.27, 4.24], [5.2, 6.29]]
    const b = high ? 9.47 : 5.1, t = high ? 11.86 : 8.14
    let start = 0.72
    for (const [l, r] of [...row, [6.68, w]]) {
      for (const y of high ? [11.15, 11.57] : [5.62, 7.55])
        box(start, y, -0.02, l, y + (y === 11.57 ? 0.29 : 0.12), 0.035, stone)
      if (r === w) break
      start = r
      const x = (l + r) / 2, glass = high ? 0x708bab : 0x445058
      const opening = [[l, b], [r, b], [r, t]]
      const meeting = high ? 10.35 : 6.51
      panel(f, l, b, r, meeting, -0.19, high ? 0x586577 : 0x384249, 9.375)
      panel(f, l, meeting, r, t, -0.19, glass, 9.375)
      if (high) {
        function arc(i, delta = 0, z = -0.19) {
          const a = i * Math.PI / 12
          return [x + ((r - l) / 2 + delta) * Math.cos(a), t + (0.59 + delta) * Math.sin(a), z]
        }
        for (let i = 0; i < 12; i++) {
          opening.push(arc(i + 1).slice(0, 2))
          face([[x, t, -0.19], arc(i), arc(i + 1)], glass, 9.375)
          face([arc(i, 0, -0.13), arc(i + 1, 0, -0.13), arc(i + 1, -0.055, -0.13), arc(i, -0.055, -0.13)], sash)
          face([arc(i, 0, 0.05), arc(i + 1, 0, 0.05), arc(i + 1, 0, 0), arc(i, 0, 0)], shade)
          for (const [a, off, z, color] of [[0, 0.15, 0.05, terra], [0.15, 0.2, 0.022, shade], [0.2, 0.26, 0.065, terra]]) {
            face([arc(i, a, z), arc(i + 1, a, z), arc(i + 1, off, z), arc(i, off, z)], color)
          }
        }
      } else opening.push([l, t])
      openings.push(opening)
      for (const u of [l, r - 0.038]) box(u, b, -0.2, u + 0.038, t, -0.125, sash)
      box(x - 0.019, b, -0.2, x + 0.019, high ? t + 0.56 : t, -0.125, sash)
      box(l, meeting, -0.2, r, meeting + 0.105, -0.097, sash)
      for (const y of high ? [9.89, 10.91, 11.36] : [7.24]) box(l, y, -0.2, r, y + 0.047, -0.109, sash)
      box(l - 0.11, b - 0.102, -0.12, r + 0.11, b, 0.092, stone)
      if (!high) box(l - 0.07, t, -0.05, r + 0.07, t + 0.09, 0.062, shade)
    }
  }
  skin(f, 5.04, 14.82, openings, -0.19, red, shade)
  for (const x of [0, w - 0.64]) {
    box(x, 5.04, -0.01, x + 0.64, 13.63, 0.078, red)
    for (const y of [5.05, 8.24, 9.31, 11.78, 13.25]) box(x, y, 0.07, x + 0.64, y + 0.16, 0.098, stone)
  }
  for (const h of [8.23, 9.29, 13.04]) box(0.63, h, -0.01, w - 0.63, h + 0.13, 0.078, stone)
  // Staggered projecting diamonds in the deep spandrel and above the arches.
  for (const [h, n] of [[8.37, 5], [12.72, 2]]) {
    panel(f, 0.65, h, w - 0.65, h + n * 0.16, 0.009, shade)
    for (let i = 0; i < n; i++) for (let x = 0.77 + (i % 2) * 0.1; x < 6.54; x += 0.2) {
      const y = h + i * 0.16 + 0.08
      face([[x - 0.091, y, 0.024], [x, y - 0.079, 0.029], [x + 0.091, y, 0.024], [x, y + 0.079, 0.056]], terra)
    }
  }
  box(0.6, 13.18, -0.01, w - 0.6, 13.67, 0.035, stone)
  for (let i = 0; i < 10; i++) {
    const x = 0.78 + i * 0.58
    box(x, 13.28, 0.024, x + 0.39, 13.62, 0.068, shade)
  }
  box(0, 13.69, 0, w, 14.24, 0.19, deep)
  for (let x = 0.26; x < w - 0.1; x += 0.54) box(x - 0.081, 13.87, 0.17, x + 0.081, 14.36, 0.43, bronze)
  for (const [y, t, d] of [[14.22, 14.44, 0.49], [14.44, 14.65, 0.42], [14.65, 14.82, 0.56]])
    box(0, y, -0.02, w, t, d, bronze)
  for (const x of [0.34, w - 0.34]) {
    box(x - 0.32, 13.55, 0, x + 0.32, 14.92, 0.59, deep)
    face([[x - 0.32, 14.92, 0.59], [x + 0.32, 14.92, 0.59], [x, 15.21, 0.43]], bronze)
  }
}

function escape(f) {
  const { face, box } = f
  const low = 5.03, high = 9.48
  const firstPicket = 0.21, pitch = 0.14, halfWidth = 0.01
  for (const [y, r] of [[low, 6.38], [high, 4.33]]) {
    // The stringers land midway along the top platform. Keep the outer
    // fascia continuous, but leave the space above the flight open.
    box(0.19, y - 0.11, 0.89, r, y, 0.98, iron)
    box(0.19, y - 0.11, -0.02, r, y, 0.24, iron)
    box(0.19, y - 0.04, 0.24, y === low ? r : 2.27, y, 0.89, iron)
    const spans = y === low ? 6 : 2
    for (let i = 0; i <= spans; i++) {
      const x = 0.19 + i * 1.01
      box(x, y - 0.11, 0.24, x + 0.06, y - 0.04, 0.89, iron)
    }
    if (y === high) box(r - 0.06, y - 0.11, 0.24, r, y, 0.89, iron)
    box(0.19, y + 0.94, 0.94, r, y + 0.98, 0.98, iron)
    for (const x of [0.19, r - 0.038]) box(x, y + 0.94, 0, x + 0.038, y + 0.98, 0.98, iron)
    bars(f, { x: firstPicket + halfWidth, count: Math.ceil((r - firstPicket) / pitch), pitch }, [
      [halfWidth, y, y + 0.94, 0.95, 0.97, iron],
    ])
  }
  for (const z of [0.26, 0.88]) {
    face([[5.68, low, z], [5.84, low, z], [2.27, high, z], [2.11, high, z]], iron)
    face([[5.68, low + 0.9, z], [5.73, low + 0.9, z], [2.16, high + 0.9, z], [2.11, high + 0.9, z]], iron)
  }
  for (let i = 1; i < 20; i++) {
    const x = 5.76 - 3.57 * i / 20, y = low + (high - low) * i / 20
    box(x - 0.102, y, 0.26, x + 0.102, y + 0.035, 0.88, iron)
  }
  for (const x of [0.16, 0.84]) box(x, 4.4, 0.94, x + 0.05, high, 1.01, iron)
  for (let y = 4.5; y < high; y += 0.38) box(0.19, y, 0.97, 0.87, y + 0.03, 1.02, iron)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f, fit)
  portal(f)
  storeys(f)
  escape(f)
}
