import test from 'node:test'
import assert from 'node:assert/strict'
import { lettering } from '../src/lettering.js'
import { storefront } from '../src/shop-kit.js'

const white = 0xfff5e0
function draw(word, { width = null, h = 1, weight = 1 } = {}) {
  const faces = []
  function face(points, color, kind) {
    assert.equal(color, white)
    assert.equal(kind, 9)
    faces.push(points)
  }
  lettering({ face }, word, 0, 0, 0.17, width, h, white, weight)
  return faces
}

function extent(faces) {
  const xs = faces.flat().map(([x]) => x)
  return Math.max(...xs) - Math.min(...xs)
}

test('sign layout respects the supplied width, variable advances and tighter diagonal pairs', () => {
  assert.ok(Math.abs(extent(draw('KINGS KOLACHE', { width: 4 })) - 4) < 1e-8)
  assert.ok(extent(draw('WILL')) < extent(draw('WALL')))
  assert.ok(extent(draw('TL')) > extent(draw('LT')))
  assert.ok(extent(draw('A V')) > extent(draw('AV')))
  assert.deepEqual(draw('  '), [])
})

test('capitals, numerals and punctuation are bounded front-facing quads at all detail levels', () => {
  for (const h of [0.09, 0.42, 2])
    for (const weight of [0.6, 1, 1.4]) {
      for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:'&!/-") {
        const faces = draw(ch, { weight, h })
        assert.ok(faces.length && faces.length <= 32, ch)
        for (const points of faces) {
          assert.equal(points.length, 4)
          for (const [x, y, z] of points) {
            assert.ok(Number.isFinite(x) && y >= -1e-8 && y <= h + 1e-8 && z === 0.17, ch)
          }
          for (const i of [0, 2]) {
            const [x, y] = points[i],
              [a, b] = points[i + 1],
              [u, v] = points[(i + 2) % 4]
            assert.ok((a - x) * (v - y) - (b - y) * (u - x) > 0, `${ch} at h=${h}, weight=${weight}`)
          }
        }
      }
    }
})

// Two convex quads touch unless one of their edges separates them. Include
// shared edges (e.g. a bowl meeting a stem), not just overlapping interiors.
function separated(a, b) {
  return a.some(([x, y], i) => {
    const [u, v] = a[(i + 1) % 4]
    return b.every(([p, q]) => (u - x) * (q - y) - (v - y) * (p - x) < -1e-9)
  })
}

test('each alphanumeric sign glyph is one connected shape even at the lightest weight', () => {
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&') {
    const faces = draw(ch, { weight: 0.6, h: 0.12 })
    const connected = new Set([faces[0]])
    for (const a of connected)
      for (const b of faces) {
        if (!connected.has(b) && !separated(a, b) && !separated(b, a)) connected.add(b)
      }
    assert.equal(connected.size, faces.length, ch)
  }
})

test('poster bowls use a continuous ring with an open counter and more detail than price tags', () => {
  const ring = draw('O')
  assert.ok(ring.length > draw('O', { h: 0.09 }).length)
  for (const [i, [a, b, c, d]] of ring.entries()) {
    const next = ring[(i + 1) % ring.length]
    for (const [p, q] of [
      [b, next[0]],
      [c, next[3]],
    ])
      assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9)
    const radius = ([x, y]) => Math.hypot(x, y - 0.5)
    assert.ok(radius(a) > radius(d) && radius(d) > 0.2)
  }
})

test('paint on a bent, sloped shop sign follows the awning and retains its material', () => {
  const vertices = []
  const m = {
    vertex(...point) {
      return vertices.push(point) - 1
    },
    quad() {},
  }
  storefront(m, 0, 0, 0, 1).word('H', 0, 3, 5, 0.5, 0.6, white, 0.25, 0.08, 1)
  assert.ok(vertices.length)
  for (const [x, y, d, c, shade, kind] of vertices) {
    assert.ok(Math.abs(d + y + 0.68 - 5) < 1e-9)
    const h = y + 0.68 + 0.08 * x * x
    assert.ok(h >= 3 - 1e-8 && h <= 3.6 + 1e-8)
    assert.deepEqual([c, shade, kind], [white, 1, 0.25])
  }
})
