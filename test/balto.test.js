import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { balto } from '../src/balto.js'
import { ORIGIN, TILE, rad } from '../src/geo.js'
import { parkWalk } from '../src/park-walk.js'
import { readPark } from '../src/relief.js'
import { decode, features } from '../src/tiles.js'
import { landing, stride } from '../src/walk.js'

const read = (path) => gunzipSync(readFileSync(new URL('../public/' + path, import.meta.url)))
const survey = readPark(read('central-park.gz'))
const { ground } = survey
const mesh = balto(ground)
const walk = parkWalk(survey, [mesh])
const surface = (x, z) => walk(x, z, ground(x, z))
const points = [...features(decode(read('harbor/14-4825-6156.gz')).poi)]
function site(id) {
  const feature = points.find((f) => f.id === id)
  const [{ x, y }] = feature.loadGeometry()[0]
  return {
    x: (4825 - ORIGIN[0] + x / feature.extent) * TILE,
    z: (6156 - ORIGIN[1] + y / feature.extent) * TILE,
  }
}
const dog = site(27270258391),
  bears = site(33419138611)

test('Balto and Group of Bears stand at their mapped points and Parks inventory heights', () => {
  const { position, tint, detail, index, walkIndex } = mesh
  assert.equal(tint.length, position.length)
  assert.equal(detail.length, position.length)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 28000 && walkIndex.length < index.length)
  for (const ids of [index, walkIndex]) {
    assert.equal(ids.length % 3, 0)
    assert.ok(ids.every((i) => 3 * i + 2 < position.length))
  }
  for (const [{ x, z }, height] of [
    [dog, 2.743],
    [bears, 2.54],
  ]) {
    let bottom = Infinity,
      top = -Infinity
    for (let i = 0; i < position.length; i += 3) {
      const d = Math.hypot(position[i] - x, position[i + 2] - z)
      if (d > 10) continue
      assert.ok(d < 3.06)
      bottom = Math.min(bottom, position[i + 1])
      top = Math.max(top, position[i + 1])
    }
    assert.ok(bottom < ground(x, z))
    assert.ok(Math.abs(top - ground(x, z) - height) < 0.01)
  }
  // The rock is solid but the dog's back is not an invisible ceiling.
  assert.ok(Math.abs(surface(dog.x, dog.z) - ground(dog.x, dog.z) - 1.6) < 0.06)
})

test('Pedestrians can approach both bronzes without passing through them', () => {
  for (const [target, x, z, angle, tilt, deck, stop] of [
    [dog, 2782.04, -6239.02, 248, 1, 17.18, 2.1],
    [bears, 3370.2, -7068.8, 13, -2.65, 4.34, 0.65],
  ]) {
    const yaw = angle * rad,
      pitch = tilt * rad
    const p = landing([], { x, z, streetView: { entry: true, yaw, pitch, deck } }, surface)
    assert.ok(p && p.x === x && p.z === z)
    const distance = () => Math.hypot(p.x - target.x, p.z - target.z)
    const aim = p.y - distance() * Math.tan(pitch)
    assert.ok(Math.abs(aim - ground(target.x, target.z) - 1.61) < 0.03)
    for (let i = 0; i < 7; i++) stride(p, surface, 1, 0, 1.15)
    assert.ok(Math.abs(distance() - stop) < 0.2)
    stride(p, surface, -1, 0, 1)
    assert.ok(distance() > stop + 0.75)
  }
})
