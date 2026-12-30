import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const wall = 0xb8aa90, pier = 0xd3c6ac, sill = 0x93836d, glass = 0x343f47

// One terrace face. Narrow vertical slots continue across the spandrel;
// carry the pale piers slightly past the edge of each parapet.
function terrace(f, l, r, bottom, top, depth, bays, levels, rear = 21) {
  const crown = depth === 8
  const z = -depth
  const pitch = (r - l - .8) / bays
  const rise = (top - bottom) / levels
  f.box(l, bottom, -rear, r, top, z, wall)
  f.box(l, top - .34, z, r, top, z + .31, sill)
  for (let i = 0; i < bays; i++) {
    const x = l + .4 + (i + .5) * pitch + (crown ? (i % 2 ? -.5 : .5) : 0)
    panel(f, x - .62, bottom + .17, x + .62, top - .4, z + .03, sill)
    for (let j = 0; j < levels; j++) {
      const y = bottom + (j + .2) * rise
      panel(f, x - .53, y, x + .53, y + 1.65, z + .06, glass, 9.375)
      panel(f, x - .53, y + .78, x + .53, y + .86, z + .09, wall)
    }
  }
  for (let i = 0; i <= bays; i++) {
    const x = l + .4 + i * pitch
    const major = crown ? i % 2 === 0 : i === 0 || i === bays || i === 2 || i === bays - 2
    const w = major ? .38 : .16
    f.box(x - w, bottom, z, x + w, top + (major ? .33 : .11), z + .19, pier)
    if (major) f.box(x - .09, bottom, z + .19, x + .09, top + .17, z + .27, wall)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -.68)
  const w = f.length
  // Low rear court within this part; the adjoining south wing stays mapped.
  const back = rowFrame(batch, ring[1], ring[2], -.68)
  f.box(0, -.5, -back.length, w, 7.4, 0, wall)
  f.box(0, 7.4, -back.length, 8, 62.3, -21, wall)
  for (const l of [0, w - 21]) {
    terrace(f, l, l + 21, 7.4, 42.75, 0, 9, 12)
    terrace(f, l, l + 21, 42.75, 45.9, 1.5, 9, 1)
    terrace(f, l, l + 21, 45.9, 51.4, 3, 9, 2)
    terrace(f, l, l + 21, 51.4, 62.3, 4.8, 9, 4)
    f.box(l, 56.72, -4.8, l + 21, 57, -4.43, sill)
  }
  terrace(f, 21, w - 21, 7.4, 40.3, 0, 10, 11)
  terrace(f, 21, w - 21, 40.3, 54.1, 1.8, 10, 5)
  terrace(f, 21, w - 21, 54.1, 57, 3, 10, 1)
  f.box(21, 57, -21, w - 21, 62.3, -15, wall)
  terrace(f, 21, w - 21, 57, 65.5, 6, 11, 3, 15)
  terrace(f, 22, w - 22, 65.5, 74.14, 8, 6, 3, 15)
}
