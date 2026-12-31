import earcut from 'earcut'
import { archHead } from '../../kit/arches.js'
import { roundel } from '../../kit/roundels.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const cream = 0xd6cdbd, edge = 0xeee4cd, shade = 0xa49485, stone = 0xb8ab99
const muntin = 0x3e505e
const iron = 0x3a3634, sill = 0x6b5d53, glass = 0x48647b, blue = 0x457897

// The through-lot address is on West 41st Street. Only the broad northern
// shaft is in this ring. The 60 m wing and both crown parts stay in the map.
export function draw(batch, { ring, fit }) {
  const { face, box, length: w } = rowFrame(batch, ring[0], ring[1], -0.68)
  const [[a, b], [c, d]] = ring
  const scale = w / ((c - a) ** 2 + (d - b) ** 2)
  const plan = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * scale,
    ((z - b) * (c - a) - (x - a) * (d - b)) * scale,
  ])
  const pt = ([x, z], y) => [x, y, z]
  const { shoulder, parapet, sideRows } = fit
  face(plan.map(p => pt(p, shoulder)), 0x938779, 5)
  for (let i = 1; i < 4; i++) {
    const p = plan[i], q = plan[(i + 1) % 4]
    face([pt(p, -0.65), pt(q, -0.65), pt(q, shoulder), pt(p, shoulder)], stone, 0, 0.88)
  }
  // Bring the central support up to the exact map stack base (world y=82).
  const joint = [[4.65, 0], [19.67, 0], [19.67, -6.42], [24.56, -6.42],
    [24.56, -22.2], [19.67, -22.2], [19.67, -27.7], [4.65, -27.7],
    [4.65, -22.2], [0.09, -22.2], [0.09, -6.42], [4.65, -6.42]]
  for (let i = 0; i < joint.length; i++) {
    const p = joint[i], q = joint[(i + 1) % joint.length]
    face([pt(p, shoulder), pt(q, shoulder), pt(q, 82.68), pt(p, 82.68)], cream)
  }
  const cap = earcut(joint.flat())
  for (let j = 0; j < cap.length; j += 3)
    face(cap.slice(j, j + 3).map(i => pt(joint[i], 82.68)), stone, 5)

  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  const arc = (x, y, r, i) => [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16)]
  const wall = [[0, -0.66], [w, -0.66], [w, shoulder], [0, shoulder]], holes = []
  function recess(x, y, r, head, z, color, rounded = false) {
    const path = [[x - r, y], [x + r, y], [x + r, head]]
    if (rounded) for (let i = 1; i < 16; i++) path.push(arc(x, head, r, i))
    path.push([x - r, head])
    holes.push(wall.length)
    wall.push(...path)
    for (let i = 0; i < path.length; i++) {
      const a = path[i], b = path[(i + 1) % path.length]
      const light = i === 0 ? 1 : i === 1 ? 0.78 : i === path.length - 1 ? 0.67 : 0.55
      face([[...a, 0], [...b, 0], [...b, z], [...a, z]], shade, 0, light)
      // The shaft lights are divided into separate courses below.
      if (color != null) face([[...a, z], [...b, z], [x, (y + head) / 2, z]], color, 9.375)
    }
  }
  // Narrow flanks. Keep the blank base behind the independent street canopy.
  for (const x of [2.68, 22.02]) {
    for (const [i, y] of sideRows.entries()) {
      const r = i === 0 ? 0.89 : i === 15 ? 1.23 : 0.77
      const h = i < 4 ? 1.16 : i > 15 ? 0.87 : 1.07
      recess(x, y - h, r, y + h, -0.23, glass)
      for (const l of [x - r, x + r - 0.13]) panel(l, y - h, l + 0.13, y + h, -0.2, 0x39414a)
      panel(x - r, y - 0.06, x + r, y + 0.06, -0.18, iron)
      panel(x - r, y + h - 0.13, x + r, y + h, -0.18, iron)
      box(x - r - 0.06, y - h - 0.1, 0, x + r + 0.06, y - h, 0.11, edge)
    }
    for (const s of [-1, 1]) {
      const p = x + s * 1.06
      box(p - 0.11, 5.06, 0, p + 0.11, 7.94, 0.15, stone)
    }
    box(x - 1.42, 7.84, 0, x + 1.42, 8, 0.34, shade)
    // A recessed triangle under two overhanging slopes, not two floating faces.
    face([[x - 1.42, 8, 0.16], [x + 1.42, 8, 0.16], [x, 8.55, 0.16]], stone)
    for (const s of [-1, 1]) {
      const end = x + s * 1.42
      face([[end, 8, 0.16], [x, 8.55, 0.16], [x, 8.55, 0.4], [end, 8, 0.4]], sill, 0, 0.65)
      face([[end, 8, 0.4], [x, 8.55, 0.4], [x, 8.68, 0.4], [end, 8.13, 0.4]], shade)
      face([[end, 8.13, 0.4], [x, 8.68, 0.4], [x, 8.68, 0], [end, 8.13, 0]], edge)
      face([[end, 8, 0], [end, 8.13, 0], [end, 8.13, 0.4], [end, 8, 0.4]], shade)
    }
    for (const y of [63.14, 70.97]) box(x - 2.4, y, 0, x + 2.4, y + 0.38, 0.46, edge)
  }
  // Shallow stone bed joints on the window piers, stopping at the reveals.
  for (const x of [2.68, 22.02]) {
    for (let y = 8.92; y < 63; y += 0.76) {
      panel(x - 2.21, y, x - 0.79, y + 0.026, 0.03, stone)
      panel(x + 0.79, y, x + 2.21, y + 0.026, 0.03, stone)
    }
  }
  for (const x of fit.axes) {
    // First three arches span two rows, with a narrower central light.
    recess(x, 5.18, 2.06, 10, -0.43, 0x353f48, true)
    archHead({ face }, { x, spring: 10, radius: 2.06, segments: 16 }, ({ band }) => {
      band(-0.13, -0.39, -0.13, -0.19, iron)
      band(-0.13, -0.19, 0, -0.16, sill)
      band(0, 0, 0, 0.12, sill)
      band(0, 0.12, 0.15, 0.17, edge)
      band(0.15, 0.17, 0.26, 0.12, shade)
      band(0.26, 0.12, 0.26, 0, shade)
    })
    for (const dx of [-1.98, 1.98]) box(x + dx - 0.06, 5.18, -0.43, x + dx + 0.06, 10.05, -0.12, sill)
    for (const dx of [-0.71, 0.71]) {
      box(x + dx - 0.105, 5.18, -0.41, x + dx + 0.105, 11.88, -0.16, sill)
      box(x + dx - 0.055, 5.18, -0.16, x + dx + 0.055, 11.83, -0.07, stone)
    }
    for (const y of [7.91, 9.28]) box(x - 2.06, y, -0.42, x + 2.06, y + 0.16, -0.11, stone)
    for (const s of [-1, 1]) {
      const a = x + s * 0.92
      recess(a, 13.76, 0.81, 15.81, -0.32, glass)
      sashFrame({ face, box }, a - 0.81, 13.76, a + 0.81, 15.81, {
        stiles: [0.14, -0.31, -0.09, iron], rails: [0.12, -0.3, -0.08, sill],
        at: [13.76, 15.69], inset: 0.14,
      })
      box(a - 0.05, 13.88, -0.31, a + 0.05, 15.69, -0.21, muntin)
      // A circular boss in each of the six blind lunettes.
      archHead({ face }, { x: a, spring: 15.88, radius: 0.77, segments: 10 }, ({ band, fan }) => {
        fan(0.04, stone)
        band(0, 0.04, 0.04, 0.16, sill)
        band(0.04, 0.16, 0.12, 0, shade)
      })
      roundel({ face }, { x: a, y: 16.25, segments: 12 }, ({ band, disc }) => {
        band(0.32, 0.04, 0.26, 0.13, sill)
        band(0.26, 0.13, 0.19, 0.07, cream)
        band(0.19, 0.07, 0.14, 0.18, shade)
        disc(0.14, 0.18, stone)
      })
      box(a - 0.87, 15.8, 0, a + 0.87, 15.9, 0.12, sill)
    }
    // Twelve window tiers share a single arched reveal. The spandrels,
    // narrow transoms and mullions stand separately forward of the glass.
    recess(x, 17.27, 1.87, 63.34, -0.41, null, true)
    archHead({ face }, { x, spring: 63.34, radius: 1.87, segments: 16 }, ({ band, fan }) => {
      fan(-0.41, blue, 9.375)
      band(-0.13, -0.4, -0.13, -0.15, iron)
      band(-0.13, -0.15, 0, -0.15, iron)
      band(0, 0, 0, 0.16, shade)
      band(0, 0.16, 0.23, 0.22, edge)
      band(0.23, 0.22, 0.32, 0, shade)
    })
    // Cool and warm bands at the bottom of the first lights and one
    // narrow bright line across the fifth row in the October view.
    let bottom = 17.27
    function glazing(top, color) {
      panel(x - 1.87, bottom, x + 1.87, top, -0.41, color, 9.375)
      bottom = top
    }
    const left = x === fit.axes[0]
    if (left) {
      glazing(18.18, 0xa58a60)
      glazing(18.47, 0xf1cf8b)
    } else {
      glazing(18.18, 0x99b5c6)
    }
    glazing(19.6, left ? 0x69645b : 0x6a93ad)
    glazing(28, left ? 0x334b5e : blue)
    glazing(33.38, blue)
    glazing(33.76, 0xbec8c8)
    glazing(63.34, blue)
    box(x - 0.11, 17.27, -0.41, x + 0.11, 65.2, -0.13, iron)
    for (const dx of [-1.8, 1.8]) box(x + dx - 0.065, 17.27, -0.41, x + dx + 0.065, 63.34, -0.15, iron)
    // From the bottom up: tall lights, dark spandrel, then a narrow
    // glazed strip just below the next sill. Pitches shorten up the shaft.
    const rail = (y) => {
      const l = x - 1.74, r = x + 1.74, h = y + 0.19
      face([[l, y, -0.41], [r, y, -0.41], [r, y, -0.21], [l, y, -0.21]], iron, 0, 0.63)
      panel(l, y, r, h, -0.21, iron)
      face([[l, h, -0.21], [r, h, -0.21], [r, h, -0.41], [l, h, -0.41]], sill)
    }
    const sills = [17.28, 21.2, 25.2, 29.1, 33, 37, 40.9, 44.75, 48.4, 52.1, 55.85, 59.5, 63.15]
    rail(sills[0])
    for (let i = 1; i < sills.length; i++) {
      const y = sills[i], head = sills[i - 1] + (y - sills[i - 1]) * 0.58
      rail(head)
      panel(x - 1.74, head + 0.19, x + 1.74, y - 0.65, -0.35, 0x283545)
      rail(y - 0.65)
      rail(y)
    }
    for (const dx of [-1.31, -0.67, 0.67, 1.31])
      box(x + dx - 0.047, 17.27, -0.39, x + dx + 0.047, 63.34, -0.28, muntin)
    for (const y of [68.04, 73.72]) {
      const h = y === 68.04 ? 0.95 : 1.84
      recess(x, y - h, 1.56, y + h, -0.31, glass)
      panel(x - 0.09, y - h, x + 0.09, y + h, -0.18, iron)
      box(x - 1.69, y - h - 0.17, 0, x + 1.69, y - h, 0.23, edge)
    }
  }
  const triangles = earcut(wall.flat(), holes)
  for (let i = 0; i < triangles.length; i += 3)
    face(triangles.slice(i, i + 3).map(j => [...wall[j], 0]), cream)
  for (const x of [5.39, 10.05, 14.71, 19.37]) {
    // The wide piers carry through the level of the paired small lights.
    // Each side of the shaft steps back to a dark line at the reveal.
    box(x - 0.37, 13.65, 0, x + 0.37, 17.02, 0.15, stone)
    box(x - 0.24, 17.29, 0, x + 0.24, 63.25, 0.19, edge)
    for (const s of [-1, 1]) {
      const a = x + s * 0.24, b = x + s * 0.45
      face([[a, 17.29, 0.14], [b, 17.29, 0], [b, 62.87, 0], [a, 62.87, 0.14]], stone, 0, s < 0 ? 0.94 : 0.77)
    }
    box(x - 0.41, 62.87, 0, x + 0.41, 63.31, 0.25, stone)
  }
  // Only the two inner spandrels have roundels below the belt.
  for (const x of [10.05, 14.71]) {
    roundel({ face }, { x, y: 12.07, segments: 16 }, ({ band, disc }) => {
      band(0.39, 0, 0.29, 0.14, edge)
      band(0.29, 0.14, 0.26, 0.06, sill)
      disc(0.26, 0.06, shade)
    })
  }
  box(5.05, 12.58, 0, 19.72, 13.44, 0.12, stone)
  // Small circular reliefs flank the plain middle of the frieze. Only
  // the extent of the runs is clear; regularize pitch about the center.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = fit.axes[1] + side * (3.27 + i * 0.56)
      roundel({ face }, { x, y: 13.01, segments: 10 }, ({ band, disc }) => {
        band(0.24, 0.12, 0.18, 0.21, shade)
        band(0.18, 0.21, 0.1, 0.145, cream)
        disc(0.1, 0.145, sill)
      })
    }
  }
  for (const y of [13.41, 17.02]) {
    box(5.05, y - 0.12, 0, 19.72, y, 0.23, shade)
    box(4.94, y, 0, 19.82, y + 0.24, 0.43, sill)
  }
  for (const y of [66.38, 78.86]) {
    box(0, y, 0, w, y + 0.2, 0.48, shade)
    box(0, y + 0.2, 0, w, y + 0.51, 0.64, edge)
  }
  box(0, shoulder, -0.38, w, parapet, 0.31, stone)
}
