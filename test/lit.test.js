import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture, Vector3 } from 'three'
import { atmosphere, dome } from '../src/atmosphere.js'
import { exposures, overhead, squares, steady, sunspot } from '../src/lit.js'
import { paint } from '../src/paint.js'
import { aerial } from '../src/aerial.js'
import { grove } from '../src/grove.js'

const bright = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const noon = new Vector3(-0.86, 1, 0.51).normalize(),
  evening = new Vector3(-0.952, 0.25, 0.306).normalize()

test('a clear day has a warm sun, a blue sky, and shade that is mostly sky', () => {
  const { direct, sky } = atmosphere(noon)
  // The sky over flat ground, against the sun on it: a clear day is somewhere near one to five.
  const over = [0, 0, 0],
    n = 600
  for (let i = 0; i < n; i++) {
    const d = overhead(i)
    sky(d).forEach((c, k) => (over[k] += (2 * c * d.y) / n))
  }
  const share = bright(over) / (bright(direct) * noon.y)
  assert.ok(share > 0.12 && share < 0.32, `${share}`)
  assert.ok(direct[0] > direct[1] && direct[1] > direct[2])
  const top = sky(new Vector3(0, 1, 0)),
    rim = sky(new Vector3(0.95, 0.02, -0.31).normalize())
  assert.ok(top[2] > 1.6 * top[1] && top[1] > top[0], 'blue overhead')
  assert.ok(bright(rim) > 1.5 * bright(top), 'paler at the horizon')
  assert.ok(rim[2] / rim[0] < 0.7 * (top[2] / top[0]))
  assert.ok(bright(sky(noon)) > 4 * bright(top), 'bright round the sun')
})

test('the glare round the sun moves to the sun, and none of its light is lost', () => {
  for (const sun of [noon, evening]) {
    const air = atmosphere(sun),
      { held, sunlight, wide } = steady(air),
      n = 512
    const sum = (f) => Array.from({ length: n }, (_, i) => bright(f(air.sky(overhead(i))))).reduce((a, b) => a + b, 0)
    const before = bright(air.direct) + (2 * sum((c) => c)) / n,
      after = bright(sunlight) + (2 * sum(held)) / n
    assert.ok(Math.abs(after / before - 1) < 1e-9)
    assert.ok(wide > 0 && wide < 0.4, `${wide}`)
    // No single direction now outshines its share of the picture.
    const top = Math.max(...Array.from({ length: n }, (_, i) => bright(held(air.sky(overhead(i))))))
    assert.ok(top <= (2.5001 * sum((c) => c)) / n)
  }
})

test('a low sun is dimmer and redder', () => {
  const [high, low] = [noon, evening].map((s) => atmosphere(s).direct)
  assert.ok(bright(low) < 0.75 * bright(high))
  assert.ok(low[0] / low[2] > 1.5 * (high[0] / high[2]))
})

test('the sky picture holds finite light in every direction', () => {
  const { data, width, height } = dome(evening, 12, 8)
  assert.equal(data.length, width * height * 4)
  assert.ok(data.every((c) => Number.isFinite(c) && c >= 0 && c < 60))
})

test('directions cover the sky evenly and the sun stays the size of the sun', () => {
  const sum = new Vector3()
  let steep = 0
  for (let i = 0; i < 2 * exposures; i++) {
    const d = overhead(i)
    assert.ok(Math.abs(d.length() - 1) < 1e-9 && d.y > 0 && d.y < 1)
    sum.add(d)
    if (d.y > 0.5) steep++
  }
  sum.divideScalar(2 * exposures)
  assert.ok(Math.hypot(sum.x, sum.z) < 0.03 && Math.abs(sum.y - 0.5) < 0.02)
  // Equal slices of height are equal slices of sky.
  assert.ok(Math.abs(steep / (2 * exposures) - 0.5) < 0.03)
  for (let i = 0; i < exposures; i++) {
    const off = sunspot(noon, i).angleTo(noon)
    assert.ok(off > 0 && off < 0.0085)
  }
})

test('shadow maps reach from the kerb to the end of the street, and farther from the air', () => {
  const street = squares(1.7),
    air = squares(435)
  assert.equal(street.sun.length, 4)
  assert.ok(street.sun[0] < 15 && street.sun[3] > 800)
  for (const { sun, sky } of [street, air]) {
    for (let i = 1; i < 4; i++) assert.ok(sun[i] > sun[i - 1] && sun[i] / sun[i - 1] < 5)
    assert.ok(sky[0] < sky[1])
  }
  assert.ok(air.sun[0] > 10 * street.sun[0])
})

test('every lit material can say what it is, and an ordinary frame never asks', () => {
  const { material, sky, uniforms } = paint(aerial(() => {}, true))
  const woods = grove([{ x: 0, y: 0, z: 0, height: 9 }], new Texture(), uniforms)
  const trees = []
  woods.traverse((o) => { if (o.isMesh) trees.push(o.material) })
  assert.equal(trees.length, 3)
  for (const { fragmentShader, defines } of [material, ...trees]) {
    assert.ok(fragmentShader.includes('#ifdef PLATE') && fragmentShader.includes('plate('))
    assert.ok(fragmentShader.includes('#ifdef DEPTH'))
    assert.ok(!defines.PLATE && !defines.DEPTH)
  }
  // The sky is in the picture but casts no shadow.
  assert.ok(sky.material.fragmentShader.includes('#ifdef PLATE'))
  assert.ok(!sky.material.fragmentShader.includes('DEPTH'))
})
