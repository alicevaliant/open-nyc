import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { cappedSteps } from '../../kit/entrances.js'
import { panel } from '../../kit/panel.js'
import { frontPlan } from '../../kit/plan.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'

const paint = {
  cream: 0xc9b590, creamReveal: 0xa48e70, limestone: 0xc9b59a, litStone: 0xd7c4a6,
  rust: 0x846053, plinth: 0xa2816b, chestnut: 0x795345, plainSide: 0x745547,
  brickDark: 0x694639, deepBrick: 0x52392e, fanBrick: 0x8a6450,
  brownSill: 0x795649, wood: 0x743e27, woodEdge: 0x975638, woodInset: 0x582b1c,
  iron: 0x2a211e, sash: 0x362e2a, bronze: 0x9b784a, glass: 0x3b4448,
  inkGlass: 0x242729, shade: 0xc9c8a4, shadeLight: 0xd3c8aa,
  roof: 0x52504b, cap: 0x403630,
}
const pi = Math.PI, segments = 18, glassKind = 9.375

function aperture(x, bottom, radius, spring, rise = 0) {
  return { x, bottom, radius, spring, rise, segments }
}

function archPoint({ x, radius, spring, rise }, a, offset, z) {
  return [x + (radius + offset) * Math.cos(a), spring + (rise + offset) * Math.sin(a), z]
}

function outline(o) {
  const { x, bottom, radius, spring, rise } = o
  const points = [[x - radius, bottom], [x + radius, bottom]]
  if (!rise) return points.concat([[x + radius, spring], [x - radius, spring]])
  for (let i = 0; i <= segments; i++) points.push(archPoint(o, i * pi / segments, 0, 0).slice(0, 2))
  return points
}

// Each wall course is cut around its actual openings, not drawn over glazing.
function wallPanel(f, width, bottom, top, color, openings = []) {
  const points = [[0, bottom], [width, bottom], [width, top], [0, top]]
  const starts = []
  for (const o of openings) {
    starts.push(points.length)
    points.push(...outline(o))
  }
  const ids = earcut(points.flat(), starts)
  for (let i = 0; i < ids.length; i += 3) {
    f.face(ids.slice(i, i + 3).map(i => [...points[i], 0]), color, brickFace)
  }
}

function reveal(f, o, depth, color) {
  const points = outline(o)
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]
    f.face([[...p, 0], [...q, 0], [...q, depth], [...p, depth]], color, 0, 0.86)
  })
}

// Same winding and edge light as rowFrame.box; leave out buried faces.
function trim(f, l, y, z, r, h, d, color, hidden = ['back']) {
  const ring = t => [[l, y, t], [r, y, t], [r, h, t], [l, h, t]]
  const front = ring(d), back = ring(z)
  f.face(front, color)
  if (!hidden.includes('back')) f.face(back, color, 0, 0.82)
  for (const [i, edge] of ['bottom', 'right', 'top', 'left'].entries()) {
    if (hidden.includes(edge)) continue
    const j = (i + 1) % 4
    f.face([front[i], front[j], back[j], back[i]], color, 0, [0.56, 0.83, 1.06, 0.74][i])
  }
}

function thickness(f, points, back, front, color, embedded = false) {
  const a = points.map(p => [...p, front]), b = points.map(p => [...p, back])
  f.face(a, color)
  if (!embedded) f.face([...b].reverse(), color, 0, 0.84)
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length
    f.face([a[i], b[i], b[j], a[j]], color, 0, 0.82)
  }
}

// Solid square-section metal or woodwork swept in a facade or cheek plane.
function stroke(f, points, radius, color, { cheek = false, flush = false } = {}) {
  // In a flush frame the fourth side touches the glass along its entire length.
  const sections = points.map((p, i) => {
    const before = points[Math.max(i - 1, 0)], after = points[Math.min(i + 1, points.length - 1)]
    const dx = after[0] - before[0], dy = after[1] - before[1]
    const k = radius / Math.hypot(dx, dy), u = -dy * k, v = dx * k
    return [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([s, t]) => {
      const [a, b, c] = [p[0] + u * s, p[1] + v * s, p[2] + radius * t]
      return cheek ? [c, b, a] : [a, b, c]
    })
  })
  const face = (pts, light = 1) => f.face(cheek ? pts : pts.reverse(), color, 0, light)
  face([...sections[0]].reverse(), 0.85)
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    for (let j = 0; j < (flush ? 3 : 4); j++) {
      const k = (j + 1) % 4
      face([a[j], a[k], b[k], b[j]], [0.75, 1.05, 0.83, 0.67][j])
    }
  }
  face([...sections.at(-1)], 0.85)
}

function rollArch(f, o, offset, width, z, color, base = 0) {
  const reverse = { face: (p, c) => f.face(p.reverse(), c) }
  archHead(reverse, o, ({ band }) => {
    band(offset, base, offset, z - 0.024, color)
    band(offset, z - 0.024, offset + 0.024, z, color)
    band(offset + 0.024, z, offset + width - 0.024, z, color)
    band(offset + width - 0.024, z, offset + width, z - 0.024, color)
    band(offset + width, z - 0.024, offset + width, base, color)
  })
}

function archBricks(f, o, offset, width, z, count, colors) {
  for (let i = 0; i < count; i++) {
    const a = i * pi / count + 0.014, b = (i + 1) * pi / count - 0.014
    const inner = a => archPoint(o, a, offset, z)
    const outer = a => archPoint(o, a, offset + width, z)
    thickness(f, [inner(a), outer(a), outer(b), inner(b)].map(p => p.slice(0, 2)),
      z - 0.034, z, colors[i % colors.length], true)
  }
}

function fan(f, o, z, ornament) {
  archHead(f, o, ({ fan }) => fan(z, paint.inkGlass, glassKind))
  const { x, radius, spring, rise } = o
  const edge = { ...o, radius: radius - 0.036, rise: rise - 0.034 }
  const pts = Array.from({ length: 13 }, (_, i) => archPoint(edge, i * pi / 12, 0, z + 0.018))
  stroke(f, pts, 0.018, paint.sash, { flush: true })
  if (!ornament) {
    stroke(f, [[x, spring, z + 0.018], [x, spring + rise - 0.03, z + 0.018]], 0.017, paint.sash)
    return
  }
  const ribs = { ...o, radius: radius * 0.75, rise: rise * 0.77 }
  const hub = [x, spring + 0.026, z + 0.026]
  for (let i = 1; i <= 5; i++) {
    const a = i * pi / 6, tip = archPoint(ribs, a, 0, z + 0.026)
    const knee = tip.map((v, j) => v * 0.60 + hub[j] * 0.40)
    stroke(f, [hub, tip], 0.014, paint.limestone)
    const curl = archPoint(ribs, a - 0.20, -0.041, z + 0.026)
    stroke(f, [knee, curl], 0.011, paint.creamReveal)
  }
  const hubArc = { x, radius: radius * 0.22, spring, rise: rise * 0.23 }
  const small = Array.from({ length: 7 }, (_, i) => archPoint(hubArc, i * pi / 6, 0, z + 0.03))
  stroke(f, small, 0.017, paint.limestone)
}

function sill(f, o, color, end = 0.09) {
  const { x, radius, bottom: y } = o, l = x - radius - 0.105, r = x + radius + 0.105
  trim(f, l + 0.038, y - 0.128, -0.05, r - 0.038, y - 0.060, end - 0.026, color, ['back', 'top'])
  trim(f, l, y - 0.060, -0.06, r, y, end, color)
}

function jambFrame(f, o, depth, facing, border = 0.048) {
  const { x, radius, spring: y, bottom: b } = o, l = x - radius, r = x + radius
  const buried = o.rise ? ['back', 'bottom'] : ['back', 'bottom', 'top']
  trim(f, l, b, depth - 0.015, l + border, y, depth + 0.04, facing, [...buried, 'left'])
  trim(f, r - border, b, depth - 0.015, r, y, depth + 0.04, facing, [...buried, 'right'])
  trim(f, l + border, b, depth - 0.015, r - border, b + border, depth + 0.037, facing,
    ['back', 'bottom', 'left', 'right'])
  // The top rail projects above the jambs into a fan, but into masonry at a flat head.
  trim(f, l + border, y - border, depth - 0.015, r - border, y + 0.015, depth + 0.037, facing,
    o.rise ? ['back'] : ['back', 'left', 'right', 'top'])
}

function parlor(f, o) {
  const { x, radius, spring: y, bottom: b } = o, l = x - radius, r = x + radius
  const z = -0.173
  reveal(f, o, z, paint.creamReveal)
  jambFrame(f, o, z, paint.sash)
  panel(f, l + 0.038, b + 0.039, r - 0.038, y, z, paint.glass, glassKind)
  fan(f, o, z, false)
  panel(f, l + 0.052, b + 0.058, r - 0.052, b + 1.12, z + 0.009, paint.shade)
  trim(f, l + 0.051, b + 1.12, z - 0.005, r - 0.051, b + 1.166, z + 0.022, paint.shadeLight)
  trim(f, l, b + 0.80, z - 0.011, r, b + 0.855, z + 0.041, paint.sash, ['back', 'left', 'right'])
  sill(f, o, paint.brownSill, 0.116)
  rollArch(f, o, 0, 0.18, 0.088, paint.creamReveal)
  archBricks(f, o, 0.024, 0.135, 0.105, 11, [paint.limestone, 0xbca587, 0xc0aa89])
  for (const side of [-1, 1]) {
    const c = x + side * (radius + 0.079)
    trim(f, c - 0.078, y - 0.086, -0.01, c + 0.078, y + 0.024, 0.138, paint.limestone)
  }
  const crown = y + o.rise
  thickness(f, [[x - 0.058, crown - 0.006], [x + 0.058, crown - 0.006],
    [x + 0.093, crown + 0.235], [x - 0.093, crown + 0.235]], 0.057, 0.171, paint.litStone)
}

function upperSash(f, o, tier, center) {
  const { x, radius, spring: y, bottom: b } = o
  const l = x - radius, r = x + radius, z = -0.163
  const meeting = b + 0.86
  reveal(f, o, z, paint.deepBrick)
  jambFrame(f, o, z, paint.sash)
  panel(f, l + 0.041, b + 0.04, r - 0.041, meeting, z + 0.012, paint.glass, glassKind)
  dividedLight(f, l + 0.044, meeting, r - 0.044, y, z, paint.glass, {
    trim: 0x50403a, edges: false,
    bars: [{ columns: 3, z: z + 0.017, half: 0.012 }, { rows: 2, z: z + 0.020, half: 0.014 }],
  })
  trim(f, l, meeting - 0.031, z, r, meeting + 0.032, z + 0.039, paint.sash, ['back', 'left', 'right'])
  sill(f, o, paint.brownSill)
  if (o.rise) {
    fan(f, o, z, true)
    const band = center ? 0.25 : 0.107
    rollArch(f, o, 0.007, band, center ? 0.143 : 0.073, center ? paint.brickDark : paint.fanBrick)
    if (center) {
      archBricks(f, o, 0.053, 0.086, 0.159, 17, [paint.fanBrick, paint.brickDark, 0x815741])
      rollArch(f, o, 0.258, 0.067, 0.079, paint.fanBrick)
    }
  } else {
    trim(f, l - 0.035, y, -0.018, r + 0.035, y + 0.097, 0.059, paint.brownSill)
  }
  if (tier === 0) {
    const guard = b + 0.29
    trim(f, l, guard, -0.072, r, guard + 0.027, -0.031, paint.iron, ['left', 'right'])
    trim(f, l, b + 0.047, -0.072, r, b + 0.070, -0.031, paint.iron, ['left', 'right'])
    for (let i = 1; i < 9; i++) {
      const cx = l + i * radius * 2 / 9
      trim(f, cx - 0.010, b + 0.05, -0.070, cx + 0.010, guard, -0.041, paint.iron, ['bottom', 'top'])
    }
  }
}

function mockPanel(f, l, b, r, t, depth) {
  trim(f, l, b, depth - 0.023, r, t, depth, paint.woodEdge)
  trim(f, l + 0.043, b + 0.043, depth - 0.015, r - 0.043, t - 0.043,
    depth + 0.015, paint.woodInset)
  trim(f, l + 0.070, b + 0.070, depth - 0.010, r - 0.070, t - 0.070,
    depth + 0.029, paint.wood)
}

function doorway(f, o) {
  const { x, radius, spring: y, bottom: b } = o, l = x - radius, r = x + radius
  const z = -0.286, transom = y - 0.49
  const { box } = f
  reveal(f, o, z, paint.creamReveal)
  jambFrame(f, o, z, paint.woodInset, 0.084)
  box(l + 0.08, b, z - 0.04, r - 0.08, transom, z + 0.010, paint.wood)
  box(l + 0.09, transom - 0.054, z - 0.023, r - 0.09, transom + 0.042,
    z + 0.071, paint.woodInset)
  dividedLight(f, l + 0.084, transom, r - 0.084, y - 0.05, z, paint.inkGlass, {
    trim: paint.sash, edges: false, bars: [{ columns: 3, z: z + 0.025, half: 0.012 }],
  })
  mockPanel(f, x - 0.405, b + 0.16, x - 0.03, b + 0.64, z + 0.024)
  mockPanel(f, x + 0.03, b + 0.16, x + 0.405, b + 0.64, z + 0.024)
  mockPanel(f, x - 0.397, b + 0.76, x + 0.397, transom - 0.14, z + 0.024)
  box(x - 0.20, b + 0.98, z + 0.046, x + 0.20, transom - 0.26, z + 0.075, paint.woodEdge)
  panel(f, x - 0.164, b + 1.03, x + 0.164, transom - 0.309, z + 0.079,
    paint.inkGlass, glassKind)
  const filigree = z + 0.101
  stroke(f, [[x, b + 1.06, filigree], [x, transom - 0.32, filigree]], 0.012, paint.iron)
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const mid = b + 1.18 + i * 0.32
      stroke(f, [[x, mid - 0.165, filigree], [x + dir * 0.109, mid - 0.039, filigree],
        [x + dir * 0.108, mid + 0.083, filigree], [x, mid + 0.16, filigree]], 0.012, paint.iron)
    }
  }
  box(x + 0.30, b + 0.86, z + 0.03, x + 0.367, b + 1.065, z + 0.072, paint.woodInset)
  box(x + 0.302, b + 0.986, z + 0.062, x + 0.374, b + 1.029, z + 0.093, paint.bronze)
  box(l - 0.06, b - 0.077, z - 0.025, r + 0.06, b, 0.212, 0xe1ddd2)

  const headTop = y + 0.66, topHalf = radius + 0.29, count = 13
  const headLow = y - 0.011, lowHalf = radius + 0.053
  const wedge = (half, i) => x + half * (i * 2 / count - 1)
  thickness(f, [[x - lowHalf, headLow], [x + lowHalf, headLow],
    [x + topHalf, headTop], [x - topHalf, headTop]], -0.008, 0.064, paint.creamReveal)
  for (let i = 0; i < count; i++) {
    const palette = [0xb7a687, 0xc5ae8e, 0xc6b799, 0xc0aa87]
    const key = i === (count - 1) / 2
    thickness(f, [[wedge(lowHalf, i) + 0.009, headLow], [wedge(lowHalf, i + 1) - 0.009, headLow],
      [wedge(topHalf, i + 1) - 0.009, headTop], [wedge(topHalf, i) + 0.009, headTop]],
      0.048, key ? 0.145 : 0.085, key ? paint.litStone : palette[i % palette.length], true)
  }
  lantern(f, r + 0.24, 4.47)
}

function lantern(f, x, y) {
  f.box(x - 0.058, y - 0.155, 0.008, x + 0.058, y + 0.09, 0.048, paint.iron)
  f.box(x - 0.035, y + 0.155, 0.01, x + 0.035, y + 0.20, 0.146, paint.iron)
  f.box(x - 0.066, y - 0.139, 0.073, x + 0.066, y - 0.084, 0.198, paint.iron)
  f.box(x - 0.057, y - 0.086, 0.091, x + 0.057, y + 0.111, 0.179, 0xbfb18c)
  thickness(f, [[x - 0.092, y + 0.112], [x + 0.092, y + 0.112],
    [x + 0.044, y + 0.187], [x - 0.044, y + 0.187]], 0.045, 0.207, paint.iron)
  for (const s of [-1, 1]) {
    const a = x + s * 0.058
    f.box(a - 0.010, y - 0.101, 0.165, a + 0.010, y + 0.121, 0.203, paint.iron)
  }
}

function stoop(f, height) {
  const left = 0.165, right = 1.825, start = 0.875, risers = 13, run = 0.295
  const brownstone = 0x84685b, tread = 0x9d7b6c, t = 0.063
  // Each riser abuts the previous step and sits beneath its own projecting cap.
  const steps = {
    box(l, y, z, r, h, d, color) {
      if (color === brownstone) trim(f, l, y, z, r, h, d, color, ['back', 'top'])
      else f.box(l, y, z, r, h, d, color)
    },
  }
  steps.box(left, -0.28, -0.022, right, height - t, start, brownstone)
  steps.box(left - 0.026, height - t, -0.029, right + 0.026, height, start + 0.024, tread)
  const foot = cappedSteps(steps, {
    start, height, risers, run, bottom: -0.28, thickness: t, nosing: 0.031,
    body: [left, right, brownstone], tread: [left - 0.026, right + 0.026, tread],
  })
  const topZ = 0.795, bottomZ = foot - 0.055
  const railGrade = z => height - (z - topZ) * (height - 0.14) / (bottomZ - topZ)
  const stepsY = z => height * (1 - Math.max(0, Math.ceil((z - start) / run)) / risers)
  for (const x of [left + 0.018, right - 0.018]) {
    const ironwork = (pts, radius) => stroke(f, pts.map(([z, y]) => [z, y, x]), radius, paint.iron, { cheek: true })
    for (const [offset, radius] of [[0.855, 0.034], [0.704, 0.015], [0.275, 0.022]]) {
      ironwork([[0.24, height + offset], [topZ, height + offset],
        [bottomZ, railGrade(bottomZ) + offset]], radius)
    }
    for (const z of [0.27, 0.80, 2.48, bottomZ]) {
      const h = (z < topZ ? height : railGrade(z)) + 0.865
      trim(f, x - 0.038, stepsY(z) - 0.024, z - 0.037, x + 0.038, h, z + 0.037, paint.iron, ['top', 'bottom'])
      f.box(x - 0.054, h - 0.034, z - 0.052, x + 0.054, h + 0.018, z + 0.052, paint.iron)
      trim(f, x - 0.034, h + 0.018, z - 0.033, x + 0.034, h + 0.059, z + 0.033, paint.iron, ['bottom'])
    }
    for (let i = 0; i < 9; i++) {
      const dz = (bottomZ - topZ) / 9, mid = topZ + (i + 0.5) * dz
      for (const side of [-1, 1]) {
        const offset = side === 1 ? 0.599 : 0.378
        const points = Array.from({ length: 14 }, (_, j) => {
          const a = j * 1.6 * pi / 13, r = 0.119 - 0.085 * j / 13
          const z = mid + side * r * Math.sin(a)
          return [z, railGrade(z) + offset + side * r * Math.cos(a)]
        })
        points.unshift([mid - side * 0.083, railGrade(mid - side * 0.083) + offset + side * 0.119])
        ironwork(points, 0.015)
      }
      if (i) {
        const z = mid - dz * 0.5, y = railGrade(z)
        ironwork([[z, y + 0.26], [z, y + 0.72]], 0.013)
      }
    }
    ironwork([[0.414, height + 0.277], [0.60, height + 0.47],
      [0.62, height + 0.60], [0.53, height + 0.67], [0.469, height + 0.616],
      [0.498, height + 0.558]], 0.018)
  }
}

function cellar(f, o) {
  const { x, radius, bottom, spring } = o, z = -0.161
  reveal(f, o, z, 0x654a40)
  jambFrame(f, o, z, paint.iron)
  dividedLight(f, x - radius + 0.03, bottom + 0.035, x + radius - 0.03, spring - 0.033,
    z, 0x322e2a, { trim: paint.iron, edges: false,
      bars: [{ columns: 4, z: z + 0.048, half: 0.017 }, { rows: 2, z: z + 0.042, half: 0.021 }],
    })
  trim(f, x - radius - 0.054, spring, -0.037, x + radius + 0.054, spring + 0.10, 0.057, paint.rust)
  sill(f, o, paint.rust, 0.046)
}

function redFitting(f, x, y) {
  const ring = (i, r, z) => [x + r * Math.cos(i * pi / 6), y + r * Math.sin(i * pi / 6), z]
  for (let i = 0; i < 12; i++) {
    const a = ring(i, 0.098, 0.052), b = ring(i + 1, 0.098, 0.052)
    f.face([a, b, [x, y, 0.079]], 0x923c31)
    f.face([b, a, ring(i, 0.109, 0.009), ring(i + 1, 0.109, 0.009)], 0x573c36)
  }
}

function crown(f, width, crest) {
  const buried = ['back', 'top']
  corniceBands(f, 0, width, 13.80, [
    [13.846, -0.024, 0.115, paint.brickDark],
    [13.885, -0.015, 0.071, paint.fanBrick],
  ])
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * width / 12
    trim(f, x - 0.103, 13.165, -0.017, x + 0.103, 13.350, 0.063, paint.brickDark, buried)
    trim(f, x - 0.116, 13.350, -0.020, x + 0.116, 13.505, 0.125, paint.fanBrick, buried)
    trim(f, x - 0.129, 13.505, -0.026, x + 0.129, 13.650, 0.163, paint.brickDark, buried)
    trim(f, x - 0.149, 13.650, -0.033, x + 0.149, 13.799, 0.195, paint.fanBrick)
  }
  const pitch = (width - 0.064) / 17
  for (let i = 0; i < 17; i++) {
    const o = { x: 0.032 + (i + 0.5) * pitch, radius: pitch / 2 - 0.056,
      rise: 0.071, spring: 13.992, segments: 6 }
    rollArch(f, o, 0, 0.053, 0.113, paint.brickDark)
  }
  corniceBands(f, 0, width, 14.19, [
    [14.245, -0.024, 0.068, paint.fanBrick],
    [crest - 0.177, -0.025, 0.104, paint.brickDark],
    [crest - 0.08, -0.252, 0.117, paint.cap],
    [crest - 0.027, -0.249, 0.102, paint.cap],
    [crest, -0.227, 0.081, 0x52433a],
  ])
}

function shell(f, ring, fit) {
  const [level, slope] = fit.plane, height = (_, z) => level - slope * z
  const bottom = -0.34
  const reverse = { face: (p, ...args) => f.face(p.reverse(), ...args) }
  const rim = roofCap(reverse, ring, height, paint.roof)
  const base = ring.map(([x, z]) => [x, bottom, z])
  f.face([...base].reverse(), paint.plainSide, 0, 0.53)
  for (let i = 1; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    f.face([base[i], base[j], rim[j], rim[i]], paint.plainSide, 0, i === 2 ? 0.80 : 0.92)
  }
  // The crest belongs to the front parapet; the plane continues behind it.
  const wallZ = -0.238, limit = fit.crest - 0.177
  const project = ([x, z], [u, v]) => [x + (u - x) * wallZ / (v - z), wallZ]
  const backs = [project(ring[0], ring[3]), project(ring[1], ring[2])]
  const front = [ring[0], ring[1]], up = ([x, z]) => [x, limit, z]
  const deck = ([x, z]) => [x, height(x, z), z]
  f.face([deck(backs[1]), deck(backs[0]), up(backs[0]), up(backs[1])], paint.brickDark)
  f.face([deck(backs[0]), deck(front[0]), up(front[0]), up(backs[0])], paint.plainSide)
  f.face([deck(front[1]), deck(backs[1]), up(backs[1]), up(front[1])], paint.plainSide)
  f.face([up(front[0]), up(front[1]), up(backs[1]), up(backs[0])], paint.brickDark)
  return bottom
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const plan = frontPlan(ring), w = f.length
  const bottom = shell(f, plan, fit)
  const entry = aperture(1.02, 2.46, 0.608, 5.49)
  const parlors = [aperture(2.65, 3.18, 0.437, 4.99, 0.46),
    aperture(3.83, 3.18, 0.411, 4.99, 0.435)]
  const middle = [aperture(0.85, 6.8, 0.426, 8.73),
    aperture(2.28, 6.8, 0.462, 8.72, 0.568), aperture(3.77, 6.8, 0.44, 8.73)]
  const top = [aperture(0.85, 10.0, 0.427, 11.89, 0.369),
    aperture(2.28, 10.0, 0.459, 11.89, 0.595), aperture(3.77, 10.0, 0.432, 11.89, 0.367)]
  const cellarPair = [aperture(2.65, 0.57, 0.411, 1.93), aperture(3.83, 0.57, 0.406, 1.93)]
  wallPanel(f, w, bottom, 2.295, paint.plinth, cellarPair)
  wallPanel(f, w, 2.295, 6.57, paint.cream, [entry, ...parlors])
  wallPanel(f, w, 6.57, fit.crest - 0.177, paint.chestnut, [...middle, ...top])
  corniceBands(f, 0, w, 2.188, [
    [2.253, -0.02, 0.058, 0x785346],
    [2.383, -0.02, 0.078, paint.rust],
    [2.418, -0.02, 0.070, 0x9c7462],
  ])
  corniceBands(f, 0, w, 6.438, [
    [6.489, -0.02, 0.077, 0xa89178],
    [6.557, -0.02, 0.135, paint.limestone],
    [6.585, -0.02, 0.113, paint.litStone],
  ])
  cellarPair.forEach(o => cellar(f, o))
  redFitting(f, 3.242, 1.936)
  doorway(f, entry)
  stoop(f, entry.bottom)
  parlors.forEach(o => parlor(f, o))
  middle.forEach((o, i) => upperSash(f, o, 0, i === 1))
  top.forEach((o, i) => upperSash(f, o, 1, i === 1))
  crown(f, w, fit.crest)
}
