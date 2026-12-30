import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { TILE } from '../../geo.js'

const grade = -0.68, stone = 0xd7cdbb, belt = 0xaa9f91, reveal = 0x333b43
const blue = [0x517893, 0x547e98, 0x4d7591, 0x587e96]
const seam = 0x263d50, silver = 0x91acb7

// Two glass shafts per end. Each cap flares from the folded head of its shaft.
function shaft(f, l, r, y, pitch) {
  const section = (level, cap) => [l, l + 1.1, r - 1.1, r].map((x, i) =>
    [x, level, cap ? 1.26 : i === 1 || i === 2 ? 1.04 : 0.07])
  function wrap(low, high, color, glass = false, cap = false) {
    const a = section(low), b = section(high, cap)
    for (let i = 0; i < 3; i++) {
      f.face([a[i], a[i+1], b[i+1], b[i]], color, glass ? 9.375 : 0, [0.7, 1, 0.84][i])
    }
  }
  for (let i = 0; i < 7; i++) {
    const top = y + pitch
    wrap(y, top - 1.55, blue[i % 4], true)
    wrap(top - 1.55, top - 1, belt)
    wrap(top - 1, top, stone)
    y = top
  }
  wrap(y, y + 1.26, stone, false, true)
  f.box(l, y + 1.26, -0.02, r, y + 4.1, 1.26, stone)
  panel(f, l, y + 1.65, r, y + 3.38, 1.28, blue[1], 9.375)
}

// Use continuous glass strips behind fine relief, rather than making a
// separate pane for every half-storey of this forty-storey-high grid.
function curtain(f, l, r, { change, pitch }) {
  const start = change - 31 * pitch
  for (let i = -31; i < 8; i++) {
    const y = change + pitch * i, h = y + pitch
    panel(f, l, y, r, h, 0.02, blue[(i + 32) % 4], 9.375)
    panel(f, l, h - 0.16, r, h, 0.071, seam)
    panel(f, l, y + 1.93, r, y + 2.02, 0.056, seam)
  }
  for (let i = 0; i <= 18; i++) {
    const x = l + (r - l) * i / 18
    f.box(x - 0.06, start, 0, x + 0.06, change + pitch * 8, 0.15, seam)
    panel(f, x - 0.052, start, x - 0.009, change + pitch * 8, 0.16, silver)
    if (i < 18) {
      const y = change - pitch, d = (r - l) / 18
      f.face([[x,y,0.08],[x+d,y,0.08],[x+d,y+1.86,0.08]], reveal)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const { shoulder, pitch, change } = fit
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
    const w = f.length, main = i % 3 === 0
    const edge = 10.45, start = change - 31 * pitch
    panel(f, 0, -1.32, w, shoulder, 0, reveal)
    if (main) curtain(f, edge, w - edge, fit)

    // Mitre the bands at both outer and re-entrant corners of the cross.
    function course(l, r, y, h, depth, color, underside, corniceTop) {
      const a = l === 0 ? (i % 3 === 2 ? depth : -depth) : l
      const b = r === w ? w + (i % 3 === 1 ? -depth : depth) : r
      panel(f, a, y, b, h, depth, color)
      if (underside) f.face([[l,y,0],[r,y,0],[b,y,depth],[a,y,depth]], underside)
      if (corniceTop) f.face([[l,h,0],[a,h,depth],[b,h,depth],[r,h,0]], stone)
    }
    for (const [l,r] of main ? [[0,edge],[w-edge,w]] : [[0,w]]) {
      panel(f, l, start, r, change, 0.03, main ? blue[1] : blue[2], 9.375)
      const panes = main ? 7 : 3
      for (let j = 1; j < panes; j++) {
        const x = l + j * (r-l) / panes
        panel(f, x-0.065, start, x+0.065, change, 0.08, seam)
      }
      for (let j = 0; j < 31; j++) {
        const h = change - j * pitch
        course(l, r, h-1.52, h-0.95, 0.37, belt, reveal)
        course(l, r, h-0.95, h, 0.37, stone, null, true)
        const x = l === 0 ? r : l
        if (main) f.face([[x,h-1.52,0],[x,h-1.52,0.37],[x,h,0.37],[x,h,0]], belt)
      }
      if (main) {
        shaft(f, l, l + edge/2, change, pitch)
        shaft(f, l + edge/2, r, change, pitch)
      } else {
        panel(f, l, change, r, change + 8*pitch, 0.04, blue[0], 9.375)
        for (let j = 1; j <= 16; j++) {
          const h = change + j * pitch / 2
          panel(f, l, h - 0.15, r, h, 0.09, seam)
        }
      }
    }
    course(0, w, shoulder - 8, shoulder - 6.9, 1.12, stone, seam)
    course(0, w, shoulder - 6.9, shoulder - 4.35, 1.12, reveal)
    course(0, w, shoulder - 4.35, shoulder - 3, 1.36, belt, seam)
    course(0, w, shoulder - 3, shoulder, 1.36, stone, null, true)
  }
  // The inset 225 and 227 m parts already occupy the middle of this roof.
  const [a,b] = ring
  const dx = b[0] - a[0], dz = b[1] - a[1], k = TILE / 4096 / Math.hypot(dx,dz)
  const plan = ring.map(([x,z]) => [((x-a[0])*dx + (z-a[1])*dz)*k, ((z-a[1])*dx - (x-a[0])*dz)*k])
  roofCap(rowFrame(batch, a, b, grade), plan, shoulder, belt)
}
