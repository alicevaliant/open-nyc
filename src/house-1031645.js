import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const brick = 0xf1dbb6, trim = 0xe8d5af, shadow = 0x735242
const clay = 0xb87f59, bronze = 0x453a35, dark = 0x302e30

function panel(f, l, b, r, t, z, tint, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
}

// Split the wall around the opening. The glazed plane sits behind its jambs.
function light(f, x, width, bottom, top, center, row, side) {
  const l = x - width / 2, r = x + width / 2
  const replacement = !side && center && (row === 1 || row === 4)
  const z = side ? -0.1 : -0.18
  const tint = replacement ? 0x9cb9c2 : side ? 0x485765 : 0x637785
  panel(f, l, bottom, r, top, z, tint, 9.375)
  for (const u of [l, r]) {
    f.face([[u, bottom, z], [u, top, z], [u, top, 0], [u, bottom, 0]], shadow)
    panel(f, u - 0.055, bottom, u + 0.055, top, 0.012, bronze)
  }
  for (const y of [bottom, top]) {
    f.face([[l, y, z], [r, y, z], [r, y, 0], [l, y, 0]], y === top ? dark : clay)
    panel(f, l, y - 0.04, r, y + 0.04, 0.014, bronze)
  }
  if (!side) f.box(l - 0.12, bottom - 0.085, -0.06, r + 0.12, bottom, 0.125, trim)
  if (width < 0.8) return
  const bars = center && !replacement ? [0.31, 0.69] : [center || side ? 0.5 : x < 3 ? 0.67 : 0.33]
  for (const t of bars) {
    const u = l + width * t, half = replacement ? 0.026 : 0.094
    f.box(u - half, bottom, z, u + half, top, -0.024, bronze)
    panel(f, u - 0.026, bottom, u + 0.026, top, -0.012, dark)
  }
  if (!replacement) panel(f, l, bottom + 0.93, r, bottom + 1.02, z + 0.023, bronze)
}

function roundHead(f, x, y, w, h, color) {
  const rim = (i, scale, z) => {
    const angle = i * Math.PI / 12
    return [x + scale * w * Math.cos(angle), y + scale * h * Math.sin(angle), z]
  }
  for (let i = 0; i < 12; i++) {
    f.face([[x, y, 0.02], rim(i, 1, 0.02), rim(i + 1, 1, 0.02)], color)
    f.face([rim(i, 1, 0.05), rim(i + 1, 1, 0.05), rim(i + 1, 1.22, 0.05), rim(i, 1.22, 0.05)], i % 2 ? clay : trim)
  }
}

function diamond(f, x, y) {
  const points = [[0, 0.24], [0.34, 0], [0, -0.24], [-0.34, 0]]
  for (const [scale, depth, tint] of [[1, 0.044, shadow], [0.82, 0.058, trim], [0.62, 0.074, clay]]) {
    f.face(points.map(([a, b]) => [x + a * scale, y + b * scale, depth]), tint)
  }
  for (let i = 0; i < 4; i++) {
    const [a, b] = points[i], [c, d] = points[(i + 1) % 4]
    f.face([[x + a / 2, y + b / 2, 0.08], [x + c / 2, y + d / 2, 0.08], [x, y, 0.15]], i % 2 ? trim : shadow)
  }
}

function court(f, fit, edge) {
  const { box, length } = f, side = edge !== 0
  const field = side ? 0x966e58 : brick
  const lights = side ? [[1.65, 1.94], [4.62, 1.98], [7.2, 0.52], [9.9, 0.48]] : fit.openings
  panel(f, 0, -0.5, length, fit.sill, 0, 0xbaa182)
  if (!side) {
    panel(f, 2.15, 0, 4.76, 3.22, 0.023, dark)
    for (const x of [2.8, 4.11]) panel(f, x - 0.51, 0.34, x + 0.51, 2.63, 0.039, 0x435059, 9.25)
    box(1.94, 3.22, 0, 4.97, 3.38, 0.24, trim)
  }
  const ledge = fit.sill
  for (const [a, b, projection, color] of [[-1.1, -1.02, 0.12, trim], [-0.61, -0.52, 0.12, clay],
    [-0.38, -0.28, 0.19, trim], [-0.28, -0.12, 0.24, shadow], [-0.12, 0, 0.33, trim]]) {
    box(0, ledge + a, 0, length, ledge + b, projection, color)
  }
  for (let x = 0.12; x < length - 0.05; x += 0.18) box(x - 0.05, ledge - 0.52, 0, x + 0.05, ledge - 0.38, 0.13, brick)
  if (!side) for (let x = 0.25; x < length; x += 0.46) diamond(f, x, ledge - 0.81)

  for (let i = 0; i < 11; i++) {
    const y = fit.sill + fit.pitch * i, top = y + 2.03
    let previous = 0
    for (const [offset, width] of lights) {
      const x = edge === 25 ? length - offset : offset
      const center = !side && width > 2
      const l = x - width / 2, r = x + width / 2
      const left = edge === 25 ? length - previous : previous
      panel(f, left, y, edge === 25 ? r : l, top, 0, field)
      previous = offset + width / 2
      light(f, x, width, y, top, center, i, side)
      if (side || i > 6) continue
      if (i === 6) {
        roundHead(f, x, top, width / 2, center ? 0.43 : 0.32, dark)
        continue
      }
      const middle = top + 0.58
      panel(f, l + 0.04, middle - 0.33, r - 0.04, middle + 0.33, 0.012, shadow)
      panel(f, l + 0.07, middle - 0.29, r - 0.07, middle + 0.29, 0.025, 0xc89870)
      for (const dx of center ? [-0.56, 0.56] : [0]) diamond(f, x + dx, middle)
    }
    if (edge === 25) panel(f, 0, y, length - previous, top, 0, field)
    else panel(f, previous, y, length, top, 0, field)
    panel(f, 0, top, length, i === 10 ? fit.roof : y + fit.pitch, 0, field)
  }
}

export function draw(batch, { ring, fit }) {
  const unit = TILE / 4096, height = fit.roof - 0.68
  const roof = ring.map(([x, z]) => batch.vertex(x * unit, height, z * unit, 0x877c70, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(roof[i])
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    if (i === 0 || i === 1 || i === 25) {
      court(rowFrame(batch, a, b, -0.68), fit, i)
      continue
    }
    // Outside the photograph keep generated masonry bays, not a guessed street elevation.
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]) * unit
    const { left, bays, code } = wallPlan(w, height, 1, 0, 12, 1910)
    const vertex = ([x, z], y, phase) => batch.vertex(x * unit, y, z * unit, 0xc6a37d, y < 0 ? 0.69 : 0.91, code, phase)
    batch.quad(vertex(a, -1.18, left), vertex(b, -1.18, left + bays), vertex(b, height, left + bays), vertex(a, height, left))
  }
}
