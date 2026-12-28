import assert from 'node:assert/strict'
import test from 'node:test'
import { TILE } from '../src/geo.js'
import roofs from '../src/studies/sylvan-roofs.json' with { type: 'json' }
import odd from '../src/studies/sylvan-front.json' with { type: 'json' }
import { rowSteps } from '../src/row-steps.js'

function frame(w, h, number) {
  const figures = [],
    boxes = [],
    faces = [],
    pts = []
  return {
    w,
    h,
    number,
    figures,
    boxes,
    faces,
    pts,
    box(x0, y0, z0, x1, y1, z1) {
      assert.ok(x0 < x1 && y0 < y1 && z0 < z1, 'box min to max')
      boxes.push({ x0, x1, y1, z1 })
      pts.push([x0, y0, z0], [x1, y1, z1])
    },
    face(points, color) {
      if (color === 0xe8c282) figures.push(...points)
      assert.ok(points.length === 3 || points.length === 4, 'tri/quad face')
      faces.push(points)
      pts.push(...points)
    },
  }
}

test('flights rise toward the door and stay within their own frontage on both rows', () => {
  for (const {
    ring: [a, b],
    height,
    number,
  } of roofs) {
    const w = (Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE) / 4096
    const f = frame(w, height, number)
    const p = number % 2 ? odd : { ...odd, door: 1 - odd.door }
    const dy = p.landing * height,
      dx = p.door * w
    rowSteps(f, p)
    assert.equal(f.figures.length > 0, ![1, 2, 19].includes(number))
    for (const [x, y] of f.figures) {
      assert.ok(Math.abs(x - dx) < 0.35)
      assert.ok(y > dy * 0.78 && y < dy * 0.9)
    }
    for (const point of f.pts) {
      const [x, y, z] = point
      assert.ok(point.every(Number.isFinite))
      assert.ok(x >= 0 && x <= w, 'inside frontage')
      assert.ok(z >= 0 && z <= (y < dy + 1 ? 1.31 : 1.45), 'sidewalk clearance')
    }
    const landing = f.boxes.some((b) => b.y1 === dy && b.x0 < dx && b.x1 > dx && b.z1 > 1)
    assert.ok(landing, 'landing under door')
    const treads = f.faces.filter((q) => q.every((v) => v[1] === q[0][1] && v[1] < dy))
    assert.equal(treads.length, 10)
    const centers = treads.sort((a, b) => a[0][1] - b[0][1]).map((q) => (q[0][0] + q[2][0]) / 2)
    for (let i = 1; i < centers.length; i++)
      assert.ok(Math.abs(centers[i] - dx) < Math.abs(centers[i - 1] - dx))
    const triangles = f.faces.reduce((n, q) => n + q.length - 2, f.boxes.length * 12)
    assert.ok(triangles <= 1150, `${triangles} triangles per stoop`)
  }
})
