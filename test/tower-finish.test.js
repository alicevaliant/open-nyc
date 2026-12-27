import assert from 'node:assert/strict'
import test from 'node:test'
import { wallStyle } from '../src/facades.js'
import { TILE } from '../src/geo.js'
import { paint } from '../src/paint.js'
import { buildLayers } from '../src/tiles.js'
import { towerFinish } from '../src/tower-finish.js'

test('fitted wall triangles recover the same roofline; raised tower parts have no fitted role', () => {
  function part(height, base, x) {
    return {
      type: 3,
      extent: TILE,
      properties: { render_height: height, render_min_height: base },
      loadGeometry: () => [
        [
          { x, y: 20 },
          { x: x + 30, y: 20 },
          { x: x + 30, y: 40 },
          { x, y: 40 },
          { x, y: 20 },
        ],
      ],
    }
  }
  const parts = [part(49, 0, 20), part(342, 0, 80), part(380, 342, 80)]
  const building = { length: parts.length, feature: (i) => parts[i] }
  const [batch] = buildLayers({ building }, 4824, 6160, () => null)
  const { position, detail, index } = batch
  let fitted = 0,
    raised = 0
  for (let j = 0; j < index.length; j += 3) {
    const ids = index.subarray(j, j + 3)
    const code = detail[3 * ids[0] + 2]
    if (code < 1 || code >= 2.5) continue
    const y = Array.from(ids, (k) => position[3 * k + 1])
    const { style } = wallStyle(code)
    if (Math.min(...y) >= 0) {
      assert.equal(style, 'plain')
      raised++
      continue
    }
    assert.equal(style, 'side')
    // The vertex shader emits step(0, position.y) as the fourth component.
    // Test an interior point in both triangles, not just the coplanar ends.
    const interpolate = (v) => Math.fround(0.23 * v[0] + 0.62 * v[1] + 0.15 * v[2])
    const h = interpolate(y)
    const fraction = interpolate(y.map((v) => Number(v >= 0)))
    assert.ok(Math.abs((h + 2) / fraction - 2 - Math.max(...y)) < 0.001)
    fitted++
  }
  assert.equal(fitted, 16)
  assert.equal(raised, 8)
})

test('the tower finish shares the illustrated wall pass without texture reads or divergent derivatives', () => {
  const { material, sky } = paint({ uniforms: {} })
  const { vertexShader, fragmentShader } = material
  assert.match(vertexShader, /facade=vec4\(.*step\(0\.,position\.y\)/)
  assert.ok(fragmentShader.includes(towerFinish))
  const walls = fragmentShader.slice(
    fragmentShader.indexOf('if(info.z>.5 && info.z<2.5)'),
    fragmentShader.indexOf('if(sunStrength>'),
  )
  assert.ok(fragmentShader.indexOf(walls) > fragmentShader.indexOf('if(geometryView)'))
  assert.match(walls, /if\(role>=2\. && !loft && !row[^{}]+\{[^{}]+towerCourses\(/)
  assert.match(walls, /role==1\. .* \? 0\. : mask\.x\*mask\.y/)
  assert.match(walls, /curtainSky\(ray,cross\(dx,dy\)/)
  assert.doesNotMatch(towerFinish + walls, /\b(texture\w*|dFdx|dFdy|fwidth|for|while|noise)\s*\(/)
  sky.material.dispose()
  sky.geometry.dispose()
  material.dispose()
})
