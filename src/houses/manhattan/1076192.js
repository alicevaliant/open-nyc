import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const wall = 0xb8aa90, pier = 0xd3c6ac, sill = 0x93836d, glass = 0x343f47

// A few bright panes in the 1933 exposure. Indices run from the east
// and from the bottom of each tier; only the near edge of the far flank is visible.
function shaft(f, x, bottom, top, levels, rise, z, lit) {
  const l = x - .53, r = x + .53
  const pane = z + .06, band = z + .16
  // The lower piers already meet the slots. At the setbacks the ribs
  // narrow, leaving the outer cheeks and both inner jambs visible.
  if (z) {
    for (const side of [-1, 1]) {
      const a = x + side * .53, b = x + side * .62
      panel(f, Math.min(a, b), bottom, Math.max(a, b), top, band, sill)
      for (const [edge, back] of [[a, pane], [b, z]]) {
        f.face([[edge, bottom, band], [edge, top, band], [edge, top, back], [edge, bottom, back]], sill, 0, .72)
      }
    }
  }
  if (!z) f.face([[l, bottom, z], [r, bottom, z], [r, bottom, band], [l, bottom, band]], sill, 0, .56)
  let last = bottom
  for (let j = 0; j <= levels; j++) {
    const y = j === levels ? top : bottom + (j + .2) * rise
    panel(f, l, last, r, y, band, sill, 0, .79)
    if (j) f.face([[l, last, pane], [r, last, pane], [r, last, band], [l, last, band]], sill, 0, .56)
    if (j === levels) break
    f.face([[l, y, band], [r, y, band], [r, y, pane], [l, y, pane]], wall)
    const on = lit === j
    panel(f, l, y, r, y + 1.65, pane, on ? 0xe7c997 : glass, on ? 9.25 : 9.375)
    if (z) panel(f, l, y + .78, r, y + .86, z + .09, wall)
    last = y + 1.65
  }
}

// One terrace face. Narrow vertical slots continue across the spandrel;
// carry the pale piers slightly past the edge of each parapet.
function terrace(f, l, r, bottom, top, depth, bays, levels, lights = {}, rear = 21) {
  const crown = depth === 8
  const z = -depth
  const pitch = crown ? 2.15 : (r - l - .8) / bays
  const start = (l + r - bays * pitch) / 2
  const rise = (top - bottom) / levels
  f.box(l, bottom, -rear, r, top, z, wall)
  f.box(l, top - .34, z, r, top, z + .31, sill)
  for (let i = 0; i < bays; i++) {
    const x = start + (i + .5) * pitch + (crown ? (i % 2 ? -.24 : .24) : 0)
    shaft(f, x, bottom, top - .34, levels, rise, z, lights[i])
  }
  for (let i = 0; i <= bays; i++) {
    const x = start + i * pitch
    const major = crown ? i % 2 === 0 : i === 0 || i === bays || i === 2 || i === bays - 2
    const w = depth === 0 ? pitch / 2 - .53 : major ? .38 : .16
    const face = z + (depth === 0 ? .24 : .19)
    f.box(Math.max(l + .02, x - w), bottom, z, Math.min(r - .02, x + w), top + (major ? .33 : .11), face, pier)
    if (major) f.box(x - .09, bottom, face, x + .09, top + .17, face + .08, wall)
  }
}

// Four interrupted ranks on the east return, not the continuous street ribs.
// Square the frame to the shell and stop at the lowest legible row.
function eastReturn(batch, [a, b]) {
  const end = rowFrame(batch, a, [a[0] - (b[1] - a[1]), a[1] + (b[0] - a[0])], -.68)
  for (const [bottom, top, levels] of [[42.75, 45.9, 1], [45.9, 51.4, 2], [51.4, 62.3, 4]]) {
    for (let j = 0; j < levels; j++) {
      const y = bottom + (j + .2) * (top - bottom) / levels
      for (const d of [20, 15, 7.7, 5.6]) panel(end, -d - .5, y, -d + .5, y + 1.65, .025, glass, 9.375)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -.68)
  const w = f.length
  eastReturn(batch, ring)
  // Low rear court within this part; the adjoining south wing stays mapped.
  const back = rowFrame(batch, ring[1], ring[2], -.68)
  f.box(0, -.5, -back.length, w, 7.4, 0, wall)
  f.box(0, 7.4, -back.length, 8, 62.3, -21, wall)
  for (const l of [0, w - 21]) {
    terrace(f, l, l + 21, 7.4, 42.75, 0, 9, 12, l ? {} : { 3: 11, 5: 6 })
    terrace(f, l, l + 21, 42.75, 45.9, 1.5, 9, 1, l ? { 0: 0 } : { 5: 0, 6: 0 })
    terrace(f, l, l + 21, 45.9, 51.4, 3, 9, 2, l ? {} : { 1: 1 })
    terrace(f, l, l + 21, 51.4, 62.3, 4.8, 9, 4, l ? {} : { 3: 1, 6: 1, 8: 1 })
    f.box(l, 56.72, -4.8, l + 21, 57, -4.43, sill)
  }
  terrace(f, 21, w - 21, 7.4, 40.3, 0, 10, 11)
  terrace(f, 21, w - 21, 40.3, 54.1, 1.8, 10, 5, { 6: 0, 7: 1, 8: 4 })
  terrace(f, 21, w - 21, 54.1, 57, 3, 10, 1)
  f.box(21, 57, -21, w - 21, 62.3, -15, wall)
  terrace(f, 21, w - 21, 57, 65.5, 6, 11, 3, { 6: 0, 7: 0, 9: 0 }, 15)
  terrace(f, 22, w - 22, 65.5, 74.14, 8, 6, 3, {}, 15)
}
