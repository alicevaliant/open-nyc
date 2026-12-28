import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, Matrix4, Vector3, FrontSide } from 'three'
import { railGraph } from '../src/rail.js'
import { platformView } from '../src/platform.js'
import { platformTrain, platformTrains, stationSection } from '../src/platform-section.js'

const graph = railGraph(
  JSON.parse(gunzipSync(readFileSync(new URL('../public/subway/network.gz', import.meta.url)))),
)
const stop = (id) => graph.stops.get(id)

function view(t) {
  const text = []
  const ctx = {
    fillText: (string) => text.push(string),
    fillRect() {},
    beginPath() {},
    arc() {},
    fill() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => delete globalThis.document)
  const scene = new Group()
  const platform = platformView(scene, graph, { night: { value: 0 }, dusk: { value: 0 } })
  const meshes = []
  scene.traverse((o) => {
    if (o.isMesh) meshes.push(o)
  })
  const signs = meshes.find((m) => m.isInstancedMesh && m.material.map)
  return { platform, meshes, signs, text }
}

test('every station fits the same bounded layer and shows its board from both approaches', (t) => {
  const { platform, meshes, signs, text } = view(t)
  const matrix = new Matrix4()
  assert.equal(signs.material.side, FrontSide)
  for (const station of graph.stops.values()) {
    if (!station.path) continue
    text.length = 0
    platform.enter(station)
    const camera = platform.draw(390 / 844, [])
    camera.updateMatrixWorld()
    assert.ok(!camera.layers.isEnabled(0))
    assert.ok(text.includes(station.name))
    assert.ok(meshes.every((m) => m.layers.test(camera.layers) && !m.layers.isEnabled(0)))
    assert.equal(signs.count, 8 * station.islands)
    let visible = false
    for (let i = 0; i < signs.count; i += 2) {
      signs.getMatrixAt(i, matrix)
      const normal = new Vector3(0, 0, 1).transformDirection(matrix)
      signs.getMatrixAt(i + 1, matrix)
      assert.ok(normal.dot(new Vector3(0, 0, 1).transformDirection(matrix)) < -0.99)
      const center = new Vector3().setFromMatrixPosition(matrix)
      if (center.z < 7 || center.z > 9) continue
      const corners = signs.geometry.attributes.position
      if (
        Array.from({ length: 4 }, (_, j) => {
          const p = new Vector3().fromBufferAttribute(corners, j).applyMatrix4(matrix).project(camera)
          return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1
        }).every(Boolean)
      )
        visible = true
    }
    assert.ok(visible, station.id)
  }
})

test('platform zoom stays put, clamps at 4x and resets on demand or station change', (t) => {
  const { platform } = view(t)
  platform.enter(stop('M11'))
  const camera = platform.draw(1, [])
  const origin = camera.position.clone()
  platform.zoom(0.01)
  assert.equal(platform.draw(1, []).zoom, 4)
  assert.ok(camera.position.equals(origin))
  platform.move(5, 0, Math.PI, 0.2)
  platform.reset()
  assert.equal(platform.draw(1, []).zoom, 1)
  assert.ok(camera.position.equals(origin))
  platform.zoom(0.5)
  platform.enter(stop('635'))
  assert.equal(platform.draw(1, []).zoom, 1)
})

test('crossings and coincident platforms do not import unrelated trains', () => {
  const e = { stop: 'A32', route: 'E', direction: 'S' }
  assert.equal(platformTrain(stop('D20'), graph, e), undefined)
  const segment = [...graph.paths.keys()].find(([, from, to]) => from === 'J24' && to === 'J27')
  assert.ok(segment)
  assert.equal(platformTrain(stop('L22'), graph, { route: 'J', segment, fraction: 0.75 }), undefined)
  const q = { stop: 'R20', route: 'Q', direction: 'N' }
  const pair = platformTrains(stop('R20'), graph, [q, { ...q, direction: 'S' }, q])
  assert.deepEqual(pair.map((p) => p.x).sort(), [-1.85, 1.85])
})

test('moving consists stay on the illustrated lanes and clear the full width of the island', () => {
  for (const [segment, path] of graph.paths) {
    const [route, , , , , direction] = segment
    for (const [station, fraction] of [
      [path.from, 1 / 30],
      [path.to, 29 / 30],
    ]) {
      const pose = platformTrain(station, graph, { route, direction, segment, fraction })
      if (path.length / 30 > 164) continue
      assert.ok(Math.abs(Math.abs(pose.z) - path.length / 30) < 0.001)
      const island = station.islands === 2 ? 6.3 : 0
      assert.ok(Math.abs(Math.abs(pose.x) - island) > 2.8 + 1.52)
    }
  }
})

test('stair tops rise 18 cm per tread, without a post or ceiling in the stairwell', () => {
  for (const id of ['635', 'L08']) {
    const station = stop(id)
    const parts = []
    stationSection(
      {
        frame:
          ({ x }) =>
          (u, z, y, w, d, h) =>
            parts.push({ x: x + u, y, z, w, d, h }),
        reset() {},
        commit() {},
      },
      station,
      () => {},
    )
    for (const x of station.islands === 2 ? [-6.3, 6.3] : [0]) {
      for (const side of [-1, 1]) {
        const steps = parts.filter((p) => p.x === x && p.w === 2.55 && Math.sign(p.z) === side)
        assert.ok(steps.length >= 20)
        steps.forEach((p, i) => {
          const top = p.y + p.h / 2
          assert.ok(Math.abs(top - 1.5 - (i + 1) * 0.18) < 0.001)
          assert.ok(
            !parts.some(
              (q) =>
                Math.abs(q.x - x) < q.w / 2 &&
                Math.abs(q.z - p.z) < q.d / 2 &&
                q.y - q.h / 2 < top + 2 &&
                q.y + q.h / 2 > top + 0.01,
            ),
          )
        })
      }
    }
  }
})
