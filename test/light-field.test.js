import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Mesh, BufferAttribute, BufferGeometry } from 'three'
import { streets } from '../src/streets.js'
import { layout } from '../src/road-layout.js'
import { lightField } from '../src/light-field.js'
import { sources } from '../scripts/frontages.js'
import { project } from '../src/geo.js'
import central from '../src/park-fixtures.json' with { type: 'json' }
import union from '../src/union-fixtures.json' with { type: 'json' }

function sample({ uniforms }, x, z) {
  const origin = uniforms.streetOrigin.value
  const { data, width } = uniforms.streetMap.value.image
  const k = (Math.floor(x - origin.x) + Math.floor(z - origin.y) * width) * 4
  return [...data.slice(k, k + 4)]
}

test('a garden added after dark lights its own grade once per lamp, even without street sources', () => {
  const field = lightField(),
    p = { x: 9245.5, y: 13, z: -16875.5 }
  const map = field.uniforms.streetMap
  field.update(p, undefined, true)
  const { version } = map.value
  const { x, z } = p
  field.addGarden({
    position: [x, 14.8, z, x + 0.2, 15, z, x + 15, 15, z],
    detail: [0, 1, 9, 0, 1, 9, 0, 1, 0],
  })
  field.update(p, undefined, true)
  assert.equal(map.value.version, version + 1)
  assert.deepEqual(sample(field, x, z), [152, 108, 55, 55])
  assert.deepEqual(sample(field, x + 15, z), [0, 0, 0, 0])
  field.update(p, undefined, true)
  assert.equal(map.value.version, version + 1)
})

test('street pools stay on world texels and reuse one bounded upload across layout changes', () => {
  const field = lightField()
  const p = { x: -1000.2, z: 0.9, y: 2 }
  const heads = [{ x: -998.5, z: 0.5 }]
  const map = field.uniforms.streetMap
  field.update(p, heads, false)
  field.update({ ...p, y: 180 }, heads, true)
  assert.equal(map.value, null)
  field.update(p, heads, true)
  const { image, version } = map.value
  assert.equal(image.data.byteLength, 256 * 256 * 4)
  const centre = sample(field, -998.5, 0.5)
  const shoulder = sample(field, -992, 3)
  assert.ok(centre[0] > centre[1] && centre[1] > centre[2] && centre[2] > 0)
  assert.ok(centre[0] > shoulder[0] && shoulder[0] > 0)
  assert.equal(sample(field, -970, 3)[0], 0)
  field.update({ ...p, x: p.x + 31 }, heads, true)
  field.update(p, [], false)
  assert.equal(map.value.version, version)
  field.update({ ...p, x: p.x + 32.9 }, [...heads], true)
  assert.equal(map.value.version, version + 1)
  assert.equal(map.value.image, image)
  assert.deepEqual(sample(field, -992, 3), shoulder)
  field.update(p, [...heads, ...heads], true)
  assert.equal(sample(field, -998.5, 0.5)[0], 255)
  field.update(p, undefined, true)
  assert.equal(sample(field, -998.5, 0.5)[0], 0)
})

test('displays leaving the window remove their light even when the lamps stay put', () => {
  const field = lightField(),
    lamps = [],
    p = { x: -1300, z: -100, y: 1 }
  field.update(p, lamps, true, undefined, [[p.x, p.z, 0, 4, 'Shop', 'shop']])
  assert.ok(sample(field, p.x, p.z - 1)[0] > 0)
  field.update(p, lamps, true, undefined, [])
  assert.equal(sample(field, p.x, p.z - 1)[0], 0)
})

test('an ordinary shop lights the pavement outside, a lobby its door, and a mapped sign is not lit twice', () => {
  const p = { x: -1300, z: -100, y: 1 }
  // Along +x, so the street is on the -z side (facades.js).
  const wall = { x: p.x - 10, z: p.z, dx: 1, dz: 0, length: 20, style: 'shop' }
  const lit = (walls, signs) => {
    const field = lightField()
    field.update(p, [], true, undefined, signs, walls)
    return (x, z) => sample(field, p.x + x, p.z + z)[0]
  }
  const shop = lit([wall])
  assert.ok(shop(0, -1.5) > 60 && shop(-8, -1.5) > 40 && shop(8, -1.5) > 40)
  assert.ok(shop(0, -1.5) > shop(0, -5) && shop(0, -8) === 0)
  assert.ok(shop(0, -1.5) < 158, 'dimmer than a street lamp')
  const door = lit([{ ...wall, style: 'lobby' }])
  assert.ok(door(0, -1) > 60)
  assert.equal(door(8, -1.5), 0)
  const sign = [p.x, p.z, 0, 30, 'Shop', 'shop']
  assert.equal(lit([wall], [sign])(9, -1.5), lit([], [sign])(9, -1.5))
  // Walls arriving after the lamps still get their light, and leave with them.
  const field = lightField(),
    lamps = []
  field.update(p, lamps, true)
  const walls = [wall]
  field.update(p, lamps, true, undefined, undefined, walls)
  assert.ok(sample(field, p.x, p.z - 1.5)[0] > 0)
  const { version } = field.uniforms.streetMap.value
  field.update(p, lamps, true, undefined, undefined, walls)
  assert.equal(field.uniforms.streetMap.value.version, version)
  field.update(p, lamps, true)
  assert.equal(sample(field, p.x, p.z - 1.5)[0], 0)
})

test('mapped shopfronts, Union Square globes and elevated Central Park fixtures light their own ground', () => {
  const field = lightField()
  for (const { shops } of sources()) {
    if (!shops.length) continue
    const signs = shops.map((s) => s.sign)
    const [x, z, angle] = signs[0]
    field.update({ x, z, y: 1 }, undefined, true, undefined, signs)
    assert.ok(sample(field, x + Math.sin(angle), z - Math.cos(angle))[0] > 0)
  }
  const square = project(...union.lamps[0])
  field.update({ ...square, y: 1 }, undefined, true)
  assert.ok(sample(field, square.x, square.z)[0] > 0)
  const park = { ...project(...central.lamps[0]), y: 16 }
  field.update(park, undefined, true)
  assert.equal(sample(field, park.x, park.z)[3], 0)
  field.update(park, undefined, true, () => 15)
  const [r, , , grade] = sample(field, park.x, park.z)
  assert.ok(r > 0)
  assert.equal(grade, 75)
})

test('pools follow rotated lamp heads even when the pole leaves the frustum', () => {
  const tiles = [[-80, -80, 80, 80, 6.5, 0]]
  const p = { x: 0, y: 1, z: 0 }
  const street = streets(
    new Scene(),
    undefined,
    ({ position }) =>
      new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3))),
  )
  street.update(p, tiles)
  const lamps = street.lamps
  const poles = layout(tiles, p).items.filter(({ type }) => type === 'lamp')
  assert.ok(poles.length > 0)
  assert.equal(lamps.length, poles.length)
  for (const [i, { x, z, rotation }] of poles.entries()) {
    assert.ok(Math.abs(lamps[i].x - x + 1.8 * Math.sin(rotation)) < 1e-6)
    assert.ok(Math.abs(lamps[i].z - z + 1.8 * Math.cos(rotation)) < 1e-6)
  }
  street.update(p, tiles, { intersectsBox: () => false })
  assert.equal(street.lamps, lamps)
  street.update(p, [])
  assert.equal(street.lamps, undefined)
})

test('the red steps and cool northern stack cast different pools onto Duffy Square', () => {
  const field = lightField()
  field.update({ x: 1591, y: 1, z: -5004 }, [], true)
  const steps = sample(field, 1596, -5025),
    stack = sample(field, 1611, -5046)
  assert.ok(steps[0] > 4 * steps[2] && stack[2] > 2 * stack[0])
  assert.deepEqual(sample(field, 1511, -5015), [0, 0, 0, 0])
})

test('warm marquee pools turn into Shubert Alley without reaching the opposite wall', () => {
  const field = lightField()
  field.update({ x: 1420, y: 1, z: -4960 }, [], true)
  for (const [x, z] of [[1362, -4903], [1394, -4901], [1422, -4911], [1424, -4961], [1354, -5000], [1509, -5020]]) {
    const [r, g, b] = sample(field, x, z)
    assert.ok(r > 60 && r > g && g > b, `marquee at ${x}, ${z}`)
  }
  assert.deepEqual(sample(field, 1430, -4907), [0, 0, 0, 0])
})

test('the Booth spill reaches both end rows, and the north marquees stop at the street', () => {
  const field = lightField()
  for (const [x, z] of [
    [1420.31, -4963.09], [1431.27, -4956.9], [1328, -4638], [1521, -5180],
    [1540, -5186], [1543, -5259], [1589, -5250], [1598, -5249],
  ]) {
    field.update({ x, z, y: 1 }, [], true)
    const [r, g, b] = sample(field, x, z)
    assert.ok(r > 40 && r > g && g > b, `warm soffit at ${x}, ${z}: ${r}`)
  }
  field.update({ x: 1530, y: 1, z: -5184 }, [], true)
  assert.deepEqual(sample(field, 1530, -5184), [0, 0, 0, 0])
})

test('Duffy lamps pick out the seats without washing out the central aisle', () => {
  const field = lightField()
  field.update({ x: 1586, z: -5009, y: 1 }, [], true)
  for (const [x, z] of [[1578.93, -4993.31], [1588.44, -4989.85], [1585.28, -5010.79], [1594.79, -5007.34]]) {
    const [r, g, b] = sample(field, x, z)
    assert.ok(g > 100 && Math.max(r, g, b) < 255)
  }
  for (const [x, z] of [[1583.68, -4991.58], [1590.04, -5009.06]]) {
    assert.ok(sample(field, x, z)[1] < 50)
  }
})

test('the west entrance lights and both ends of the Neil Simon soffit cast warm light', () => {
  const field = lightField()
  for (const [x, z] of [[855, -4991], [1037, -5378], [1644, -5478], [1655, -5472]]) {
    field.update({ x, z, y: 1 }, [], true)
    const [r, g, b] = sample(field, x, z)
    assert.ok(r > 60 && r > g && g > b)
    assert.deepEqual(sample(field, x, z - 9), [0, 0, 0, 0])
  }
})

test('both west canopies light the sidewalk separately from the pink ticker', () => {
  const field = lightField()
  field.update({ x: 1557, y: 1, z: -4964 }, [], true)
  for (const [x, z] of [[1536.85, -4927.05], [1549.73, -4971.61]]) {
    const [r, g, b] = sample(field, x, z)
    assert.ok(g > 100 && Math.max(r, g, b) < 255)
  }
  assert.ok(sample(field, 1544, -4946)[1] < 55)
})
