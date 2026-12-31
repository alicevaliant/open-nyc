import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paint } from '../src/paint.js'
import { shopDepth } from '../src/shop-depth.js'

const room = shopDepth.slice(0, shopDepth.indexOf('void wallFrame'))

test('a level or straight-on sightline skips parallel faces, including on the sill', () => {
  // sign(0) is zero: multiplying it by a minimum denominator still divides by zero.
  assert.doesNotMatch(room, /sign\(way\)/)
  assert.match(room, /way\.x==0\.\?back:reach\.x\/way\.x/)
  assert.match(room, /way\.y==0\.\?back:reach\.y\/way\.y/)
  assert.match(room, /at\.y<0\.[^;]*return deck/)
  assert.match(room, /if\(k\.z<=near\)/)
})

test('display shelves filter across row boundaries using the existing wall pixel footprint', () => {
  const { material, sky } = paint({ uniforms: {} })
  const code = material.fragmentShader
  assert.ok(code.includes(shopDepth))
  assert.ok(code.indexOf('float strip(') >= 0 && code.indexOf('float strip(') < code.indexOf('vec3 shopRoom('))
  assert.ok(/if\(room && bay>0\.\)\{[^{}]*shopRoom\([^;]*max\(length\(dx\),length\(dy\)\)/.test(code))
  assert.match(room, /strip\(g\.y-rail,/)
  assert.doesNotMatch(room, /\b(texture\w*|dFdx|dFdy|fwidth|for|while)\s*\(/)
  sky.material.dispose()
  sky.geometry.dispose()
  material.dispose()
})
