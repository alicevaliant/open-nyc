import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/batch.js'
import { indexSurface } from '../src/surfaces.js'
import { plaza } from '../src/times-plaza.js'

// In apron coordinates, look down or turn a standing elevation into a
// depth query. Heights are relative to the granite surface.
const faces = []
plaza({ face: (points, color, kind) => faces.push({ points, kind }) }, 0)
function view(project) {
  const mesh = new Batch()
  for (const { points } of faces) {
    const ids = points.map((p) => mesh.vertex(...project(...p), 0))
    if (ids.length === 4) mesh.quad(...ids)
    else mesh.indices.push(...ids)
  }
  const { position, index } = mesh.pack()
  return indexSurface(position, index)
}
function close(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.001, `${value} vs ${expected}`)
}

test('the folding chair has crossed rails and an open back within its original seat', () => {
  const top = view((x, y, d) => [x, y, d])
  const side = view((x, y, d) => [x, d, y])
  const front = view((x, y, d) => [d, x, y])
  // Right-hand chair facing the table at (3.55, -5.4).
  // The nearer and farther rails swap places on either side of the fold.
  close(side(4.346, 0.1), -5.201)
  close(side(4.529, 0.1), -5.23)
  close(side(4.346, 0.34), -5.23)
  close(side(4.529, 0.34), -5.201)
  close(side(4.4375, 0.22), -5.201)
  assert.ok(side(4.4375, 0.1) < -5.6)
  close(front(-5.4, 0.64), 4.622)
  assert.ok(front(-5.4, 0.715) < 4.43)
  close(front(-5.4, 0.82), 4.622)
  close(top(4.43, -5.4), 0.478)
  close(top(4.605, -5.4), 0.87)
})

test('table feet meet grade, planter soil sits below the rim and the central aisle stays clear', () => {
  const top = view((x, y, d) => [x, y, d])
  const vertices = faces.flatMap(({ points }) => points)
  assert.ok(vertices.every(([x]) => Math.abs(x) > 2.5))
  assert.equal(faces.filter(({ kind }) => kind === 9).length, 4)
  for (const s of [-1, 1]) {
    for (const d of [-5.4, -19.6, -29.6]) {
      const cx = s * 3.55
      close(top(cx, d), 0.744)
      assert.ok(vertices.some(([x, y, z]) => y === 0 && Math.abs(Math.hypot(x - cx, z - d) - 0.23) < 0.001))
    }
    for (const d of [-12.2, -25.2]) {
      close(top(s * 4.8, d), 0.51)
      close(top(s * 5.96, d), 0.56)
      close(top(s * 6.05, d), 0.605)
    }
  }
})
