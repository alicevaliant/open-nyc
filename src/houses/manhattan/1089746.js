import { rowFrame } from '../../row-frame.js'

// Front Street: only the apron in front of the separate generated high slab.
export function draw(batch, spec) {
  const { face, box, length: w } = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { height, parapet, firstHead, pitch } = spec.fit
  const panel = 0x636c7d, seam = 0x434854, frame = 0xcac9c5, edge = 0xa6abb2
  const rect = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)

  // Meet the tower wall (6.088 m back) with a slight overlap, not a duplicate shell.
  const roof = [[0, height, -1.3], [w, height, -1.3], [w + 0.11, height, -6.11], [0.11, height, -6.11]]
  face(roof, 0x858991)
  for (const i of [1, 3]) {
    const [x, , z] = roof[i], [u, , v] = roof[(i + 1) % 4]
    face([[x, -0.38, z], [u, -0.38, v], roof[(i + 1) % 4], roof[i]], seam)
  }
  box(0, height - 0.03, -1.54, w, parapet, -1.3, panel)
  box(0, parapet - 0.06, -1.56, w, parapet, -1.25, edge)

  // Continuous slate piers with paired horizontal panel seams at each transom.
  for (const [l, r] of [[0, 1.53], [3.78, 5.54], [9.18, w]]) {
    box(l, -0.38, -1.52, r, height, -1.3, panel)
    if (r - l < 0.5) continue
    const x = (l + r) / 2
    rect(x, 0, x + 0.027, parapet - 0.06, -1.282, seam)
    for (let i = 0; i < 8; i++) {
      const sill = firstHead - i * pitch - 2.12
      for (const y of [sill, sill + 0.6]) rect(l, y, r, y + 0.027, -1.278, seam)
    }
  }
  for (const [l, r, bars] of [[1.53, 3.78, [2.91]], [5.54, 9.18, [6.67, 7.87]]]) {
    for (let i = 0; i < 8; i++) {
      const head = firstHead - i * pitch, sill = head - 2.12
      box(l, head, -1.51, r, i ? head + pitch - 2.12 : parapet - 0.06, -1.26, frame)
      box(l, head - 0.06, -1.51, r, head, -1.31, seam)
      rect(l, sill, r, head - 0.06, -1.46, 0x263949, i % 3 ? 9.375 : 9.25)
      for (const x of bars) box(x - 0.055, sill, -1.47, x + 0.055, head, -1.29, frame)
      box(l, sill + 0.55, -1.47, r, sill + 0.65, -1.32, edge)
      if (r > 8) rect(7.85, head, 7.89, i ? head + 0.49 : parapet - 0.06, -1.245, edge)
    }
    // The foot is cropped: continue the two axes without specifying an entrance.
    const bottom = firstHead - 7 * pitch - 2.12
    box(l, bottom - 0.64, -1.52, r, bottom, -1.26, frame)
    rect(l, -0.38, r, bottom - 0.64, -1.49, 0x253441, 9.375)
    for (const x of bars) box(x - 0.055, -0.38, -1.5, x + 0.055, bottom - 0.64, -1.32, seam)
    box(l, 3.17, -1.5, r, 3.28, -1.32, seam)
    box(l, -0.38, -1.52, r, 0.24, -1.31, seam)
  }
}
