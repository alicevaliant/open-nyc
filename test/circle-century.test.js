import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { century, shells } from '../src/circle-century.js'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }

const part = parts.find((p) => p.part === 134)
const m = new Batch()
century(m, part)
const { position, index, tint } = m.pack()
const [a, b] = part.r
const u = new Vector3(a[0] - b[0], 0, a[1] - b[1]).normalize()
const origin = new Vector3(b[0], 0, b[1]).multiplyScalar(TILE / 4096)
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const p = new Vector3().fromArray(position, i).sub(origin)
  vertices.push(new Vector3(p.dot(u), p.y, p.x * u.z - p.z * u.x))
}

function roof(x, depth) {
  const ray = new Ray(new Vector3(x, 150, depth), new Vector3(0, -1, 0))
  const hit = new Vector3()
  let top = 0
  for (let i = 0; i < index.length; i += 3) {
    const a = vertices[index[i]],
      b = vertices[index[i + 1]],
      c = vertices[index[i + 2]]
    if (ray.intersectTriangle(a, b, c, false, hit)) top = Math.max(top, hit.y)
  }
  return top
}

test('Century laser levels: two crowns, gap, western stairs and open court', () => {
  assert.equal(part.bin, 1076225)
  assert.equal(shells[134].top, 33)
  for (const x of [14, 48.5]) {
    assert.ok(Math.abs(roof(x, 12) - 105.4) < 1)
    assert.ok(Math.abs(roof(x, 50) - 36.5) < 1)
  }
  assert.ok(Math.abs(roof(31, 12) - 59.07) < 0.6)
  assert.equal(roof(31, 35), 0)
})

test('Six projecting bows along CPW, valid packed triangles within budget', () => {
  assert.ok(index.length / 3 <= 11500)
  const bows = []
  for (const { x, y, z } of vertices) {
    if (y > 10 && y < 20 && z < -0.24) bows.push(x)
  }
  bows.sort((a, b) => a - b)
  assert.equal(bows.filter((x, i) => !i || x - bows[i - 1] > 1).length, 6)
  for (let i = 0; i < index.length; i += 3) {
    const a = vertices[index[i]],
      b = vertices[index[i + 1]],
      c = vertices[index[i + 2]]
    assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).length() > 1e-6)
  }
})

// Read across the W 62nd return from the wrapped corner, between window rows.
test('Two plain bays precede the paired rust strips above the Century base', () => {
  const brick = 0xd0b996,
    rust = 0x914f3b
  function section(row) {
    const y = 3.76 + row * 3.03 + 2
    return [4.12, 7.28, 10.44, 13.6].map((depth) => {
      const ray = new Ray(new Vector3(-4, y, depth), new Vector3(1, 0, 0)),
        hit = new Vector3()
      // Test the applied panels only. The shared brick shell at x=0 is drawn
      // separately; a ray through a plain bay must not pick the far wall.
      let nearest = 1,
        color = brick
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [index[i], index[i + 1], index[i + 2]]
        if (
          ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, hit) &&
          hit.x < nearest
        ) {
          nearest = hit.x
          color = (tint[a * 3] << 16) | (tint[a * 3 + 1] << 8) | tint[a * 3 + 2]
        }
      }
      return color
    })
  }
  assert.deepEqual(section(0), [brick, brick, brick, brick])
  for (const row of [1, 6, 12, 15]) assert.deepEqual(section(row), [brick, brick, rust, rust])
})
