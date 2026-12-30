import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { curtainGrid } from '../../kit/curtain.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'

const grade = -0.68
const sill = 7.7, rim = 157.3, pitch = (rim - sill) / 40
const levels = Array.from({ length: 36 }, (_, i) => sill + (i + 1) * pitch)
const head = levels.at(-1)
const bronze = 0x483932, flange = 0x281f1b, glint = 0xb89772
const panes = [0x806e5e, 0x897864, 0x746458, 0x786957, 0x8f8070]
const shade = [0x3b424b, 0x343c45, 0x383b40, 0x464950, 0x464244]

function elevation(f, side) {
  const w = f.length
  const count = [30, 18, 6, 6, 18, 6, 6, 18][side]
  const bays = Array.from({ length: count + 1 }, (_, i) => w * i / count)
  const front = side === 0
  const tint = front ? panes : shade
  const apron = front ? 0xbaa38b : 0x443d38
  // The shared rear edges turn into generated low wings. Start the repeated
  // lights one floor inside their roofs, without adding a second podium.
  const skip = side === 4 ? 8 : side >= 2 && side <= 6 ? 3 : 0
  const bottom = skip ? levels[skip - 1] : sill
  if (!skip) {
    panel(f, 0, -1.5, w, sill, 0, 0x322f2c, 9.375)
    for (let i = 0; i <= count; i += 3) {
      const x = bays[i]
      f.box(x - 0.11, -1, -0.02, x + 0.11, sill, 0.1, bronze)
    }
  } else {
    panel(f, 0, -1.5, w, bottom, -0.025, bronze)
  }
  panel(f, 0, bottom - 0.52, w, bottom + 0.52, 0.055, apron)
  curtainGrid(f, {
    bays, levels: levels.slice(skip), bottom, z: 0.012,
    glass: (col, row) => tint[(col * 7 + row * 3 + Math.floor(col / 3) * row) % tint.length],
    rail(y) {
      panel(f, 0, y - 0.54, w, y + 0.54, 0.055, apron)
      panel(f, 0, y - 0.56, w, y - 0.45, 0.068, bronze)
    },
    mullion: { half: 0.047, back: -0.008, front: 0.19, color: flange },
  })
  // A dark screen replaces the regular spandrels at the head. The narrow
  // projecting blades continue through it, with a brighter outer flange.
  panel(f, 0, head + 0.54, w, rim, 0.012, 0x37302e)
  for (const x of bays) {
    panel(f, x - 0.088, bottom, x + 0.088, rim, 0.202, bronze)
    panel(f, x - 0.088, bottom, x - 0.048, rim, 0.216, glint)
    f.face([[x, head, 0], [x, head, 0.2], [x, rim, 0.2], [x, rim, 0]], flange)
  }
  if (!skip) {
    for (const x of [0.2, w - 0.2]) {
      f.box(x - 0.083, -1, -0.02, x + 0.083, rim, 0.145, flange)
      panel(f, x - 0.036, 0, x + 0.036, rim, 0.158, glint)
    }
  }
}

export function draw(batch, { ring }) {
  for (let i = 0; i < ring.length; i++) {
    elevation(rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade), i)
  }
  const [a, b] = ring
  const f = rowFrame(batch, a, b, grade)
  const scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / f.length, v = (b[1] - a[1]) * scale / f.length
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((z - a[1]) * u - (x - a[0]) * v) * scale,
  ])
  roofCap(f, plan, rim, 0x584e46)
  f.box(12, rim - 0.1, -29, 27, 160.5, -12, 0x756d63)
  f.box(12.1, 160.45, -16, 26.9, 161.92, -12.1, 0x878079)
}
