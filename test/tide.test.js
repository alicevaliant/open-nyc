import assert from 'node:assert/strict'
import test from 'node:test'
import { paint } from '../src/paint.js'
import { sunField } from '../src/sun.js'
import { tide } from '../src/tide.js'

test('water shares the opaque pass and takes pre-branch pixel footprints, not aerial colour', () => {
  const { material, sky } = paint({ uniforms: {} })
  const shader = material.fragmentShader
  assert.ok(shader.includes(tide))
  assert.match(shader, /if\s*\(openWater\)\s*col\s*=\s*water\([^;]+,dx,dy\);/)
  assert.match(shader, /if\s*\(parkWater\)\s*\{[^}]*mix\(land.rgb,water\([^;]+,dx,dy\),/)
  sky.geometry.dispose()
  sky.material.dispose()
  material.dispose()
})

test('the harbor reflection is bounded, sampler-free and excluded from relief lakes', () => {
  assert.doesNotMatch(tide, /\b(uniform|varying|sampler\w*)\b|\b(texture\w*|dFdx|dFdy|fwidth|for|while)\s*\(/)
  const [common, alternatives] = tide.split('#ifdef PARK_RELIEF')
  const [lake, harbor] = alternatives.split('#else')
  assert.doesNotMatch(lake, /cameraPosition/)
  const cost = (path) => (common + path).match(/\bnoise\(/g).length
  assert.ok(cost(lake) <= 3)
  assert.ok(cost(harbor) <= 6)
})

test('day and sunset glints point back along the city shadow rays', () => {
  // The shadow map stops updating above the city, but the water is still visible.
  const field = sunField()
  const sun = tide.match(/vec2 sun=mix\(vec2\(([^)]+)\),vec2\(([^)]+)\),dusk\)/)
  for (const sunset of [false, true]) {
    field.update({ x: 0, y: 20, z: 0 }, [], true, sunset)
    const ray = field.uniforms.sunRay.value.clone().normalize()
    const [x, z] = sun[sunset ? 2 : 1].split(',').map(Number)
    assert.ok(Math.hypot(x + ray.x, z + ray.y) < 0.001)
  }
  field.uniforms.sunMap.value.dispose()
})
