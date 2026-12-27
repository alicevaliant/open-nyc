import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, Group, Mesh, Scene, Vector3 } from 'three'
import { bladeText, streetBlades } from '../src/blades.js'
import { layout } from '../src/road-layout.js'
import { streets } from '../src/streets.js'
import { buildTile, decode } from '../src/tiles.js'
import { signalName, streetNames } from '../src/wayfinding.js'

const data = gunzipSync(readFileSync('public/harbor/14-4824-6157.gz'))
const roads = buildTile(data, 4824, 6157)[0].roads
const names = streetNames(decode(data), 4824, 6157)
const fifth = { x: 1633.4, z: -3840.7, y: 15 }

test('each arm of Fifth & 34th uses its own centerline, including the east/west split', () => {
  const poles = layout([roads], fifth).items.filter(
    (o) => o.dist < 14 && (o.type === 'red' || o.type === 'green'),
  )
  assert.equal(poles.length, 4)
  for (const pole of poles) {
    const expected = pole.type === 'green' ? '5 Av' : pole.x < fifth.x ? 'W 34 St' : 'E 34 St'
    assert.equal(bladeText(signalName([names], pole)), expected)
  }
  assert.equal(bladeText('West Street'), 'West St')
  assert.equal(bladeText('East 121st Street'), 'E 121 St')
  assert.equal(bladeText('Avenue of the Americas'), 'Avenue of the Americas')
})

function road(name, ax = 30, az = -7, bx = -30, bz = -7, kind = 0) {
  return { names: [name], segments: new Float32Array([ax, az, bx, bz, 0, kind]) }
}

test('only aligned streets beneath the arm qualify, with no guesses between parallel names', () => {
  const p = { x: 0, z: 0, rotation: 0 }
  const misses = [
    null,
    road('Wrong side', -20, 7, 20, 7),
    road('Out of reach', -20, -11, 20, -11),
    road('Previous block', -25, -6, -4, -6),
    road('Crossing', 5, 20, 5, -20),
    road('Oblique', -10, -10, 10, -4),
    road('Service', -10, -6, 10, -6, 1),
    road('Path', -10, -6, 10, -6, 2),
  ]
  assert.equal(signalName(misses, p), '')
  const a = road('A'),
    b = road('B', -20, -6, 20, -6)
  assert.equal(signalName([...misses, a, road('A')], p), 'A')
  assert.equal(signalName([a, b], p), '')
  assert.equal(signalName([b, a], p), '')
})

function capture(t) {
  const labels = []
  const ctx = {
    fillRect() {},
    strokeRect() {},
    measureText: (text) => ({ width: text.length * 34 }),
    fillText: (text) => labels.push(text),
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => delete globalThis.document)
  return labels
}

test('both sides read left to right and use a single bounded texture, nearest names first', (t) => {
  const labels = capture(t)
  const root = new Group()
  const poles = Array.from({ length: 40 }, (_, i) => ({ x: i * 100, y: 0, z: 0, rotation: 0 }))
  const tiles = poles.map(({ x }, i) => road(`${i} Street`, x - 30, -7, x + 30, -7))
  streetBlades(root)(poles, tiles)
  assert.equal(root.children.length, 1)
  const [{ geometry, material }] = root.children
  const { width, height } = material.uniforms.atlas.value.image
  assert.ok(width <= 2048 && height <= 768)
  assert.equal(labels.length, 32)
  assert.equal(labels.at(-1), '31 St')
  assert.equal(geometry.index.count, 32 * 36)
  const { position, uv } = geometry.attributes
  assert.ok(uv.array.every((n) => n > 0 && n < 1))
  const sides = []
  for (let i = 0; i < 24; i += 4) {
    if (uv.getX(i) === uv.getX(i + 1)) continue // unlettered edge
    const at = (j) => new Vector3().fromBufferAttribute(position, i + j)
    const normal = at(1)
      .sub(at(0))
      .cross(at(2).sub(at(0)))
    assert.ok(normal.z * at(0).z > 0) // outward winding
    assert.ok(uv.getX(i) < uv.getX(i + 1) && uv.getY(i) < uv.getY(i + 2))
    sides.push(Math.sign(normal.z))
  }
  assert.deepEqual(sides.sort(), [-1, 1])
})

test('stable tile members reuse the draw; style changes, missing names and altitude retire it', (t) => {
  const labels = capture(t)
  const scene = new Scene()
  const night = { value: 0 }
  const street = streets(scene, { uniforms: { night } }, ({ position }) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(position, 3))
    return new Mesh(geometry)
  })
  const blades = () => scene.children[0].children.find((o) => o.geometry.hasAttribute('uv'))
  const update = (tiles, illustrated) => street.update(fifth, [roads], null, null, tiles, illustrated)
  update([names])
  const { paving } = street
  const first = blades()
  assert.equal(first.material.uniforms.night, night)
  update([names])
  assert.equal(blades(), first)
  assert.deepEqual(labels.sort(), ['5 Av', 'E 34 St', 'W 34 St'])
  let disposed = 0
  first.material.uniforms.atlas.value.addEventListener('dispose', () => disposed++)
  first.geometry.addEventListener('dispose', () => disposed++)
  update([names], false)
  assert.equal(disposed, 2)
  assert.equal(blades(), undefined)
  assert.equal(street.paving, paving)
  update([names], true)
  assert.ok(blades())
  update([])
  assert.equal(blades(), undefined)
  update([names])
  const beforeMove = blades()
  beforeMove.geometry.addEventListener('dispose', () => disposed++)
  street.update({ ...fifth, x: fifth.x + 40 }, [roads], null, null, [names])
  assert.equal(disposed, 3)
  assert.ok(blades() && blades() !== beforeMove)
  street.update({ ...fifth, y: 200 }, [])
  assert.equal(blades(), undefined)
})
