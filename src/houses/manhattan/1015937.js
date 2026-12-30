import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, start = 35.5, belt = 78, screen = 181.4, crest = 193.33
const trim = 0xbeb5a7, reveal = 0x685f58, rail = 0x686763, vent = 0x343d45

// Continue the tile's mixed-use walls below the study, and leave the other
// elevations on the shared modern wall plan. MVT edges run the opposite way.
function generated(batch, a, b, height, street) {
  const dx = a[0] - b[0], dz = a[1] - b[1], span = Math.hypot(dx, dz)
  const sun = (-dz * 0.86 - dx * 0.51) / span
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const plan = wallPlan(span * TILE / 4096, 193, 2, street ? 1 : 0, 58, 2010, undefined, 'mixed')
  function corner([x, z], y, u) {
    const value = light * (0.75 + 0.25 * (y + 2) / 195)
    return batch.vertex(x * TILE / 4096, y, z * TILE / 4096, 0xf8f7e3, value, plan.code, u)
  }
  const l = plan.left, r = l + plan.bays, h = height + grade
  batch.quad(corner(b, -2, l), corner(a, -2, r), corner(a, h, r), corner(b, h, l))
}

// Joined panes fold toward the center mullion. No separate frame per floor:
// the paired lights share one continuous edge on either side of each rib.
function elevation({ face, box, length }, count, bright) {
  const stone = bright ? 0xb6aea1 : 0x908a81, back = bright ? 0x988f82 : 0x726e69
  const pitch = length / count
  const panel = (l, r, y, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  panel(0, length, start, crest, 0, back)
  for (let j = 0; j < count; j++) {
    const outer = !j || j === count - 1, x = (j + 0.5) * pitch
    const l = x - pitch * 0.316, r = x + pitch * 0.316
    function stack(base, top, rows, upper) {
      const depth = upper ? 0.37 : 0.23, dy = (top - base) / rows
      const left = outer && upper && !j ? 0.03 : l
      const right = outer && upper && j ? length - 0.03 : r
      for (const side of [-1, 1]) {
        const edge = side < 0 ? left : right
        const glass = bright ? (side < 0 ? 0x9ba8b4 : 0x7e98a9) : (side < 0 ? 0x6082a0 : 0x4e6c89)
        const strip = (y, h, color, kind) => face([
          [edge, y, 0.045], [x + side * 0.055, y, depth],
          [x + side * 0.055, h, depth], [edge, h, 0.045],
        ], color, kind)
        for (let i = 0; i < rows; i++) {
          const y = base + dy * i
          strip(y, y + dy * 0.28, side < 0 ? trim : stone, 0)
          strip(y + dy * 0.28, y + dy * 0.955, glass, 9.375)
          strip(y + dy * 0.955, y + dy, rail, 0)
        }
      }
      panel(x - 0.055, x + 0.055, base, top, depth, rail)
    }
    stack(start, belt, 13, false)
    // At the transfer level the outside strips close in, the inner ones go dark.
    if (!outer) {
      panel(l, r, belt, belt + 3.5, 0.05, vent)
      panel(x - 0.06, x + 0.06, belt, belt + 3.5, 0.08, rail)
    }
    stack(belt + 3.5, screen, 31, true)
    if (j) box(j * pitch - pitch * 0.18, start, 0.012, j * pitch + pitch * 0.18, crest - 1.1, 0.23, stone)
    const a = j ? l : 0, b = j < count - 1 ? r : length
    box(a, screen, 0.015, b, crest, 0.36, bright ? 0x90a6b4 : 0x728b9c, 9.375)
    for (let i = 1; i <= 4; i++) {
      const y = screen + i * (crest - screen) / 4
      panel(a, b, y - 0.24, y, 0.39, rail)
    }
    panel(x - 0.05, x + 0.05, screen, crest, 0.405, rail)
  }
  box(0, start, 0.01, length, start + 0.41, 0.42, reveal)
  for (const x of [0, length - pitch * 0.18]) box(x, start, 0.01, x + pitch * 0.18, belt + 3.5, 0.23, stone)
}

export function draw(batch, { ring }) {
  const [a, b, c, d] = ring
  const south = rowFrame(batch, a, b, grade), east = rowFrame(batch, b, c, grade)
  generated(batch, a, b, start, true)
  generated(batch, b, c, start, true)
  generated(batch, c, d, crest, false)
  generated(batch, d, a, crest, false)
  elevation(south, 5, true)
  elevation(east, 8, false)

  // Low roof behind the screen, with a broad raised rear shelf. Shear the
  // deck with the ring rather than taking a bounding rectangle.
  const skew = ((d[0] - a[0]) * (b[0] - a[0]) + (d[1] - a[1]) * (b[1] - a[1])) * (TILE / 4096) ** 2 / south.length
  const depth = Math.sqrt(east.length ** 2 - skew ** 2)
  const w = south.length
  south.face([[0, 185.53, 0], [w, 185.53, 0], [w + skew, 185.53, -depth], [skew, 185.53, -depth]], 0xa9a6a1, 5)
  south.box(3.1, 185.51, -32.3, 22.8, 191.2, -9.5, 0x969897)
}
