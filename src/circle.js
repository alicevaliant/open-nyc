import earcut from 'earcut'
import { ORIGIN, TILE } from './geo.js'
import * as west from './circle-twins.js'
import * as south from './circle-museum.js'
import * as north from './circle-globe.js'
import * as house from './circle-limestone.js'
import * as deco from './circle-century.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }

// A BIN can include towers, a podium, a footprint envelope and buffered
// copies in another tile. Only substitute the exact surveyed map parts.
const models = new Map([
  [1026318, [west.shells, west.twins]],
  [1024910, [south.shells, south.museum]],
  [1027191, [north.shells, north.globe]],
  [1087839, [house.shells, house.limestone]],
  [1076225, [deco.shells, deco.century]],
])
const byFeature = new Map()
for (const part of parts) {
  if (!byFeature.has(part.id)) byFeature.set(part.id, [])
  byFeature.get(part.id).push(part)
}

function shell(m, { r }, { top, color, kind }) {
  if (!top) return
  const plan = r
    .slice(0, -1)
    .flat()
    .map((v) => (v * TILE) / 4096)
  const start = m.pos.length / 3
  for (let i = 0; i < plan.length; i += 2) m.vertex(plan[i], top, plan[i + 1], 0xbeb9ae, 1, 5)
  for (const v of earcut(plan)) m.indices.push(start + v)
  for (let i = 1; i < r.length; i++) {
    const [a, b] = r[i],
      [c, d] = r[i - 1]
    const w = (Math.hypot(c - a, d - b) * TILE) / 4096
    if (!w) continue
    const light = 0.85 + (0.14 * (b - d) * TILE) / 4096 / w
    const point = (u, v, x, y) =>
      m.vertex((u * TILE) / 4096, y, (v * TILE) / 4096, color, light, kind, x)
    m.quad(point(a, b, 0, -2), point(c, d, w, -2), point(c, d, w, top), point(a, b, 0, top))
  }
}

export function circleStudies(tx, ty) {
  const x = (tx - ORIGIN[0]) * 4096,
    z = (ty - ORIGIN[1]) * 4096
  return (feature, rings, bin) => {
    const list = byFeature.get(feature.id)
    if (!list || rings.length !== 1 || feature.extent !== 4096) return
    const ring = rings[0]
    const part = list.find(
      (p) =>
        p.tx === tx &&
        p.bin === bin &&
        p.h === feature.properties.render_height &&
        p.base === feature.properties.render_min_height &&
        p.r.length === ring.length &&
        p.r.every(([u, v], i) => u === ring[i].x + x && v === ring[i].y + z),
    )
    if (!part) return
    // Prefer the complete tower on the east tile and the museum on the west.
    if (part.part === 79 || part.part === 114) return () => {}
    const [shells, draw] = models.get(bin)
    return (m) => {
      shell(m, part, shells[part.part])
      draw(m, part)
    }
  }
}
