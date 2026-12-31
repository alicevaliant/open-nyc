import assert from 'node:assert/strict'
import { loadHouseTile, meshProbe } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024708.json' with { type: 'json' }

const { building } = loadHouseTile(spec.tile.join('-'))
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
  const triangles=new Set()
  for(let i=0;i<index.length;i+=3) {
    const tri=new Triangle(...[0,1,2].map(j=>vertices[index[i+j]]))
    assert.ok(tri.getArea()>1e-8,`triangle ${i/3}`)
    const key=[tri.a,tri.b,tri.c].map(p=>p.toArray().join(',')).sort().join(';')
    assert.ok(!triangles.has(key),`duplicate triangle ${i/3}`)
    triangles.add(key)
  }
})

const hit = meshProbe(vertices, index, detail, (p, kind) => ({ d: p.z, h: p.y, kind }))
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

const underside=(x,z)=>hit([x,1.6,-z],[0,1,0])

test('240 West 44th Street: soffit lights stagger between the dark edge returns',()=>{
  for(const z of [0.95,3.51]) {
    for(const x of [9.65,11.85,14.05,16.25]) assert.equal(underside(x,z).kind,9)
    close(underside(10.75,z).h,3.54)
  }
  for(const x of [10.75,12.95,15.15]) assert.equal(underside(x,2.09).kind,9)
  close(underside(9.65,2.09).h,3.54)
  close(underside(9.15,2.09).h,3.45)
  close(underside(14,4.25).h,3.45)
  close(underside(3.6,3).h,2.58)
  close(underside(3.6,4.36).h,2.43)
})

test('240 West 44th Street: framed door recess and relief at the first bowed balcony',()=>{
  assert.equal(front(9.8,1.65).kind,9.375)
  close(front(9.8,1.65).d,0.223)
  close(front(9.8,0.68).d,0.246)
  close(front(9.32,1.65).d,-0.045)
  close(underside(7.69,0.4).h,6.46)
  close(front(7.69,9.14).d,-0.195)
  close(front(8.14,9.14).d,-0.142)
})

test('240 West 44th Street: roof breaks from brick front to taller side strip and raised rear mass',()=>{
  for(const [x,d,h] of [[6,2,13.155],[20,2,15.95],[20,12,19.99],[8,20,19.79],
    [12,24,22.84],[20,19,8.74],[19,24,13.405]]) close(roof(x,d).h,h)
  assert.equal(roof(15,30),undefined)
})
