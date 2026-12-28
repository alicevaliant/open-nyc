import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { district, searchMap, shape } from '../src/plan-data.js'
import { areas } from '../src/neighborhoods.js'
import { gunzipSync } from 'node:zlib'

const civic = ['zip', 'community', 'council'].flatMap((kind) =>
  JSON.parse(readFileSync(`public/layers/${kind}.geojson`)).features.map((f) => district(f, kind)),
)
const places = areas.map((a) => district(shape(a.id, a.name, a.polygons), 'area'))

test('labels land in the actual polygon, not a hole or a gap between islands', () => {
  const box = (x, r) => [
    [x, 0],
    [x + r, 0],
    [x + r, r],
    [x, r],
    [x, 0],
  ]
  const r = district(
    {
      properties: { id: 'X', name: 'Test' },
      geometry: {
        type: 'MultiPolygon',
        coordinates: [
          [
            box(0, 5),
            [
              [1, 1],
              [1, 4],
              [4, 4],
              [4, 1],
              [1, 1],
            ],
          ],
          [box(9, 1)],
        ],
      },
    },
    'parks',
  )
  assert.ok(r.contains(...r.point))
  assert.equal(r.contains(2, 2), false)
  assert.equal(r.contains(0.4, 7), false)
  assert.ok(r.contains(0.4, 9.2))
  assert.ok(r.nearEdge(2, 0.99996))
  assert.ok(!r.nearEdge(2, 0.99))
  const parks = JSON.parse(gunzipSync(readFileSync('public/records/parks.gz'))).map(
    ([id, name, , polys]) => district(shape(id, name, polys), 'parks'),
  )
  for (const row of [...places, ...civic, ...parks]) assert.ok(row.contains(...row.point), row.label)
})
test('NYC point resolves three civic layers and flags ambiguous boundaries', () => {
  assert.deepEqual(
    civic.filter((r) => r.contains(40.74844, -73.98566)).map((r) => r.id),
    ['10001', '105', '4'],
  )
  assert.ok(!civic.some((r) => r.nearEdge(40.74844, -73.98566)))
  assert.ok(civic.some((r) => r.kind === 'council' && r.nearEdge(40.692047, -73.9824314)))
})
test('station identifiers cannot displace civic codes; ties prefer the closer stop', () => {
  const stations = [
    { id: '302', kind: 'subway', label: '145 St · 3', point: [40.82, -73.94] },
    ...[-73.96, -73.99].map((lon) => ({
      id: 'x',
      kind: 'subway',
      label: '96 St · 1',
      point: [40.77, lon],
    })),
  ]
  const rows = [...stations, ...civic, ...places]
  assert.equal(searchMap(rows, '302')[0].label, 'Brooklyn 2')
  assert.equal(searchMap(rows, ' 10001 ')[0].label, 'ZIP 10001')
  assert.equal(searchMap(rows, '96 St', { lat: 40.77, lng: -73.991 })[0], stations[2])
  assert.deepEqual(searchMap(rows, ' '), [])
})
test('punctuation and multipart neighborhood names survive optional overlays', () => {
  for (const query of [
    'Randall’s Island',
    'Randalls Island',
    'Hell’s Kitchen',
    'St Albans',
    'Broad Channel',
    'Travis',
  ]) {
    const rows = [{ id: 'a', kind: 'parks', label: query + ' Park' }, ...places]
    assert.equal(searchMap(rows, query)[0].kind, 'area', query)
  }
})
test('1898 has every 512 px display tile from z10 through z14', () => {
  const names = new Set(readdirSync('public/layers/1898'))
  assert.equal(names.size, 240)
  for (let z = 10; z <= 14; z++) {
    const scale = 2 ** (z - 1),
      x = (lon) => Math.floor(((lon + 180) / 360) * scale),
      y = (lat) => Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * scale)
    for (let i = x(-74.24957); i <= x(-73.74956); i++)
      for (let j = y(40.93); j <= y(40.5); j++) assert.ok(names.delete(`${z}-${i}-${j}.webp`))
  }
  assert.equal(names.size, 0)
})
