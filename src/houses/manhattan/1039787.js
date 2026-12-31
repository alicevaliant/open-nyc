import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { roundel } from '../../kit/roundels.js'
import { sweptRail } from '../../kit/profiles.js'
import { bars } from '../../kit/bars.js'
import { dividedLight } from '../../kit/windows.js'
import { roofCap } from '../../kit/roofs.js'
import { cappedSteps } from '../../kit/entrances.js'

const pale = 0xe1dbcf, cast = 0xcfc6b9, recess = 0x887e73, bronze = 0x483f39
const shadow = 0x342f30, silver = 0xbfb8aa, grey = 0x918e85

// The screen is shared with 319. Stop the ribs at the BIN boundary.
export function draw(batch, spec) {
  const [a, b, c, d] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  const { length: w, face, box } = f
  const k = TILE / 4096
  const u = (b[0] - a[0]) * k / w, v = (b[1] - a[1]) * k / w
  const local = ([x, z]) => [k * ((x-a[0])*u + (z-a[1])*v), k * ((z-a[1])*u - (x-a[0])*v)]
  const L = local(d), R = local(c)
  const left = z => [z * L[0] / L[1], z]
  const right = z => [w + z * (R[0] - w) / R[1], z]
  function tier(outline, bottom, height, open = false) {
    const top = roofCap(f, outline, height, 0x8e867b)
    for (let i = open ? 1 : 0; i < top.length; i++) {
      const p = top[i], q = top[(i + 1) % top.length]
      face([[p[0],bottom,p[2]], [q[0],bottom,q[2]], q, p], cast, 0, i === 0 ? 1 : 0.81)
    }
  }
  tier([left(0), right(0), right(-20.9), left(-20.9)], -0.45, 16.2, true)
  tier([left(-20.9), right(-20.9), R, L], -0.45, 5.18, true)
  box(3.54, 5.15, -30.34, 5.57, 6.5, -20.91, grey)
  tier([[3.9,0],right(0),right(-13.8),left(-13.8),left(-9.6),[3.9,-9.6]], 16.2, 19.69)
  box(0.7, 16.17, -9.59, 3.84, 18.35, -5.68, grey)
  box(1.32, 16.19, -1.6, 3.72, 18.02, -0.53, silver)
  for (let i = 0; i < 5; i++) box(1.35, 17.23+i*.15, -.56, 3.69, 17.29+i*.15, -.43, pale)

  // Recess under the wide left bay. The handrails descend within the opening.
  const back = -1.24
  panel(f, .12, 2.54, 3.78, 3, back, recess)
  for (const [l, r] of [[.12, .7], [1.6, 3.03], [3.71, 3.78]])
    panel(f, l, .43, r, 2.54, back, recess)
  for (const x of [0, 3.9]) box(Math.max(0,x-.12), -.45, -1.25, x+.12, 3, 0, cast)
  box(0, 2.97, -1.26, 3.9, 3.12, .04, recess)
  box(.12, -.45, back, 3.78, .43, -.65, grey)
  cappedSteps(f, {start: -.65, height: .43, risers: 3, run: .31, bottom: -.36,
    thickness: .045, nosing: .02, body: [.12,3.78,grey], tread: [.12,3.78,silver]})
  const section = [[-.02,-.02,grey], [.02,-.02,silver], [.02,.02,pale], [-.02,.02,silver]]
  for (const x of [.35, 2.1, 3.66]) {
    for (const drop of [0, .39])
      sweptRail(f, x, { path: [[-.7, 1.26-drop], [-.1, .98-drop]], section })
    for (const [y,z] of [[1.28,-.7],[1,-.1]]) box(x-.023, .14, z-.023, x+.023, y, z+.023, silver)
  }

  // Two dark gates set back again from the rear wall of the porch.
  for (const [l, r] of [[.7, 1.6], [3.03, 3.71]]) {
    rectReveal(f, l, .43, r, 2.54, {from: back, to: -1.39, color: bronze, light: [1,.83,.56,.74]})
    panel(f, l, .43, r, 2.54, -1.39, shadow)
    sashFrame(f, l+.05, .43, r-.05, 2.39, {
      stiles: [.035, -1.39, -1.29, grey], rails: [.04, -1.39, -1.29, grey], at: [.46, 2.35], inset: .035,
    })
    bars(f, {x: l+.085, count: 4, span: r-l-.17, divisions: 5, first: 1}, [[.014,.5,2.35,-1.39,-1.31,recess]])
  }
  roundel(f, {x: 2.34, y: 1.6, segments: 20}, ({band}) => {
    band(.43, back, .42, -1.195, bronze)
    band(.42, -1.195, .38, -1.195, bronze)
    band(.38, -1.195, .37, back, bronze)
  })
  box(1.91, 2.24, -1.24, 2.83, 2.38, -1.17, bronze)
  panel(f, 3.9, -.45, w, 3, -.1, recess)
  box(3.88, -.35, -.14, 4.11, 3.04, .19, pale)
  panel(f, 4.11, 1.64, 5.18, 2.97, -.07, shadow)
  box(4.11, 1.57, -.12, 5.22, 1.64, .02, silver)
  box(5.16, 1.58, -.11, w, 3.12, .02, bronze)

  // Carry the top ribbon's wide middle pane and blind inner end down behind the tree.
  // The old 1.677 m head mark falls on the dark lintel, not a visible mullion.
  panel(f, 0, 3, w, 16.2, -.2, shadow)
  box(0, 3, -.24, .4, 17.05, .05, cast)
  let last = 3
  for (const [i, [y,h]] of [[4.4,6.04],[7.64,9.22],[10.72,12.33],[13.45,15.35]].entries()) {
    box(.4, last, -.23, 3.95, y, .04, cast)
    box(.4, last+.08, .03, 3.95, y-.48, .08, pale)
    box(.4, y-.5, .04, 3.95, y-.46, .09, recess)
    box(3.01, y, -.22, 3.89, h, .015, grey)
    for (const [l, r] of [[.44, 1.677], [1.677, 3.01]]) panel(f, l, h-.14, r, h, -.15, shadow)
    dividedLight(f, .44, y, 3.01, h-.14, -.15, [0x536469,0x809398,0x536369,0x657582][i], {
      trim: bronze, bars: [{rows: 2, z: -.11, half: .023}],
    })
    for (const x of [.44, 1.03, 2.5, 2.97]) box(x-.05, y, -.18, x+.05, h-.14, -.024, bronze)
    box(.4, y-.07, -.16, 3.01, y, .10, silver)
    last = h
  }
  box(.4, last, -.24, 3.95, 17.05, .06, pale)
  box(0, 16.49, .05, 3.95, 16.54, .09, recess)
  box(0, 16.97, -.25, 3.95, 17.08, .11, grey)

  box(3.9, 3, -.23, w-.01, 20.48, .045, recess)
  box(3.89, 3, -.25, 4.24, 20.82, .31, pale)
  for (const [y,h] of [[4.4,6.04],[7.64,9.22],[10.72,12.33],[13.45,15.35],[16.84,18.52]]) {
    // In the narrow stack, a dark head and two projecting bars divide three lights.
    panel(f, 4.24, y, 5.04, h, .061, 0x576670, 9.375)
    box(4.24, h-.1, .045, 5.04, h, .16, shadow)
    const third = (h-y)/3
    sashFrame(f, 4.24, y, 5.04, h, {
      rails: [.08, .06, .18, silver], at: [y+third-.04, h-third-.04],
    })
  }
  box(5.04, 3, -.18, 5.36, 22.07, .31, pale)
  box(5.36, 3, -.17, w, 21.93, .105, shadow)
  for (const x of [5.38, 5.54]) box(x, 3.06, .09, x+.071, 21.84, .39, silver)
  box(5.32, 21.82, -.22, w, 21.96, .36, silver)
}
