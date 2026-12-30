import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const wall = 0x615e60, roof = 0x807f80
const steel = 0xb8bec0, shadow = 0x494649, glass = 0x394957, ash = 0xaba699

// The hall runs diagonally behind the 37th Avenue elevation. Use the long
// west wall to orient both vaults, not the street-facing edge of the lot.
function shell(batch, { ring, fit }) {
  const [x, z] = ring[9], span = Math.hypot(104, 17)
  const { face } = rowFrame(batch, ring[9], [x + 104, z + 17], grade + 2.34)
  // Index annex segments from the south-west corner. The profile is
  // relative to 37th Avenue, 2.34 m higher than the west car park.
  const q = [...ring.slice(9), ...ring.slice(0, 9)].map(([a, b]) => {
    const s = TILE / 4096 / span
    return [((a - x) * 104 + (b - z) * 17) * s, ((a - x) * 17 - (b - z) * 104) * s]
  })
  const pt = ([u, d], h) => [u, h, -d]
  function mass(plan, level, base = 7.48, color = wall) {
    const crown = plan.map((p, i) => pt(p, Array.isArray(level) ? level[i] : level))
    const tris = earcut(plan.flat())
    for (let i = 0; i < tris.length; i += 3) {
      face([crown[tris[i]], crown[tris[i + 1]], crown[tris[i + 2]]], roof, 5)
    }
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length
      face([pt(plan[i], base), pt(plan[j], base), crown[j], crown[i]], color)
    }
  }
  mass(q, 7.48, -3)
  mass([q[5], q[6], q[7], [39, 19.9], [25, 15]], 11.47)
  mass([[24, 15], [32, 17], [31, 25], [21, 21]], 13.42)
  mass([q[44], q[43], q[42], q[41]], [14.15, 12.22, 12.22, 14.15])
  mass([q[44], q[41], [0, 35.8], [42, 35.8], [42, 31], [16, 19.2]], 12.27)
  mass([[0.1, 19.25], [15.9, 19.25], [41.9, 31.1], [41.9, 35.8], [13, 35.8], [13, 28], [0.1, 28]], 14.29, 12.27)
  mass([q[37], q[38], q[39], q[40]], 19.08)
  mass([q[12], q[13], q[14], q[15], q[16]], 15.28)
  mass([q[17], q[18], q[19], q[20], q[21]], [15.2, 15.2, 15, 16.1, 17.9])
  mass([q[24], q[23], q[22], q[21], [60.2, 76.7]], 12.28)
  mass([[56.4, 76.7], [60.2, 76.7], q[21], q[22], [56.4, 90.94]], [16.7, 16.7, 18, 18.7, 18.7], 12.28)
  // Lower, splayed rear edge. The creases follow the map teeth; the
  // return slope is an approximation, not a continuation of the barrels.
  mass([[-0.4, 76.3], [40.72, 76.3], [33, 80], [19, 81.5], [0, 81]],
    [14.2, 11.4, 11.6, 15.2, 13.6], -1, 0x424146)
  function rib(a, b) {
    const section = ([u, h, d]) => [[u - 0.24, h, d], [u + 0.24, h, d],
      [u + 0.24, h + 0.28, d + 0.42], [u - 0.24, h + 0.28, d + 0.42]]
    const l = section(a), r = section(b)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([l[i], r[i], r[j], l[j]], 0x95979a, 0, [1, 0.7, 1.08, 0.8][i])
    }
  }
  let last
  for (const [i, y] of [[36, 11.6], [34, 12.3], [32, 12.9], [30, 12.6], [28, 12], [26, 11.2]]) {
    const [u, d] = q[i]
    const knee = [u, y, -d], shoulder = [u, y + 2, 3 - d], foot = [u, 0, 2.4 - d]
    rib(foot, knee)
    rib(knee, shoulder)
    rib(shoulder, [u, y + 2.4, -80])
    rib(knee, [u, y - 2.6, -80])
    if (last) rib(last, shoulder)
    last = shoulder
  }

  const stations = fit.vault.map((h, i) => [i === 0 ? -0.4 : Math.min(i * 2, 61.2), h])
  for (let i = 1; i < stations.length; i++) {
    const [l, a] = stations[i - 1], [r, b] = stations[i]
    const low = 7.48, front = -35.8, back = -76.3
    face([[l, a, front], [r, b, front], [r, b, back], [l, a, back]], roof, 5, 1 + (a - b) * 0.2)
    for (const d of [front, back]) {
      face([[l, low, d], [r, low, d], [r, b, d], [l, a, d]], wall)
    }
  }
  for (const [u, h] of [stations[0], stations.at(-1)]) {
    face([[u, 7.48, -35.8], [u, h, -35.8], [u, h, -76.3], [u, 7.48, -76.3]], wall)
  }
}

// Seven rows of slots: the outer pair alternate; the central ribbon only
// misses one cell in six. Recess glazing behind individually jointed panels.
function screen({ box, face }, rows) {
  box(10.31, -0.6, -0.08, 47.69, 19.9, 0.04, ash)
  box(10.31, 19.78, 0.03, 47.69, 19.98, 0.2, steel)
  box(10.31, 0, 0.02, 10.65, 19.8, 0.18, steel)
  box(12.72, 2.33, 0.02, 46.04, 16.25, 0.09, 0x908b82)
  const pitch = 33.32 / 27
  function cell(l, y, r, h, depth, tint, kind = 0) {
    face([[l, y, depth], [r, y, depth], [r, h, depth], [l, h, depth]], tint, kind)
  }
  for (let i = 0; i < 27; i++) {
    const l = 12.72 + pitch * i + 0.013, r = l + pitch - 0.026
    let base = 2.33
    for (const [y, mask] of rows) {
      const b = y - 0.31, t = y + 0.31
      const n = Math.round((b - base) / 0.66)
      for (let j = 0; j < n; j++) {
        const step = (b - base) / n
        cell(l, base + step * j, r, base + step * (j + 1) - 0.02, 0.24, 0xeee9de)
      }
      if (mask[i] === '#') {
        cell(l, b, r, t, 0.11, y < 5 ? 0x374350 : 0x52606d, 9.375)
        const p = [[l, b], [r, b], [r, t], [l, t]]
        for (let k = 0; k < p.length; k++) {
          const a = p[k], c = p[(k + 1) % 4]
          face([[...a, 0.1], [...c, 0.1], [...c, 0.24], [...a, 0.24]], shadow)
        }
      } else cell(l, b, r, t, 0.24, 0xeee9de)
      base = t + 0.02
    }
  }
}

function stair({ box, face }) {
  const rail = (x, y, z, u, h) => {
    face([[x, y, z], [u, h, z], [u, h + 0.065, z], [x, y + 0.065, z]], steel)
  }
  box(5, -0.6, 0, 19, 2.23, 1.95, 0x98918a)
  for (let i = 0; i < 13; i++) {
    const z = 1.95 + i * 0.32
    box(7.4, -0.55, z, 10.7, 2.23 - i * 0.16, z + 0.32, 0xbab6ac)
    if (i % 3 === 0) for (const x of [7.4, 10.65]) {
      box(x, 2.1 - i * 0.16, z, x + 0.06, 3.18 - i * 0.16, z + 0.06, steel)
    }
  }
  for (const x of [7.43, 10.68]) for (const h of [2.55, 2.86, 3.18]) {
    face([[x, h, 1.95], [x, h - 2.08, 6.11], [x, h - 2.02, 6.11], [x, h + 0.06, 1.95]], steel)
  }
  face([[19, 2.23, 0], [29, 0, 0], [29, 0, 1.95], [19, 2.23, 1.95]], 0xbcb6ae)
  face([[19, 2.23, 1.95], [29, 0, 1.95], [29, -0.55, 1.95], [19, -0.55, 1.95]], 0x99938c)
  for (let i = 0; i <= 12; i++) {
    const x = 11 + 1.5 * i
    box(x, -0.45, 1.95, x + 0.055, 3.18 - Math.max(0, x - 19) * 0.223, 2, steel)
  }
  for (const y of [2.55, 2.86, 3.18]) {
    rail(10.7, y, 1.98, 19, y)
    rail(19, y, 1.98, 29, y - 2.23)
  }
}

function grid({ length, box }, h, divisions, bars, tint) {
  box(0, 2.3, -0.03, length, h, 0.095, tint, 9.375)
  for (let i = 0; i <= divisions; i++) {
    const x = i * length / divisions, w = divisions === 2 ? 0.14 : 0.08
    box(x - w, 2.25, 0.08, x + w, h + 0.08, 0.25, steel)
  }
  for (const y of [2.3, ...bars, h]) box(0, y - 0.087, 0.08, length, y + 0.087, 0.27, steel)
}

export function draw(batch, spec) {
  shell(batch, spec)
  const frame = (i) => rowFrame(batch, spec.ring[i], spec.ring[i + 1], grade)
  const west = frame(0)
  screen(west, spec.fit.rows)
  stair(west)
  grid(frame(2), 21.36, 2, [15.45], 0x544f4c)
  grid(frame(6), 14.48, 8, [4.25, 8.62, 13.03], glass)
  const side = frame(5)
  side.box(0, 0, -0.02, side.length, 14.2, 0.07, shadow)
  for (let i = 0; i <= 3; i++) {
    const x = side.length * i / 3
    side.box(x, 0, 0.05, x + 0.07, 14.2, 0.12, steel)
  }
}
