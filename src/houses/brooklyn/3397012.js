import { rowFrame } from '../../row-frame.js'

// Lawrence Street, looking east. The two planes have different bay rhythms;
// only the west face is read from the photograph.
export function draw(batch, spec) {
  const { face, box, length: w } = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { podium, rear, tower, pitch } = spec.fit
  const trim = 0x443c3b, shade = 0x2b2628, red = 0x934838, ochre = 0x996850
  const end = 0x837869, roof = 0x858382
  function pane(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  // The low roof extends to the east lot line. No full-height rear extrusion.
  const back = [[0.5, rear, -21.7], [w, rear, -21.7], [47.392, rear, -30.788], [0.757, rear, -31.249]]
  face(back, roof)
  for (let i = 1; i < 4; i++) {
    const [x, , z] = back[i], [u, , v] = back[(i + 1) % 4]
    face([[x, -0.36, z], [u, -0.36, v], back[(i + 1) % 4], back[i]], end)
  }
  box(0, -0.36, -21.72, w, podium, -0.19, end)
  const start = 0.22, right = 46.78
  const depth = x => -4.884 + 0.0193 * x
  const lip = podium + 46 * pitch
  for (const x of [start, right]) {
    const z = depth(x) + 0.04
    face([[x, podium, z], [x, lip, z], [x, lip, -21.61], [x, podium, -21.61]], end)
  }
  pane(start, podium, right, lip, -21.61, 0x72685f)
  face([[start, tower, depth(start) + 0.04], [right, tower, depth(right) + 0.04],
    [right, tower, -21.61], [start, tower, -21.61]], roof)
  sheet(start, tower, right, lip, -0.03, end)
  sheet(start, lip - 0.11, right, lip, 0.16, trim)
  box(19.1, tower, -18.5, 38.5, 151.2, -4.93, end)
  box(22.2, 151.2, -12.6, 37.4, 154.4, -5.06, roof)
  box(26.3, tower, -21.58, 32.9, 159.8, -12.7, 0x72685f)
  box(26.7, 154.4, -9.8, 31.4, 159.4, -5.87, 0x867e75)

  // Dark ground level is outside the crop. Extend the broad panel divisions
  // without adding doors or signs. Only the highest two rows are visible.
  const bay = w / 12
  pane(0, -0.36, w, 4.25, -0.14, 0x263137, 9.375)
  for (let i = 0; i < 12; i++) {
    const l = bay * i, r = l + bay - 1.03, mid = (l + r) / 2
    box(r, -0.36, -0.2, l + bay, 4.25, 0.065, 0x714337)
    box(mid - 0.04, 0, -0.18, mid + 0.04, 4.25, -0.02, trim)
    box(l, 3.07, -0.18, r, 3.19, -0.03, trim)
    for (let j = 0; j < 4; j++) {
      const y = 4.25 + j * 4, split = j % 2 ? 0.67 : 0.59
      pane(l, y, r, y + 4, -0.135, 0x81929a, 9.375)
      box(r, y, -0.21, l + bay, y + 4, -0.02, red)
      pane(r, y + 2.06, l + bay, y + 2.1, 0, trim)
      const flip = (i + j) % 2
      pane(flip ? l : mid, y, flip ? mid : r, y + 0.96, -0.1, j % 2 ? shade : ochre)
      for (const x of [l, mid, r]) box(x - 0.05, y, -0.16, x + 0.05, y + 4, 0.03, trim)
      for (const x of [l + split, mid + split]) {
        const sill = (x < mid) === Boolean(flip) ? 0.96 : 0
        pane(x, y + sill, x + 0.082, y + 2.87, -0.066, trim)
      }
      pane(l, y + 2.87, r, y + 2.99, -0.058, trim)
    }
  }
  for (let i = 0; i < 5; i++) {
    const y = 4.25 + 4 * i
    box(0, y - 0.11, -0.26, w, y + 0.12, 0.11, trim)
  }
  // Low roof with two raised shoulders and fine dark guard lines.
  for (const [l, r] of [[0.22, 9.4], [37.2, 46.78]]) {
    box(l, podium, -4.88, r, 23.19, -1.39, end)
    box(l, 23.19, -4.88, r, 25.98, -3.32, end)
    for (const [y, z] of [[22.76, -1.35], [25.57, -3.28]])
      for (let x = l + 0.23; x < r - 0.2; x += 0.31) pane(x, y - 0.65, x + 0.14, y, z, shade)
  }
  box(0, 21.23, -0.25, w, 21.32, -0.065, trim)
  for (let x = 0; x < w; x += 0.89) box(x, podium, -0.23, x + 0.045, 21.24, -0.09, trim)

  // Thin glazed curtain set on the measured skew, behind the near terrace.
  function sheet(l, y, r, h, offset, color, kind = 0) {
    const z = x => depth(x) + offset
    face([[l, y, z(l)], [r, y, z(r)], [r, h, z(r)], [l, h, z(l)]], color, kind)
  }
  for (let j = 0; j < 46; j++) {
    const y = podium + j * pitch, head = y + pitch
    sheet(start, y, right, head, 0.04, j % 3 ? 0x8b9fa7 : 0x94a4ab, 9.375)
    sheet(start, y, right, y + 0.83, 0.068, j % 2 ? red : ochre)
    sheet(19.47, y, 21.4, head, 0.09, 0x92b0c3, 9.375)
    for (let i = 0; i < 12; i++) {
      const l = start + (right - start) * i / 12, unit = (right - start) / 12
      const solid = (i + j) % 2 === 1
      const a = l + 1.16, b = l + 2.23
      if (solid && i !== 5) sheet(a, y, b, head, 0.108, i % 4 === 3 ? ochre : red)
      else sheet(a, y + 0.82, a + 0.06, head, 0.108, trim)
      sheet(l, y, l + 1.12, y + 0.81, 0.104, shade)
      for (const x of [l, b, l + unit - 0.81]) sheet(x, y, x + 0.075, head, 0.13, trim)
    }
    sheet(start, y, right, y + 0.154, 0.15, shade)
  }
}
