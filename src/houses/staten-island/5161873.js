import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

// Voorlezer's House: +z is out toward Arthur Kill Road. The road face
// is the short edge, not the long one. The ridge runs across it.
const frame = 0xe9dfca, iron = 0x45332b, joint = 0x592e25, shutter = 0x843e33
const lap = [0x944638, 0x8d4132, 0x934335, 0x934836, 0x90402f]

function front(f) {
  const { face, box, length } = f
  // Cut the clapboard courses at each jamb. Window sizes include the casings.
  function boards(l, r, y, h) {
    panel(f, l, y, r, h, 0, joint)
    for (let i = 0; i < 26; i++) {
      const base = 0.145 + 0.215 * i
      const a = Math.max(y, base), b = Math.min(h, base + 0.205)
      if (b <= a) continue
      const z = t => 0.032 - (t - base) * 0.12
      face([[l, a, z(a)], [r, a, z(a)], [r, b, z(b)], [l, b, z(b)]], lap[i % 5])
      face([[l, a, z(a)], [r, a, z(a)], [r, a, 0], [l, a, 0]], joint)
    }
  }
  const opening = (x, b, w, h, entry) => {
    const l = x - w / 2, r = x + w / 2, y = b + h
    const t = entry ? 0.09 : 0.065
    sashFrame(f, l, b + t, r, y - t, { stiles: [t, -0.085, 0.068, frame] })
    box(l - 0.02, y - t, -0.085, r + 0.02, y, 0.086, frame)
    box(l - 0.01, b, -0.085, r + 0.01, b + t, 0.098, frame)
    const u = l + t, v = r - t, head = entry ? y - t : y - 0.535
    // The door has two strong vertical joints; the shutters have one.
    const seams = entry ? [u, 1.36, 1.67, v] : [u, u + 0.45 * (v - u), v]
    panel(f, u, b + t, v, head, -0.073, iron)
    for (let i = 1; i < seams.length; i++) {
      box(seams[i - 1] + 0.007, b + t, -0.08, seams[i] - 0.007, head, -0.052, entry ? 0x69322a : shutter)
    }
    if (entry) {
      box(v - 0.126, 1.17, -0.06, v - 0.092, 1.34, -0.012, iron)
      box(v - 0.14, 1.29, -0.02, v - 0.08, 1.34, 0.024, 0xb99663)
      return
    }
    box(u, head, -0.085, v, head + 0.058, 0.066, frame)
    panel(f, u, head + 0.058, v, y - t, -0.067, 0x344148, 9.375)
    bars(f, { x: u, count: 4, first: 1, span: v - u, divisions: 5 }, [
      [0.008, head + 0.058, y - t, -0.069, -0.039, 0x958a74],
    ])
    box(u, head + 0.244, -0.069, v, head + 0.26, -0.034, 0x827662)
    // Only the shutter above the door hangs from the left jamb.
    const left = x < 2, pivot = left ? u : v
    for (const a of [b + 0.16, head - 0.12]) {
      box(left ? u : x, a, -0.055, left ? x : v, a + 0.028, -0.031, iron)
      box(pivot - 0.023, a - 0.013, -0.04, pivot + 0.023, a + 0.041, 0.087, iron)
    }
  }
  for (const upper of [false, true]) {
    const base = upper ? 2.83 : 0.145, top = upper ? 5.41 : 2.83
    const row = upper ? [[1.61, 3.23, 0.576, 1.39], [2.96, 3.23, 0.582, 1.39], [5.37, 3.23, 0.555, 1.36]]
      : [[1.55, 0.2, 1.06, 2.04], [2.95, 0.9, 0.555, 1.38], [5.36, 0.87, 0.525, 1.36]]
    let start = 0
    for (const [x, b, w, h] of row) {
      const l = x - w / 2, r = x + w / 2
      boards(start, l, base, top)
      boards(l, r, base, b)
      boards(l, r, b + h, top)
      opening(x, b, w, h, w > 1)
      start = r
    }
    boards(start, length, base, top)
  }
  box(0, -0.46, -0.2, length, 0.145, -0.014, 0x887966)
}

// Left elevation follows ring[3] to ring[0], rear to street. Clip the
// clapboards to the underside of the fitted roof, not a straight pitch.
function gable(f, ridge, height) {
  const { length, face } = f
  const peak = height(ridge)
  function edge(y, end) {
    if (y <= height(end)) return end
    if (y >= peak) return ridge
    let a = end, b = ridge
    for (let i = 0; i < 13; i++) {
      const mid = (a + b) / 2
      if (height(mid) < y) a = mid
      else b = mid
    }
    return b
  }
  const course = i => 0.145 + i * 0.215
  const openings = [[length - 2.16, 4], [length - 5.43, 26]]
  for (let i = 0; course(i) < peak; i++) {
    const y = course(i), h = Math.min(course(i + 1), peak)
    const board = (l, r, a, b) => {
      const base = [[l, y, 0.032], [r, y, 0.032]]
      const top = a === b ? [[a, h, 0]] : [[b, h, 0], [a, h, 0]]
      face([...base, ...top], lap[i % 5])
      face([...base, [r, y, 0], [l, y, 0]], joint)
      if (l === 0) face([base[0], [l, y, 0], [l, h, 0]], joint)
      if (r === length) face([base[1], [r, y, 0], [r, h, 0]], joint)
    }
    const l = edge(y, 0), r = edge(y, length), a = edge(h, 0), b = edge(h, length)
    const cut = openings.find(([, first]) => i >= first && i < first + 5)
    if (cut) {
      board(l, cut[0] - 0.36, a, cut[0] - 0.36)
      board(cut[0] + 0.36, r, cut[0] + 0.36, b)
    } else board(l, r, a, b)
  }
  for (const [x, first] of openings) {
    const y = course(first), h = course(first + 5)
    sashFrame(f, x - 0.36, y + 0.07, x + 0.36, h - 0.07, { stiles: [0.07, -0.08, 0.04, frame] })
    sashFrame(f, x - 0.38, y, x + 0.38, h, { rails: [0.07, -0.08, 0.09, frame], at: [y, h - 0.07] })
    // A deeper recess would hide the panel behind the near jamb from the road.
    panel(f, x - 0.29, y + 0.07, x + 0.29, h - 0.07, -0.008, shutter)
  }

  // A sliver of light separates the two diagonal edges. The breaks
  // in it suggest crosspieces, but their number is not resolved.
  const span = length - 0.3
  bars(f, { x: 0.1, span, count: 7, divisions: 6 }, i => {
    const y = 0.17 + 4.98 * i / 6
    return [[0.06, y - 0.08, y + 0.08, 0, 0.2, iron]]
  })
  for (const offset of [0.095, 0.21]) {
    traceryBar(f, [0.1, 0.17], [length - 0.2, 5.15], 0.102, offset, iron, { back: offset - 0.04, shade: joint })
  }
}

// The scan resolves both the flare over the entrance and a slight dip
// across the roof. Blend the fitted surfaces at their common ridge.
function roof({ length, face }, left) {
  const ridge = -5.47
  function height(x, z) {
    const q = (x - 3.4) ** 2
    if (z >= ridge) return 5.479 - 0.2773 * z + 0.0425 * z * z + 0.01068 * q
    const back = 12.535 + 0.7773 * z + 0.0389 * (x - 3) + 0.01588 * q
    const t = Math.min(1, ridge - z)
    return t * back + (1 - t) * (height(x, ridge) + (z - ridge) * 0.7773)
  }
  const sideX = (right, z) => right ? length + 0.0176 * z : 0.0571 * z
  for (const end of [0.26, -10.06]) {
    const count = end > 0 ? 32 : 28
    const at = (i, z, off) => {
      const l = sideX(false, z) - 0.136, r = sideX(true, z) + 0.136
      const x = l + (r - l) * i / 10
      return [x, height(x, z) + off, z]
    }
    for (let j = 0; j < count; j++) {
      const a = ridge + (end - ridge) * j / count, b = ridge + (end - ridge) * (j + 1) / count
      for (let i = 0; i < 10; i++) {
        const p = at(i, b, 0.016), q = at(i + 1, b, 0.016)
        const edge = j === count - 1 ? -0.13 : -0.012
        const color = [0x726455, 0x66594c, 0x766958, 0x6c6054][(i + 3 * j) % 4]
        face([at(i, a, -0.012), at(i + 1, a, -0.012), q, p], color, 5)
        face([p, q, at(i + 1, b, edge), at(i, b, edge)], 0x44372d)
        face([at(i, a, -0.13), at(i + 1, a, -0.13), at(i + 1, b, -0.13), at(i, b, -0.13)], iron)
      }
      for (const i of [0, 10]) face([at(i, a, -0.012), at(i, b, 0.016), at(i, b, -0.13), at(i, a, -0.13)], joint)
    }
  }
  for (const right of [false, true]) {
    const pt = (z, h) => [sideX(right, z), h, z]
    const rear = right ? -9.79 : -9.532
    face([pt(0, -0.46), pt(rear, -0.46), pt(rear, 0.145), pt(0, 0.145)], 0xb6ad94)
    if (!right) {
      gable(left, left.length * (1 - ridge / rear), x => {
        const z = rear * (1 - x / left.length)
        return height(sideX(false, z), z) - 0.066
      })
      continue
    }
    for (const [a, b] of [[0, ridge], [ridge, rear]]) {
      for (let j = 0; j < 8; j++) {
        const l = a + (b - a) * j / 8, r = a + (b - a) * (j + 1) / 8
        const top = z => height(sideX(right, z), z) - 0.05
        face([pt(l, 0.145), pt(r, 0.145), pt(r, top(r)), pt(l, top(l))], 0x914333)
      }
    }
  }
  for (const front of [false, true]) {
    const start = front ? 5.41 : -0.46
    const at = (i, base) => {
      const x = front ? i * length / 10 : -0.544 + i * 0.7528
      const z = front ? 0 : -9.532 - i * 0.0258
      return [x, base ? start : height(x, z) - 0.042, z]
    }
    for (let i = 0; i < 10; i++) face([at(i, true), at(i + 1, true), at(i + 1), at(i)], shutter)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  front(f)
  roof(f, rowFrame(batch, ring[3], ring[0], -0.68))
  f.box(5.68, 7.1, -6.45, 6.27, 9.24, -4.9, 0x894838)
  for (let i = 0; i < 17; i++) {
    const y = 7.7 + 0.09 * i
    f.box(5.668, y, -6.46, 6.282, y + 0.012, -4.89, 0xb67d62)
  }
  f.box(5.64, 9.24, -6.49, 6.31, 9.36, -4.86, 0x6b4338)
}
