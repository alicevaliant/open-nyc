import assert from 'node:assert/strict'
import test from 'node:test'
import { flyby, routeCamera, tours } from '../src/flyby.js'
import { terrainEye } from '../src/terrain.js'
import { places, featured, constrain } from '../src/geo.js'

for (const { tour: side, view } of tours.filter((t) => ['west', 'east'].includes(t.tour))) {
  test(`${side} pass stays on the park side and looks out across its own avenue`, () => {
    const west = side === 'west'
    assert.deepEqual(routeCamera(side, -0.5), view)
    assert.deepEqual(routeCamera(side, 1), routeCamera(side, 2))
    let prev = terrainEye(view),
      last = view
    for (let i = 1; i <= 1100; i++) {
      const p = routeCamera(side, i / 1100)
      const { u, v } = terrainEye(p)
      assert.ok(Math.abs(v - prev.v - ((west ? 1 : -1) * 4060) / 1100) < 0.01)
      assert.ok(west ? u > 32 && u < 125 : u > 740 && u < 830)
      const ahead = terrainEye({ ...p, x: p.x + Math.sin(p.yaw), z: p.z - Math.cos(p.yaw) })
      assert.ok(west ? ahead.u < u : ahead.u > u)
      assert.ok(west ? ahead.v > v : ahead.v < v)
      assert.ok(
        Math.abs(p.y - last.y) < 1.2 &&
          Math.abs(p.yaw - last.yaw) < 0.021 &&
          Math.abs(p.pitch - last.pitch) < 0.012,
      )
      assert.equal(constrain({ ...p }).y, p.y)
      assert.ok(p.y > 40 && p.y < 125)
      prev = { u, v }
      last = p
    }
  })
}
test('Explore has distinct walkable picks in every borough', () => {
  assert.equal(new Set(featured).size, featured.length)
  assert.deepEqual(new Set(featured.map((p) => p.borough)), new Set(places.map((p) => p.borough)))
  // Some stops, e.g. Fifth & 34th, choose a nearby sidewalk at runtime.
  for (const p of featured) assert.ok(p.walk && Number.isFinite(p.x) && Number.isFinite(p.z))
})

test('reduced motion starts paused, scrubbing stops motion and free flight retains the exact pose', (t) => {
  const nodes = new Map()
  const panel = {
    querySelector(key) {
      if (!nodes.has(key))
        nodes.set(key, {
          replaceChildren(...options) {
            this.options = options
          },
        })
      return nodes.get(key)
    },
  }
  const pose = {},
    chapter = panel.querySelector('select'),
    range = panel.querySelector('input')
  globalThis.document = { body: { classList: { add() {}, remove() {} } } }
  globalThis.Option = class {
    constructor(label, value) {
      Object.assign(this, { label, value })
    }
  }
  t.after(() => {
    delete globalThis.document
    delete globalThis.Option
  })
  let next
  const player = flyby(
    panel,
    pose,
    () => {},
    { matches: true },
    (t) => (next = t.tour),
  )
  for (const { tour, view } of tours) {
    player.start(tour)
    panel.querySelector('[data-flip]').onclick()
    assert.equal(next, { east: 'west', west: 'east', river: 'harbor', harbor: 'river' }[tour])
    player.tick(5)
    assert.equal(player.playing, false)
    assert.deepEqual(pose, view)
    for (const [i, option] of chapter.options.entries()) {
      chapter.value = option.value
      chapter.onchange()
      assert.equal(chapter.selectedIndex, i, option.label)
      assert.deepEqual(pose, routeCamera(tour, Number(option.value) / range.max))
    }
    player.toggle()
    player.tick(range.max)
    assert.equal(player.playing, false)
    assert.equal(panel.querySelector('[data-toggle]').textContent, 'Replay')
    player.toggle()
    assert.deepEqual(pose, view)
    range.value = '55'
    range.oninput()
    player.tick(1)
    assert.equal(player.playing, false)
    player.stop()
    player.tick(1)
    assert.equal(player.active, false)
    assert.deepEqual(pose, routeCamera(tour, 0.5))
  }
})
