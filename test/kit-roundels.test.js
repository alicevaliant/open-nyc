import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/batch.js'
import { roundel } from '../src/kit/roundels.js'
import { rowFrame } from '../src/row-frame.js'

test('a glazed roundel keeps the packed order of glass, rim and reveal in every sector', () => {
  const packed = draw => {
    const m = new Batch()
    draw(rowFrame(m, [240, 360], [380, 401], 4.8))
    return m.pack()
  }
  const x = 5.4, y = 11.8, glass = 0x597780, stone = 0xc6ac81, trim = 0x987553
  const original = packed(({ face }) => {
    const edge = (i, r, z) => [x + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12), z]
    for (let i = 0; i < 24; i++) {
      const a = edge(i, 1.5, 0), b = edge(i + 1, 1.5, 0)
      const c = edge(i, 1.5, 0.17), d = edge(i + 1, 1.5, 0.17)
      face([[x, y, 0], a, b], glass, 9.375)
      face([c, d, edge(i + 1, 1.7, 0.2), edge(i, 1.7, 0.2)], i % 2 ? stone : trim)
      face([a, b, d, c], trim, 0, 0.69)
    }
  })
  const fitted = packed(frame => roundel(frame, { x, y, segments: 24 }, ({ disc, band }, i) => {
    disc(1.5, 0, glass, 9.375)
    band(1.5, 0.17, 1.7, 0.2, i % 2 ? stone : trim)
    band(1.5, 0, 1.5, 0.17, trim, 0, 0.69)
  }))
  assert.deepEqual(fitted, original)
})

test('a clockwise fan starts at the top and closes against a radial-first moulding', () => {
  const faces = []
  const frame = { face: points => faces.push(points) }
  roundel(frame, { x: 8, y: 9, segments: 4, clockwise: true, scaleX: 0.5 }, ({ fan, radial }) => {
    fan(1, 0, 0x455455)
    radial(1, 0, 2, 0.1, 0x889999)
  })
  const top = [8, 10, 0], right = [8.5, 9, 0], crown = [8, 11, 0.1]
  assert.equal(faces.length, 8)
  assert.deepEqual(faces[0], [top, right, [8, 9, 0]])
  assert.deepEqual(faces[1], [top, crown, [9, 9, 0.1], right])
  assert.deepEqual(faces.at(-1), [[7.5, 9, 0], [7, 9, 0.1], crown, top])
})
