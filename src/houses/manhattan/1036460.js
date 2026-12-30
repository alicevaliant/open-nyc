import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xc2bdb0, frame = 0x303743, grade = -0.68

// The photo crops through the second tier. Continue the rhythm down two more
// tiers but leave the foot and unseen walls to the ordinary wall shader.
function windows({ face, box }, start, span, side) {
  const pitch = (span - 0.76) / 8
  function strip(l, y, r, h, z, color, kind) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  const stop = start + span
  for (let j = 0; j <= 8; j++) {
    const x = start + 0.38 + pitch * j
    const l = j ? x - 0.34 : start, r = j === 8 ? stop : x + 0.34
    box(l, 5.95, 0, r, 22.1, 0.21, stone)
    box(l + 0.03, 6, 0.2, r - 0.03, 21.92, 0.26, 0xd5cdbf)
    if (j === 8) break
    const right = x + pitch - 0.34
    box(r, 20.4, 0, right, 22.1, 0.15, stone)
    for (let k = 0; k < 4; k++) {
      const h = 20.4 - k * 3.7, y = h - 2.84
      box(r, y - (k === 3 ? 0.51 : 0.86), 0, right, y, 0.15, stone)
      strip(r, y, right, h, 0.025, frame)
      strip(r + 0.06, y + 0.08, right - 0.06, h - 0.09, 0.05, side ? 0x394f63 : 0x364251, 9.375)
      const cx = (r + right) / 2
      box(cx - 0.035, y, 0.04, cx + 0.035, h, 0.1, frame)
      for (const off of [0.83, 2.12]) strip(r, y + off, right, y + off + 0.047, 0.09, frame)
      box(r, y - 0.07, 0.12, right, y, 0.18, 0xa69d90)
      strip(r, h - 0.15, right, h, 0.11, 0x272831)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const unit = TILE / 4096, top = grade + fit.roofM
  const xy = ring.flat().map((n) => n * unit)
  const roof = ring.map(([x, z]) => batch.vertex(x * unit, top, z * unit, 0xe1d7c8, 1, 5))
  for (const i of earcut(xy)) batch.indices.push(roof[i])
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length]
    const f = rowFrame(batch, a, b, grade), w = f.length
    const span = i === 0 ? w : i === ring.length - 1 ? 23.08 : 0
    function wall(l, r, high, foot = false) {
      const { left, bays, code } = wallPlan(r - l, high, foot ? 2 : 1, 0)
      function pt(x, y, u) {
        const at = (j) => (a[j] + (b[j] - a[j]) * x / w) * unit
        return batch.vertex(at(0), y, at(1), 0xaca39e, y < 0 ? 0.68 : 0.9, code, u)
      }
      batch.quad(pt(l, -2, left), pt(r, -2, left + bays), pt(r, high, left + bays), pt(l, high, left))
    }
    if (w > span) wall(0, w - span, top)
    if (span) {
      wall(w - span, w, 5.95 + grade, true)
      f.face([[w - span, 5.95, 0], [w, 5.95, 0], [w, fit.roofM, 0], [w - span, fit.roofM, 0]], stone)
      windows(f, w - span, span, i !== 0)
    }
  }
}
