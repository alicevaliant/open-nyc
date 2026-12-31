import test from 'node:test'
import assert from 'node:assert/strict'
import { layout } from '../src/road-layout.js'
import { pavement } from '../src/pavement.js'

test('the concrete finish matches the street mesh grade and packed tint', () => {
  const { detail, position, tint } = layout([[1, 0, 7, 0, 4, 0]], { x: 0, z: 0 }).paving
  const gate = pavement.match(/!curb && abs\(world.y\+([.\d]+)\)[^;]*col\*255.-vec3\(([^)]+)\)/)
  assert.ok(gate)
  const rgb = gate[2].split(',').map(Number)
  let slabs = 0
  for (let i = 0; i < detail.length; i += 3) {
    if (detail[i + 2] !== -2) continue
    assert.ok(Math.abs(position[i + 1] + Number(gate[1])) < 0.001)
    assert.ok(rgb.every((v, j) => tint[i + j] === v))
    slabs++
  }
  assert.ok(slabs > 0)
})

test('concrete joints keep their integrated contrast as the view flattens', () => {
  // One isolated joint between slab centres. A smoothstep ramp averages
  // half height, so both sides together span core + outer + footprint.
  const concrete = pavement.slice(pavement.indexOf('bool concrete='), pavement.indexOf('float lip='))
  function profile(name) {
    const radii = concrete.match(
      new RegExp(`vec2 ${name}=1.-smoothstep\\(vec2\\(([.\\d]+)\\),vec2\\(([.\\d]+)\\)\\+width,dist\\)`),
    )
    const gain = concrete.match(new RegExp(`${name}=${name}\\*([.\\d]+)/\\(([.\\d]+)\\+width\\)`))
    assert.ok(radii && gain)
    const [core, outer] = radii.slice(1).map(Number)
    assert.ok(core > 0 && core < outer)
    return (width) => {
      assert.ok(outer + width < 1.65 / 2)
      const peak = Number(gain[1]) / (Number(gain[2]) + width)
      assert.ok(peak > 0 && peak <= 1)
      return { peak, area: peak * (core + outer + width) }
    }
  }
  const groove = profile('groove'),
    bevel = profile('bevel')
  const weights = concrete.match(/([.\d]+)\*max\(bevel.x,bevel.y\)-([.\d]+)\*max\(groove.x,groove.y\)/)
  assert.ok(weights)
  const [light, dark] = weights.slice(1).map(Number)
  const resolved = dark * groove(0).area - light * bevel(0).area
  assert.ok(resolved > 0.006 && resolved < 0.010)
  for (const width of [0, 0.003, 0.02, 0.12, 0.3, 0.6]) {
    const g = groove(width),
      b = bevel(width)
    assert.ok(Math.abs(dark * g.area - light * b.area - resolved) < 1e-6)
    assert.ok(dark * g.peak > light * b.peak)
  }
})
