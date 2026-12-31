import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { Batch } from '../src/batch.js'
import { project } from '../src/geo.js'
import { lightField } from '../src/light-field.js'
import { paint } from '../src/paint.js'
import { parkFixtures } from '../src/park-fixtures.js'
import central from '../src/park-fixtures.json' with { type: 'json' }
import { reflections } from '../src/reflections.js'
import union from '../src/union-fixtures.json' with { type: 'json' }

test('still lights sit on the modeled park lenses without populating a live spill map', () => {
  const field = lightField()
  const check = (lamp, grade, ground) => {
    const mesh = new Batch()
    parkFixtures(mesh, grade, { lamps: [lamp], benches: [] })
    const lens = []
    for (let i = 0; i < mesh.pos.length; i += 3) {
      if (mesh.detail[i + 2] === 9) lens.push(mesh.pos.slice(i, i + 3))
    }
    const mid = (k) => lens.reduce((s, p) => s + p[k], 0) / lens.length
    const p = { x: mid(0), z: mid(2) }
    const heads = field.heads(p, 0.1, ground)
    assert.equal(heads.length, 1)
    assert.ok(Math.abs(heads[0].y - mid(1)) < 0.03)
    if (ground) assert.equal(field.heads(p, 0.1).length, 0, 'terrain not loaded')
  }
  for (const [lon, lat, y] of union.lamps) check([lon, lat, 0, false], () => y)
  for (const mast of [true, false]) {
    const lamp = central.lamps.find((l) => l[3] === mast)
    const pole = project(...lamp)
    const grade = (x, z) => 15 + 0.2 * Math.hypot(x - pole.x, z - pole.z)
    check(lamp, grade, grade)
  }
  field.addGarden({ position: [1, 5, 1, 1, 5.2, 1], detail: [0, 1, 9, 0, 1, 9] })
  assert.equal(field.heads({ x: 1, z: 1 }, 1).length, 1)
  assert.equal(field.uniforms.streetMap.value, null)
})

test('stills can shrink the mirror target without changing full-frame sampling coordinates', () => {
  const { uniforms, material, sky } = paint({ uniforms: {} })
  const sizes = []
  const mirror = reflections({
    setRenderTarget(t) {
      if (t) sizes.push([t.width, t.height])
    },
    render() {},
  })
  assert.equal(uniforms.mirrorFrom.value.length(), 0)
  assert.ok(material.fragmentShader.includes('(gl_FragCoord.xy+mirrorFrom)*mirrorSize'))
  for (const scale of [0.25, undefined]) {
    mirror.aim(new PerspectiveCamera())
    mirror.draw(uniforms, [], { width: 1600, height: 900 }, scale)
    assert.deepEqual(uniforms.mirrorSize.value.toArray(), [1 / 1600, 1 / 900])
  }
  assert.deepEqual(sizes, [[400, 225], [800, 450]])
  mirror.dispose(uniforms)
  sky.geometry.dispose()
  sky.material.dispose()
  material.dispose()
})
