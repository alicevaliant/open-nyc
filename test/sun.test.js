import test from 'node:test'
import assert from 'node:assert/strict'
import { Float32BufferAttribute, Uint16BufferAttribute } from 'three'
import { sunField, size, step } from '../src/sun.js'
const origin = { x: 0, y: 4, z: 0 }
const roof = (y) => ({
  userData: {},
  geometry: {
    userData: {},
    attributes: { position: new Float32BufferAttribute([-4, y, -4, 4, y, -4, 4, y, 4, -4, y, 4], 3) },
    index: new Uint16BufferAttribute([0, 1, 2, 2, 3, 0], 1),
  },
})
function sample(field, x, z) {
  const { sunMap, sunOrigin } = field.uniforms,
    { x: a, y: b } = sunOrigin.value
  const data = sunMap.value.image.data,
    i = 4 * (Math.floor((x - a) / step) + size * Math.floor((z - b) / step))
  return [(data[i] * 256 + data[i + 1]) / 64 - 32, data[i + 2]]
}
test('off-camera roof projects northeast; nearest sunlight depth wins independent of draw order', () => {
  const atlas = sunField(),
    a = roof(21),
    b = roof(20)
  for (const layers of [
    [a, b],
    [b, a],
  ]) {
    assert.ok(atlas.update(origin, layers, true))
    assert.deepEqual(sample(atlas, 17, -10), [21, 255])
    assert.equal(sample(atlas, 0, 0)[1], 0)
    assert.ok(!atlas.update({ ...origin, x: 12 }, layers, true))
  }
  assert.ok(atlas.update(origin, [b, a], true, true))
  assert.equal(sample(atlas, 17, -10)[1], 0)
  assert.equal(sample(atlas, 35, -11)[1], 255)
  assert.ok(atlas.update(origin, [], true))
  assert.equal(sample(atlas, 17, -10)[1], 0)
})
test('canopies filter daylight but no upload is needed at night or high altitude', () => {
  const a = sunField(),
    trees = [{ userData: { crowns: [0, 0, 0, 10] } }]
  assert.ok(a.update(origin, trees, true))
  let [depth, weight] = sample(a, 6, -4)
  assert.ok(depth > 7 && depth < 8 && weight > 0 && weight < 200)
  for (const [p, enabled] of [
    [origin, false],
    [{ ...origin, y: 300 }, true],
  ]) {
    const map = a.uniforms.sunMap.value,
      version = map.version
    assert.ok(!a.update(p, [], enabled))
    assert.equal(a.uniforms.sunStrength.value, 0)
    assert.equal(map.version, version)
    assert.ok(a.update(origin, trees, true))
    assert.ok(!a.update(origin, trees, true))
    assert.equal(map.version, version + 1)
  }
})
test('a stationary view redraws shadows once per terrain lift or survey mask', () => {
  const atlas = sunField(),
    building = roof(20),
    { attributes, index } = building.geometry
  const update = () => atlas.update(origin, [building], true)
  assert.ok(update())
  assert.deepEqual(sample(atlas, 17, -10), [20, 255])
  for (let i = 0; i < attributes.position.count; i++) attributes.position.setY(i, 21)
  attributes.position.needsUpdate = true
  assert.ok(update())
  assert.deepEqual(sample(atlas, 17, -10), [21, 255])
  assert.ok(!update())
  index.array.fill(0)
  index.needsUpdate = true
  assert.ok(update())
  assert.equal(sample(atlas, 17, -10)[1], 0)
  assert.ok(!update())
})
