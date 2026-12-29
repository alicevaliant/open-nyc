import earcut from 'earcut'
import { ORIGIN, TILE, rad } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'
import { panel } from './kit/panel.js'
import garden from '../surveys/garden-parts.json' with { type: 'json' }

const unit = TILE / 4096
const grade = -0.68
const center = [881.104, -4070.524]
const bays = 48
const pitch = 2 * Math.PI / bays
const blue = 0x125ae6, orange = 0xfb6219, steel = 0x35434d

// Local azimuth zero faces Seventh Avenue. Keep the roof seams, concrete
// bays and compression ring in phase, independent of the coarse map polygon.
function polar(i, r) {
  const a = 29.1 * rad + i * pitch
  return [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a)]
}

function drum(m) {
  const vertex = (i, r, y, color, kind) => {
    const [x, z] = polar(i, r)
    return m.vertex(x, y + grade, z, color, 1, kind)
  }
  for (let i = 0; i < bays; i++) {
    // Raised north and south shoulders around the mechanical deck. The
    // radial strips suggest the cable layout beneath the finished roof.
    const shoulder = (j) => Math.max(0, (Math.abs(Math.sin(pitch * j)) - 0.7) / 0.3)
    const outer = (j) => 38.5 + 4.5 * shoulder(j)
    function band(r, y, R, Y, color, kind = 0, width = 1) {
      const point = (j, d, h) => vertex(j, d, typeof h === 'function' ? h(j) : h, color, kind)
      m.quad(point(i, r, y), point(i, R, Y), point(i + width, R, Y), point(i + width, r, y))
    }
    m.indices.push(vertex(i, 0, 40.1, steel), vertex(i, 8, 40.1, steel), vertex(i + 1, 8, 40.1, steel))
    band(8, 40.1, 8, 45, 0x736c65)
    band(8, 45, 9, 45, 0xe3e0d5)
    band(9, 45, 31, 44.3, 0xc8c7be)
    band(31, 44.3, 32, 44.27, 0xa09e96)
    band(32, 44.27, 48, 43.95, 0xd5d4ca)
    band(9, 45.1, 48, 44.12, 0x8d8b80, 0, 0.14)
    band(9, 45.2, 48, 44.2, 0xfdfbec, 0, 0.074)
    // Repeated high returns just inside the concentric service walk.
    if (i % 2 === 0) {
      band(28, 44.3, 28, 45.9, steel, 0, 0.44)
      band(28, 45.9, 30.5, 45.9, 0xa49c90, 0, 0.44)
      band(30.5, 45.9, 30.5, 44.3, steel, 0, 0.44)
      for (const j of [i, i + 0.44]) {
        m.quad(vertex(j, 28, 44.3, steel), vertex(j, 28, 45.9, steel),
          vertex(j, 30.5, 45.9, steel), vertex(j, 30.5, 44.3, steel))
      }
    }
    band(48, 43.95, 48, 42, 0x6b747a)
    band(48, 42, 62, outer, 0x929a9c)
    band(48, 42.12, 62, (j) => outer(j) + 0.12, 0xdddcd4, 0, 0.052)
    band(62, outer, 62, 46.3, 0x707b81)
    band(62, 46.3, 64.7, 46.3, 0xe9e5d9)
    band(64.7, 46.3, 64.7, 45.7, 0xe5e2d7, 0.25)
    band(64.7, 45.7, 63.6, 44, blue, 8.75)
    band(63.6, 44, 63.6, -1.4, 0x423b36)

    // Chord coordinates, left to right as seen from outside the drum.
    const end = (j) => polar(j, 64.48).map((v) => v / unit)
    const f = rowFrame(m, end(i + 1), end(i), grade)
    const w = f.length, light = 0.83 + 0.15 * Math.sin(i * pitch)
    const wash = i % 2 ? orange : blue
    panel(f, -0.04, 1, w + 0.04, 44.2, -0.37, wash, 8.75, 0.66)
    f.box(0.92, -1.4, -0.75, w - 0.92, 44, 0, 0x8f725c)
    panel(f, 0.92, 0, w - 0.92, 44, 0.015, 0xb4916e, 0, light)
    const step = (w - 1.84) / 9
    for (let k = 0; k <= 9; k++) {
      const x = 0.92 + k * step
      if (k % 3 === 0) f.box(x - 0.08, 0, -0.1, x + 0.08, 44, 0.16, 0xd6b999)
      else panel(f, x - 0.04, 0, x + 0.04, 44, 0.06, 0xead1af, 0, light)
    }
    for (let y = 2; y < 44; y += 2.5) panel(f, 0.94, y, w - 0.94, y + 0.065, 0.09, 0x684e3a)
    if (i % 3 !== 1) {
      const x = w / 2
      panel(f, x - step * 1.4, 12, x + step * 1.4, 29.5, 0.11, 0x716962)
      for (let j = -5; j <= 5; j++) {
        const a = x + j * 0.17
        panel(f, a - 0.04, 12, a + 0.04, 29.5, 0.15, 0xbab6ac)
      }
    }
    f.box(-0.36, 44.1, -0.74, 0.36, 46.52, 0.44, 0xddd6c7)
    f.box(0.8, 43.92, -0.4, w - 0.8, 44.18, 0.27, steel)
  }
}

// A static graphic based on the arena roof, not a reproduction of an ad.
function screen(f, x, y, w, h, z) {
  const l = x - w / 2, r = x + w / 2
  f.box(l - 0.16, y - 0.16, z - 0.4, r + 0.16, y + h + 0.16, z, 0x192330)
  panel(f, l, y, r, y + h, z + 0.02, 0x073375, 9)
  for (let k = -6; k <= 6; k++) {
    const a = x + k * w / 13
    f.face([[x, y + h * 0.55, z + 0.05], [a - w / 40, y + h, z + 0.05],
      [a + w / 40, y + h, z + 0.05]], k % 2 ? 0x168ad3 : 0x41cafa, 9)
  }
  panel(f, l, y + h * 0.085, r, y + h * 0.13, z + 0.04, orange, 9)
  lettering(f, 'MADISON', x, y + h * 0.61, z + 0.1, w * 0.78, h * 0.19, 0xffffff)
  lettering(f, 'SQUARE', x, y + h * 0.41, z + 0.1, w * 0.66, h * 0.16, 0xffffff)
  lettering(f, 'GARDEN', x, y + h * 0.19, z + 0.1, w * 0.78, h * 0.18, 0xffffff)
}

function tower(f) {
  const w = f.length, x = w / 2
  // A chord spans the faceted outside edge (up to 0.59 m proud).
  f.box(0, -1, 0, w, 38, 0.7, steel)
  for (let k = 0; k < 8; k++) {
    const y = k * 4.65
    panel(f, 0, y, w, y + 3.4, 0.74, k % 2 ? 0x547d92 : 0x44697a, 9.375)
    for (let j = 0; j < 12; j++) {
      const a = w * j / 12
      if ((j + k * 3) % 7 < 4) {
        panel(f, a, y + 0.15, a + w / 12, y + 2.57, 0.76, 0x805d38, 9.25)
        panel(f, a + 0.3, y + 2.35, a + 0.63, y + 2.44, 0.78, 0xffcc84, 9)
      }
    }
    const [l, r] = k % 2 ? [w - 3, 3] : [3, w - 3]
    f.face([[l, y, 0.8], [l, y + 0.46, 0.8], [r, y + 5.11, 0.8], [r, y + 4.65, 0.8]], 0x222e36)
    f.face([[l, y + 0.46, 0.81], [l, y + 0.6, 0.81], [r, y + 5.25, 0.81], [r, y + 5.11, 0.81]], 0xf3af4f, 9.25)
    for (const a of [0, 1.6, 3.4]) panel(f, 0, y + a, w, y + a + 0.1, 0.86, 0x1b303e)
  }
  for (let i = 0; i <= 12; i++) {
    const a = i * w / 12
    f.box(a - 0.06, 0, 0.69, a + 0.06, 38, 0.95, 0x182c39)
  }
  screen(f, x, 8.6, w * 0.78, 13.2, 1.35)
}

function station(f, sign) {
  const w = f.length, n = Math.ceil(w / 1.5)
  panel(f, 0, 0, w, 3.6, 0.04, 0x384952, 9.375)
  for (let i = 0; i < n; i++) {
    const x = w * i / n
    panel(f, x, 0, x + 0.12, 3.5, 0.1, 0xc5b199)
    panel(f, x + 0.18, 2.55, x + w / n - 0.08, 3, 0.08, 0xe8ba81, 9.25)
  }
  f.box(0, 3, -0.13, w, 4, 0.57, 0x172330)
  panel(f, 0, 3, w, 3.09, 0.59, 0xffca84, 9)
  if (sign) {
    for (let x = 0.6; x < w; x += 2) {
      f.box(x - 0.07, 0, 1.8, x + 0.07, 0.97, 1.94, 0x53606b)
      f.box(x - 0.08, 0.9, 1.79, x + 0.08, 0.99, 1.95, 0xe0cfb2, 0.25)
    }
    lettering(f, 'PENNSYLVANIA STATION', w / 2, 3.32, 0.61, 10, 0.48, 0xffefce)
  }
}

function annex(m, { ring, role, height, front, frontDoor }) {
  const top = role === 'marquee' ? 19.4 : height
  const plan = ring.flat().map((p) => p * unit)
  const start = m.pos.length / 3
  for (let i = 0; i < plan.length; i += 2) m.vertex(plan[i], top + grade, plan[i + 1], 0x929498)
  for (const v of earcut(plan)) m.indices.push(start + v)
  const frame = (i, j) => rowFrame(m, ring[j], ring[i], grade)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(i, (i + 1) % ring.length), w = f.length
    const stone = role === 'pier' || role === 'marquee'
    panel(f, 0, -1.4, w, top, 0, stone ? 0xc2afa1 : steel)
    if (role === 'station') station(f, i === frontDoor)
    else if (role === 'marquee') {
      for (let x = 0; x < w; x += 1.6) panel(f, x, 4, x + 0.065, top, 0.04, 0x75665c)
      if (i === 5 || i === 13) screen(f, w / 2, 8.2, w - 0.8, 6.2, 0.46)
      if (i <= 5 || i === 13) {
        panel(f, 0, 0, w, 4, 0.07, 0x253440, 9.375)
        for (let x = 0.25; x + 1.15 < w; x += 1.5) {
          panel(f, x, 2.86, x + 1.15, 3.55, 0.12, 0xd6ac75, 9.25)
          panel(f, x, 0, x + 0.09, 4, 0.15, 0x9c8b75)
        }
        f.box(0, 4, -0.2, w, 5.5, 1.7, 0x675748)
        panel(f, 0, 4.27, w, 5.37, 1.72, 0xd1bc98, 0.25)
        panel(f, 0, 4.05, w, 4.25, 1.75, 0xffc87b, 9)
        if (i === 1 || i === 3) screen(f, w / 2, 7, 10, 6.2, 0.56)
      }
    } else if (!stone) {
      for (let y = 0; y < top - 3; y += 4.8) {
        panel(f, 0, y, w, y + 3, 0.03, 0x456879, 9.375)
        panel(f, 0, y + 0.3, w, y + 1.7, 0.05, 0x785936, 9.25)
        for (let x = 0.4; x + 0.55 < w; x += 1.5) {
          panel(f, x, y + 1.36, x + 0.55, y + 1.49, 0.07, 0xffd593, 9)
        }
      }
      for (let x = 0; x < w; x += 1.5) panel(f, x, 0, x + 0.09, top, 0.08, 0x1a2633)
    }
    panel(f, 0, top - 0.27, w, top, 0.1, 0xd4d1c9)
  }
  if (front) tower(frame(...front))
}

// The four towers share an ID, as do several adjoining parts. The narrow
// street apron has no matched BIN; do not assign the arena's record to it.
export function gardenStudy(feature, rings, bin) {
  if (bin != null && bin !== garden.bin) return
  if (feature.extent !== 4096 || rings.length !== 1 || feature.properties.render_min_height !== 0) return
  const points = rings[0]
  const part = garden.parts.find((p) =>
    p.id === feature.id && (p.unassigned ? bin == null : bin === garden.bin) &&
    p.height === feature.properties.render_height && p.ring.length + 1 === points.length &&
    points.every(({ x, y }, i) => {
      const [u, v] = p.ring[i % p.ring.length]
      return x === u && y + (garden.tile[1] - ORIGIN[1]) * 4096 === v
    }),
  )
  if (part) return part.role === 'drum' ? drum : (m) => annex(m, part)
}
