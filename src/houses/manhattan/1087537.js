import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'

const grade = -0.68
const brick = 0xb77c5e, shadow = 0x684737, frame = 0x372e31
const glazing = [0x40546a, 0x445569, 0x52667c, 0x46526a]

// Only the slender punched strip on the masonry return belongs to this part.
// The wide glazing, cap beams and projecting fins are separate map polygons.
function shoulder(f, left, { head, runs }) {
  const center = left ? 1.12 : f.length - 1.12
  const l = center - 0.72, r = center + 0.72
  let bottom = 40 - grade
  const levels = [head]
  for (const [steps, pitch] of runs) {
    for (let j = 0; j < steps; j++) levels.push(levels.at(-1) - pitch)
  }
  for (let i = levels.length - 1; i >= 0; i--) {
    const top = levels[i], y = top - 2.48
    panel(f, 0, bottom, f.length, y, 0, brick)
    panel(f, 0, y, l, top, 0, brick)
    panel(f, r, y, f.length, top, 0, brick)
    const rim = [[l, y], [r, y], [r, top], [l, top]]
    for (let j = 0; j < 4; j++) {
      const p = rim[j], q = rim[(j + 1) % 4]
      f.face([[...p, 0], [...q, 0], [...q, -0.24], [...p, -0.24]], j ? shadow : brick)
    }
    panel(f, l, y, r, top, -0.24, frame)
    panel(f, l + 0.08, y + 0.09, r - 0.08, top - 0.08, -0.215, glazing[i % 4], 9.375)
    bottom = top
  }
  panel(f, 0, bottom, f.length, 170 - grade, 0, brick)
}

export function draw(batch, { ring, fit }) {
  const unit = TILE / 4096
  const roof = rowFrame(batch, [0, 0], [1, 0], grade)
  const plan = ring.map(([x, z]) => [x * unit, z * unit])
  const middle = [0, 1].map(k => plan.reduce((v, p) => v + p[k], 0) / plan.length)
  const inset = plan.map(p => p.map((v, k) => v + (middle[k] - v) * 0.019))
  roofCap(roof, inset, fit.deck, 0x706764)
  // Match the top of the retained blades; the laser deck is inside their screen.
  roofCap(roof, plan, 170 - grade, 0x96634c, inset)
  const at = (p, h) => [p[0], h, p[1]]
  for (const [i, a] of ring.entries()) {
    const j = (i + 1) % ring.length
    const f = rowFrame(batch, a, ring[j], grade)
    // Step inside the overlapping podium below its cap, avoiding coplanar walls.
    const p = inset[i], q = inset[j]
    roof.face([at(p, -1.32), at(q, -1.32), at(plan[j], 40 - grade), at(plan[i], 40 - grade)], brick)
    roof.face([at(p, fit.deck), at(q, fit.deck), at(q, 170 - grade), at(p, 170 - grade)], shadow)
    if ([0, 5, 11, 17].includes(i)) shoulder(f, false, fit)
    else if ([4, 10, 16, 21].includes(i)) shoulder(f, true, fit)
    else panel(f, 0, 40 - grade, f.length, 170 - grade, 0, brick)
  }
}
