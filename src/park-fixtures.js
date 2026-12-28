import { project, rad } from './geo.js'
import { terrainEye } from './terrain.js'
import mappedFixtures from './park-fixtures.json' with { type: 'json' }

const iron = 0x354643
const finishes = { green: 0x3e6450, brown: 0x855739, gray: 0x93938b, stone: 0xb0a48f }

function finishColor(finish) {
  if (/^#[0-9a-f]{6}$/i.test(finish)) return Number.parseInt(finish.slice(1), 16)
  return finishes[finish] ?? finishes.green
}

// Point fixtures © OpenStreetMap contributors (ODbL). The extractor estimates
// facing from footways. Profiles, finishes and dimensions are illustrative.
export function parkFixtures(m, ground, fixtures = mappedFixtures) {
  function frame([lon, lat, angle]) {
    const { x, z } = project(lon, lat)
    const y = ground(x, z)
    const c = Math.cos(angle * rad),
      s = Math.sin(angle * rad)
    // Local +u runs along the seat, +v faces the path.
    function vertex(u, h, v, color, light, kind = 0) {
      return m.vertex(x + c * u - s * v, y + h, z + s * u + c * v, color, light, kind)
    }

    // Extrude a rectangular section between two elevations, optionally raked.
    function board(u, v, width, depth, bottom, top, color, rake = 0, cap = true) {
      function corners(h, offset, light) {
        const l = u - width / 2,
          r = u + width / 2,
          a = v + offset - depth / 2,
          b = a + depth
        return [
          vertex(l, h, a, color, light * 0.92),
          vertex(l, h, b, color, light),
          vertex(r, h, b, color, light),
          vertex(r, h, a, color, light * 0.92),
        ]
      }
      const low = corners(bottom, 0, 0.71),
        high = corners(top, rake, 1.05)
      if (cap) m.quad(...high)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        m.quad(low[i], low[j], high[j], high[i])
      }
    }
    function foot(u, v = 0) {
      return ground(x + c * u - s * v, z + s * u + c * v) - y - 0.08
    }
    return { vertex, board, foot }
  }

  for (const bench of fixtures.benches) {
    const { board, foot } = frame(bench)
    const [, , , finish, width, back, arms] = bench
    const color = finishColor(finish)
    const stone = finish === 'stone'
    if (stone) {
      board(0, 0, width, 0.51, 0.32, 0.46, color)
    } else {
      for (const v of [-0.18, 0, 0.18]) board(0, v, width, 0.165, 0.4, 0.46, color)
    }
    if (back) {
      for (let n = 0; n < 3; n++) {
        const h = 0.51 + 0.135 * n
        board(0, -0.2 - 0.035 * n, width, 0.05, h, h + 0.12, color, -0.031)
      }
    }
    const supports = Math.max(2, Math.ceil(width / 2) + 1)
    for (let i = 0; i < supports; i++) {
      const u = (width - 0.38) * (i / (supports - 1) - 0.5)
      if (stone) {
        board(u, 0, 0.19, 0.4, Math.min(foot(u), 0.24), 0.33, color, 0, false)
        if (back) board(u, -0.205, 0.055, 0.065, 0.4, 0.88, color, -0.135)
      } else {
        // Split cast-iron legs leave an opening below the slats. On backed
        // benches the raked rear leg also carries the back; no doubled post.
        board(u, 0.245, 0.077, 0.065, Math.min(foot(u, 0.245), 0.24), 0.41, iron, -0.105, false)
        board(
          u,
          -0.128,
          0.075,
          0.068,
          Math.min(foot(u, -0.128), 0.24),
          back ? 0.87 : 0.41,
          iron,
          back ? -0.185 : -0.019,
          back,
        )
      }
      if (arms) {
        board(u, 0.14, 0.045, 0.05, 0.46, 0.67, iron, -0.036, false)
        board(u, -0.015, 0.058, 0.5, 0.66, 0.71, iron)
      }
    }
  }

  for (const lamp of fixtures.lamps) {
    const { board, vertex } = frame(lamp)
    const bearing = lamp[2] * rad
    // Revolve a stepped plinth, tapered shaft and acorn lantern. Angled
    // masts get a projecting street-light head instead of a park globe.
    let prev
    function ring(h, radius, color = iron, kind = 0) {
      const next = []
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        const light = 0.88 - 0.2 * Math.cos(a + bearing)
        next.push(vertex(radius * Math.cos(a), h, radius * Math.sin(a), color, light, kind))
      }
      if (prev) {
        for (let i = 0; i < 6; i++) {
          const j = (i + 1) % 6
          m.quad(prev[i], next[i], next[j], prev[j])
        }
      }
      prev = next
    }
    ring(-0.15, 0.2)
    ring(0.1, 0.2)
    ring(0.19, 0.148)
    ring(0.74, 0.125)
    ring(0.86, 0.074)
    if (lamp[3]) {
      ring(6.1, 0.055)
      board(0, 0, 0.09, 0.09, 5.98, 6.5, iron, 1.2)
      board(0, 1.45, 0.31, 0.65, 6.4, 6.54, 0x7d827d)
      board(0, 1.45, 0.28, 0.59, 6.36, 6.4, 0xe3d5b7, 0, false)
      const lens = (u, v) => vertex(u, 6.36, v, 0xf3e1b9, 1, 9)
      m.quad(lens(-0.14, 1.155), lens(0.14, 1.155), lens(0.14, 1.745), lens(-0.14, 1.745))
    } else {
      ring(3.48, 0.053)
      ring(3.72, 0.158, 0xd9ccb0)
      // Duplicate the rims: never interpolate an emissive material ID
      // into the iron cap or the shaft underneath.
      prev = null
      ring(3.72, 0.158, 0xd9ccb0, 9)
      ring(3.93, 0.225, 0xf3e4c0, 9)
      ring(4.065, 0.225, 0xf1dfab, 9)
      prev = null
      ring(4.065, 0.225, 0xf1dfab)
      ring(4.1, 0.236)
      ring(4.24, 0.061)
      ring(4.43, 0.014)
    }
  }
}

// Append whole fixtures in order along the four-kilometre axis. A single
// contiguous draw range can then skip distant benches and lamps without
// rebuilding buffers or adding a draw call for every band.
export function fixtureRange(batch, ground, fixtures) {
  const bands = new Map(),
    step = 128,
    reach = 480
  for (const kind of ['benches', 'lamps'])
    for (const item of fixtures[kind]) {
      const { v } = terrainEye(project(item[0], item[1]))
      const lo = Math.floor(v / step) * step
      if (!bands.has(lo)) bands.set(lo, { benches: [], lamps: [] })
      bands.get(lo)[kind].push(item)
    }
  const spans = []
  for (const lo of [...bands.keys()].sort((a, b) => a - b)) {
    const start = batch.indices.length
    parkFixtures(batch, ground, bands.get(lo))
    spans.push({ lo, start, end: batch.indices.length })
  }
  return (v) => {
    let start, end
    for (const span of spans) {
      if (span.lo + step < v - reach || span.lo > v + reach) continue
      start ??= span.start
      end = span.end
    }
    return start === undefined ? null : { start, count: end - start }
  }
}
