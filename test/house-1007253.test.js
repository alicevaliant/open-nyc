import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3, Ray } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, features, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1007253.json' with { type: 'json' }

test('491 Broadway: paired sashes and single arched head below the projecting cap, stepped rear plan', () => {
  const url = new URL('../public/harbor/14-4824-6159.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const f = [...features(tile.building)].find(g => g.id === spec.feature)
  const match = studiesFor('4824,6159')
  const rings = f.loadGeometry().filter(r => match(f,[r],1007253))
  assert.equal(rings.length, 1)
  assert.equal(match(f,rings,1007252), undefined)
  const m = new Batch()
  match(f,rings,1007253)(m)
  const {position,index,detail} = m.pack()
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  const points = [], turn = Math.atan2(-18,12)
  for (let i=0; i<position.length; i+=3) {
    const p = new Vector3(position[i]-752*TILE/4096,position[i+1]+.68,position[i+2]+1970*TILE/4096)
    points.push(p.applyAxisAngle(new Vector3(0,1,0),turn))
  }
  function cast(x,y,z,down=false) {
    const ray = new Ray(new Vector3(x,y,z),down ? new Vector3(0,-1,0) : new Vector3(0,0,-1))
    const p = new Vector3()
    let hit
    for (let i=0; i<index.length; i+=3) {
      if (!ray.intersectTriangle(points[index[i]],points[index[i+1]],points[index[i+2]],false,p)) continue
      const at = down ? p.y : p.z
      if (!hit || at > hit.at) hit = {at,kind:detail[3*index[i]+2]}
    }
    return hit
  }
  const top = (x,d) => cast(x,60,-d,true)
  const front = (x,y) => cast(x,y,2)
  const near = (hit,d) => assert.ok(Math.abs(hit.at-d)<.002, `${hit.at} vs ${d}`)
  near(front(5,2),0)
  for (const x of [1.9,4.25,5.55,8.14]) {
    const light = front(x,17.2)
    near(light,-.28)
    assert.equal(light.kind,9.375)
  }
  near(front(4.87,17.2),-.23)
  near(front(4.55,41.56),-.28)
  near(front(6.13,41.56),0)
  near(front(4.87,42.94),.67)
  near(front(4.87,49.7),.67)
  near(top(4,8),50.38)
  near(top(1,8),52.68)
  near(top(8,24),54.14)
  assert.equal(top(2,25),undefined)
  near(top(2,32),52.79)
})
