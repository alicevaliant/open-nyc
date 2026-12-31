import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe, outwardPoints, packHouse } from '../../../support/house-mesh.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1000020.js'
import spec from '../../../surveys/1000020.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const [a, b] = spec.ring
const len = Math.hypot(b[0]-a[0], b[1]-a[1])
const u = (b[0]-a[0])/len, v = (b[1]-a[1])/len
const roof = position.slice(), wall = position.slice()
for (let i=0; i<position.length; i+=3) {
  const dx = position[i] - a[0]*TILE/4096, dz = position[i+2] - a[1]*TILE/4096
  const x = u*dx + v*dz, y = position[i+1] + .68, out = u*dz - v*dx
  roof.set([x,y,-out],i)
  wall.set([x,out,y],i)
}
const top = indexSurface(roof,index), front = indexSurface(wall,index)
const close = (actual,expected) => assert.ok(Math.abs(actual-expected) < .02, `${actual} vs ${expected}`)

test('17 State: thirty slit lights above the retained lower wall', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let j = 0; j < 30; j++) {
    const h = 153.88 - j * 3.64
    close(front(2.15,h,-8),.02)
    close(front(2.15,h+.88,-8),.095)
    close(front(2.15,h+1.5,-8),0)
  }
  close(front(2.15,4,-8),0)
  const lobby = []
  for (let i = 0; i < position.length; i += 3) {
    if (wall[i+2] < 0 && Math.abs(wall[i+1]) < .001) lobby.push(detail[i+2])
  }
  assert.ok(lobby.some(code => Math.abs(code - 2.48341) < .00001))
})

test('17 State: a narrow fourth light next to the curved glass on each return', () => {
  for (const edge of [0, 7]) {
    const pair = spec.ring.slice(edge, edge + 2)
    const [[x,z], [u,v]] = pair
    const width = Math.hypot(u - x, v - z) * TILE / 4096
    const probe = meshProbe(outwardPoints(position, pair), index, detail)
    // Measure both strips from the outside edge toward the curved wall.
    function at(fraction, y = 153.88) {
      const x = (edge === 0 ? fraction : 1 - fraction) * width
      return probe([x, y, 1], [0, 0, -1])
    }
    for (const p of [0.09, 0.94]) close(at(p).z, 0.14)
    for (const p of [0.22, 0.47, 0.68, 0.86]) {
      assert.equal(at(p).kind, 9.375)
      close(at(p).z, 0.02)
    }
    for (const p of [0.35, 0.575, 0.8]) {
      close(at(p).z, 0.09)
      close(at(p, 152.1).z, -0.03)
      close(at(p + 0.03, 152.1).z, 0)
    }
  }
})

test('17 State: pale rim, lower deck and seat only below the map crown', () => {
  close(top(3,.62),160.09)
  close(top(3,2.3),156.29)
  close(top(15,19),157.68)
  close(top(7,16),157.68)
  close(top(35,3,-2),-2)
})

test('17 State: the mapped raised façade is left alone between the pale strips', () => {
  function panes(y) {
    let crossings = 0
    for (let i = 0; i < index.length; i += 3) {
      if (detail[3 * index[i] + 2] !== 9.375) continue
      const heights = Array.from(index.subarray(i, i+3), k => wall[k * 3 + 2])
      if (Math.min(...heights) < y && y < Math.max(...heights)) crossings++
    }
    return crossings / 2
  }
  assert.equal(panes(87.25), 0)
  assert.equal(panes(88.36), 2)
  assert.equal(panes(25), 0)
  assert.equal(panes(155), 6)
})
