import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xa64c36, stone = 0xd7c0a6, edge = 0xefdcc0, shadow = 0x8c725e
const iron = 0x332e29, roof = 0x867e78

function mass({ face, box }, { ring, fit }) {
  const [[x, z], [r, s]] = ring, u = r - x, v = s - z
  const unit = TILE / 4096 / Math.hypot(u, v)
  const outline = ring.map(([a, b]) => [
    ((a - x) * u + (b - z) * v) * unit,
    ((a - x) * v - (b - z) * u) * unit,
  ])
  function deck(plan, h) {
    const ids = earcut(plan.flat())
    for (let i = 0; i < ids.length; i += 3) {
      face(ids.slice(i, i + 3).map(k => [plan[k][0], h, -plan[k][1]]), roof, 5)
    }
  }
  function walls(plan, bottom, top) {
    for (let i = 1; i < plan.length; i++) {
      const [l, a] = plan[i - 1], [r, b] = plan[i]
      face([[l, bottom, -a], [r, bottom, -b], [r, top, -b], [l, top, -a]], brick, 0, 0.8)
    }
  }
  // The low roof opens south between the projecting wings. Preserve the rear jog.
  const court = [[0.58, 29.7], [17.85, 29.7], [17.85, 14.3], [12.2, 14.3],
    [12.2, 19.8], [2.3, 19.8], [2.3, 14], [0.27, 14]]
  const plan = [...outline, ...court, outline[0]]
  deck(plan.slice(0, -1), fit.main)
  deck(court, fit.court)
  walls(outline.slice(2), -1.1, fit.court)
  walls([outline[5], outline[0]], -1.1, fit.court)
  walls(plan.slice(2), fit.court, fit.main)
  for (const [l, a, r, b, h] of [[10.4, 6.7, 19.7, 14, 45.58], [18, 11, 20.6, 14, 49.35],
    [5.7, 15.8, 11.6, 17.9, 46.5], [16.2, 30.1, 19.9, 33.7, 49.19], [20, 31, 27, 33.9, 46.6]]) {
    box(l, fit.main - 0.05, -b, r, h, -a, 0x907366)
    box(l - 0.1, h, -b - 0.1, r + 0.1, h + 0.13, -a + 0.1, roof, 5)
  }
}

function elevation({ face, box, length }, bays, fit, north) {
  function patch(l, b, r, t, z, color, kind = 0) {
    face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
  }
  function head(x, y, w, arch) {
    const a = w / 2 + 0.65, n = arch ? 10 : 2
    const point = (i, h) => {
      const f = 2 * i / n - 1
      return [x + f * a, y + h + 0.67 * (1 - (arch ? f * f : Math.abs(f))), 0.36]
    }
    for (let i = 0; i < n; i++) {
      face([[point(i, 0)[0], y - 0.06, 0.36], [point(i + 1, 0)[0], y - 0.06, 0.36],
        point(i + 1, 0), point(i, 0)], shadow)
      face([point(i, 0), point(i + 1, 0), point(i + 1, 0.18), point(i, 0.18)], edge)
    }
    box(x - a, y - 0.16, -0.02, x + a, y - 0.05, 0.39, edge)
  }
  // Openings cut right through the face to a dark return and recessed glazing.
  let bottom = -1.1
  for (const [i, sill] of fit.sills.entries()) {
    const striped = i === 2 || i === 10, pale = i < 2 || striped
    const color = pale ? stone : brick
    const top = sill + (i === 11 ? 1.47 : 1.9)
    const end = [4.25, 7.92, 11.6, 15, 18.6, 22.1, 25.7, 29.3, 32.85, 36.43, 40.3, fit.parapet][i]
    let prev = 0
    for (const [cx, width] of bays) {
      const door = north && !i && cx === 21.03
      const light = width < 0.6, paired = width > 1.2
      const w = door ? 3.32 : width, l = cx - w / 2, r = cx + w / 2
      const b = door ? 0 : sill + (light ? 0.44 : 0), t = door ? 3.4 : top - (light ? 0.31 : 0)
      patch(prev, bottom, l, end, 0, color)
      if (i < 2) for (let j = 0; j < 7; j++) {
        const y = i * 3.8 + 0.42 + j * 0.55
        patch(prev, y, l, y + 0.04, 0.02, shadow)
      }
      patch(l, bottom, r, b, 0, color)
      patch(l, t, r, end, 0, color)
      prev = r
      const d = door ? -0.43 : -0.17
      for (const x of [l, r]) face([[x, b, 0], [x, t, 0], [x, t, d], [x, b, d]], shadow)
      for (const y of [b, t]) face([[l, y, 0], [r, y, 0], [r, y, d], [l, y, d]], iron)
      patch(l, b, r, t, d, iron)
      patch(l + 0.06, b + 0.06, r - 0.06, t - 0.09, d + 0.018, door ? 0x443831 : 0x596069, 9.375)
      if (!light) {
        patch(l, b + 0.85, r, b + 0.91, d + 0.04, iron)
        if (paired) patch(cx - 0.04, b, cx + 0.04, t, d + 0.05, iron)
      }
      if (door) {
        box(l - 0.3, 3.26, -0.1, r + 0.3, 3.58, 3.1, iron)
        box(l - 0.38, 3.57, -0.12, r + 0.38, 3.68, 3.15, 0x605549)
        continue
      }
      if (light) continue
      if (striped) {
        for (const x of [l - 0.54, r + 0.54]) {
          if (bays.some(([p, span]) => Math.abs(p - x) < span / 2 + 0.3)) continue
          for (let j = 0; j < 3; j++) patch(x - 0.28, b + j * 0.76, x + 0.28, b + 0.43 + j * 0.76, 0.012, brick)
          if (paired) {
            box(x - 0.135, b - 0.18, 0, x + 0.135, t + 0.63, 0.14, edge)
            box(x - 0.23, t + 0.17, 0, x + 0.23, t + 0.69, 0.38, stone)
          }
        }
      } else if (i > 2 && i < 10) {
        patch(l - 0.12, b - 0.12, r + 0.12, b, 0.13, edge)
        if (paired) {
          box(l - 0.2, b - 0.14, -0.01, r + 0.2, b, 0.18, edge)
          patch(l - 0.35, t, r + 0.35, t + 0.4, 0.09, stone)
          for (const x of [l - 0.18, r + 0.18]) {
            patch(x - 0.16, i <= 4 ? b : t - 0.32, x + 0.16, t + 0.3, 0.095, edge)
          }
          if (i === 3) head(cx, t + 0.41, w, north && cx > 10 && cx < 30)
        }
        patch(cx - 0.14, t, cx + 0.14, t + 0.58, 0.12, edge)
      } else if (i === 1 && paired) {
        box(l - 0.25, b - 0.24, -0.02, r + 0.25, b, 0.55, stone)
        for (let k = 0; k <= 10; k++) {
          const x = l - 0.15 + (w + 0.3) * k / 10
          patch(x - 0.022, b, x + 0.022, b + 0.65, 0.5, iron)
        }
        box(l - 0.17, b + 0.62, 0.46, r + 0.17, b + 0.69, 0.54, iron)
      }
    }
    patch(prev, bottom, length, end, 0, color)
    if (i < 2) for (let j = 0; j < 7; j++) {
      const y = i * 3.8 + 0.42 + j * 0.55
      patch(prev, y, length, y + 0.04, 0.02, shadow)
    }
    bottom = end
  }
  for (const [y, h, z] of [[0.15, 0.34, 0.11], [7.93, 0.23, 0.21], [11.4, 0.23, 0.37],
    [11.66, 0.24, 0.18], [14.57, 0.34, 0.04], [33, 0.2, 0.12], [36.24, 0.27, 0.25],
    [39.87, 0.24, 0.48], [40.19, 0.27, 0.69], [42.47, 0.15, 0.11], [43.86, 0.18, 0.22]]) {
    box(0, y, -0.19, length, y + h, z, edge)
  }
  box(0, fit.main, -0.21, length, 43.86, -0.01, brick)
  for (let x = 0.12; x < length - 0.22; x += 0.59) {
    patch(x, 39.99, x + 0.24, 40.2, 0.6, stone)
    face([[x, 39.99, 0.31], [x, 39.99, 0.6], [x + 0.24, 39.99, 0.6], [x + 0.24, 39.99, 0.31]], shadow)
  }
  for (let y = 11.9; y < 43.8; y += 0.61) {
    const w = Math.round(y / 0.61) % 2 ? 1.16 : 0.94
    patch(0, y, w, y + 0.6, 0.055, stone)
    patch(length - w, y, length, y + 0.6, 0.055, stone)
  }
}

export function draw(batch, spec) {
  const [a, b, c] = spec.ring
  const front = rowFrame(batch, a, b, -0.68)
  mass(front, spec)
  elevation(front, spec.fit.frontBays, spec.fit, false)
  elevation(rowFrame(batch, b, c, -0.68), spec.fit.sideBays, spec.fit, true)
}
