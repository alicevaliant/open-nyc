// Dump only the park's immediate surroundings, in the viewer's meter coordinates.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { decode, features, bowPath } from '../src/tiles.js'
import { ORIGIN, TILE } from '../src/geo.js'

const shapes = []
for (let tx = 4824; tx <= 4826; tx++)
  for (let ty = 6154; ty <= 6157; ty++) {
    if (tx === 4824 && ty === 6154) continue
    const layers = decode(gunzipSync(readFileSync(`public/harbor/14-${tx}-${ty}.gz`)))
    for (const layer of ['water', 'landcover', 'landuse', 'building', 'transportation']) {
      for (const f of features(layers[layer])) {
        const { class: type, brunnel } = f.properties
        if (brunnel === 'tunnel' || f.id === 5805163902) continue
        const kind = layer === 'water' || layer === 'building' ? layer : type
        if (
          ![
            'water',
            'building',
            'grass',
            'wood',
            'rock',
            'sand',
            'playground',
            'pitch',
            'path',
            'minor',
            'service',
            'secondary',
            'tertiary',
            'primary',
          ].includes(kind)
        )
          continue
        const rings = f.loadGeometry()
        const lines = f.type === 2
        if (!lines && f.type !== 3) continue
        for (const group of lines ? [rings] : classifyRings(rings)) {
          const points = group.map((r) =>
            r.map((p) => [
              Math.round((tx - ORIGIN[0] + p.x / f.extent) * TILE * 10) / 10,
              Math.round((ty - ORIGIN[1] + p.y / f.extent) * TILE * 10) / 10,
            ]),
          )
          if (lines)
            for (let i = points.length - 1; i >= 0; i--)
              if (bowPath(f.id, ...points[i][0])) points.splice(i, 1)
          if (
            points.some((r) =>
              r.some(([x, z]) => Math.abs(x - 3231) < 1650 && Math.abs(z + 7628) < 2250),
            )
          )
            shapes.push([kind, lines, points, f.properties.subclass])
        }
      }
    }
  }
process.stdout.write(JSON.stringify(shapes))
