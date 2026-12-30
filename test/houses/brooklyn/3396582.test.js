import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/3396582.json' with { type: 'json' }

test('Regina Pacis: left campanile, raised gable, rose, nave ridge and broad flight', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index } = batch.pack()
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length <= 36000 && index.every(i => i * 3 < position.length))
  const [a, b] = spec.ring, unit = TILE / 4096
  const span = Math.hypot(b[0]-a[0], b[1]-a[1])
  const u = (b[0]-a[0])/span, v = (b[1]-a[1])/span
  const points = []
  for (let i=0; i<position.length; i+=3) {
    const x = position[i]-unit*a[0], z = position[i+2]-unit*a[1]
    points.push([x*u+z*v,position[i+1]+0.68,z*u-x*v])
  }
  for (const [a,b,c] of [[3.82,43.1,-2.45],[18.84,25.5,0.15],[18.7,21.38,-49],
    [12.56,2.14/13,6.12],[24.74,2.14/13,6.12]]) {
    assert.ok(points.some(([x,y,z]) => Math.hypot(x-a,y-b,z-c)<0.002))
  }
  const rim = points.filter(([x,y,z]) => Math.abs(Math.hypot(x-18.85,y-13.81)-1.7)<0.002 && z>0.27)
  assert.ok(rim.length >= 48)
  assert.ok(points.every(([x,y,z]) => y<=26 || (x<8 && z>-6)))
})
