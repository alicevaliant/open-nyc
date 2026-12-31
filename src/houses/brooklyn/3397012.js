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
    for (let j = 0; j < 2; j++) {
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
  // The first two transomed tiers below the terrace have different sashes.
  // Five paired groups lead into a broader, three-part light; regularize
  // the remaining run, cropped on the right, back to the mapped corner.
  const wide = 5 * bay, resume = wide + 5.65
  function podiumLight(i, upper) {
    const l = i <= 5 ? i * bay : resume + (i - 6) * (w - resume) / 6
    const next = i < 5 ? l + bay : resume + (i - 5) * (w - resume) / 6
    const r = next - 1.03, y = upper ? 16.25 : 12.25
    const pier = 0x78463b, bronze = 0x90704d
    pane(l, y, r, y + 4, -0.135, 0xa5b0b0, 9.375)
    box(r, y, -0.21, next, y + 4, -0.02, pier)
    pane(r, y + 2.87, next, y + 2.91, 0, trim)
    const edges = i === 5 ? [l, l + 1.43, r - 1.43, r] : [l, (l + r) / 2, r]
    for (const x of edges) box(x - 0.052, y, -0.16, x + 0.052, y + 4, 0.03, trim)
    box(l, y + 2.87, -0.14, r, y + 2.99, -0.026, trim)
    pane(l, y + 0.94, r, y + 1.03, -0.064, trim)
    for (let k = 0; k < edges.length - 1; k++) {
      const a = edges[k], b = edges[k + 1]
      const corner = i === 0 && k === 0
      const center = i === 5 && k === 1
      const accent = i === 5 ? k === (upper ? 2 : 0) : k === 1 - i % 2
      if (corner || center) pane(a, y, b, y + 0.96, -0.1, 0x98a9ac, 9.375)
      else pane(a, y, b, y + 0.96, -0.1, accent ? (upper ? shade : bronze) : pier)
      // The corner bar crosses the header and sill. Most lower groups
      // have only three body lights beneath paired transoms.
      let split = upper ? i !== 3 || k === 0 : accent
      if (i === 5) split = k !== 2
      if (corner || split) {
        const x = corner ? a + 0.56 : (a + b) / 2
        box(x - 0.045, y + (corner ? 0 : 1), -0.14, x + 0.045, y + (corner ? 4 : 2.88), -0.042, trim)
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    podiumLight(i, false)
    podiumLight(i, true)
  }
  for (let i = 0; i < 5; i++) {
    const y = 4.25 + 4 * i
    box(0, y - 0.11, -0.26, w, y + 0.12, 0.11, trim)
  }
  // Low roof with two raised shoulders and fine dark guard lines.
  for (const [l, r] of [[0.22, 9.4], [37.2, 46.78]]) {
    box(l, podium, -4.88, r, 23.19, -1.39, end)
    box(l, 23.19, -4.88, r, 25.98, -3.32, end)
    for (const [y, z] of [[23.19, -1.39], [25.98, -3.32]]) {
      box(l, y - 0.23, z - 0.06, r, y, z + 0.13, 0x95795b)
      box(l, y - 0.06, z + 0.08, r, y + 0.08, z + 0.16, trim)
    }
    for (const [y, z] of [[22.76, -1.35], [25.57, -3.28]])
      for (let x = l + 0.23; x < r - 0.2; x += 0.31) pane(x, y - 0.65, x + 0.14, y, z, shade)
  }
  for (const y of [12.25, 16.25, 20.25]) box(0, y + 0.02, 0.1, w, y + 0.12, 0.16, 0x997e61)
  box(0, 21.23, -0.25, w, 21.32, -0.065, trim)
  for (let x = 0; x < w; x += 0.89) box(x, podium, -0.23, x + 0.045, 21.24, -0.09, trim)

  // Thin glazed curtain set on the measured skew, behind the near terrace.
  function sheet(l, y, r, h, offset, color, kind = 0) {
    const z = x => depth(x) + offset
    face([[l, y, z(l)], [r, y, z(r)], [r, h, z(r)], [l, h, z(l)]], color, kind)
  }
  // The dark foot panels stay in vertical pairs while the red piers
  // switch phase. Two bands of glass interrupt both rhythms.
  const feet = [0.22, 2.45, 7.93, 10.22, 14.25, 21.56, 25.64, 28.06, 35.56, 38.1, 43.0]
  const piers = [[5.24, 13.05, 23, 30.97, 40.2], [1.38, 9.14, 17, 26.99, 37.01]]
  // Carry the jambs that run through the spandrels in one piece.
  const jambs = [1.36, 2.4, 9.14, 10.18, 19.5, 21.45, 26.99, 28.03, 33.45, 35.43, 37.01, 38.05, 46.68]
  for (const x of jambs) sheet(x - 0.05, podium, x + 0.05, lip, 0.13, trim)
  const seams = [0.28, 3.8, 4.48, 5.22, 6.25, 6.95, 7.76, 8.42, 10.87, 11.65, 12.32, 13.05, 14.1,
    14.83, 15.58, 16.22, 17, 18.04, 18.72, 20.2, 22.15, 23, 24.04, 24.71, 25.57, 26.2,
    28.68, 29.45, 30.11, 30.97, 32.01, 32.7, 34.16, 36.16, 38.72, 39.48, 40.2, 41.24, 42,
    42.94, 44.2, 45.41]
  for (let j = 0; j < 46; j++) {
    const y = podium + j * pitch, head = y + pitch
    sheet(start, y, right, head, 0.04, j % 3 ? 0x92a1a6 : 0x9fa9ab, 9.375)
    sheet(start, y, right, y + 0.92, 0.068, j % 2 ? red : ochre)
    for (const x of [8.5, 26.5]) sheet(x, y, x + 6.4, y + 0.92, 0.08, j % 2 ? ochre : red)
    for (const x of [19.5, 33.45]) sheet(x, y, x + 2, head, 0.09, 0x92b0c3, 9.375)
    for (const x of feet) sheet(x, y, x + 1.18, y + 0.92, 0.104, shade)
    for (const x of piers[j % 2]) sheet(x, y, x + 1.02, head, 0.108, red)
    for (const x of seams) sheet(x - 0.043, y + 0.89, x + 0.043, head, 0.13, trim)
    sheet(start, y, right, y + 0.154, 0.15, shade)
  }
}
