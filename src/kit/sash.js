import { panel } from './panel.js'

// Line a rectangular opening between two wall planes. Follow the sill,
// right jamb, head and left jamb; light can be one value or four in that order.
export function rectReveal({ face }, l, y, r, h, { from = 0, to, color, light = 1 }) {
  const corners = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    face([[...a, from], [...b, from], [...b, to], [...a, to]], color, 0, Array.isArray(light) ? light[i] : light)
  }
}

function member(f, l, y, r, h, section) {
  if (section.length === 3) {
    const [, z, color] = section
    panel(f, l, y, r, h, z, color)
  } else {
    const [, back, front, color] = section
    f.box(l, y, back, r, h, front, color)
  }
}

// Paired inside stiles, then rails at the listed bottom heights, inset equally
// at both ends. Each section is [size, back, front, color] or [size, z, color]
// for a flat strip. Supply just one section to fit custom glazing between passes.
export function sashFrame(f, l, y, r, h, { stiles, rails, at, inset = 0 }) {
  if (stiles) {
    const width = stiles[0]
    for (const x of [l, r - width]) member(f, x, y, x + width, h, stiles)
  }
  if (rails) {
    const height = rails[0]
    for (const b of at) member(f, l + inset, b, r - inset, b + height, rails)
  }
}
