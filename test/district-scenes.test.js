import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Scene, ShaderMaterial } from 'three'
import { stairMouth } from '../src/ace14.js'
import { districtScenes } from '../src/district-scenes.js'

function setup() {
  const scene = new Scene()
  const uniforms = { night: { value: 0 }, dusk: { value: 0 }, cutaway: { value: 0 } }
  const material = new ShaderMaterial({ uniforms })
  const mesh = () => new Mesh(undefined, material)
  const districts = districtScenes(scene, material, mesh, {
    map: { nearbyBuildings: () => [] },
    lights: { addGarden() {} },
  })
  function casters() {
    const objects = []
    districts.addCasters(objects)
    return objects
  }
  return { scene, districts, casters, uniforms }
}

test('a destination preloads the Village but only its visible illustration can be picked', () => {
  const { scene, districts, casters } = setup()
  const here = { ...stairMouth, y: 2 }
  const ray = { intersectObject: () => [{ point: here }] }
  districts.update({ ...here, y: 300 }, here, true)
  const [group] = scene.children
  assert.equal(group.visible, false)
  assert.equal(districts.pickStation(ray), undefined)
  assert.equal(casters().length, 0)

  districts.update(here, null, true)
  assert.equal(group.visible, true)
  assert.equal(districts.pickStation(ray), 'A31')
  assert.equal(districts.modeledStair(here), true)
  const [corner] = districts.nearbyBuildings()
  assert.equal(corner.geometry.userData.record.bin, 1080217)
  assert.ok(casters().includes(corner))
  assert.ok(districts.walkGrade(here.x, here.z, -1.02, undefined, true) > -1.02)

  districts.update(here, null, false)
  assert.equal(group.visible, false)
  assert.equal(districts.pickStation(ray), undefined)
  assert.ok(!districts.modeledStair(here))
  assert.deepEqual(districts.nearbyBuildings(), [])
  assert.equal(districts.walkGrade(here.x, here.z, -1.02, undefined, false), -1.02)
})

test('replacement gardens remain in flight views even with illustrations off', () => {
  const { districts, casters } = setup()
  const westOfSylvan = { x: 5444 - 900, z: -13453 }
  districts.update({ ...westOfSylvan, y: 500 }, null, false)
  assert.equal(casters().length, 0)
  districts.update({ ...westOfSylvan, y: 1000 }, null, false)
  assert.ok(casters().length > 0)
})

test('Times Square reuses its mesh when switching the night overlay on and off', () => {
  const { districts, casters, uniforms } = setup()
  const here = { x: 1580, z: -4980, y: 2 }
  districts.update(here, null, true)
  const times = casters().find((mesh) => Number.isFinite(mesh.geometry.drawRange.count))
  const dayCount = times.geometry.drawRange.count
  uniforms.night.value = 1
  districts.update(here, null, true)
  assert.equal(times.geometry.drawRange.count, Infinity)
  uniforms.night.value = 0
  districts.update(here, null, true)
  assert.equal(times.geometry.drawRange.count, dayCount)
})
