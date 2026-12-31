import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { rakeBands } from '../../kit/rake.js'

const buff = 0xc18c5e, clay = 0xb27a57, stone = 0xc4bbaa, cap = 0xddd8ce
const zinc = 0xa4a09d, slate = 0x817e7e, shadow = 0x544941

// Both heads and the pale return on the taller opening are clearer
// than the sills. Cut the wall around each light.
function lowLight(f, a, b, top, wall, x, sill, head) {
  const l = x - .575, r = x + .575
  panel(f, a, -.48, l, top, 0, wall)
  panel(f, r, -.48, b, top, 0, wall)
  panel(f, l, -.48, r, sill, 0, wall)
  panel(f, l, head, r, top, 0, wall)
  rectReveal(f, l, sill, r, head, { to: -.22, color: stone, light: [.9, .86, .48, .63] })
  dividedLight(f, l, sill, r, head, -.22, 0x35414a, {
    trim: 0x968c7e, edges: false,
    bars: [
      { columns: 2, z: -.19, half: .035 },
      { rows: 2, z: -.17, half: .04 },
    ],
  })
  sashFrame(f, l, sill, r, head, {
    stiles: [.07, -.155, shadow], rails: [.08, -.15, shadow], at: [sill, head - .08], inset: .07,
  })
  trimBands(f, l, r, [
    [sill - .13, sill, .13, 0, .14, stone],
    [head, head + .11, .1, 0, .08, cap],
  ])
}

function coping(f, a, b, h, z = 0) {
  trimBands(f, a, b, [
    [h - .16, h, 0, z - .12, z + .1, 0x93887e],
    [h, h + .13, .04, z - .18, z + .18, cap],
  ])
}

// Cut a roof line at a specified u (NE) or v (SE) station.
function cut(a, b, axis, at) {
  const t = (at - a[axis]) / (b[axis] - a[axis])
  return a.map((v, i) => v + t * (b[i] - v))
}

export function draw(batch, { ring }) {
  const grade = -0.68, datum = 11.55
  const [x, z] = ring[0]
  const f = rowFrame(batch, ring[0], [x + 1, z - 1], grade)
  const unit = TILE / 4096 / Math.SQRT2
  const u = 39.08, v = 20.32
  const p = ring.map(([a, b]) => [(a - x - b + z) * unit + u, (a - x + b - z) * unit + v])
  // Omit the wall starting at openEdge: either an internal ridge shared
  // by two roof halves or the elevation built around a recessed light.
  function shell(plan, elevation, wall, roof, openEdge) {
    const rim = roofCap(f, plan.map(([a, b]) => [a - u, b - v]),
      (a, b) => elevation(a + u, b + v) - datum, roof)
    rim.forEach(([a, y, b], i) => {
      if (plan[i] === openEdge) return
      const [c, h, d] = rim[(i + 1) % rim.length]
      f.face([[a, -.48, b], [c, -.48, d], [c, h, d], [a, y, b]], wall, 0,
        .79 + .21 * Math.abs((c - a) / Math.hypot(c - a, d - b)))
    })
  }

  // Main hall, with a lower transverse pitch at its far end.
  const near = cut(p[28], p[3], 1, 10.35), far = cut(p[4], p[13], 1, 10.35)
  const hall = (_, b) => 21.51 - .65 * Math.abs(b - 10.35)
  shell([p[3], p[4], far, near], hall, buff, slate, far)
  shell([near, far, p[13], p[14], p[27], p[28]], hall, buff, zinc, near)
  const north = cut(p[5], p[6], 0, 5), south = cut(p[11], p[12], 0, 5)
  const cross = a => 20.36 - .99 * Math.abs(a - 5)
  shell([north, p[6], p[7], p[10], p[11], south], cross, clay, slate, south)
  shell([north, south, p[12], p[13], p[4], p[5]], cross, clay, zinc, north)
  shell(p.slice(7, 11), () => 18.4, clay, slate)

  // Link between parallel halls. Its ridge runs at right angles to both.
  const seam = cut(p[24], p[25], 1, 33.44)
  const head = cut(p[14], p[27], 0, 24.75), foot = cut(p[19], seam, 0, 24.75)
  const link = a => Math.max(14.2, 16.62 - .75 * Math.abs(a - 24.75))
  shell([...p.slice(14, 20), foot, head], link, buff, slate, foot)
  shell([head, foot, seam, p[25], p[26], p[27]], link, buff, zinc, head)
  const shoulder = cut(p[19], seam, 0, 26.28)
  const end = cut(p[23], shoulder, 1, 40.65), back = cut(p[20], p[21], 1, 40.65)
  const steep = (_, b) => 22.58 - 1.16 * Math.abs(b - 40.65)
  shell([shoulder, p[19], p[20], back, end], steep, clay, slate, back)
  shell([back, p[21], p[22], p[23], end], steep, clay, zinc, end)
  // A lower return in the last two metres, not a continuation of the tall ridge.
  const inset = cut(p[24], seam, 1, 40.65)
  const step = cut(shoulder, end, 1, 36.5), outer = cut(seam, inset, 1, 36.5)
  const small = (_, b) => 18.85 - 1.12 * Math.abs(b - 40.65)
  shell([shoulder, step, outer, seam], () => 14.2, buff, zinc)
  shell([step, end, inset, outer], small, clay, slate, end)
  shell([end, p[23], p[24], inset], small, clay, zinc, inset)

  // Stepped block in front of the main gable, seen through the cemetery.
  const front = rowFrame(batch, ring[0], ring[1], grade)
  const left = cut(p[0], p[1], 1, 15.45), right = cut(p[0], p[1], 1, 5.4)
  const l = cut(p[28], p[3], 1, 15.45), r = cut(p[28], p[3], 1, 5.4)
  shell([p[29], p[0], left, l, p[28]], () => 14.85, stone, slate, p[0])
  shell([left, right, r, l], () => 16.67, 0xb1a596, slate, left)
  shell([right, p[1], p[2], p[3], r], () => 14.85, stone, slate)
  const low = Math.hypot(left[0] - u, left[1] - v), highEnd = Math.hypot(right[0] - u, right[1] - v)
  lowLight(front, 0, low, 3.3, stone, 2.63, .24, 1.88)
  lowLight(front, low, highEnd, 5.12, 0xb1a596, 7.03, .57, 2.78)
  coping(front, 0, low, 3.3)
  coping(front, low, highEnd, 5.12)
  coping(front, highEnd, front.length, 3.3)
  // Both coping lines turn back toward the hall. The higher return is
  // directly over the lower roof, not on the outer face of the block.
  coping(f, p[29][0] - u, 0, 3.3)
  coping(f, l[0] - u, left[0] - u, 5.12, left[1] - v)
  front.box(4.84, 0, .01, 5.02, 5.23, .15, shadow)
  front.box(4.88, 0, .15, 4.98, 5.23, .21, 0x8f8172)

  // A pale rake on the small orange gable, and a dark fascia above a
  // light lip where the lower grey roof meets the ochre link wall.
  const west = rowFrame(batch, ring[11], ring[12], grade)
  const peak = Math.hypot(south[0] - p[11][0], south[1] - p[11][1])
  for (const [a, i] of [[0, 11], [west.length, 12]]) {
    rakeBands(west, [a, cross(p[i][0]) - datum], [peak, cross(5) - datum],
      [[-.32, 0, .16, cap, zinc]], { back: 0 })
  }
  const eave = rowFrame(batch, ring[26], ring[27], grade)
  const lip = link(p[26][0]) - datum
  trimBands(eave, 0, eave.length, [
    [lip - .26, lip - .16, .02, -.04, .25, cap],
    [lip - .16, lip, .05, -.1, .29, slate],
  ])

  const gable = rowFrame(batch, ring[28], ring[3], grade)
  const high = hall(0, 10.35) - datum
  gable.face([[0, hall(0, 19.04) - datum, .01], [8.69, high, .01],
    [gable.length, hall(0, 2.07) - datum, .01]], 0xddd5cb)
  for (const [a, b] of [[0, 19.04], [gable.length, 2.07]]) {
    const y = hall(0, b) - datum
    gable.face([[a, y, .025], [8.69, high, .025], [8.69, high - .25, .025], [a, y - .25, .025]], cap)
    gable.face([[a, y, .025], [8.69, high, .025], [8.69, high, .22], [a, y, .22]], zinc, 5)
    gable.face([[a, y, .22], [8.69, high, .22], [8.69, high - .11, .22], [a, y - .11, .22]], shadow)
  }
}
