import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1013720.json' with { type: 'json' }

test('231 West 14th: independent stepped roof, transverse stair and gate west of 229', () => {
  const key = spec.tile.join(',')
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find(f => f.id === spec.feature)
  const match = studiesFor(key)
  const rings = feature.loadGeometry().filter(r => match(feature, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(match(feature, rings, 1013721), undefined)
  const batch = new Batch()
  match(feature, rings, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  const [a, b] = spec.ring
  const angle = Math.atan2(b[1]-a[1], b[0]-a[0])
  const c = Math.cos(angle), s = Math.sin(angle)
  const points = []
  for (const i of index) {
    const x = position[3*i] - a[0]*TILE/4096, z = position[3*i+2] - a[1]*TILE/4096
    points.push([x*c + z*s, position[3*i+1] + .68, z*c - x*s, detail[3*i+2]])
  }
  function corner(x,y,z,light=false) {
    assert.ok(points.some(([u,v,w,k]) => Math.hypot(u-x,v-y,w-z) < .003 && (!light || k>9.125)), `${x},${y},${z}`)
  }
  corner(0,19.393,0)
  corner(-.3891,18.205,-19.65)
  corner(-.3891,7.778,-19.65)
  corner(1.63,21.92,-11.4)
  corner(3.28,3.32,.216,true)
  corner(6.64,5.8,.216,true)
  corner(1.23,3.22,1.49)
  corner(3.4,2.76,1.57)
  corner(5.88,.54,1.51)
  // Lower projecting bay only: 7.3 m by 7 m rectification of the photo controls.
  function project(x,y,u,v) {
    const w = 1 + .000369*x + .006122*y
    const px = (60.17*x + 2.978*y + 24) / w, py = (.242*x - 53.788*y + 656) / w
    assert.ok(Math.hypot(px-u, py-v) < 6)
  }
  project(1.23,3.22,105,473)
  project(3.4,2.76,232,497)
  project(.85,3.97,85,435)
})
