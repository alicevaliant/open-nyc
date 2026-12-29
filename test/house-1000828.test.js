import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000828.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url))))
const match = studiesFor('4823,6160')
const parts = [...features(tile.building)].filter(f => f.id === 3745414250)
  .flatMap(f => f.loadGeometry().map(r => [f, [r]]))
const fits = parts.filter(([f,r]) => match(f,r,1000828))

test('only the Wall/Hanover polygon, not the Beaver wing of the same feature', () => {
  assert.equal(parts.length, 2)
  assert.equal(fits.length, 1)
  assert.equal(match(...fits[0], 1000829), undefined)
})

const m = new Batch()
match(...fits[0], 1000828)(m)
const { position, index, detail } = m.pack()
function surface(side) {
  const [a,b] = spec.ring.slice(side,side+2)
  const d = Math.hypot(b[0]-a[0],b[1]-a[1]), u = (b[0]-a[0])/d, v = (b[1]-a[1])/d
  const pts = []
  for (let i=0; i<position.length; i+=3) {
    const x=position[i]-a[0]*TILE/4096, z=position[i+2]-a[1]*TILE/4096
    pts.push(new Vector3(x*u+z*v,position[i+1]+.68,z*u-x*v))
  }
  return (x,y) => {
    const ray = new Ray(new Vector3(x,y,1),new Vector3(0,0,-1))
    const hit = new Vector3()
    let front = -Infinity, kind
    for (let i=0; i<index.length; i+=3) {
      if (!ray.intersectTriangle(pts[index[i]],pts[index[i+1]],pts[index[i+2]],false,hit)) continue
      if (hit.z>front) {
        front = hit.z
        kind = detail[index[i]*3+2]
      }
    }
    return {front,kind}
  }
}

test('partial shell ends at first setback; medallions and chamfer retain depth', () => {
  assert.ok(index.length/3 < 12000)
  assert.ok(Math.abs(Math.max(...position.filter((_,i) => i%3 === 1))-55.82)<.001)
  const wall = surface(0), corner = surface(1)
  for (const x of [7.19,12.49,17.79,23.09,28.39]) assert.ok(wall(x,15.04).front>.27)
  for (const x of [4.8,6.61,8.5,25.8,27.71,29.6]) assert.ok(Math.abs(wall(x,3).front)<.001)
  assert.ok(corner(1.72,4.8).front>.3)
  for (let i=0;i<11;i++) assert.equal(corner(1.72,18+i*3.54).kind,9.375)
  assert.equal(corner(1.72,20).kind,0)
})
