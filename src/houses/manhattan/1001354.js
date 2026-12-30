import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68
const terra = 0xbf6850, red = 0x9f4c39, buff = 0xdfb599, ivory = 0xe4dacb
const iron = 0x3e3638, shadow = 0x522f2d, glass = 0x555f68

// Local x follows the edge as seen from the street. Retain the ordinary
// mixed-use curb shader in map order below the photographic reading.
function curb(m, a, b, width) {
  const { left, bays, code } = wallPlan(width, 67, 1, 9, 14, 1880, null, 'mixed')
  const at = ([x, z], y, u) => m.vertex(x * TILE / 4096, y, z * TILE / 4096, ivory, 0.85, code, u)
  m.quad(at(b, -2, left), at(a, -2, left + bays), at(a, 4.2, left + bays), at(b, 4.2, left))
}

function elevation({ face, box, length: w }, groups, arcades) {
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  panel(0, 4.2 - grade, w, 12, 0, ivory)
  panel(0, 12, w, 46.4, 0, terra)
  panel(0, 46.4, w, 59, 0, buff)
  for (const [y, h, z, color] of [
    [10.91, 11.12, 0.22, 0xac9284], [11.12, 11.89, 0.36, ivory], [11.89, 12, 0.42, ivory],
    [15.25, 15.43, 0.21, shadow], [15.43, 15.68, 0.29, red], [20.48, 20.68, 0.18, red],
    [25.18, 25.34, 0.22, shadow], [25.34, 25.57, 0.29, red], [29.9, 30.09, 0.22, red],
    [34.46, 34.72, 0.2, red], [38.61, 39.18, 0.27, red], [39.18, 39.51, 0.45, iron],
    [39.51, 40.05, 0.54, 0x69646a], [40.05, 40.34, 0.69, iron],
    [55.9, 56.45, 0.42, iron], [56.45, 56.82, 0.55, 0x685553], [56.82, 57.86, 0.39, iron],
    [57.86, 58.29, 0.71, 0x544849], [58.29, 59, 0.47, iron],
  ]) box(0, y, -0.04, w, h, z, color)

  // Broad relieving arches span two smaller segmental heads. The two
  // round-headed rows instead have a continuous dark archivolt per light.
  function hood(x, y, radius, rise, thickness, color, z, n) {
    function p(i, extra) {
      const a = Math.PI * i / n
      return [x + (radius + extra) * Math.cos(a), y + (rise + extra) * Math.sin(a), z]
    }
    for (let i = 0; i < n; i++) face([p(i, 0), p(i, thickness), p(i + 1, thickness), p(i + 1, 0)], color)
  }
  for (const [i, center] of groups.entries()) {
    const narrow = groups.length === 3 && i === 1
    for (const dx of narrow ? [0] : [-2.03, 2.03]) {
      const axis = center + dx, l = axis - 1.62, r = axis + 1.62
      panel(l, 4.96, r, 10.87, 0.018, shadow)
      for (const x of [axis - 0.74, axis + 0.74]) {
        panel(x - 0.67, 5.1, x + 0.67, 10.76, 0.04, glass, 9.375)
        for (const y of [7.38, 9.21]) panel(x - 0.67, y, x + 0.67, y + 0.1, 0.06, iron)
      }
      for (const x of [l, r]) box(x - 0.11, 5, 0, x + 0.11, 10.9, 0.19, ivory)
      for (const [y, spring, round] of arcades) {
        for (const x of [axis - 0.98, axis + 0.98]) {
          panel(x - 0.69, y, x + 0.69, spring, 0.021, shadow)
          panel(x - 0.56, y + 0.08, x + 0.56, spring, 0.044, glass, 9.375)
          panel(x - 0.59, spring - 0.41, x + 0.59, spring - 0.33, 0.069, iron)
          panel(x - 0.77, y - 0.09, x + 0.77, y + 0.03, 0.11, buff)
          const n = round ? 8 : 4, rise = round ? 0.68 : 0.23
          const p = j => [x + 0.69 * Math.cos(j * Math.PI / n), spring + rise * Math.sin(j * Math.PI / n), 0.037]
          for (let j = 0; j < n; j++) face([[x, spring, 0.037], p(j), p(j + 1)], iron)
          hood(x, spring, 0.69, rise, 0.16, round ? shadow : red, 0.13, n)
          if (round) hood(x, spring, 0.85, rise + 0.16, 0.09, 0xd27c59, 0.17, n)
        }
        if (!round) {
          hood(axis, spring + 0.32, 1.72, 0.52, 0.17, shadow, 0.16, 8)
          hood(axis, spring + 0.32, 1.89, 0.69, 0.13, 0xda8061, 0.21, 8)
        }
      }
      for (const [bottom, top] of [[40.34, 42.35], [42.72, 45.45], [46.67, 49.22], [49.74, 52.22], [52.73, 55.17]]) {
        panel(l, bottom, r, top, 0.024, iron)
        for (const x of [axis - 1.03, axis, axis + 1.03]) {
          panel(x - 0.43, bottom + 0.12, x + 0.43, top - 0.14, 0.046, glass, 9.375)
          panel(x - 0.43, top - 0.97, x + 0.43, top - 0.89, 0.083, iron)
        }
        box(l, bottom - 0.12, 0, r, bottom, 0.23, iron)
      }
    }
    if (i > 0) {
      const x = center - (narrow ? 2.55 : 5.09)
      box(x - 0.54, 12, -0.04, x + 0.54, 39.14, 0.26, red)
      box(x - 0.39, 12, 0.2, x + 0.39, 39.14, 0.31, terra)
      for (const y of [15.48, 25.36, 30, 34.52, 38.61]) box(x - 0.61, y, 0.12, x + 0.61, y + 0.16, 0.39, shadow)
    }
  }
}

export function draw(m, { ring, fit }) {
  const { roof, groups, arcades } = fit
  const frames = ring.map((a, i) => rowFrame(m, a, ring[(i + 1) % ring.length], grade))
  for (const [i, f] of frames.entries()) {
    if (i === 0 || i === 5) {
      curb(m, ring[i], ring[(i + 1) % ring.length], f.length)
      elevation(f, groups[i === 0 ? 0 : 1], arcades)
    } else {
      f.face([[0, -1, 0], [f.length, -1, 0], [f.length, roof, 0], [0, roof, 0]], 0x9c6557)
    }
  }
  const ids = ring.map(([x, z]) => m.vertex(x * TILE / 4096, grade + roof, z * TILE / 4096, 0x89817d, 1, 5))
  for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  const { box } = frames[0]
  box(1.4, roof, -16.45, 15.88, 61.32, -9.25, 0x9f8780)
  box(8.85, roof, -14.45, 15.9, 66.94, -8.5, 0x856962)
}
