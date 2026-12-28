import assert from 'node:assert/strict'
import test from 'node:test'
import { grass } from '../src/grass.js'
import { surface } from '../src/greens.js'
import { paint } from '../src/paint.js'
import { parkFinish } from '../src/park-finish.js'

test('the lawn mask separates turf from other surfaces sharing the park material', () => {
  // The texture and vertex tints reach the shader as normalized bytes.
  const [, off, on] = grass.match(
    /smoothstep\(([.\d]+),([.\d]+),min\(ground.g-ground.r,ground.r-ground.b\)\)/,
  )
  function margin(rgb) {
    const r = rgb >> 16,
      g = (rgb >> 8) & 255,
      b = rgb & 255
    return Math.min(g - r, r - b) / 255
  }
  const mapped = (type) => margin(surface('landcover', { class: type }).color)
  const lawns = ['park', 'garden', 'grass', 'grassland', 'meadow', 'recreation_ground']
  for (const type of [...lawns, 'wood', 'scrub', 'cemetery']) assert.ok(mapped(type) >= Number(on), type)
  for (const type of ['path', 'flowerbed', 'track', 'playground', 'pitch'])
    assert.ok(mapped(type) <= Number(off), type)
  // Survey lawn and Washington Square; then survey rock, lake, path and drive.
  for (const rgb of [0x93af59, 0x9cb865]) assert.ok(margin(rgb) >= Number(on))
  for (const rgb of [0xbca887, 0x427e81, 0xd6c4a3, 0x8a867e]) assert.ok(margin(rgb) <= Number(off))
})

test('illustrated lawns share one filtered finish below the trail mask and lighting', () => {
  const { material, sky } = paint({ uniforms: {} })
  const shader = material.fragmentShader
  assert.ok(shader.includes(grass))
  const ground = shader.indexOf('if(info.z>7.5 || park)')
  const lawn = shader.indexOf('lawnFinish(', ground)
  const trails = shader.indexOf(parkFinish)
  const geometry = shader.indexOf('if(geometryView)')
  assert.ok(geometry >= 0 && ground > geometry)
  assert.ok(lawn > ground && trails > lawn && trails < shader.indexOf('if(sunStrength>'))
  assert.match(shader.slice(ground, lawn), /park\?land.rgb:color/)
  assert.doesNotMatch(grass, /\b(uniform|sampler\w*)\b|\b(texture\w*|dFdx|dFdy|fwidth|for|while)\s*\(/)
  // All extra noise samples must be inside the footprint gates.
  const gates = [...grass.matchAll(/if\(px<([.\d]+)\)/g)]
  assert.ok(gates.length >= 2 && Number(gates.at(-1)[1]) < 0.03)
  assert.doesNotMatch(grass.slice(0, gates[0].index), /\bnoise\(/)
  assert.ok(grass.match(/\bnoise\(/g).length <= 2)
  sky.geometry.dispose()
  sky.material.dispose()
  material.dispose()
})
