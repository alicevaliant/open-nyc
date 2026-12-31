import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

// Front Street: only the apron in front of the separate generated high slab.
export function draw(batch, spec) {
  const f = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { face, box, length: w } = f
  const { height, parapet, firstHead, pitch } = spec.fit
  const slate = 0x636c7d, seam = 0x434854, frame = 0xcac9c5, edge = 0xa6abb2

  // Meet the tower wall (6.088 m back) with a slight overlap, not a duplicate shell.
  const roof = [[0, height, -1.3], [w, height, -1.3], [w + 0.11, height, -6.11], [0.11, height, -6.11]]
  face(roof, 0x858991)
  for (const i of [1, 3]) {
    const [x, , z] = roof[i], [u, , v] = roof[(i + 1) % 4]
    face([[x, -0.38, z], [u, -0.38, v], roof[(i + 1) % 4], roof[i]], seam)
  }
  box(0, height - 0.03, -1.54, w, parapet, -1.3, slate)
  box(0, parapet - 0.06, -1.56, w, parapet, -1.25, edge)

  // Continuous slate piers with paired horizontal panel seams at each transom.
  for (const [l, r] of [[0, 1.53], [3.78, 5.54], [9.18, w]]) {
    box(l, -0.38, -1.52, r, height, -1.3, slate)
    if (r - l < 0.5) continue
    const x = (l + r) / 2
    panel(f, x, 0, x + 0.027, parapet - 0.06, -1.282, seam)
    for (let i = 0; i < 8; i++) {
      const sill = firstHead - i * pitch - 2.12
      for (const y of [sill, sill + 0.6]) panel(f, l, y, r, y + 0.027, -1.278, seam)
    }
  }

  // The right spandrels break over the second mullion, not at every light.
  // Continue the joint through the tall cap and line the recess behind it.
  function spandrel(l, y, r, h, joint) {
    if (joint === undefined) {
      box(l, y, -1.51, r, h, -1.26, frame)
      return
    }
    box(l, y, -1.51, joint - 0.022, h, -1.26, frame)
    box(joint + 0.022, y, -1.51, r, h, -1.26, frame)
    panel(f, joint - 0.022, y, joint + 0.022, h, -1.285, seam)
  }

  // Rectified at 90 px/m: inner bars span 12–14 px. The outermost
  // right stile is nearly as broad, unlike the slender jambs at the piers.
  for (const { l, r, bars, baseBars, right, glass } of [
    { l: 1.53, r: 3.78, bars: [2.97], baseBars: [2.91], right: 0.075, glass: [0x283d4b, 0x233745] },
    { l: 5.54, r: 9.18, bars: [6.68, 7.87], baseBars: [6.67, 7.87], right: 0.135, glass: [0x253947, 0x1d3040, 0x142436] },
  ]) {
    const cuts = [l, ...bars, r]
    for (let i = 0; i < 8; i++) {
      const head = firstHead - i * pitch, sill = head - 2.12
      spandrel(l, head, r, i ? head + pitch - 2.12 : parapet - 0.06, bars[1])
      box(l, head - 0.06, -1.51, r, head, -1.31, seam)
      for (const [j, color] of glass.entries()) {
        panel(f, cuts[j], sill, cuts[j + 1], head - 0.06, -1.46, color, i % 3 ? 9.375 : 9.25)
      }
      box(l, sill, -1.47, l + 0.065, head - 0.06, -1.305, frame)
      box(r - right, sill, -1.47, r, head - 0.06, -1.305, frame)
      for (const x of bars) box(x - 0.072, sill, -1.47, x + 0.072, head, -1.29, frame)
      box(l + 0.065, sill + 0.55, -1.47, r - right, sill + 0.65, -1.32, frame)
    }
    // The foot is cropped: continue the two axes without specifying an entrance.
    const bottom = firstHead - 7 * pitch - 2.12
    box(l, bottom - 0.64, -1.52, r, bottom, -1.26, frame)
    panel(f, l, -0.38, r, bottom - 0.64, -1.49, 0x253441, 9.375)
    for (const x of baseBars) box(x - 0.055, -0.38, -1.5, x + 0.055, bottom - 0.64, -1.32, seam)
    box(l, 3.17, -1.5, r, 3.28, -1.32, seam)
    box(l, -0.38, -1.52, r, 0.24, -1.31, seam)
  }
}
