import { lettering } from './lettering.js'

// X is screen right seen from the street, H above paving, D out from the common wall.
export function storefront(m, x, z, u, v) {
  function face(points, color, kind = 0, shade = 1, top = color) {
    m.quad(
      ...points.map(([a, h, d], i) =>
        m.vertex(x + a * v + d * u, h - 0.68, z - a * u + d * v, i < 2 ? color : top, shade, kind),
      ),
    )
  }
  function panel(a, h, d, w, t, c, depth = 0, kind = 0, top = c) {
    const l = a - w / 2,
      r = a + w / 2,
      b = d - depth,
      y = h + t
    face(
      [
        [l, h, d],
        [r, h, d],
        [r, y, d],
        [l, y, d],
      ],
      c,
      kind,
      1,
      top,
    )
    if (!depth) return
    for (const p of [l, r])
      face(
        [
          [p, h, b],
          [p, h, d],
          [p, y, d],
          [p, y, b],
        ],
        c,
        kind,
        0.72,
      )
    for (const p of [h, y])
      face(
        [
          [l, p, b],
          [r, p, b],
          [r, p, d],
          [l, p, d],
        ],
        c,
        kind,
        p === y ? 1.1 : 0.61,
      )
    if (b > 0.24)
      face(
        [
          [l, h, b],
          [r, h, b],
          [r, y, b],
          [l, y, b],
        ],
        c,
        kind,
        0.72,
      )
  }
  function stroke(a, h, b, y, d, w, c, kind = 0, slope = 0) {
    const s = w / (2 * Math.hypot(a - b, h - y)),
      dx = (b - a) * s,
      dy = (y - h) * s
    function point(p, q) {
      return [p, q, d - slope * q]
    }
    face(
      [
        point(a - dx * 0.65 - dy, h - dy * 0.65 + dx),
        point(b + dx * 0.65 - dy, y + dy * 0.65 + dx),
        point(b + dx * 0.65 + dy, y + dy * 0.65 - dx),
        point(a - dx * 0.65 + dy, h - dy * 0.65 - dx),
      ],
      c,
      kind,
    )
  }
  // Bend the baseline around the center or lay the paint on sloped canvas.
  function word(text, a, h, d, w, t, c, kind = 0, bend = 0, slope = 0) {
    function paint(points, color, material) {
      face(
        points.map(([x, y, z]) => {
          const height = y - bend * x * x
          return [x, height, z - slope * height]
        }),
        color,
        material,
      )
    }
    lettering({ face: paint }, text, a, h, d, w, t, c, 1, kind)
  }
  function disc(a, h, d, r, c, kind = 0) {
    const edge = (i) => [a + r * Math.cos((i * Math.PI) / 8), h + r * Math.sin((i * Math.PI) / 8), d]
    for (let i = 0; i < 16; i += 2) face([[a, h, d], edge(i), edge(i + 1), edge(i + 2)], c, kind)
  }
  return { panel, face, word, stroke, disc }
}
