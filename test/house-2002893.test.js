import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2002893.json' with { type: 'json' }

const batch = new Batch()
const select = studiesFor(spec.tile.join(','))
const path = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const { building } = decode(gunzipSync(readFileSync(path)))
let matches = 0
for (const f of features(building)) {
  if (f.id !== spec.feature) continue
  for (const ring of f.loadGeometry()) {
    const draw = select(f, [ring], 2002893)
    if (!draw) continue
    assert.equal(select(f, [ring], 0), undefined)
    draw(batch)
    matches++
  }
}
const { position, detail, index } = batch.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  vertices.push(new Vector3((dx * x + dz * z) / w, position[i + 1] + 1.78, (dz * x - dx * z) / w))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    nearest = distance
    result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => hit([x, 25, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -4], [0, 0, 1])
function near(value, target) {
  assert.ok(Math.abs(value - target) < 0.004, `${value} vs ${target}`)
}

test('2002893: one traced tile shell, packed within the individual study budget', () => {
  assert.equal(matches, 1)
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('Freedman: raised hip between lower wings, two lower rear extensions', () => {
  near(top(-14, 9).y, 14.61)
  near(top(72, 11).y, 14.61)
  near(top(18, 10.17).y, 19.733)
  near(top(18, 6.315).y, 18.7785)
  near(top(28.69, 10.39).y, 21.41)
  for (const x of [7, 51]) near(top(x, 22).y, 7.314)
  assert.equal(top(27, 22), undefined)
})

test('Twin lantern portals flank five fanlights and the splayed stair', () => {
  const bay = Math.hypot(53, 118) * TILE / 4096 / 13
  for (let i = 3; i <= 9; i++) {
    const x = (i + 0.5) * bay
    assert.ok(front(x + 0.32, 4.83).kind > 9.3)
    if (i === 3 || i === 9) {
      near(front(x + 1.66, 3.96).d, -1.131)
      near(front(x + 0.35, 2.71).d, 0.092)
    } else near(front(x + 0.35, 2.71).d, 0.135)
  }
  near(top(29, -5.5).y, 1.44)
  for (let i = 0; i < 8; i++) near(top(29, -6.27 - i * 0.435).y, (8 - i) * 0.16)
  near(top(21.72, -8.91).y, 0.32)
  assert.equal(top(21.72, -6.34), undefined)
})
