import * as T from 'three'
import { Batch } from './tiles.js'

const palettes = [
  ['#1f4239', '#ffdf99'],
  ['#e7dbb6', '#792a2c'],
  ['#344961', '#f1ede6'],
  ['#782535', '#ffe7ad'],
  ['#212529', '#faf0d9'],
  ['#39605e', '#ffd28e'],
]
// One canvas atlas and one text draw per cell. The painted faces and cases
// are original designs, not reproductions of business logos.
export function shopfronts(signs, mesh, material) {
  const m = new Batch()
  if (!signs.length) return mesh(m.pack(), material)
  if (signs.length > 256) throw new RangeError('Maximum 256 signs per cell')
  const rows = Math.ceil(signs.length / 8)
  const columns = Math.ceil(signs.length / rows)
  const canvas = document.createElement('canvas')
  canvas.width = columns * 256
  canvas.height = 64 * rows
  const ctx = canvas.getContext('2d'),
    pos = [],
    uv = [],
    indices = []
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [i, [x, z, angle, width, name, kind, style = {}]] of signs.entries()) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle),
      half = width / 2
    const point = ([u, h, d]) => [x - u * dx + d * dz, h, z - u * dz - d * dx]
    const appliances = name === "Rafy's Home Appliances"
    // The same wall can land in a different atlas slot after a neighboring edit.
    const hash = Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(z * 100), 19349663)
    const seed = (hash ^ (hash >>> 16)) >>> 0
    const type = (seed >>> 4) % 3
    const [paint, letters] = appliances
      ? ['#203775', '#ff9039']
      : name === "Marthita's"
        ? ['#1b191b', '#f1efdc']
        : palettes[seed % palettes.length]
    const { base = paint, ink = letters, awning = 'none' } = style
    const tone = parseInt(base.slice(1), 16),
      trim = parseInt(ink.slice(1), 16)
    const left = (i % columns) * 256,
      top = Math.floor(i / columns) * 64
    ctx.fillStyle = base
    ctx.fillRect(left, top, 256, 64)
    ctx.fillStyle = ctx.strokeStyle = ink
    ctx.lineWidth = 1.8
    if (type) ctx.strokeRect(left + 6, top + 6, 244, 52)
    ctx.font = type === 1 ? 'bold 32px Georgia,serif' : 'bold 32px Arial,sans-serif'
    ctx.fillText(type === 1 ? name : name.toUpperCase(), left + 128, top + 33, 228)
    function label(...corners) {
      const a = pos.length / 3
      for (const corner of corners) pos.push(...point(corner))
      for (const [s, t] of [
        [2, 62],
        [254, 62],
        [254, 2],
        [2, 2],
      ])
        uv.push((s + left) / canvas.width, 1 - (t + top) / canvas.height)
      indices.push(a, a + 1, a + 2, a, a + 2, a + 3)
    }
    function quad(points, color, light, kind = 0) {
      m.quad(...points.map((p) => m.vertex(...point(p), color, light, kind)))
    }
    const d = appliances ? 0.95 : 0.34,
      bottom = 2.55,
      high = bottom + 0.83
    // A shop point need not coincide with a procedural door bay. Give each
    // named shop a framed display and entrance directly below its sign.
    function panel(a, b, lo, hi, out, color, kind = 0) {
      quad(
        [
          [a, lo, out],
          [b, lo, out],
          [b, hi, out],
          [a, hi, out],
        ],
        color,
        0.93,
        kind,
      )
    }
    panel(-half, half, -0.68, bottom, 0.12, tone)
    // Positive u runs to the right seen from the sidewalk. Use an odd number
    // of bays for a centered entrance so the door straddles the midpoint.
    const entry = style.door ?? (appliances ? 'center' : undefined)
    const bays = Math.max(3, Math.round(width / 1.35))
    const panes = entry === 'center' && bays % 2 === 0 ? bays + 1 : bays
    const door = { left: 0, center: (panes - 1) / 2, right: panes - 1 }[entry] ?? (seed >>> 8) % panes
    const step = (width - 0.16) / panes
    for (let j = 0; j < panes; j++) {
      const a = -half + 0.12 + j * step,
        b = a + step - 0.08
      panel(a, b, 1.85, bottom - 0.09, 0.14, 0x425058)
      panel(a, b, j === door ? -0.59 : -0.26, 1.77, 0.14, [0x243642, 0x35303a, 0x2c4345][(j + seed) % 3])
      panel(a + 0.08, b - 0.08, 1.53, 1.58, 0.16, trim, 9)
      if (j === door) {
        panel(a + 0.11, a + 0.15, 0.18, 0.78, 0.19, 0xe5c58c)
        panel(a, b, -0.58, -0.45, 0.17, 0x92908b)
      } else {
        panel(a, b, -0.26, -0.19, 0.17, 0xb7aa95)
        const food = ['cafe', 'bakery', 'restaurant', 'fast_food', 'bar'].includes(kind)
        for (let k = 0; k < 4; k++) {
          const u = a + 0.06 + k * step * 0.21
          panel(
            u,
            u + step * 0.14,
            -0.18,
            0.02 + 0.28 * Math.sin((seed % 100) + j + k) ** 2,
            0.16,
            food ? 0xcb8848 : 0x77888c,
          )
        }
      }
    }
    if (appliances) {
      const doorCenter = (door + 0.5) * step - half + 0.08
      for (const x of [-2.72, -1.95, 2.44]) {
        if (Math.abs(x) + 0.34 > half || Math.abs(x - doorCenter) < step / 2 + 0.34) continue
        panel(x - 0.34, x + 0.34, -0.64, 1.19, 0.24, 0xb0b2b5)
        panel(x - 0.34, x + 0.34, 0.59, 0.625, 0.26, 0x393a41)
        panel(x - 0.3, x - 0.28, 0.22, 0.87, 0.27, 0x777980)
      }
    }
    if (awning !== 'none') {
      // Inset the canvas at both ends. Continue each stripe down the valance,
      // finishing with one narrow contrasting binding below the fold.
      const span = width - 0.28,
        strips = awning === 'striped' ? 2 * Math.round(span / 0.64) + 1 : 1,
        reach = 1.32
      for (let j = 0; j < strips; j++) {
        const a = span * (j / strips - 0.5),
          b = span * ((j + 1) / strips - 0.5),
          color = j % 2 ? trim : tone
        quad(
          [
            [a, 2.21, reach],
            [b, 2.21, reach],
            [b, bottom, d],
            [a, bottom, d],
          ],
          color,
          1.06,
        )
        panel(a, b, 2.06, 2.21, reach, color)
      }
      panel(-span / 2, span / 2, 2.03, 2.06, reach, trim)
    }
    label([-half, bottom, d], [half, bottom, d], [half, high, d], [-half, high, d])
    for (const h of [bottom, high])
      quad(
        [
          [-half, h, 0],
          [half, h, 0],
          [half, h, d],
          [-half, h, d],
        ],
        tone,
        h === bottom ? 0.55 : 1.1,
      )
    for (const u of [-half, half])
      quad(
        [
          [u, bottom, 0],
          [u, bottom, d],
          [u, high, d],
          [u, high, 0],
        ],
        tone,
        0.8,
      )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const body = mesh(m.pack(), material)
  body.add(new T.Mesh(g, new T.MeshBasicMaterial({ map, side: T.DoubleSide })))
  return body
}
