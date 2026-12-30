import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { roofCap } from '../../kit/roofs.js'

const charcoal = 0x41414a, joint = 0x252731, gold = 0xe0b42b
const panes = [0x93a9c1, 0x8499ad, 0x97adbf, 0x798da0]

// Course by course from the first full window row under the soffit.
// Yellow plate edges measured in preview pixels on the straightened rows.
const infill = [
  [[94, 101], [133, 142], [155, 164], [176, 179], [190, 195], [206, 214], [226, 236]],
  [[94, 101], [114, 120], [152, 161], [174, 181], [224, 229]],
  [[112, 120], [136, 142], [174, 179], [190, 195], [206, 211], [224, 230]],
  [[94, 101], [152, 164], [190, 198], [209, 214], [226, 237]],
  [[112, 120], [136, 142], [174, 182], [206, 211]],
  [[94, 101], [134, 142], [155, 164], [177, 179], [190, 195], [205, 214]],
  [[114, 120], [152, 161], [174, 182], [193, 198], [223, 230]],
  [[94, 98], [111, 120], [137, 143], [189, 195], [206, 211], [223, 230]],
  [[114, 117], [152, 164], [177, 178], [227, 237]],
  [[94, 98], [137, 143], [173, 182], [193, 195], [223, 230]],
  [[155, 164], [177, 179], [206, 214], [227, 237]],
  [[94, 101], [114, 121], [136, 139], [151, 161], [193, 198]],
  [[174, 179], [207, 212], [225, 230]],
  [[115, 117], [133, 138], [152, 164], [191, 198], [226, 237]],
  [[94, 98], [207, 211], [224, 231], [235, 237]],
  [[155, 164], [177, 180], [191, 196], [226, 237]],
  [[115, 121], [136, 139], [209, 211]],
  [[94, 98], [155, 162], [175, 180], [190, 195]],
  [[115, 117], [133, 139], [228, 237]],
  [[156, 162], [193, 195], [206, 212]],
  [[115, 117], [177, 179]],
  [[194, 199]],
  [[94, 98], [137, 142], [208, 213]],
  [[115, 116], [177, 179], [228, 237]],
  [[207, 212]],
  [[114, 116], [191, 197]],
  [[137, 140], [210, 213]],
  [[94, 98], [156, 162]],
]

// Glass bounds in the source image; the same corner plate turns over
// both facets, so its halves are cut separately at the map joint.
const bays = [
  [[102, 113, 3], [121, 133, 4], [143, 152, 3]],
  [[165, 174, 3], [183, 191, 3], [198, 206, 3], [215, 224, 3]],
  [[238, 245, 2]],
]
const seams = [94, 160, 237, 246]
const step = 3.42, top = 150.68

function beaver(f, side) {
  const w = f.length
  const x = p => (p - seams[side]) * w / (seams[side + 1] - seams[side])
  panel(f, 0, top - step, w, top, 0.025, joint)
  f.box(0, top - step - 0.08, 0, w, top - step + 0.22, 0.23, charcoal)
  for (let i = 0; i < 38; i++) {
    const h = top - (i + 1) * step, y = h - step
    f.box(0, y, 0, w, y + 0.12, 0.104, joint)
    const plates = infill[i] ?? []
    for (const [j, [a, b, count]] of bays[side].entries()) {
      let l = a, r = b
      for (const [start, end] of plates) {
        if (start < a) l = Math.max(l, end + 0.8)
        else r = Math.min(r, start - 0.8)
      }
      const tint = panes[(i + 3 * j + side) % panes.length]
      dividedLight(f, x(l), y + 0.45, x(r), h - 0.38, 0.042, tint, {
        trim: joint, bars: [{ columns: count, z: 0.095, half: 0.065 }],
      })
      panel(f, x(l), h - 0.54, x(r), h - 0.42, 0.108, joint)
      f.face([[x(l), y + 0.45, 0], [x(r), y + 0.45, 0],
        [x(r), y + 0.45, 0.12], [x(l), y + 0.45, 0.12]], joint)
    }
    for (const [a, b] of plates) {
      const left = Math.max(0, x(a)), right = Math.min(w, x(b))
      if (right > left) f.box(left, y + 0.03, -0.01, right, h - 0.03, 0.172, gold)
    }
  }
}

export function draw(batch, { ring }) {
  const grade = -0.68
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
    panel(f, 0, -1.32, f.length, top, 0, charcoal)
    if (i < 3) beaver(f, i)
    // Only carry a subdued floor rhythm onto the unmeasured returns.
    else if (i !== 14 && i !== 7) {
      const n = Math.max(1, Math.round(f.length / 3.7))
      for (let j = 0; j < n; j++) {
        for (let k = 0; k < 38; k++) {
          const y = top - (k + 2) * step
          panel(f, (j + 0.19) * f.length / n, y + 0.45, (j + 0.81) * f.length / n, y + step - 0.38, 0.032, 0x586979, 9.375)
        }
      }
    }
  }
  // Meet the three retained map crowns exactly at world y=150.
  const unit = TILE / 4096
  const frame = rowFrame(batch, [0, 0], [1, 0], grade)
  roofCap(frame, ring.map(([x, z]) => [x * unit, z * unit]), top, 0x595963)
}
