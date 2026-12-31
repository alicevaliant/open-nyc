import assert from 'node:assert/strict'
import { loadHouseTile, meshProbe } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3259310.json' with { type: 'json' }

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

test('3259310: finite nondegenerate packed geometry inside the per-building budget',()=>{
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length<=36000,`${index.length/3} triangles`)
  for(let i=0;i<index.length;i+=3) {
    const tri=new Triangle(...[0,1,2].map(j=>vertices[index[i+j]]))
    assert.ok(tri.getArea()>1e-8,`triangle ${i/3}`)
  }
})

const hit = meshProbe(vertices, index, detail, (p, kind) => ({ d: p.z, h: p.y, kind }))
const front=(x,h)=>hit([x,h,-8],[0,0,1])
const roof=(x,d)=>hit([x,50,d],[0,-1,0])
const close=(v,t)=>assert.ok(Math.abs(v-t)<0.002,`${v} != ${t}`)

test('Eastern Parkway: three deep doorways, projecting stone balconies and taller central crown windows',()=>{
  for(const x of [6.28,10.48,14.67]) {
    close(front(x+0.22,2.88).d,0.16)
    close(front(x+0.17,4.2).d,-0.94)
    for(const h of [9.1,13.3,17,20.1,23.5,31.6]) {
      const pane=front(x+0.28,h)
      close(pane.d,0.21)
      assert.equal(pane.kind,9.375)
    }
  }
  for(const x of [2.66,18.35]) {
    close(front(x,29.4).d,0.21)
    close(front(x,31.6).d,0)
  }
})

test('Eastern Parkway: three crests over transoms; crown pairs have four unequal tiers',()=>{
  for(const x of [6.28,10.48,14.67]) {
    const center=x+0.077
    close(front(center,6.5).d,0.071)
    close(front(center,6.69).d,0.055)
    close(front(center,6.89).d,0.21)
    close(front(center,8.17).d,-0.38)
    for(const sign of [-1,1]) {
      close(front(center+sign*0.55,8.18).d,0)
      close(front(center+sign*0.8,8.18).d,-0.21)
      for(const y of [29.14,30.41,31.24]) close(front(x+sign*0.5,y).d,0.104)
      for(const y of [28.6,29.8,30.8,31.7]) close(front(x+sign*0.5,y).d,0.21)
    }
  }
})

test('Eastern Parkway: main roof, set-back upper block, stack, rear lip and east wing',()=>{
  for(const [x,d,h] of [[6,3,35.285],[12,22,41.535],[19,6,38.245],[3,32,43.445],
    [10,36.8,23.385],[25,34,19.575]]) close(roof(x,d).h,h)
  assert.equal(roof(25,19),undefined)
})
