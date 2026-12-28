import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  PerspectiveCamera,
} from 'three'
import { places, project, unlisted } from '../src/geo.js'
import { pickBuilding } from '../src/pick.js'
import { villageScenes } from '../src/village.js'

const network = JSON.parse(gunzipSync(readFileSync('public/subway/network.gz')))
test('the paired Christopher stairs and shared 14th St stair replace only visible stock entries', () => {
  const { districts, modeledStair } = villageScenes()
  const covered = () =>
    network.entrances
      .filter(([, lon, lat]) => modeledStair(project(lon, lat)))
      .map(([id]) => id)
      .sort()
  assert.deepEqual(covered(), [])
  districts[0].group = { visible: true }
  assert.deepEqual(covered(), ['L01'])
  districts[1].group = { visible: true }
  assert.deepEqual(covered(), ['133', '133', 'L01'])
  assert.deepEqual(
    districts.map((d) => d.stationId),
    ['A31', '133'],
  )
  for (const d of districts) d.group.visible = false
  assert.deepEqual(covered(), [])
})

test('the rebuilt corner reports the new filing only on its illustrated mesh', () => {
  const { districts, filing } = villageScenes()
  const { position, index, buildings } = districts[0].models.eighthCorner()
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setIndex(new BufferAttribute(index, 1))
  g.userData = { buildings, record: filing }
  const object = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }))
  const camera = new PerspectiveCamera(60, 1, 0.14, 500)
  camera.position.set(121.414, 1, -2855.732)
  camera.lookAt(130, 8, -2839)
  camera.updateMatrixWorld()
  const hit = () => pickBuilding(camera, { x: 0, y: 0 }, [object])
  assert.equal(hit().bin, 1080217)
  assert.equal(hit().record.floors, 10)
  assert.equal(hit().record.address, '256 West 14th Street')
  object.visible = false
  assert.equal(hit(), null)
})

test('Village views are independent and the two bars are not promoted landmarks', () => {
  for (const id of ['cubbyhole', 'stonewall', 'christopher-park', 'ace-14', 'sheridan']) {
    assert.equal(
      places.some((p) => p.walk === id),
      false,
    )
    assert.equal(unlisted.filter((p) => p.walk === id && p.streetView?.entry).length, 1)
  }
})
