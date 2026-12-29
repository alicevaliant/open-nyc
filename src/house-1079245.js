import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// The separately mapped bell tower is not part of this mesh.
function nave({ face }, ring, { ridge, peak, slope }) {
  const [a, b] = ring
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const unit = TILE / 4096 / Math.hypot(dx, dz)
  const top = ([x, z]) => [x, peak - slope * Math.abs(x - ridge), z]
  const foot = ([x, z]) => [x, -0.65, z]
  const [l, r, ne, step, inset, se] = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * unit,
    ((z - a[1]) * dx - (x - a[0]) * dz) * unit,
  ])
  const front = [ridge, 0]
  const back = [ridge, step[1] + (ne[1] - step[1]) * (ridge - step[0]) / (ne[0] - step[0])]
  const boundary = [r, ne, back, step, inset, se, l]
  for (let i = 1; i < boundary.length - 1; i++) {
    const p = boundary[i - 1], q = boundary[i]
    face([foot(p), foot(q), top(q), top(p)], side)
  }
  face([front, r, ne, back].map(top), slate, 0, 0.84)
  for (const tri of [[l, se, inset], [l, inset, front], [front, inset, step], [front, step, back]]) {
    face(tri.map(top), slate)
  }
  face([[se[0], 11.9, se[1]], [0, 11.9, 0], top(l), top(se)], side)
  // Close the tympanum above the cut front wall.
  for (const [p, q] of [[l, [5.88, 0]], [[12.76, 0], r]]) {
    face([[p[0], 11.4, 0], [q[0], 11.4, 0], top(q), top(p)], stone)
    const end = p === l ? q : p
    face([foot(end), [end[0], -0.65, -0.3], top([end[0], -0.3]), top(end)], brown)
  }
  // The map shaft is slightly skew to the nave. Recess only the shared strip
  // so its original wall stays visible instead of cutting diagonally through.
  for (const [l, r] of [[5.88, ridge], [ridge, 12.76]]) {
    face([[l, -0.65, -0.3], [r, -0.65, -0.3], top([r, -0.3]), top([l, -0.3])], side)
  }
}

const stone = 0x968f85, side = 0x88817a, slate = 0x59595a
const brown = 0x594338, edge = 0x705449, dark = 0x292326
const wood = 0x49332c, iron = 0x352e2b, glass = 0x303638

function plane({ face }, l, bottom, r, top, z, color, kind = 0) {
  face([[l, bottom, z], [r, bottom, z], [r, top, z], [l, top, z]], color, kind)
}

// Cut rectangular reveals first, then fill above each pointed head.
function masonry(f, top, cuts, color, center = []) {
  const levels = [...new Set([-0.65, top, ...cuts.flatMap(({ y, h }) => [y, h])])].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], ends = [0, ...center, f.length]
    for (const { x, y, h, r } of cuts) if (y <= low && high <= h) ends.push(x - r, x + r)
    ends.sort((a, b) => a - b)
    for (let j = 0; j < ends.length; j += 2) {
      const l = ends[j], r = ends[j + 1]
      plane(f, l, low, r, high, 0, color)
      for (let n = Math.floor(low / 0.23) + 1; n * 0.23 < high - 0.012; n++) {
        plane(f, l, n * 0.23, r, n * 0.23 + 0.021, 0.022, 0x80776e)
      }
    }
  }
}

function lancet(f, { x, y, h, r, spring, entry }, color) {
  const { face, box } = f
  plane(f, x - r, y, x + r, h, -0.23, entry ? wood : glass, entry ? 0 : 9.375)
  box(x - r - 0.29, y - 0.16, -0.24, x + r + 0.29, y, 0.16, brown)
  function arch(cx, radius, base, rise, width, z, surround) {
    for (const s of [-1, 1]) {
      const p = (i, add, depth) => {
        const t = i / 9
        return [cx + s * (radius + add) * (1 - t * t), base + t * (rise + add), depth]
      }
      for (let i = 0; i < 9; i++) {
        const a = p(i, 0, z), b = p(i + 1, 0, z)
        face([a, b, p(i + 1, width, z), p(i, width, z)], surround ? edge : iron)
        if (!surround) continue
        face([a, b, p(i + 1, 0, -0.23), p(i, 0, -0.23)], dark)
        face([p(i, width, 0), p(i + 1, width, 0), p(i + 1, width, z), p(i, width, z)], brown)
        const l = p(i, 0, 0), q = p(i + 1, 0, 0)
        face([[cx + s * radius, h, 0], l, q], color)
      }
    }
  }
  arch(x, r, spring, h - spring, 0.27, 0.105, true)
  for (const s of [-1, 1]) {
    const a = x + s * r
    box(Math.min(a, a + s * 0.27), y, -0.24, Math.max(a, a + s * 0.27), spring, 0.105, edge)
  }
  if (entry) {
    for (let i = -4; i <= 4; i++) {
      const u = x + i * 0.206
      box(u - 0.014, 0, -0.24, u + 0.014, 3, -0.18, dark)
    }
    box(x - r, 3, -0.24, x + r, 3.15, -0.1, brown)
    // Rounded cloth hood; limit its projection to leave the walk clear.
    const hood = (i, z) => [x - 1.46 * Math.cos(i * Math.PI / 12), 3.06 + 0.79 * Math.sin(i * Math.PI / 12), z]
    for (let i = 0; i < 12; i++) {
      face([hood(i, 0), hood(i + 1, 0), hood(i + 1, 1.34), hood(i, 1.34)], 0x692d34)
      face([[x, 3.06, 1.34], hood(i, 1.34), hood(i + 1, 1.34)], 0x59252c)
    }
    box(x - 1.46, 2.93, 0, x + 1.46, 3.06, 1.34, 0x50202a)
    return
  }
  const cross = spring - 0.3
  for (let i = -3; i <= 3; i++) {
    const u = x + i * r / 4, w = i === 0 ? 0.055 : 0.016
    box(u - w, y, -0.24, u + w, cross, -0.11, iron)
  }
  for (let t = y + 0.8; t < cross; t += 0.8) plane(f, x - r, t, x + r, t + 0.033, -0.17, dark)
  if (y < 2) {
    for (const t of [4.46, 5.01]) box(x - r, t, -0.24, x + r, t + 0.09, -0.065, iron)
  }
  for (const s of [-1, 1]) arch(x + s * r / 2, r * 0.45, cross, 0.65, 0.055, -0.1, false)
  const rose = (i, radius) => [x + radius * Math.sin(i * Math.PI / 10), spring + 0.58 + radius * Math.cos(i * Math.PI / 10), -0.078]
  for (let i = 0; i < 20; i++) face([rose(i, 0.38), rose(i + 1, 0.38), rose(i + 1, 0.446), rose(i, 0.446)], iron)
}

function cornice(f, l, r, y, rise = 0) {
  const { face } = f
  const p = (x, h, d) => [x, y + (x - l) * rise + h, d + (rise ? 0.026 : 0)]
  for (const [a, b, depth, color] of [[-0.35, -0.19, 0.08, brown], [-0.19, 0.18, 0.11, dark], [0.18, 0.32, 0.28, edge]]) {
    face([p(l, a, depth), p(r, a, depth), p(r, b, depth), p(l, b, depth)], color)
    for (const h of [a, b]) face([p(l, h, 0), p(r, h, 0), p(r, h, depth), p(l, h, depth)], brown)
  }
  for (let x = l + 0.04; x < r - 0.17; x += 0.35) {
    face([p(x, -0.13, 0.2), p(x + 0.16, -0.13, 0.2), p(x + 0.16, 0.18, 0.2), p(x, 0.18, 0.2)], edge)
    face([p(x, -0.13, 0.11), p(x, -0.13, 0.2), p(x, 0.18, 0.2), p(x, 0.18, 0.11)], brown)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68), { box } = f
  const south = rowFrame(m, ring[5], ring[0], -0.68)
  nave(f, ring, fit)
  const front = fit.axes.flatMap(x => [
    { x, y: 5.7, h: 11.37, spring: 9.96, r: 0.95 },
    { x, y: 0.03, h: 4.72, spring: 3.38, r: 0.93, entry: true },
  ])
  masonry(f, 11.4, front, stone, [5.88, 12.76])
  for (const cut of front) lancet(f, cut, stone)
  for (const [l, r, post] of [[0, 5.89, 0], [12.75, f.length, f.length - 0.69]]) {
    box(post, -0.63, -0.03, post + 0.69, 11.64, 0.145, brown)
    for (const y of [3, 5.54]) box(l, y, 0, r, y + 0.14, 0.09, brown)
    cornice(f, l, r, 11.99)
    const u = l === 0 ? 1.45 : 17.58
    box(u - 0.24, 1.67, 0, u + 0.24, 2.21, 0.08, dark)
  }
  cornice(f, 0, 5.89, 12.11, fit.slope)
  cornice(f, 12.75, f.length - 0.83, fit.peak - (12.75 - fit.ridge) * fit.slope, -fit.slope)
  const flank = fit.sideDepths.map(d => ({ x: south.length - d, y: 1.74, h: 11.31, spring: 9.74, r: 1.04 }))
  masonry(south, 11.9, flank, side)
  for (const cut of flank) lancet(south, cut, side)
  south.box(south.length - 0.68, -0.6, 0, south.length, 11.66, 0.1, brown)
  cornice(south, 0, south.length, 11.97)
}
