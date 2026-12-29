import { Batch } from './tiles.js'
import { rowFrame } from './row-frame.js'

// Street elevation: metres from the left lot line, above grade and out
// toward the curb. Keep glass out of the opaque pass and shadow maps.
export function interior({ left, right, start }) {
  const body = new Batch(),
    panes = new Batch()
  function frame(batch) {
    const { box, face } = rowFrame(batch, left, right, -0.68)
    const offset = ([x, y, z]) => [x + start, y, z]
    return {
      box: (a, y, z, b, h, d, ...paint) => box(a + start, y, z, b + start, h, d, ...paint),
      face: (points, ...paint) => face(points.map(offset), ...paint),
    }
  }
  const { box, face } = frame(body)
  const glass = frame(panes)
  function panel(a, y, b, h, d, color, kind = 0) {
    face(
      [
        [a, y, d],
        [b, y, d],
        [b, h, d],
        [a, h, d],
      ],
      color,
      kind,
    )
  }
  function pane(a, y, b, h, d) {
    glass.face(
      [
        [a, y, d],
        [b, y, d],
        [b, h, d],
        [a, h, d],
      ],
      0xffffff,
    )
  }
  function ring(x, y, d, r, thickness, color, kind = 0) {
    const at = (i, radius) => [
      x + Math.cos((i * Math.PI) / 12) * radius,
      y + Math.sin((i * Math.PI) / 12) * radius,
      d,
    ]
    for (let i = 0; i < 24; i++) {
      face([at(i, r), at(i + 1, r), at(i + 1, r - thickness), at(i, r - thickness)], color, kind)
    }
  }
  function rail(x, y, X, Y, d, w, color, kind = 0) {
    const t = w / (2 * Math.hypot(X - x, Y - y)),
      u = (y - Y) * t,
      v = (X - x) * t
    face(
      [
        [x - u, y - v, d],
        [X - u, Y - v, d],
        [X + u, Y + v, d],
        [x + u, y + v, d],
      ],
      color,
      kind,
    )
  }
  // Shelves well behind the glazing; necks and labels offset from the wall.
  function shelves(a, b, y, colors) {
    for (let j = 0; j < 3; j++) {
      const h = y + j * 0.38
      box(a, h - 0.045, -2.8, b, h, -2.52, 0x934a30, 0.25)
      panel(a, h, b, h + 0.03, -2.75, 0xffb272, 9)
      for (let i = 0; i < Math.floor((b - a) / 0.15); i++) {
        const s = (i * 23 + j * 43) % 17
        if (s < 3) continue
        const x = a + i * 0.15 + 0.07,
          t = h + 0.12 + s * 0.006
        const color = colors[s % colors.length]
        panel(x - 0.05, h, x + 0.05, t, -2.61, color, 0.25)
        panel(x - 0.02, t, x + 0.02, t + 0.08, -2.61, color, 0.25)
        panel(x - 0.045, h + 0.05, x + 0.045, h + 0.105, -2.6, 0xe3b78a, 0.25)
      }
    }
  }
  function finish() {
    // Keep the building solid. Display ledges and door hoods are not walk decks.
    return { ...body.pack(), glass: panes.pack(), walkIndex: new Uint32Array(0) }
  }
  return { box, face, panel, pane, sidePane: glass.face, rail, ring, shelves, finish }
}
