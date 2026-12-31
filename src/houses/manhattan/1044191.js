import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'

const stone = 0xd4cbbd, shade = 0xa29a91, joint = 0x857b70
const plinth = 0x684d48, bronze = 0x75483b, gold = 0xcaa45b, dark = 0x382b2b
const brass = 0x997440, glass = 0x474655, frame = 0x49434a
const grade = -0.68

function limestone(f, l, r, h) {
  panel(f, l, -0.5, r, 0.93, 0, stone)
  f.box(l, -0.3, -0.01, r, 0.93, 0.042, plinth)
  f.box(l, h - 0.075, -0.03, r, h + 0.01, 0.044, shade)
  // Subtle changes between the slabs read better from across the
  // intersection than subpixel lines laid over the whole wall.
  const n = Math.max(1, Math.round((r - l) / 1.15))
  const course = (h - 0.9 - 0.93) / 11
  const colors = [stone, 0xd9d0c1, 0xd6cebe, 0xcfc6b8, 0xd2cbbf]
  for (let i = 0; i < n; i++) {
    const a = l + (r - l) * i / n, b = l + (r - l) * (i + 1) / n
    panel(f, a, h - 0.9, b, h, 0, i % 2 ? 0xe7dfce : 0xe5dcca)
    for (let j = 0; j < 11; j++) {
      const y = 0.93 + course * j
      const light = j === 10 ? 0.91 : j === 9 ? 0.96 : 1
      panel(f, a, y, b, y + course, 0, colors[(i * 3 + j * j + i * j) % 5], 0, light)
    }
  }
}

function board(f, x, w) {
  f.box(x - w, 0.95, -0.02, x + w, 2.28, 0.083, dark)
  panel(f, x - w + 0.04, 1, x + w - 0.04, 2.24, 0.094, 0x32303b)
  panel(f, x - w + 0.04, 2.16, x + w - 0.04, 2.19, 0.102, gold)
}

function street(f, { parapet, portals, canopy }) {
  const { box, face } = f
  const [[a, b, head], [p, q, beam]] = portals
  limestone(f, 0, a, parapet)
  limestone(f, b, p, parapet)
  limestone(f, q, f.length, parapet)
  for (const [l, r, y] of portals) {
    const end = l === a ? parapet : 5.44
    if (end < parapet) panel(f, l, end, r, parapet, 0, stone)
    panel(f, l, y, r, end, 0, bronze)
    for (const u of [l, r - 0.06]) box(u, y, 0, u + 0.06, end, 0.086, brass)
    for (let i = 1; i <= 3; i++) {
      const x = l + (r - l) * i / 4
      box(x - 0.019, y, 0, x + 0.019, end, 0.035, plinth)
    }
    const outline = [[l, -0.45], [r, -0.45], [r, y], [l, y]]
    for (let i = 0; i < 4; i++) {
      const start = outline[i], finish = outline[(i + 1) % 4]
      face([[...start, 0], [...finish, 0], [...finish, -0.5], [...start, -0.5]], joint)
    }
  }
  const x = (a + b) / 2
  panel(f, a, -0.45, b, head, -0.49, dark)
  for (const u of [a + 0.05, x + 0.03]) {
    box(u, -0.11, -0.49, u + (b - a) / 2 - 0.08, head - 0.15, -0.421, 0x2c2426)
  }
  for (const u of [x - 0.105, x + 0.105]) box(u - 0.023, 0.71, -0.43, u + 0.023, 1.27, -0.33, gold)
  const [l, r, y, projection] = canopy
  box(l, y - 0.21, -0.16, r, y, projection, brass)
  box(l - 0.035, y - 0.058, -0.16, r + 0.035, y + 0.05, projection + 0.04, dark)
  for (const u of [a - 0.16, b + 0.16]) {
    box(u - 0.093, 1.63, 0, u + 0.093, 2.58, 0.14, bronze)
    box(u - 0.05, 1.79, 0.13, u + 0.05, 2.49, 0.205, gold)
  }
  panel(f, p, -0.45, q, beam, -0.165, 0xa77944)
  for (let i = 1; i < 12; i++) {
    const u = p + (q - p) * i / 12
    panel(f, u - 0.014, 0, u + 0.014, beam, -0.15, 0x815934)
  }
  const mid = (p + q) / 2
  box(mid - 0.28, 0.62, -0.16, mid + 0.28, 1.78, -0.065, gold)
  panel(f, mid - 0.21, 0.73, mid + 0.21, 1.69, -0.058, 0x28232a, 9.375)
  box(p - 0.064, beam, -0.18, q + 0.064, beam + 0.14, 0.126, dark)
  board(f, 1.21, 0.4)
}

// Two light arrises flank a dark groove. The continuous horizontal rails
// close the ends of the section above and below each aperture.
function screenRib(f, x, y, half, h) {
  const edge = 0.36, crease = 0.255
  const profile = [
    [-half, -0.09], [-half, edge], [-0.05, edge], [0, crease],
    [0.05, edge], [half, edge], [half, -0.09],
  ]
  for (let i = 0; i < profile.length - 1; i++) {
    const [a, z] = profile[i], [b, d] = profile[i + 1]
    f.face([[x + a, y, z], [x + b, y, d], [x + b, h, d], [x + a, h, z]],
      0xada598, 0, [0.63, 1, 0.72, 0.62, 1, 0.57][i])
  }
}

function avenue(f, { parapet, annex, screen, depth }) {
  const { length, box } = f
  const span = length - depth
  // Two deep joints separate the central field from its narrow returns.
  let start = span
  for (const x of [span + 2.58, length - 2.82]) {
    limestone(f, start, x - 0.033, parapet)
    start = x + 0.033
    rectReveal(f, x - 0.033, 0.93, start, parapet, { to: -0.046, color: shade })
    panel(f, x - 0.033, 0.93, start, parapet, -0.046, joint)
    panel(f, x - 0.033, -0.5, start, 0.93, 0, plinth)
  }
  limestone(f, start, length, parapet)
  const lamp = span + 7.73
  box(lamp - 0.048, parapet - 0.06, -0.1, lamp + 0.048, parapet + 0.14, 0.48, joint)
  box(lamp - 0.31, parapet + 0.08, 0.4, lamp + 0.31, parapet + 0.18, 0.83, frame)
  box(lamp - 0.24, parapet + 0.027, 0.43, lamp + 0.24, parapet + 0.08, 0.79, 0xffdd9c)
  board(f, span + 1.19, 0.36)
  board(f, length - 1.45, 0.47)
  // At grade the dark right opening recedes under the screen.
  box(0, -0.49, -0.84, 9.55, 2.76, -0.09, shade)
  box(span - 0.07, -0.46, -0.79, span, 2.76, 0, shade)
  box(9.55, -0.46, -0.81, span, 2.76, -0.77, dark)
  for (const x of [9.7, 10.79]) {
    panel(f, x, 0.19, x + 1, 2.35, -0.743, glass, 9.375)
    for (let i = 1; i < 4; i++) {
      const p = x + i / 4
      box(p - 0.022, 0.19, -0.76, p + 0.022, 2.35, -0.68, frame)
    }
  }
  box(0, 2.76, -0.84, span, 3.58, 0.1, frame)
  const [x0, pitch, top, step] = screen
  box(0, 3.58, -0.8, span, 14.46, -0.09, 0x564f4b)
  // Alternate tall window ranks with lower, wider, half-pitch voids.
  const right = x0 + pitch * 12.5 + 0.135
  const concrete = 0xada598
  for (let row = 0; row < 5; row++) {
    const y = top - step * row
    for (let i = 0; i < 13; i++) {
      const x = x0 + pitch * i
      panel(f, x - 0.41, y - 0.56, x + 0.41, y + 0.56, -0.073, glass, 9.375)
      box(x - 0.023, y - 0.56, -0.082, x + 0.023, y + 0.56, -0.061, frame)
      screenRib(f, x + pitch / 2, y - 0.55, 0.135, y + 0.55)
    }
    box(0, y - 0.55, -0.09, x0 - pitch / 2 + 0.135, y + 0.55, 0.36, concrete)
  }
  for (let row = 0; row <= 5; row++) {
    const y = top + (0.5 - row) * step
    for (let i = 0; i < 13; i++) {
      const x = x0 + pitch * i
      screenRib(f, x, y - 0.221, 0.166, y + 0.221)
      if (i < 12) panel(f, x + 0.166, y - 0.221, x + pitch - 0.166, y + 0.221, -0.075, 0x373338)
    }
    for (const a of [-1, 1]) {
      const l = y + a * 0.221, r = y + a * (step / 2 - 0.55)
      box(0, Math.min(l, r), -0.09, right, Math.max(l, r), 0.36, concrete)
    }
  }
  // Broad heads stop below the clerestory; much narrower feet hang
  // between the tall openings over the dark ground-floor band.
  const crown = top + step - 0.55, foot = top - 5 * step + 0.55
  box(0, crown, -0.1, right, 14.46, 0, shade)
  bars(f, { x: x0, count: 13, pitch }, [[0.43, crown, 13.94, -0.025, 0.36, concrete]])
  bars(f, { x: x0, first: 0.5, count: 13, pitch }, [[0.135, 3.68, foot, -0.09, 0.36, concrete]])
  box(right, 3.58, -0.12, span, 14.46, 0.021, shade)
  box(0, 14.46, -0.8, span, annex, -0.51, frame)
  panel(f, 0, 14.46, span, annex, -0.49, 0x88939b, 9.375)
  for (let i = 0; i <= 14; i++) {
    const x = (span - 0.12) * i / 14
    box(x, 14.46, -0.52, x + 0.12, annex, -0.372, frame)
  }
  for (const y of [14.46, 15.53, 16.19, annex - 0.12]) box(0, y, -0.51, span, y + 0.081, -0.38, frame)
}

function shell(f, { parapet, annex, east, west, depth, raised }) {
  const { box, face, length } = f
  // The annex returns are not quite parallel and a narrow notch cuts
  // the southwest corner. Keep these intersections in the street frame.
  const side = d => [length - 0.20482 * d / 26.72914, -d]
  const eastEdge = d => [0.0384 * d / 30.99198, -d]
  const corner = side(26.72914), inner = [30.1727, -26.86996]
  const foot = [30.01908, -30.91517], far = eastEdge(30.99198)
  const at = ([x, z], h) => [x, h, z]
  const roof = (p, q, r, s, h) => face([p, q, r, s].map(v => at(v, h)), 0x857d76, 5)
  function wall(p, q, h, y = -0.5, color = 0x9e594b) {
    face([at(p, y), at(q, y), at(q, h), at(p, h)], color)
  }
  wall(side(0), side(depth), parapet)
  wall(side(depth), corner, annex)
  wall(corner, inner, annex)
  wall(inner, foot, annex)
  wall(foot, far, annex)
  wall(eastEdge(depth), side(depth), annex, west)
  const join = [eastEdge(depth)[0] + 0.51, -depth]
  const split = [inner[0], -depth]
  const back = [far[0] + 0.51, far[1]]
  roof(join, split, inner, back, annex)
  roof(split, side(depth), corner, inner, annex)
  face([at(inner, annex), at(foot, annex), at(back, annex)], 0x857d76, 5)
  const a = eastEdge(0), b = side(0), c = [side(0.5)[0] - 0.45, -0.5], d = [0.45, -0.5]
  const e = [eastEdge(depth)[0] + 0.45, -depth], g = [side(depth)[0] - 0.45, -depth]
  const l = [15.54, -0.5], r = [15.54, -depth]
  roof(a, b, c, d, parapet)
  roof(a, d, e, eastEdge(depth), parapet)
  roof(b, side(depth), g, c, parapet)
  wall(d, e, parapet, east, shade)
  wall(d, l, parapet, east, shade)
  wall(l, c, parapet, west, shade)
  wall(c, g, parapet, west, shade)
  wall(l, r, east, west, shade)
  roof(d, l, r, e, east)
  roof(l, c, g, r, west)
  for (const [x, y, p, q, h] of raised) {
    box(x, y < depth ? west : annex, -q, p, h - 0.1, -y, joint)
    box(x - 0.037, h - 0.1, -q - 0.037, p + 0.037, h, -y + 0.037, shade, 5)
  }
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], grade)
  street(front, fit)
  avenue(rowFrame(batch, ring[5], ring[0], grade), fit)
  shell(front, fit)
}
