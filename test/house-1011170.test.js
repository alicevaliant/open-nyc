import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1011170.json' with { type: 'json' }

function select(x,y,id) {
  const url = new URL(`../public/harbor/14-${x}-${y}.gz`,import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(url)))
  const f = [...features(building)].find(row => row.id===id)
  const study = studiesFor(`${x},${y}`)
  return f.loadGeometry().map(ring => study(f,[ring],spec.bin)).filter(Boolean)
}
const matches = select(4824,6158,spec.feature)
assert.equal(matches.length,1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()
assert.ok(index.length/3 < 12000)
const [a,b] = spec.ring, unit=TILE/4096
const u = new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize()
const points=[]
for(let i=0;i<position.length;i+=3) {
  const x=position[i]-a[0]*unit,z=position[i+2]-a[1]*unit
  points.push(new Vector3(x*u.x+z*u.z,position[i+1]+0.68,x*u.z-z*u.x))
}
function hit(start,direction) {
  const ray=new Ray(new Vector3(...start),new Vector3(...direction))
  const p=new Vector3()
  let nearest=Infinity,result
  for(let i=0;i<index.length;i+=3) {
    const [a,b,c]=index.subarray(i,i+3)
    if(!ray.intersectTriangle(points[a],points[b],points[c],false,p))continue
    const d=ray.origin.distanceTo(p)
    if(d<nearest) {
      nearest=d
      result={depth:p.z,height:p.y,kind:detail[3*a+2]}
    }
  }
  return result
}
const front=(x,y)=>hit([x,y,-1],[0,0,1])
const roof=(x,d)=>hit([x,30,d],[0,-1,0]).height
const near=(a,b)=>assert.ok(Math.abs(a-b)<0.003,`${a} vs ${b}`)

test('81 Christopher Street: three arched reveals under the two-slope roof',()=>{
  for (const x of [3.72,8.57,13.4]) {
    near(front(x,4.64).depth,0.49)
    near(front(x,8.85).depth,0.19)
    assert.equal(front(x,8.85).kind,9.375)
  }
  near(roof(7.847,12),13.68)
  near(roof(1.847,12),10.962)
  near(roof(8.1,2.55),24.12)
})
test('only the western buffer copy contributes an empty replacement',()=>{
  const clipped=select(4823,6158,2496653440)
  assert.equal(clipped.length,1)
  const batch=new Batch()
  clipped[0](batch)
  assert.equal(batch.indices.length,0)
})
