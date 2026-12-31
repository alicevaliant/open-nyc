import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { cappedSteps } from '../../kit/entrances.js'
import { corniceBands } from '../../kit/cornice.js'
import { trimBands } from '../../kit/trim.js'

// Local z projects towards East 30th. Carry each roof break along both
// lot edges, including the skewed end of the lower rear deck.
function shell({ face, length: w }, sections) {
  const corner = ([d, y], right) => {
    const depth = right ? 20.5865 : 19.9588
    const t = d === null ? 1 : d / depth
    return [right ? w - 1.7574 * t : -1.8829 * t, y, -t * depth]
  }
  const foot = ([x, , z]) => [x, -0.7, z]
  let a = corner(sections[0], false), b = corner(sections[0], true)
  for (const section of sections.slice(1)) {
    const c = corner(section, true), d = corner(section, false)
    if (a[2] === d[2]) face([a, b, c, d], wall)
    else {
      face([a, b, c, d], 0x817b76, 5)
      face([foot(a), foot(d), d, a], wall, 0, 0.78)
      face([foot(b), foot(c), c, b], wall, 0, 0.85)
    }
    a = d
    b = c
  }
  face([foot(a), foot(b), b, a], wall, 0, 0.79)
}

const wall = 0xad9886, base = 0x877365, trim = 0x393237, highlight = 0x60524a,
  iron = 0x272628, recess = 0x554640, brass = 0xb08c54

// Gentle segmental heads: x and y in the masonry plane, z positive out.
function arc(x, y, radius, rise, z, i) {
  const t = i / 4 - 1
  return [x + radius * t, y + rise * (1 - t * t), z]
}

function hood({ face, box }, x, h, radius, door) {
  for (const s of [-1, 1]) {
    const j = x + s * (radius + 0.095)
    box(j - 0.07, h - 0.05, -0.015, j + 0.07, h + 0.22, 0.16, trim)
    for (const y of [h - 0.03, h + 0.08, h + 0.17])
      box(j - 0.09, y, 0, j + 0.09, y + 0.045, 0.21, highlight)
  }
  for (const [y, t, extra, depth, color] of [
    [0, 0.16, 0.16, 0.13, trim], [0.16, 0.22, 0.22, 0.22, highlight],
    [0.22, 0.34, 0.25, 0.27, trim], [0.34, 0.4, 0.29, 0.35, highlight],
  ]) {
    const p = (i, top, z) => arc(x, h + (top ? t : y), radius + extra, 0.088, z, i)
    for (let i = 0; i < 8; i++) {
      face([p(i, false, depth), p(i + 1, false, depth), p(i + 1, true, depth), p(i, true, depth)], color)
      for (const top of t === 0.4 ? [true, false] : [false])
        face([p(i, top, depth), p(i + 1, top, depth), p(i + 1, top, 0), p(i, top, 0)], color, 0, top ? 1.1 : 0.6)
    }
    for (const i of [0, 8]) face([p(i, true, depth), p(i, false, depth), p(i, false, 0), p(i, true, 0)], color, 0, 0.72)
  }
  for (let i = 0; i <= 8; i++) {
    const [l, b] = arc(x, h + 0.24, radius + 0.16, 0.088, 0, i)
    box(l - 0.028, b, 0.26, l + 0.028, b + 0.065, 0.29, highlight)
  }
  if (door) {
    box(x - 0.09, h + 0.11, 0, x + 0.09, h + 0.57, 0.37, trim)
    box(x - 0.048, h + 0.23, 0.365, x + 0.048, h + 0.48, 0.39, highlight)
  }
}

function entrance(f, x, y) {
  const { box } = f
  const spring = 4.47, radius = 0.46, beading = 0xc8b299
  // The glazed head has its own lower curve, well below the masonry arch.
  panel(f, x - radius, 4.22, x + radius, spring, -0.245, 0x947d60, 9.25)
  archHead(f, { x, spring, radius, rise: 0.17, segments: 8 }, ({ fan, band }) => {
    fan(-0.245, 0x947d60, 9.25)
    band(0, -0.245, 0, -0.16, recess)
    band(0, -0.16, 0.06, -0.16, highlight)
    band(0.06, -0.16, 0.06, -0.29, trim)
  })
  sashFrame(f, x - 0.52, 4.22, x + 0.52, spring, { stiles: [0.06, -0.27, -0.16, highlight] })
  trimBands(f, x - 0.56, x + 0.56, [
    [4.04, 4.14, 0, -0.28, -0.105, trim],
    [4.14, 4.22, 0.02, -0.28, -0.08, highlight],
  ])
  for (const side of [-1, 1]) {
    const leaf = x + side * 0.26, c = x + side * 0.236
    box(leaf - 0.25, y + 0.02, -0.26, leaf + 0.25, 4.05, -0.19, base)
    // Dark raised surround, pale inner bead and inset glass on each leaf.
    box(c - 0.174, 2.37, -0.2, c + 0.174, 3.95, -0.155, trim)
    panel(f, c - 0.096, 2.48, c + 0.096, 3.84, -0.144, 0x513a33, 9.375)
    sashFrame(f, c - 0.134, 2.44, c + 0.134, 3.88, {
      stiles: [0.038, -0.16, -0.105, beading],
      rails: [0.04, -0.16, -0.105, beading], at: [2.44, 3.84], inset: 0.038,
    })
    const u = x + side * 0.04
    box(u - 0.019, y + 0.58, -0.2, u + 0.019, y + 0.96, -0.148, brass)
    box(u - 0.016, y + 0.63, -0.15, u + 0.016, y + 0.91, -0.058, iron)
  }
}

function front(f, openings) {
  const { face, box, length: w } = f
  for (const basement of [false, true]) {
    const bottom = basement ? -0.7 : 2.14, top = basement ? 2.14 : 12.98
    const points = [[0, bottom], [w, bottom], [w, top], [0, top]], holes = []
    for (const [i, [x, width, y, h]] of openings.entries()) {
      if (basement !== (i === 6)) continue
      const door = i === 5, radius = width / 2, l = x - radius, r = x + radius
      const z = door ? -0.29 : -0.165
      const loop = [[l, y], [r, y]]
      for (let j = 8; j >= 0; j--) loop.push(arc(x, h, radius, 0.088, 0, j).slice(0, 2))
      holes.push(points.length)
      points.push(...loop)
      let a = loop.at(-1)
      for (const b of loop) {
        face([[...a, 0], [...b, 0], [...b, z], [...a, z]], recess)
        face([[...a, z], [...b, z], [x, y + 0.5, z]], door ? trim : i < 2 ? 0x83939e : 0x635959, door ? 0 : 9.375)
        a = b
      }
      for (const j of [l, r]) {
        box(j - 0.033, y, z, j + 0.033, h, 0.03, trim)
        if (!basement) box(j - 0.052, y, -0.01, j + 0.052, h - 0.02, 0.063, highlight)
      }
      if (door) entrance(f, x, y)
      else {
        const bar = y + (h - y) * 0.52
        box(l, bar, z, r, bar + 0.057, -0.079, iron)
        trimBands(f, l, r, [
          [y - 0.09, y, 0.16, -0.17, 0.18, trim],
          [y - 0.024, y, 0.13, 0, 0.19, highlight],
        ])
      }
      if (basement) {
        for (let j = 1; j < 10; j++) {
          const u = l + width * j / 10
          box(u - 0.013, y, 0.02, u + 0.013, h - 0.08, 0.048, iron)
          face([[u - 0.035, h - 0.1, 0.05], [u + 0.035, h - 0.1, 0.05], [u, h + 0.02, 0.05]], iron)
        }
        for (const t of [y, y + 0.8, h - 0.25]) box(l, t, 0.01, r, t + 0.036, 0.058, iron)
      } else hood(f, x, h, radius, door)
    }
    const index = earcut(points.flat(), holes)
    for (let i = 0; i < index.length; i += 3)
      face(index.slice(i, i + 3).map(j => [...points[j], 0]), basement ? base : wall)
  }
}

function details(f) {
  const { box, face, length: w } = f
  for (const b of [5.64, 8.49]) {
    box(1.93, b, -0.012, 2.94, b + 0.34, 0.057, trim)
    box(1.98, b + 0.04, 0.05, 2.89, b + 0.3, 0.073, recess)
  }
  // Plaques and shallow iron basket below the parlour window.
  box(2.1, 0.98, -0.02, 2.5, 1.59, 0.081, highlight)
  for (const y of [3.26, 3.59]) box(2.77, y, -0.02, 3.17, y + 0.26, 0.043, 0xe2d9c6)
  box(0.79, 2.19, -0.013, 2.14, 2.25, 0.29, trim)
  for (const y of [2.25, 2.46]) box(0.79, y, 0.262, 2.14, y + 0.03, 0.295, iron)
  for (let j = 0; j < 8; j++) {
    const x = 0.79 + 1.32 * j / 7
    box(x, 2.25, 0.265, x + 0.024, 2.48, 0.29, iron)
  }
  corniceBands(f, 0, w, 11.08, [
    [11.19, -0.017, 0.25, highlight], [11.35, -0.017, 0.15, trim],
    [12.51, -0.017, 0.11, iron], [12.77, -0.017, 0.38, trim], [12.98, -0.017, 0.54, highlight],
  ])
  for (let x = 0.06; x < w - 0.07; x += 0.12)
    box(x, 11.4, 0.105, x + 0.052, 11.63, 0.16, highlight)
  for (const x of [0.19, 1.68, 3.25, w - 0.19]) {
    box(x - 0.12, 11.31, 0.1, x + 0.12, 12.53, 0.25, trim)
    for (const y of [11.5, 12.15, 12.36]) box(x - 0.155, y, 0.22, x + 0.155, y + 0.12, 0.38, highlight)
    face([[x - 0.08, 11.69, 0.26], [x, 11.62, 0.26], [x + 0.08, 11.69, 0.26], [x, 12.09, 0.26]], highlight)
  }
}

function stoop(f) {
  const { box, face } = f, landing = 2.17, start = 0.76
  box(3.14, -0.14, -0.29, 4.79, landing, start, base)
  const stop = cappedSteps(f, {
    start, height: landing, risers: 11, run: 0.273,
    bottom: -0.14, thickness: 0.043, nosing: 0.035,
    body: [3.14, 4.79, recess], tread: [3.1, 4.83, 0xa49282],
  })
  for (const x of [3.11, 4.75]) {
    for (const [z, h] of [[start, landing], [stop, 0]]) box(x, h - 0.2, z - 0.04, x + 0.078, h + 0.82, z + 0.04, iron)
    box(x, landing + 0.75, 0, x + 0.078, landing + 0.82, start, iron)
    // Close the open runs with iron pickets. Estimate two per tread;
    // bury the ends in the sloping bars rather than following the nosings.
    function picket(z, y, base = y + 0.032) {
      box(x + 0.024, base, z - 0.015, x + 0.054, y + 0.79, z + 0.015, iron)
    }
    for (let i = 1; i < 20; i++) {
      const t = i / 20
      picket(start + t * (stop - start), landing * (1 - t))
    }
    for (let i = 1; i < 5; i++) picket(i * start / 5, landing, landing - 0.01)
    for (const height of [0, 0.75]) {
      const edge = (z, y) => [[x, y, z], [x + 0.078, y, z], [x + 0.078, y + 0.07, z], [x, y + 0.07, z]]
      const near = edge(stop, height), far = edge(start, height + landing)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([near[i], near[j], far[j], far[i]], iron)
      }
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, fit.sections)
  front(f, fit.openings)
  stoop(f)
  details(f)
}
