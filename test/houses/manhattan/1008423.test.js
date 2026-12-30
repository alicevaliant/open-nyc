import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import site from '../../../surveys/1008423.json' with { type: 'json' }

test('1 Bond Street: twelve upper bays, separate slate ends, central storefront clear', () => {
  const match = studiesFor('4824,6159')
  const ring = [[1707,1014],[1664,986],[1705,923],[1747,951],[1707,1014]].map(([x,y]) => ({x,y}))
  const feature = {id: 2418449280, extent: 4096, properties: {render_height: 29}}
  const mesh = new Batch()
  match(feature,[ring],site.bin)(mesh)
  ring[2].x++
  assert.equal(match(feature,[ring],site.bin), undefined)
  const {position, index, detail} = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 3 * 12000)
  const local = position.slice(), lights = new Set()
  for (let i=0; i<position.length; i+=3) {
    const dx = position[i] - 1747*TILE/4096, dz = position[i+2] + 3145*TILE/4096
    const x = (-3*dx-2*dz)/Math.sqrt(13), z = (2*dx-3*dz)/Math.sqrt(13), h = position[i+1]+0.68
    local.set([x,h,z],i)
    if (z>0 && h<4) assert.ok(x<8.35 || x>14.3)
    if (z>0 && Math.abs(h-10.41)<0.001 && detail[i+2]>9.125) lights.add(x.toFixed(2))
  }
  assert.equal(lights.size,24)
  const at = indexSurface(local,index)
  for (const [x,d,height] of [[3,4,29.84],[12,5,27.86],[20,4,29.84],[7.44,11.24,39.19]]) {
    assert.ok(Math.abs(at(x,-d)-height)<0.005)
  }
})
