import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68

function shell(m, ring, height, tint) {
  const roof = ring.map(([x, z]) => m.vertex(x * TILE / 4096, grade + height, z * TILE / 4096, 0x918e86, 1, 5))
  for (const i of earcut(ring.flat())) m.indices.push(roof[i])
  for (let i = 1; i < ring.length; i++) {
    const { face, length: w } = rowFrame(m, ring[i], ring[(i + 1) % ring.length], grade)
    // Offset the joint on the buffered east copy to avoid coplanar returns.
    const d = i >= 5 ? -0.025 : 0
    face([[0, -1.4, d], [w, -1.4, d], [w, height, d], [0, height, d]], tint, 0, 0.85)
  }
}

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

const granite = 0xb7b2aa, light = 0xd0cbc2, trim = 0x8a8275, sash = 0xe5e0da, joint = 0x837d75

function opening(f, l, y, r, h, divisions) {
  const mid = (y + h) / 2
  panel(f, l, y, r, h, 0.156, 0x34475e, 9.375)
  for (let i = 0; i <= 3; i++) {
    const x = l + (r - l) * i / 3, t = i % 3 ? 0.012 : 0.047
    panel(f, x - t, y, x + t, h, 0.183, sash)
  }
  for (let i = 1; i < divisions; i++) {
    const v = y + i * (h - y) / divisions
    panel(f, l, v - 0.012, r, v + 0.012, 0.189, sash)
  }
  f.box(l, mid - 0.03, 0.19, r, mid + 0.03, 0.212, sash)
  f.box(l - 0.095, y - 0.079, 0.15, r + 0.095, y, 0.407, light)
  f.box(l, h - 0.065, 0.14, r, h, 0.29, joint)
}

function arcade(f, x) {
  const l = x - 0.78, r = x + 0.78, cloth = 0x292b40
  panel(f, l, 0, r, 3.74, 0.16, 0x344351, 9.375)
  for (const s of [x - 0.25, x + 0.25]) panel(f, s - 0.025, 0, s + 0.025, 3.74, 0.2, joint)
  panel(f, l, 2.23, r, 2.3, 0.21, trim)
  f.face([[l, 2.98, 1.23], [r, 2.98, 1.23], [r, 3.74, 0.35], [l, 3.74, 0.35]], cloth)
  for (const i of [l, r]) f.face([[i, 2.98, 1.23], [i, 2.98, 0.25], [i, 3.74, 0.35]], cloth, 0, 0.8)
  panel(f, l, 2.78, r, 2.98, 1.23, cloth)
}

export function draw(m, { ring, fit }) {
  shell(m, ring, fit.roof, granite)
  const f = rowFrame(m, ring[0], ring[1], grade), { box, length: w } = f
  const bay = w / 12
  // The second tile clips through the seventh bay. Keep even the recesses
  // proud of its 9 cm rounding error without touching that tile's shell.
  box(0, -1.4, -0.055, w, 20.82, 0.134, joint)
  for (let i = 0; i <= 12; i++) {
    const at = i * bay, l = Math.max(0, at - 0.275), r = Math.min(w, at + 0.275)
    box(l, -0.1, 0.12, r, 3.75, 0.38, trim)
    for (const h of [0.47, 3.5, 3.69]) box(l - 0.04, h, 0.15, r + 0.04, h + 0.12, 0.464, granite)
    if (i < 12) arcade(f, at + bay / 2)
  }
  let last = 3.74
  for (const [y, h, span, divisions] of fit.rows) {
    box(0, last, 0.12, w, y, 0.32, granite)
    let left = 0
    for (let i = 0; i < 12; i++) {
      const x = (i + 0.5) * bay, l = x - span / 2, r = x + span / 2
      box(left, y, 0.12, l, h, 0.32, granite)
      opening(f, l, y, r, h, divisions)
      left = r
    }
    box(left, y, 0.12, w, h, 0.32, granite)
    last = h
  }
  box(0, last, 0.12, w, 20.82, 0.32, light)
  for (const y of [7.76, 10.92, 13.82, 16.81]) panel(f, 0, y, w, y + 0.028, 0.327, joint)
  for (const [y, span] of [[4.37, 0.52], [17.67, 0.64], [20.22, 0.54]]) {
    box(0, y, 0.28, w, y + 0.12, span - 0.085, trim)
    box(0, y + 0.12, 0.28, w, y + 0.27, span, light)
  }
  box(0, 20.82, -0.12, w, 20.87, 0.34, trim)
  box(0, 21.19, 0, w, 21.225, 0.04, joint)
  for (let i = 0; i <= 24; i++) box(i * bay / 2, 20.86, 0, i * bay / 2 + 0.024, 21.22, 0.04, joint)
}
