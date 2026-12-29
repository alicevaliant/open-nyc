import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68

function shell(m, ring, height, tint) {
  const roof = ring.map(([x, z]) => m.vertex(x * TILE / 4096, grade + height, z * TILE / 4096, 0x918e86, 1, 5))
  for (const i of earcut(ring.flat())) m.indices.push(roof[i])
  for (let i = 1; i < ring.length; i++) {
    const { face, length: w } = rowFrame(m, ring[i], ring[(i + 1) % ring.length], grade)
    face([[0, -1.4, 0], [w, -1.4, 0], [w, height, 0], [0, height, 0]], tint, 0, 0.85)
  }
}

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

const pier = 0xd6d2ca, metal = 0x51535a, gasket = 0x27282b
const glass = [0x63747c, 0x74838d, 0x515762, 0x727574]

function ribbon(f, x, bay, sill, fit) {
  const head = sill + fit.pitch * 0.57
  const cuts = fit.lights.map(t => x + bay * t)
  const l = cuts[0], r = cuts.at(-1)
  // Dark spandrel, two vent slots, narrow horizontal lip below the recessed lights.
  f.box(l, sill - fit.pitch * 0.43, 0, r, sill, 0.17, metal)
  for (const t of [0.30, 0.70]) {
    const c = x + t * bay
    panel(f, c - 0.17, sill - 0.66, c + 0.17, sill - 0.55, 0.184, gasket)
  }
  panel(f, l, sill - 0.077, r, sill, 0.186, 0x81858a)
  for (let i = 0; i < 6; i++) {
    const a = cuts[i], b = cuts[i + 1]
    panel(f, a, sill, b, head, 0.04, glass[i % 4], 9.375)
    // Full-height glass on either side of the middle pair.
    if (i !== 1 && i !== 4) {
      const mid = (head + sill) / 2
      panel(f, a, mid - 0.03, b, mid + 0.03, 0.094, gasket)
    }
  }
  for (const c of cuts) panel(f, c - 0.032, sill, c + 0.032, head, 0.116, gasket)
  panel(f, l, head - 0.089, r, head, 0.125, gasket)
}

export function draw(m, { ring, fit }) {
  shell(m, ring, fit.roof, metal)
  const f = rowFrame(m, ring[0], ring[1], grade), { box, length: w } = f
  panel(f, 0, -1.4, w, fit.roof, -0.012, gasket)
  // The projecting base is a separate map part. Only dress the wall above it.
  const bay = w / 5, bottom = fit.sill - fit.pitch * 0.43
  const lastHead = fit.sill + (fit.rows - 0.43) * fit.pitch
  box(0, lastHead, 0, w, fit.roof, 0.16, metal)
  for (let i = 0; i <= 5; i++) {
    const x = i * bay
    const l = Math.max(0, x - bay * 0.08), r = Math.min(w, x + bay * 0.08)
    box(l, bottom, -0.02, r, fit.roof, 0.275, pier)
    for (let j = 0; j < fit.rows; j++) {
      const sill = fit.sill + j * fit.pitch
      panel(f, l, sill - 0.4, r, sill - 0.364, 0.289, 0xaca89e)
      if (i < 5) ribbon(f, x, bay, sill, fit)
    }
  }
}
