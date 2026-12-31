import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'

const stone = 0xd6cbbb, arris = 0xeee2cf, metal = 0x716b61, shadow = 0x796f66
const grade = -0.68, unit = TILE / 4096

// The photo ends in trees well above the storefront. Keep the tile's five
// generated bays there and a generated side pattern on the two returns.
function generated(m, a, b, height, front) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) * unit
  const { left, bays, code } = wallPlan(length, 92, 1, front ? length : 0, 28, 1910, 'shop')
  const at = ([x, z], y, u) => m.vertex(x * unit, y, z * unit, stone, 0.83, code, u)
  const top = grade + height
  m.quad(at(a, -2, left + bays), at(b, -2, left), at(b, top, left), at(a, top, left + bays))
}

// Apparent light in the two sashes from the coping down, left to right.
// + pale upper, ^ cooler upper, v pale lower, = both pale. Dots are uniform or obscured.
const light = [
  '....=+++', '^^^^^^^^', '^^^^^^^^', '++++^+++', '++++^^^^', '^^^^+^^^',
  '^^^^^^^^', 'vvvv^^^^', '+^++^^++', '+..+++^^', '^^^^.+++', '^^^^^^^^',
  '..^^^^..', '........', '^^^^^.^.', '.....v^v', '....++++', '......^.',
]

function reveal(f, x, bottom, top, tone) {
  const l = x - 0.52, r = x + 0.52
  // The small bright ledges end at each opening. Extend the sill back
  // to the sash; its top also lines the floor of the recess.
  f.box(x - 0.62, bottom - 0.14, -0.17, x + 0.62, bottom, 0.16, arris)
  const architrave = (a, b, z) => [[b, bottom, z], [b, top, z], [a, top, z], [a, bottom, z]]
  const outer = architrave(x - 0.59, x + 0.59, 0), inner = architrave(l, r, -0.17)
  for (let i = 0; i < 3; i++) {
    f.face([outer[i], outer[i + 1], inner[i + 1], inner[i]], i === 1 ? shadow : arris, 0, i === 0 ? 1 : 0.82)
  }
  panel(f, l, bottom, r, top, -0.17, metal)
  const pane = tone === 'v' || tone === '=' ? 0x617180 : 0x293946
  dividedLight(f, l + 0.05, bottom + 0.05, r - 0.05, top - 0.05, -0.155, pane, {
    trim: 0x8f928e, edges: false, bars: [{ rows: 2, z: -0.126, half: 0.04 }],
  })
  if (tone !== '.' && tone !== '=') {
    const upper = tone === '+' ? 0xc8d2d5 : tone === '^' ? 0x97a8b6 : 0x68757f
    panel(f, l + 0.05, (bottom + top) / 2, r - 0.05, top - 0.05, -0.14, upper)
  }
}

function broadway(f, { first, rows, centres, step, cap, terrace }, base) {
  const w = f.length
  let h = terrace
  for (let i = 0; i < rows; i++) {
    const y = first - i * step, top = y + 0.95, bottom = y - 0.95
    panel(f, 0, top, w, h, 0, stone)
    let left = 0
    for (const [j, x] of centres.entries()) {
      panel(f, left, bottom, x - 0.59, top, 0, stone)
      reveal(f, x, bottom, top, light[i][j])
      left = x + 0.59
    }
    panel(f, left, bottom, w, top, 0, stone)
    // A faint head course above each group of four.
    for (const j of [0, 4]) {
      const l = centres[j] - 0.67, r = centres[j + 3] + 0.67
      panel(f, l, top, r, top + 0.07, 0.016, 0xaea396)
    }
    h = bottom
  }
  panel(f, 0, base, w, h, 0, stone)
  corniceBands(f, 0, w, terrace, [
    [cap - 0.14, -0.24, 0.014, shadow],
    [cap, -0.28, 0.13, arris],
  ])
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(m, a, b, grade)
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [u * dx + v * dz, u * dz - v * dx]
  })
  roofCap(f, plan, fit.terrace, 0xa19b92)
  generated(m, a, b, 16.55, true)
  broadway(f, fit, 16.55)
  for (let i = 1; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length]
    if (i === 1 || i === ring.length - 1) generated(m, p, q, fit.terrace, false)
    else {
      const wall = rowFrame(m, p, q, grade)
      panel(wall, 0, -1.32, wall.length, fit.terrace, 0, stone)
    }
  }
}
