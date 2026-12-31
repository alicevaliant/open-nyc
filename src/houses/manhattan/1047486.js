import earcut from 'earcut'
import { roundel } from '../../kit/roundels.js'
import { turned } from '../../kit/profiles.js'
import { rectReveal } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { rowFrame } from '../../row-frame.js'
import { frontPlan } from '../../kit/plan.js'

const brick = 0xa15e4c, dark = 0x79473c, stone = 0xe4dbc3, edge = 0xfff5df,
  ash = 0xb3a58d, glass = 0x50606c, slate = 0x686366, shadow = 0x503834

function panel(face, l, y, r, h, d, color, kind) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

// In each wall frame +z is out. Return a face over the opening and line its
// arched soffit; callers supply either a doorway or a glazed fan and sash.
function recess(face, x, r, y, spring, rise, depth, cap, color, lit) {
  const z = -depth
  const arc = (i, d, scale = 1) => [x + r * scale * Math.cos(i * Math.PI / 16),
    spring + rise * scale * Math.sin(i * Math.PI / 16), d]
  const head = (i) => [arc(i, 0)[0], cap, 0]
  for (let i = 0; i < 16; i++) {
    face([arc(i, 0), arc(i + 1, 0), head(i + 1), head(i)], color)
    face([arc(i, 0), arc(i + 1, 0), arc(i + 1, z), arc(i, z)], shadow)
    face([[x, spring, z], arc(i, z), arc(i + 1, z)], lit ? glass : shadow, lit ? 9.375 : 0)
    if (!lit) continue
    for (const s of [1, 0.65]) face([arc(i, z + 0.03, s), arc(i + 1, z + 0.03, s),
      arc(i + 1, z + 0.03, s - 0.052), arc(i, z + 0.03, s - 0.052)], stone)
    if (i % 2 && i !== 15) face([arc(i - 0.23, z + 0.045, 0.15), arc(i + 0.23, z + 0.045, 0.15),
      arc(i + 0.074, z + 0.045), arc(i - 0.074, z + 0.045)], edge)
  }
  for (const a of [x - r, x + r]) face([[a, y, z], [a, y, 0], [a, spring, 0], [a, spring, z]], dark)
  face([[x - r, y, z], [x + r, y, z], [x + r, y, 0], [x - r, y, 0]], ash)
  if (!lit) return panel(face, x - r, y, x + r, spring, z, shadow)
  const half = i => (i % 3 ? 0.024 : 0.037) * r
  dividedLight({ face }, x - r, y, x + r, spring, z, glass, {
    trim: stone, bars: [{ columns: 6, z: z + 0.068, half }, { rows: 6, z: z + 0.054, half }],
  })
  panel(face, x - r - 0.11, y - 0.13, x + r + 0.11, y, 0.052, stone)
}

function disk(face, x, y, radius, d) {
  const p = (i, r) => [x + radius * r * Math.cos(i * Math.PI / 12), y + radius * r * Math.sin(i * Math.PI / 12), d]
  for (let i = 0; i < 24; i++) {
    face([p(i, 1), p(i + 1, 1), p(i + 1, 0.73), p(i, 0.73)], edge)
    face([[x, y, d], p(i, 0.73), p(i + 1, 0.73)], glass, 9.375)
    if (i % 3 === 0) face([[x, y, d + 0.02], [...p(i - 0.28, 0.73).slice(0, 2), d + 0.02],
      [...p(i + 0.28, 0.73).slice(0, 2), d + 0.02]], stone)
  }
}

function gable(face, x, w, b, h, d, color) {
  face([[x - w, b, d], [x + w, b, d], [x, h, d]], color)
  for (const t of [-1, 1]) {
    const edgeX = x + t * w
    face([[edgeX, b, d + 0.04], [x, h, d + 0.04], [x, h - 0.47, d + 0.04], [edgeX, b - 0.47, d + 0.04]], stone)
    face([[edgeX, b, d + 0.06], [x, h, d + 0.06], [x, h + 0.11, d + 0.06], [edgeX, b + 0.11, d + 0.06]], edge)
  }
}

function sanctuary(f, side, plan, fit) {
  const { face, length: w, box } = f
  const { roof, axis, slope, cross, center, crossSlope, annex, rear } = fit
  const eave = cross - crossSlope * center, join = 2 * center
  // West cross-gable. The taller central ridge starts behind the tower.
  const g = (d) => cross - crossSlope * Math.abs(d - center)
  const right = (d) => w + d * (plan[2][0] - w) / -plan[2][1]
  const left = (d) => d * plan[7][0] / -plan[7][1]
  for (const d of [0, join]) face([[left(d), g(d), -d], [right(d), g(d), -d],
    [right(center), cross, -center], [left(center), cross, -center]], slate, 5)
  const at = ([x, z], y) => [x, y, z]
  function wall(a, b, lo, hi, tint = brick) {
    face([at(a, lo), at(b, lo), at(b, hi), at(a, hi)], tint)
  }
  wall(plan[0], [left(join), -join], -0.7, eave)
  wall([left(join), -join], plan[7], -0.7, 13)
  face([[0, eave, 0], [left(center), cross, -center], [left(join), eave, -join]], brick)
  for (const [a, b] of [[left(join), left(36.88)], [right(join), right(36.88)]]) {
    const h = (x) => roof - slope * Math.abs(x - axis)
    face([[a, h(a), -join], [b, h(b), -36.88], [axis, roof, -36.88], [axis, roof, -join]], slate, 5)
    face([[a, h(a), -join], [axis, roof, -join], [axis, 13, -join], [a, 13, -join]], brick)
    face([[a, h(a), -join], [b, h(b), -36.88], [b, 13, -36.88], [a, 13, -join]], brick)
    face([[b, h(b), -36.88], [axis, roof, -36.88], [axis, 13, -36.88], [b, 13, -36.88]], brick)
  }
  const back = [right(36.88), -36.88]
  wall(plan[7], back, -0.7, 13, dark)
  const wing = [...plan.slice(2, 7), back]
  for (let i = 1; i < wing.length; i++) wall(wing[i - 1], wing[i], -0.7, annex, dark)
  wall(back, plan[2], 12.7, annex, dark)
  const ix = earcut(wing.flat())
  for (let i = 0; i < ix.length; i += 3)
    face(ix.slice(i, i + 3).map(j => at(wing[j], annex)), slate, 5)
  box(18.44, 13.18, -36.79, 24.61, rear, -28.06, dark, 5)
  // Two large south windows, the second partly behind branches.
  let a = 0
  for (const x of [4.92, 12.34]) {
    panel(side, a, -0.7, x - 1.93, 13, 0, brick)
    panel(side, x - 1.93, -0.7, x + 1.93, 5.75, 0, brick)
    recess(side, x, 1.93, 5.75, 9.08, 1.61, 0.37, 13, brick, true)
    a = x + 1.93
  }
  panel(side, a, -0.7, -plan[2][1], 13, 0, brick)
  panel(side, 0, 13, join, eave, 0, brick)
  gable(side, center, center, eave, cross, 0.015, brick)
  panel(side, 0, 12.5, -plan[2][1], 13.36, 0.121, stone)
  panel(side, 0, 13.36, -plan[2][1], 13.56, 0.16, edge)
  panel(side, 3.51, 0.32, 6.77, 4.24, 0.08, ash)
  panel(side, 3.69, 0.52, 6.59, 4.08, 0.102, glass, 9.375)
  panel(side, 3.45, 4.19, 6.83, 4.37, 0.21, edge)
}

// The two pale curls turn back toward the central ornament, leaving
// a small triangular opening above the lintel under each sweeping edge.
function scroll(f, x, t) {
  const outline = [[2.38, 6.86], [2.46, 7.13], [2.1, 7.29], [1.83, 7.56],
    [1.57, 7.99], [1.42, 8.54], [1.29, 8.87], [1.05, 9.04], [0.78, 9.04],
    [0.56, 8.89], [0.48, 8.63], [0.59, 8.35], [0.86, 8.25], [0.86, 7.96],
    [0.73, 7.67], [0.5, 7.49], [0.16, 7.46], [0.16, 6.86], [1.12, 6.86],
    [1.12, 7.7], [1.29, 7.39], [1.51, 7.11], [1.79, 6.86]]
  const at = (i, z) => [x + t * outline[i][0], outline[i][1], z]
  const ix = earcut(outline.flat())
  for (let i = 0; i < ix.length; i += 3)
    f.face(ix.slice(i, i + 3).map(j => at(j, -0.32)), stone)
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    f.face([at(i, -0.32), at(j, -0.32), at(j, -0.9), at(i, -0.9)], ash)
  }
  volute(f, x + t * 0.9, 8.64, 0.36, -0.32)
}

function volute(f, x, y, radius, z) {
  roundel(f, { x, y, segments: 10 }, s => {
    s.band(radius, z, radius, z + 0.1, stone)
    s.band(radius, z + 0.1, radius * 0.59, z + 0.12, edge)
    s.disc(radius * 0.59, z + 0.12, ash)
  })
}

function pilaster(f, x) {
  // Broad at the foot, narrowing slightly to the paired curls below the fascia.
  const shaft = (y, r) => [[x - r, y, 0], [x - r, y, 0.28], [x + r, y, 0.28], [x + r, y, 0]]
  const base = shaft(0.72, 0.59), head = shaft(11.99, 0.49)
  for (let i = 0; i < 3; i++) f.face([base[i], base[i + 1], head[i + 1], head[i]], i === 1 ? stone : ash)
  for (const [lo, hi, radius] of [[0, 0.36, 0.78], [0.36, 0.58, 0.7], [0.58, 0.72, 0.64],
    [11.99, 12.12, 0.55], [12.12, 12.42, 0.68], [12.42, 12.57, 0.85]])
    f.box(x - radius, lo, -0.01, x + radius, hi, radius * 0.62, edge)
  for (const t of [-1, 1]) volute(f, x + t * 0.64, 12.18, 0.25, 0.38)
}

// Two small, dark lights under projecting pale heads, low on the outer bays.
function lowLight(f, l, r, x) {
  const { face, box } = f
  const a = x - 0.43, b = x + 0.43, sill = 1.19, head = 3.03
  panel(face, l, -0.7, a, 13.55, 0, brick)
  panel(face, b, -0.7, r, 13.55, 0, brick)
  panel(face, a, -0.7, b, sill, 0, brick)
  panel(face, a, head, b, 13.55, 0, brick)
  rectReveal(f, a, sill, b, head, { to: -0.2, color: ash, light: [1, 0.75, 0.55, 0.85] })
  dividedLight(f, a, sill, b, head, -0.2, 0x36404b, {
    trim: 0x302b29, edges: false, bars: [{ rows: 5, z: -0.16, half: 0.024 }],
  })
  box(a - 0.13, sill, 0, a, head, 0.09, stone)
  box(b, sill, 0, b + 0.13, head, 0.09, stone)
  box(a - 0.13, 1.03, 0, b + 0.13, sill, 0.13, stone)
  box(a - 0.13, head, 0, b + 0.13, 3.17, 0.12, stone)
  box(a - 0.2, 3.17, 0, b + 0.2, 3.35, 0.2, edge)
}

function entry(f) {
  const { face, box, length: w } = f, x = w / 2
  const r = 3.08
  lowLight(f, 0, x - r, x - 7.42)
  lowLight(f, x + r, w, x + 7.42)
  panel(face, x - r, -0.7, x + r, 0.1, 0, dark)
  recess(face, x, r, 0.1, 8.87, 1.92, 0.9, 13.55, brick, false)
  box(x - 2.09, 0.1, -0.94, x + 2.09, 6.78, -0.53, stone)
  box(x - 2.32, 6.52, -0.69, x + 2.32, 6.86, -0.36, edge)
  box(x - 1.75, 0.1, -0.58, x + 1.75, 5.64, -0.48, ash)
  box(x - 1.86, 5.66, -0.59, x + 1.86, 5.83, -0.14, edge)
  for (const t of [-1, 1]) {
    const a = x + t * 0.79
    box(a - 0.776, 0.11, -0.5, a + 0.776, 5.47, -0.464, stone)
    for (const u of [a - 0.35, a + 0.35]) for (const y of [0.4, 1.65, 2.9, 4.15]) {
      panel(face, u - 0.29, y, u + 0.29, y + 1.07, -0.45, ash)
      panel(face, u - 0.225, y + 0.068, u + 0.225, y + 1.005, -0.44, stone)
    }
    // The leaves sit behind the outer jamb, not proud of its face.
    const jamb = x + t * 1.83
    box(jamb - 0.23, 0.11, -0.56, jamb + 0.23, 5.73, -0.19, stone)
    scroll(f, x, t)
    pilaster(f, x + t * 4.51)
  }
  box(x - 0.32, 6.86, -0.84, x + 0.32, 7.64, -0.26, stone)
  turned(f, x, -0.49, {
    segments: 8, color: stone,
    profile: [[7.64, 0.23], [7.8, 0.11], [8.99, 0.29], [9.14, 0.3], [9.27, 0.1], [9.62, 0.068]],
  })
  box(0, 12.52, -0.04, w, 13.38, 0.24, stone)
  box(0, 13.36, -0.04, w, 13.55, 0.36, edge)
  gable(face, x, 5.38, 13.52, 16.32, 0.23, brick)
  for (const t of [-1, 1]) face([[x + t * 5.38, 13.52, 0.23], [x, 16.32, 0.23],
    [x, 16.32, -0.16], [x + t * 5.38, 13.52, -0.16]], ash)
  disk(face, x, 14.45, 0.51, 0.27)
  for (let j = 0; j < 4; j++) {
    const p = j * Math.PI / 2
    const pt = (u, v) => [x + u * Math.cos(p) - v * Math.sin(p), 14.45 + u * Math.sin(p) + v * Math.cos(p), 0.31]
    face([pt(0.42, -0.066), pt(0.42, 0.066), pt(0.84, 0.12), pt(0.84, -0.12)], stone)
  }
}

// The corners of the brick lantern step in between two projecting strips.
// The thin pale course wraps each strip at the top of the inset field.
function towerPier(wall, t, lo, head, hi) {
  const l = t * 2.89, r = t * 3.96
  const course = (y, h, z, color, side) => {
    panel(wall, l, y, r, h, z, color)
    for (const a of [l, r]) wall([[a, y, 0], [a, y, z], [a, h, z], [a, h, 0]], side)
  }
  course(lo, head, 0.19, brick, dark)
  course(head, head + 0.17, 0.24, stone, ash)
  course(head + 0.17, hi, 0.13, brick, dark)
  const soffit = (y, z, back) => wall([[l, y, z], [r, y, z], [r, y, back], [l, y, back]], ash)
  soffit(head, 0.24, 0.19)
  soffit(head + 0.17, 0.24, 0.13)
}

function tower(f, fit) {
  const { box, face } = f, [x, d, tip] = fit.spire
  const [base, lower, round, bell, crown] = fit.tiers
  const square = (r, lo, hi, color) => box(x - r, lo, -d - r, x + r, hi, -d + r, color)
  square(4.46, 13.55, base, brick)
  square(4.61, base - 0.28, base, stone)
  square(4.32, base, 19.33, brick)
  square(4.41, 19.28, 19.48, edge)
  square(4.33, lower - 0.24, lower, stone)
  square(3.61, lower, round, brick)
  square(3.79, round - 0.27, round, stone)
  square(2.97, round, round + 0.46, stone)
  square(3.15, bell - 0.37, bell, edge)
  square(2.55, bell, crown, stone)
  square(2.67, crown - 0.23, crown, edge)
  for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const at = (radius) => (pts, ...args) => face(pts.map(([a, y, b]) =>
      [x + a * u + (radius + b) * v, y, -d - a * v + (radius + b) * u]), ...args)
    for (const [r, lo, hi, w, spring, rise, color] of [
      [4.18, 19.48, lower - 0.24, 1.86, 24.04, 1.83, brick],
      [2.86, round + 0.46, bell - 0.37, 1.06, 35.69, 1.25, stone],
    ]) {
      const wall = at(r)
      for (const sign of [-1, 1]) {
        panel(wall, sign * w, lo, sign * r, hi, 0, color)
        if (r > 4) towerPier(wall, sign, lo, spring + rise + 0.18, hi)
        else {
          panel(wall, sign * (r - 0.77), lo, sign * r, hi, 0.094, edge)
          panel(wall, sign * (r - 0.92), spring + rise, sign * r, spring + rise + 0.17, 0.13, stone)
        }
      }
      panel(wall, -w, lo, w, lo + 0.43, 0, color)
      recess(wall, 0, w, lo + 0.43, spring, rise, 0.26, hi, color, true)
    }
    disk(at(3.61), 0, 30.02, 0.944, 0.066)
    // Turned finials on the two brick stages.
    for (const [r, h, scale] of [[4.11, base, 1], [3.71, lower, 0.56]]) {
      const levels = [[0, 0.34], [0.19, 0.41], [0.43, 0.21], [0.94, 0.46], [1.13, 0.36], [1.29, 0.11], [1.54, 0.082]]
      const pt = (i, [b, w]) => [x + r * (u + v) + w * scale * Math.cos(i * Math.PI / 4), h + b * scale,
        -d + r * (u - v) + w * scale * Math.sin(i * Math.PI / 4)]
      for (let i = 0; i < 8; i++) for (let k = 1; k < levels.length; k++) {
        const a = levels[k - 1], b = levels[k]
        face([pt(i, a), pt(i + 1, a), pt(i + 1, b), pt(i, b)], i < 4 ? stone : ash)
      }
    }
    face([[-2.17, crown, 0], [2.17, crown, 0], [0, tip, 0]].map(([a, y]) => {
      const w = y === tip ? 0 : 2.17
      return [x + a * u + w * v, y, -d - a * v + w * u]
    }), u - v > 0 ? edge : stone, 5)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, length: w } = f
  const plan = frontPlan(ring)
  const skew = (plan[2][0] - w) / -plan[2][1]
  const side = (pts, ...args) => face(pts.map(([x, y, z]) => [w + skew * x + z, y, -x]), ...args)
  sanctuary(f, side, plan, fit)
  entry(f)
  tower(f, fit)
}
