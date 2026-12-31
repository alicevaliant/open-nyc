import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'
import { panel } from '../../kit/panel.js'
import { sweptRail } from '../../kit/profiles.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

const siding = 0xeae8d9, white = 0xfffae9, trim = 0xd5d3bd, blue = 0x6f979e,
  shadow = 0x434144, cedar = 0x96664a, brick = 0xa65c42

// The two sash rails meet on different planes. Only the upper light
// shows six panes; the curtains obscure the lower division, if any.
function longSash(f, l, y, r, h, inset) {
  const { box } = f
  const mid = (y + h) / 2, upper = inset + 0.034
  panel(f, l, y, r, mid, inset, 0x919693, 9.25)
  sashFrame(f, l, y, r, mid, {
    stiles: [0.026, inset, inset + 0.029, trim],
    rails: [0.049, inset, inset + 0.029, trim], at: [y, mid - 0.049], inset: 0.026,
  })
  panel(f, l, mid, r, h, upper, 0x435451, 9.25)
  sashFrame(f, l, mid, r, h, {
    stiles: [0.026, upper, upper + 0.035, white],
    rails: [0.052, upper, upper + 0.035, white], at: [mid, h - 0.052], inset: 0.026,
  })
  // Close the step between the meeting rails.
  box(l, mid - 0.017, inset + 0.029, r, mid, upper + 0.035, trim)
  for (let i = 1; i <= 2; i++) {
    const x = l + (r - l) * i / 3
    box(x - 0.01, mid + 0.052, upper, x + 0.01, h - 0.052, upper + 0.024, trim)
  }
  const cross = (mid + h) / 2
  box(l + 0.026, cross - 0.009, upper, r - 0.026, cross + 0.009, upper + 0.02, trim)
  box(l - 0.105, h + 0.042, -0.01, r + 0.105, h + 0.114, 0.08, white)
  box(l - 0.138, h + 0.114, -0.014, r + 0.138, h + 0.143, 0.114, trim)
  box(l - 0.129, y - 0.098, -0.014, r + 0.129, y - 0.045, 0.105, white)
  for (const x of [l - 0.505, r + 0.088]) {
    // Raised stiles and four rails leave two tall fields and a short top one.
    const foot = y - 0.069, head = h + 0.105
    box(x, foot, 0, x + 0.417, head, 0.074, 0x587b84)
    sashFrame(f, x, foot, x + 0.417, head, {
      stiles: [0.086, 0.074, 0.104, blue], rails: [0.09, 0.074, 0.104, blue],
      at: [foot, mid - 0.19, h - 0.3, head - 0.09], inset: 0.086,
    })
    box(x + 0.06, y - 0.192, 0.04, x + 0.078, y - 0.021, 0.115, shadow)
  }
}

function screenedDoor(f, l, y, r, h, inset) {
  const { box } = f
  const t = h - 0.24, screen = 0x758687
  panel(f, l, t, r, h, inset, 0x54545b, 9.375)
  box(l, t - 0.054, inset, r, t, 0.034, white)
  // A lighter panel shows through the screen, behind the paired waist rails.
  panel(f, l, y, r, t, inset, 0x555454)
  sashFrame(f, l + 0.31, y + 1.04, r - 0.09, t - 0.28, {
    stiles: [0.036, inset, inset + 0.024, 0x666463],
    rails: [0.036, inset, inset + 0.024, 0x666463], at: [y + 1.04, t - 0.316], inset: 0.036,
  })
  sashFrame(f, l, y, r, t - 0.054, {
    stiles: [0.064, -0.1, -0.023, screen],
    rails: [0.054, -0.1, -0.023, screen], at: [y + 0.675, y + 0.83, t - 0.108], inset: 0.064,
  })
  const center = (l + r) / 2
  box(l + 0.064, y, -0.1, r - 0.064, y + 0.115, -0.023, screen)
  box(center - 0.014, y + 0.115, -0.08, center + 0.014, y + 0.675, -0.026, screen)
  box(r - 0.113, y + 0.735, -0.069, r - 0.056, y + 0.825, 0.017, 0xbca168)
}

// The shutters flank the long windows only. Short, slightly offset lights
// almost touch the soffit. The right-hand entry has a single dark transom.
function opening(f, l, y, r, h, type) {
  const { box } = f
  const inset = type === 'door' ? -0.18 : -0.095
  rectReveal(f, l, y, r, h, { from: inset, to: 0.04, color: trim, light: [0.92, 0.65, 0.65, 0.65] })
  for (const x of [l - 0.059, r]) box(x, y, -0.012, x + 0.059, h, 0.047, white)
  box(l - 0.074, y - 0.045, -0.01, r + 0.074, y, 0.094, trim)
  box(l - 0.061, h, -0.01, r + 0.061, h + 0.042, 0.058, white)
  if (type === 'door') return screenedDoor(f, l, y, r, h, inset)
  if (type === 'sash') return longSash(f, l, y, r, h, inset)
  panel(f, l, y, r, h, inset, 0x464644, 9.375)
  for (let i = 1; i <= 2; i++) {
    const x = l + (r - l) * i / 3
    panel(f, x - 0.008, y, x + 0.008, h, inset + 0.019, shadow)
  }
}

function east(f, openings, soffit) {
  const { box, length } = f
  const levels = new Set([-0.44, ...openings.flatMap(([, y, , h]) => [y, h]), soffit])
  const joints = new Set()
  for (let y = 0.51; y < soffit; y += 0.35) {
    levels.add(y)
    joints.add(y)
  }
  const rows = [...levels].sort((a, b) => a - b)
  for (let i = 1; i < rows.length; i++) {
    const y = rows[i - 1], h = rows[i]
    const cuts = [0, length]
    for (const [l, b, r, t] of openings) if (b < h && t > y) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    for (let j = 1; j < cuts.length; j += 2) {
      const l = cuts[j - 1], r = cuts[j]
      panel(f, l, y, r, h, 0, y < 0.51 ? 0x666965 : siding)
      if (joints.has(y)) panel(f, l, y, r, Math.min(h, y + 0.014), 0.008, 0xb9b6a5)
    }
  }
  for (const hole of openings) opening(f, ...hole)
  // Thin brown plaque visible low on the left; the inscription is unreadable.
  box(0.12, 1.26, 0, 0.71, 1.66, 0.048, 0x7d4323)
  panel(f, 0.139, 1.282, 0.691, 1.638, 0.055, 0xa6592f)
  lettering(f, '1128', 8.01, 2.46, 0.029, 0.23, 0.072, shadow, 1, 0)
  box(7.92, 2.01, -0.01, 8.10, 2.28, 0.121, trim)
  panel(f, 7.944, 2.04, 8.076, 2.248, 0.13, shadow)
}

function steps({ box }, y) {
  for (let i = 0; i < 4; i++) {
    const h = y * (i + 1) / 4, z = 1.68 - i * 0.277
    box(6.73, -0.31, z - (i === 3 ? 0.86 : 0.277), 8.12, h - 0.05, z, brick)
    box(6.709, h - 0.05, z - (i === 3 ? 0.86 : 0.277), 8.14, h, z + 0.024, 0xb3a895)
  }
  for (const x of [6.46, 8.12]) {
    for (let i = 0; i < 3; i++) {
      const h = 0.57 + i * 0.211, z = 1.72 - i * 0.56
      box(x, -0.38, z - 0.56, x + 0.27, h, z, brick)
      box(x - 0.02, h, z - 0.56, x + 0.29, h + 0.054, z + 0.017, trim)
    }
  }
}

// t is depth perpendicular to the two scanned ridges, not the map edge.
// Carry the unequal bends all the way around the free ends of each gable.
function gable({ face }, left, right, profile, low, color) {
  const at = (x, [t, h], dy = 0) => [x, h + dy, -t - 0.04 * x]
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i]
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.166)
    const point = (x, j, dy) => at(x, a.map((u, k) => u + (b[k] - u) * j / steps), dy)
    for (let j = 0; j < steps; j++) {
      const strip = (u, v, y, h, tint, kind) => face([
        point(left, u, y), point(right, u, y), point(right, v, h), point(left, v, h),
      ], tint, kind, b[1] > a[1] ? 1 : 0.84)
      strip(j, j + 1, 0, 0, color, 0)
      strip(j, j + 0.125, 0.009, 0.009, color === cedar ? 0x69432d : 0x5b5955, 0)
    }
    for (const x of [left, right]) {
      face([at(x, a), at(x, b), at(x, b, -0.114), at(x, a, -0.114)], white)
      face([at(x, a, -0.114), at(x, b, -0.114), at(x, [b[0], low]), at(x, [a[0], low])], siding, 0, 0.79)
    }
  }
  for (const p of [profile[0], profile.at(-1)]) {
    face([at(left, p), at(right, p), at(right, [p[0], low]), at(left, [p[0], low])], trim)
  }
  const [a, b] = [profile[0][0], profile.at(-1)[0]]
  face([at(left, [a, low]), at(right, [a, low]), at(right, [b, low]), at(left, [b, low])], trim, 0, 0.78)
}

// Both leaders turn back under the soffit. The gutter follows the skew
// of the main eave, not the plane of the front wall.
function gutter(f) {
  const edge = x => 2.03 - 0.04 * x
  const lip = [[0, 4.4], [0.084, 4.4], [0.13, 4.465], [0.13, 4.505], [0, 4.505]]
  const end = x => lip.map(([z, y]) => [x, y, edge(x) + z])
  const left = end(-0.09), right = end(8.74)
  for (let i = 1; i < lip.length; i++) {
    f.face([left[i - 1], right[i - 1], right[i], left[i]], i <= 2 ? trim : white)
  }
  for (const [a, b, c, d, e] of [left, right]) {
    f.face([a, b, c, e], trim)
    f.face([c, d, e], trim)
  }
  for (const x of [0.074, 8.529]) {
    const z = edge(x) + 0.043
    f.box(x - 0.034, -0.28, 0.35, x + 0.034, 4.047, 0.436, trim)
    sweptRail(f, x, {
      path: [[0.393, 4.01], [z, 4.197]],
      section: [[-0.032, -0.036, trim], [0.032, -0.036, trim], [0.032, 0.036, white], [-0.032, 0.036, trim]],
    })
    f.box(x - 0.034, 4.16, z - 0.034, x + 0.034, 4.4, z + 0.034, trim)
  }
}

function trellis({ box, face }) {
  for (const x of [6.07, 6.31, 6.55, 6.79, 7.03, 7.27, 7.51]) {
    box(x, 3.3, 0.081, x + 0.029, 3.737, 0.119, white)
  }
  for (const h of [3.34, 3.68]) box(6.02, h, 0.01, 7.62, h + 0.041, 0.092, white)
  for (const x of [6.05, 6.57]) box(x, 0, 0.042, x + 0.039, 3.57, 0.08, trim)
  // Masses, not a record of individual leaves in the September photograph.
  function spray(x, y, z, s) {
    for (let j = 0; j < 9; j++) {
      const p = (i, r) => [x + s * r * Math.cos(i * 0.698), y + s * r * Math.sin(i * 0.698), z]
      face([p(j, 0.77), p(j + 0.43, 1.13), p(j + 1, 0.77), [x, y, z + s * 0.84]],
        [0x45542d, 0x626e39, 0x526933][j % 3])
    }
  }
  for (let i = 0; i < 16; i++) {
    spray(6.17 + 0.124 * Math.sin(i * 2), 0.19 + 0.224 * i, 0.16, 0.52 - 0.014 * i)
  }
  for (let i = 0; i < 8; i++) spray(6.35 + i * 0.19, 3.64 - i * i * 0.008, 0.152, 0.15)
  for (const x of [0.24, 0.93, 1.56]) spray(x, 0.58 + x * 0.18, 1.42, 0.63)
}

export function draw(batch, { ring }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const { box, length } = f
  const shift = ([x, z]) => [x + 19 * 0.35 / length, z - 2 * 0.35 / length]
  const front = rowFrame(batch, shift(a), shift(b), -0.68)
  east(front, [
    [1.476, 1.717, 2.176, 3.097, 'sash'], [3.85, 1.72, 4.525, 3.09, 'sash'],
    [2.11, 3.84, 2.96, 4.255, 'attic'], [5.98, 3.85, 6.8, 4.255, 'attic'],
    [6.91, 0.95, 7.735, 3.135, 'door'],
  ], 4.30)
  // The unpaved part of this lot can drop below the standard sidewalk.
  box(0.013, -1.36, -10.025, length - 0.013, -0.43, 0.335, 0x696559)
  box(-6.75, -1.36, -9.04, -0.013, -0.43, -0.91, 0x696559)
  f.face([[-6.75, 0.022, -0.91], [8.6, 0.022, -0.91], [8.6, 0.022, 2.68], [-6.75, 0.022, 2.68]], 0x66783e)
  f.face([[-6.75, 0.022, 2.68], [8.6, 0.022, 2.68], [8.6, -1.34, 6], [-6.75, -1.34, 6]], 0x66783e)
  for (const x of [-6.75, 8.6]) {
    f.face([[x, 0.022, -0.91], [x, 0.022, 2.68], [x, -1.34, 6], [x, -1.34, -0.91]], 0x545437)
  }
  box(6.67, 0.019, 2.03, 8.15, 0.045, 2.68, 0xb4ac96)
  steps(front, 0.95)
  trellis(front)
  gutter(f)
  for (const x of [0, length]) {
    f.face([[x, -0.44, 0.35], [x, 4.30, 0.35], [x, 4.30, -10.04], [x, -0.44, -10.04]], siding, 0, 0.84)
  }
  panel(f, 0, -0.44, length, 4.30, -10.04, siding)
  gable(f, -0.09, 8.74, [
    [-2.03, 4.52], [-1.54, 4.78], [-0.72, 5.07], [1.65, 6.84],
    [4.42, 9.16], [8.1, 5.91], [10.56, 4.58],
  ], 4.30, cedar)
  box(0.04, 8.19, -4.73, 0.615, 10.25, -3.96, brick)
  box(0.005, 10.19, -4.76, 0.65, 10.29, -3.92, 0x7d4534)
  box(0.19, 10.29, -4.46, 0.43, 10.45, -4.2, brick)
  box(-0.018, 8.71, -4.76, 0.66, 9.19, -3.86, 0xb2a59a)

  // Smaller left-hand house: only the edge is in the source frame.
  box(-6.76, -0.44, -9.06, 0, 3.24, -0.89, siding)
  // Only the right edge of one sash and left stile of the door are clear.
  panel(f, -2.24, 1.42, -1.38, 2.57, -0.871, shadow)
  panel(f, -2.18, 1.47, -1.44, 2.51, -0.86, 0x637070, 9.375)
  box(-2.28, 1.37, -0.91, -1.34, 1.44, -0.775, white)
  box(-2.24, 1.98, -0.89, -1.38, 2.03, -0.82, trim)
  box(-1.08, 0.26, -0.9, -0.18, 2.59, -0.83, 0xaaa996)
  panel(f, -1.01, 2.39, -0.25, 2.55, -0.812, shadow)
  box(-1.22, -0.02, -0.906, -0.06, 0.27, -0.34, 0x968e7b)
  gable(f, -6.85, 0.04, [[0.6, 3.47], [1.6, 3.88], [5.5, 6.79], [9.37, 4.31]], 3.24, 0x85817a)
}
