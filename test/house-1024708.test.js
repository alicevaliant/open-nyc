import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024708.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const { building } = decode(gunzipSync(readFileSync(file)))
const feature = [...features(building)].find(f => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const selected = feature.loadGeometry().map(r => match(feature,[r],spec.bin)).filter(Boolean)
assert.equal(selected.length,1)
const batch=new Batch()
selected[0](batch)
const { position,index,detail }=batch.pack()
const [[a,b],[c,d]]=spec.ring, span=Math.hypot(c-a,d-b)
const u=(c-a)/span, v=(d-b)/span, vertices=[]
for(let i=0;i<position.length;i+=3) {
  const x=position[i]-a*TILE/4096, z=position[i+2]-b*TILE/4096
  vertices.push(new Vector3(u*x+v*z,position[i+1]+0.68,v*x-u*z))
}

test('1024708: finite nondegenerate packed geometry inside the per-building budget',()=>{
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length<=36000,`${index.length/3} triangles`)
  for(let i=0;i<index.length;i+=3) {
    const tri=new Triangle(...[0,1,2].map(j=>vertices[index[i+j]]))
    assert.ok(tri.getArea()>1e-8,`triangle ${i/3}`)
  }
})

function hit(origin,direction) {
  const ray=new Ray(new Vector3(...origin),new Vector3(...direction)),p=new Vector3()
  let distance=Infinity,result
  for(let i=0;i<index.length;i+=3) {
    const a=index[i], b=index[i+1], c=index[i+2]
    if(ray.intersectTriangle(vertices[a],vertices[b],vertices[c],false,p) && p.distanceTo(ray.origin)<distance) {
      distance=p.distanceTo(ray.origin)
      result={d:p.z,h:p.y,kind:detail[3*a+2]}
    }
  }
  return result
}
const front=(x,h)=>hit([x,h,-8],[0,0,1])
const roof=(x,d)=>hit([x,50,d],[0,-1,0])
const close=(v,t)=>assert.ok(Math.abs(v-t)<0.002,`${v} != ${t}`)

test('240 West 44th Street: two tiers of six recessed lights, a column pair and two covers',()=>{
  for(const x of [2.23,5.07,7.69,10.36,13.02,15.81]) {
    for(const h of [7.92,11.04]) {
      const pane=front(x+0.13,h)
      close(pane.d,0.202)
      assert.equal(pane.kind,9.375)
      close(front(x+0.606,h).d,-0.072)
    }
  }
  for(const x of [1.03,1.82]) close(front(x,4.6).d,-1.329)
  close(roof(3.63,-3.6).h,3.5)
  close(roof(13,-3.6).h,4.34)
  close(roof(3.63,-1.26).h,7.07)
  assert.equal(roof(13,-5.15),undefined)
})

test('240 West 44th Street: roof breaks from brick front to taller side strip and raised rear mass',()=>{
  for(const [x,d,h] of [[6,2,13.155],[20,2,15.95],[20,12,19.99],[8,20,19.79],
    [12,24,22.84],[20,19,8.74],[19,24,13.405]]) close(roof(x,d).h,h)
  assert.equal(roof(15,30),undefined)
})
