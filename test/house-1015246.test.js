import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015246.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6157.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1015246)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const [[x0, z0], [x1, z1]] = spec.ring
const dx = x1 - x0, dz = z1 - z0, span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68,
    (dz * x - dx * z) / span))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let distance = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    if (ray.origin.distanceTo(p) < distance) {
      distance = ray.origin.distanceTo(p)
      result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const front = (x, h) => hit([x, h, -5], [0, 0, 1])
const top = (x, d) => hit([x, 60, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('West 37th: three flights with paired leaves below the pierced lancets', () => {
  for (const [x,h] of [[3.34,1.38],[11.38,1.33],[18.54,1.27]]) {
    close(top(x+0.34,-1.51).y,h/7)
    close(top(x+0.34,0.12).y,h)
    close(front(x+0.24,2.18).d,1.158)
  }
  for (const x of [8,10.13,12.3,14.56]) {
    const window = front(x,9.73)
    close(window.d,0.96)
    assert.equal(window.kind,9.375)
  }
  close(front(11.38,17.91).d,0.829)
  close(front(6.27,12.46).d,-0.52)
})

test('two aisle slopes below a steeper offset nave; gable cross above the pinnacles', () => {
  for (const [x,h] of [[3,12.666],[8,20.37],[14,21.221],[19,13.037]]) {
    const p = top(x,12)
    close(p.y,h)
    assert.equal(p.kind,5)
  }
  close(top(11.38,0.73).y,28.18)
  for (const x of [6.27,16.27]) close(top(x,0.18).y,25.67)
})

test('packed study stays finite, nondegenerate and within its triangle budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
