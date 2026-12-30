import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1003778.json' with { type: 'json' }

test('12 Eldridge: gabled nave, twelve-light rose and five arch centre', () => {
  const choose = studiesFor('4824,6159')
  const points = [[1965,-164],[1916,-183],[1929,-217],[1978,-197],[1965,-164]]
    .map(([x,z]) => ({x, y:z + 4096}))
  const feature = {id:33485360, extent:4096, properties:{render_height:22}}
  const batch = new Batch()
  choose(feature, [points], 1003778)(batch)
  points[2].x++
  assert.equal(choose(feature, [points], 1003778), undefined)
  const { position, detail, index } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  const unit = TILE / 4096, [a,b] = spec.ring
  const span = Math.hypot(b[0]-a[0], b[1]-a[1])
  const u = (b[0]-a[0])/span, v = (b[1]-a[1])/span, mid = span*unit/2
  for (let i=0; i<position.length; i+=3) {
    const x = position[i]-a[0]*unit, z = position[i+2]-a[1]*unit
    position.set([x*u+z*v,position[i+1]+.68,z*u-x*v], i)
  }
  const at = indexSurface(position,index)
  assert.ok(Math.abs(at(mid,-10)-21.06)<.01)
  assert.ok(Math.abs(at(2,-10)-14)<.4)
  assert.ok(Math.abs(at(mid,-.3)-23.9)<.01)
  assert.equal(at(mid,13,-2),-2)
  function vertex(x,y,z) {
    for (let i=0; i<position.length; i+=3) {
      if (Math.hypot(position[i]-x,position[i+1]-y,position[i+2]-z)<.001) return true
    }
    return false
  }
  for (let i=0; i<12; i++) {
    const t = i*Math.PI/6
    assert.ok(vertex(mid+1.72*Math.cos(t),12.87+1.72*Math.sin(t),.085))
  }
  for (let i=-2; i<=2; i++) assert.ok(vertex(mid+i,9.58,.05))
})
