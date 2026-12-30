import assert from 'node:assert/strict'
import test from 'node:test'
import { applySelection } from '../src/block.js'
import { paint } from '../src/paint.js'
import { roofFinish } from '../src/roof-finish.js'
import { buildLayers } from '../src/tiles.js'

function roofs(rings, id = 1, height = 12) {
  const feature = {
    id,
    type: 3,
    extent: 4096,
    properties: { render_height: height },
    loadGeometry: () => rings.map((ring) => [...ring, ring[0]].map(([x, y]) => ({ x, y }))),
  }
  const building = { length: 1, feature: () => feature }
  const batches = buildLayers({ building }, 4824, 6160, () => ({ bin: 1234567 }))
  return batches.find((batch) => batch.buildings.length)
}

const plan = [[120, 140], [160, 170], [154, 178], [114, 148]]

test('grouped lots have stable individual rolls; only the generic cap carries the code', () => {
  const second = plan.map(([x, z]) => [x, z + 60])
  const { detail, index, buildings } = roofs([plan, second])
  const codes = new Set()
  for (let i = 0; i < detail.length; i += 3) {
    const code = detail[i]
    if (detail[i + 2] !== 5) {
      assert.ok(code < 131072)
      continue
    }
    assert.equal(detail[i + 1], 1)
    assert.ok(Number.isInteger(code) && code >= 131072 && code < 262144)
    assert.ok(Math.abs(((code % 512) * Math.PI) / 512 - Math.atan2(30, 40)) <= Math.PI / 1024)
    codes.add(code)
  }
  assert.equal(codes.size, 2)
  assert.equal(roofs([plan.toReversed()]).detail[0], detail[0])
  const geometry = {
    userData: { buildings },
    attributes: { detail: { array: detail } },
    index: { array: index },
  }
  const before = detail.slice()
  applySelection(geometry, { x: 60, z: 60, bin: 1234567 })
  for (let i = 0; i < detail.length; i += 3) {
    assert.equal(detail[i], before[i])
    if (before[i + 2] === 5) assert.equal(detail[i + 2], 15)
  }
  applySelection(geometry, null)
  assert.deepEqual(detail, before)
})

test('clipped copies with different IDs and overlapping tower parts keep the same coating', () => {
  const left = [[3970, 300], [4110, 300], [4110, 400], [3970, 400]]
  const right = [[-64, 300], [14, 300], [14, 400], [-64, 400]]
  const seed = (ring, id) => Math.floor(roofs([ring], id).detail[0] / 512)
  assert.equal(seed(left, 3), seed(right, 4))
  const tower = roofs([plan, plan.map(([x, y]) => [x, y + 4])], 5, 174)
  const tags = tower.detail.filter((_, i, a) => i % 3 === 0 && a[i + 2] === 5)
  assert.equal(tags.length, 8)
  assert.equal(new Set(tags).size, 1)
})

test('the roof finish uses existing gradients and coverage, after Geometry and before lighting', () => {
  const { material, sky } = paint({ uniforms: {} })
  const shader = material.fragmentShader
  assert.ok(shader.includes(roofFinish))
  const call = shader.indexOf('col=roofMembrane(')
  const geometry = shader.indexOf('if(geometryView)')
  assert.ok(geometry >= 0 && call > geometry && call < shader.indexOf('if(sunStrength>'))
  assert.match(shader, /info\.z>4\.5 && info\.z<5\.5 && info\.x>131071\.5[^}]+roofMembrane\(/)
  assert.match(roofFinish, /mix\(base,photo.rgb,photo.a\)/)
  assert.match(roofFinish, /smoothstep\(65\.,96\.,min\(edge.x,edge.y\)\)/)
  assert.doesNotMatch(roofFinish, /\b(uniform|sampler\w*|time)\b|\b(texture\w*|dFdx|dFdy|fwidth|for|while)\s*\(/)
  sky.geometry.dispose()
  sky.material.dispose()
  material.dispose()
})
