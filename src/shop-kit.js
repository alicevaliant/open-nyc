// Single-stroke capitals on a six-by-eight grid. Separate strokes are space delimited.
const brush = {
  D: '00084867615000',
  G: '66581807011050616434',
  H: '0008 0464 6068',
  J: '0868 4841301002',
  Q: '185867615010010718 3260',
  T: '0868 3830',
  V: '083068',
  X: '0860 0068',
  0: '185867615010010718 1167',
  4: '5058 58130363',
  6: '6758180701105061531302',
  8: '14546367581807031403011050616354',
  '-': '1454',
  '.': '2030312120',
  '&': '60501617283847463401105065',
  A: '00284860 1454',
  B: '00085867655404 5463615000',
  C: '6658180701105062',
  E: '68080060 0454',
  F: '680800 0454',
  I: '1858 3830 1050',
  L: '080060',
  M: '0008336860',
  N: '00086068',
  O: '185867615010010718',
  P: '00085867655303',
  R: '00085867655303 3360',
  S: '675818070514546361500001',
  W: '0810335068',
  Y: '083468 3430',
  K: '0800 680360',
  Z: '08680060',
  U: '080110506168',
  "'": '3826',
  1: '163830 1050',
  2: '06185867650060',
  3: '0858676554245463615000',
  5: '6808045463615000',
  7: '086820',
  9: '64540407185867615010',
}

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
    const step = (ch) => (ch === "'" || ch === ' ' ? 0.5 : 1),
      advance = w / [...text].reduce((n, ch) => n + step(ch), 0)
    let left = a - w / 2
    for (const ch of text) {
      const x = left + (step(ch) * advance) / 2
      left += step(ch) * advance
      if (ch === ' ') continue
      const base = h - bend * x ** 2
      for (const line of brush[ch].split(' '))
        for (let i = 0; i < line.length - 2; i += 2) {
          const [p, q, r, s] = [...line.slice(i, i + 4)].map(Number)
          stroke(
            x + (p - 3) * advance * 0.11,
            base + (q * t) / 8,
            x + (r - 3) * advance * 0.11,
            base + (s * t) / 8,
            d,
            Math.min(advance * 0.155, t * 0.144),
            c,
            kind,
            slope,
          )
        }
    }
  }
  function disc(a, h, d, r, c, kind = 0) {
    const edge = (i) => [a + r * Math.cos((i * Math.PI) / 8), h + r * Math.sin((i * Math.PI) / 8), d]
    for (let i = 0; i < 16; i += 2) face([[a, h, d], edge(i), edge(i + 1), edge(i + 2)], c, kind)
  }
  return { panel, face, word, stroke, disc }
}
