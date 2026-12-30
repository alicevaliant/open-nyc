import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1064262.js'
import spec from '../../../surveys/1064262.json' with { type: 'json' }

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

test('Holyrood: west peaks above two pitches and low aisle roofs', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const x of [2.65,12.17]) close(top(x,2.95),23.39)
  close(top(7.42,3),21.31)
  close(top(7.42,18),17.57)
  close(top(4.94,18),15.445)
  close(top(9.91,18),15.445)
  close(top(-.77,18),7.715)
  close(top(14.5,18),8.355)
  close(top(7.42,38,-2),-2) // retained clipped map part
})

test('Holyrood: separate entries, center shaft, five steps and high mullions', () => {
  for (const x of [6.72,8.12]) close(front(x,2,-5),-2.637)
  close(front(7.42,2,-5),-2.49)
  for (let i=0; i<5; i++) close(top(5,1.45-.31*i),.8-.16*i)
  close(front(6.53,9,-5),-2.79)
  close(front(6.823,9,-5),-2.65)
  close(front(13.55,3.42,-5),-2.83)
})
