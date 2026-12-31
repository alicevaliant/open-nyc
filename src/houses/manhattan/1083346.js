import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { curtainGrid } from '../../kit/curtain.js'
import { frontPlan } from '../../kit/plan.js'

// Shell in the mapped part, including its re-entrant corners. Heights above sidewalk.
function mass(f, ring, roof, wall, cap) {
  const { face } = f
  const plan = frontPlan(ring)
  const top = earcut(plan.flat())
  for (let i = 0; i < top.length; i += 3) {
    face(top.slice(i, i + 3).map(k => [plan[k][0], roof, plan[k][1]]), cap, 5)
  }
  riverWall(f, roof)
  for (let i = 1; i < plan.length; i++) {
    const [x, z] = plan[i]
    const [r, s] = plan[(i + 1) % plan.length]
    face([[x, -1.4, z], [r, -1.4, s], [r, roof, s], [x, roof, z]], wall, 0, 0.9)
  }
}

const stone = 0xc6bfb1, light = 0xede9e1, ledge = 0xaba797, frame = 0x516468

// Below the viaduct the narrow dark ends flank a lighter divided pair.
// Cut this strip out of the first wall; the broader shadow is not a known entrance.
function riverWall(f, roof) {
  const l = 8.2, r = 17.8, sill = 2.6, head = 4.13, z = -0.16
  // Join corners so neither the shell nor the reveal gets a T-junction.
  const wall = [[0, -1.4, 0], [f.length, -1.4, 0], [f.length, roof, 0], [0, roof, 0]]
  const hole = [[l, sill, 0], [r, sill, 0], [r, head, 0], [l, head, 0]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([wall[i], wall[j], hole[j], hole[i]], stone)
  }
  rectReveal(f, l, sill, r, head, { to: z, color: stone, light: [1, 0.7, 0.44, 0.78] })
  trimBands(f, l, r, [
    [sill - 0.12, sill, 0.09, 0, 0.1, light],
    [head, head + 0.22, 0.15, 0, 0.15, light],
  ])
  const metal = 0x343332
  curtainGrid(f, {
    bays: [l + 0.06, 9.9, 13, 16.2, r - 0.06],
    bottom: sill, levels: [head], z,
    glass: i => i === 0 || i === 3 ? 0x414953 : 0x948c7d,
    mullion: { half: 0.06, back: -0.02, front: 0.09, color: metal },
  })
  sashFrame(f, l, sill, r, head, { rails: [0.09, z, z + 0.11, metal], at: [sill, head - 0.09] })
}

// The short top projects past the apron above the dark ribbon. The long
// diagonal is the rising edge of the overlook, not another storey.
function overlook({ box, face }) {
  const height = x => 11.8 + Math.min(x, 42) * 0.029
  function ribbon(x, end, back, front, low, high, color) {
    const edge = (a, z) => [[a, height(a) + low, z], [a, height(a) + high, z]]
    const [a, b] = edge(x, front), [c, d] = edge(end, front)
    const [e, f] = edge(x, back), [g, h] = edge(end, back)
    face([a,c,d,b], color)
    face([b,d,h,f], color, 0, 1.06)
    face([e,f,h,g], color, 0, 0.84)
    face([e,a,b,f], color, 0, 0.83)
    face([g,c,d,h], color, 0, 0.87)
    face([a,c,g,e], color, 0, 0.62)
  }
  for (const [l, r] of [[0,42],[42,48]]) {
    ribbon(l, r, -7.9, -0.07, -2.86, -0.35, ledge)
    ribbon(l, r, -8, 0.46, -0.4, 0, light)
    ribbon(l, r, -0.07, 0.42, -0.57, -0.39, 0x797772)
    for (const y of [0.14, 0.96]) ribbon(l, r, -0.29, -0.19, y, y + 0.08, frame)
  }
  for (let x = 0; x <= 48; x += 1.5) box(x - 0.034, height(x), -0.28, x + 0.034, height(x) + 1, -0.20, frame)
}

function glassHead({ box }) {
  // The laser has two strong levels in the open-looking glazed crown.
  box(48.06, 10.2, -7.23, 52.55, 19.79, 1.92, 0x609596, 9.375)
  box(48.06, 19.79, -7.23, 52.55, 22.89, 1.92, 0x8eafaf, 9.375)
  box(47.98, 22.87, -7.32, 52.63, 23.01, 2, 0xb3c6c4)
  for (let i = 0; i < 14; i++) {
    const y = 10.4 + i * 0.93
    box(47.94, y, -7.36, 52.67, y + 0.086, 2.05, i % 4 ? 0x587678 : 0xb3c8c6)
  }
  for (const z of [-7.26, 1.94]) {
    for (let i = 0; i <= 5; i++) {
      const x = 48.04 + 0.91 * i
      box(x - 0.035, 10.21, z - 0.1, x + 0.035, 22.94, z + 0.1, 0x638184)
    }
  }
  for (const x of [48.03,52.58]) {
    for (let i = 1; i < 10; i++) {
      const z = 1.94 - i * 0.92
      box(x - 0.1, 10.21, z - 0.035, x + 0.1, 22.94, z + 0.035, 0x638184)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring, 10.21, stone, ledge)
  const { box, length: w } = f
  // Pale left return and a single break visible between fascia and road deck.
  panel(f, 0, 6.74, 21.5, 9.28, 0.04, 0x41404d)
  box(21.5, 6.74, -0.1, w, 9.28, 0.04, 0x252638)
  box(0, 6.8, -0.1, 0.48, 9.28, 0.23, light)
  box(21.4, 6.74, -0.1, 21.74, 9.28, 0.17, ledge)
  box(0, 9.15, -0.1, w, 9.34, 0.29, light)
  box(0, 9.24, -0.32, w, 11.02, 0.24, stone)
  box(0, 10.93, -0.44, w, 11.08, 0.32, light)
  box(0, 6.23, -0.22, w, 6.8, 0.23, ledge)
  box(22, 0, -0.03, 43.6, 5.91, 0.04, 0x393b41)
  box(21.75, 5.59, -0.04, 44, 6.29, 0.22, 0x908f8b)
  box(21.6, -0.2, -0.1, 22.15, 5.6, 0.22, stone)
  box(43.4, -0.2, -0.1, 44, 5.6, 0.22, stone)
  overlook(f)
  glassHead(f)
}
