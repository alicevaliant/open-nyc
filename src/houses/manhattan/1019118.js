import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// East 38th Street at the first setback. Local x increases toward Park Avenue.
// The western church in the foreground of the photograph is a different BIN.
const brick = 0x895140, pier = 0x975d49, rib = 0x693f35, band = 0x513832
const stone = 0xc9b69c, cap = 0x998577, roof = 0x695f59, copper = 0x61877c
const sash = 0x292624, glass = 0x62757a, shadow = 0x45332e

function masses({ box, face, length }, ring) {
  // Follow the city perimeter through the one-storey reaches below the courts.
  const [[x, z], [a, b]] = ring
  const u = (a - x) * (TILE / 4096) ** 2 / length
  const v = (b - z) * (TILE / 4096) ** 2 / length
  const plan = ring.map(([p, q]) => [(p-x)*u + (q-z)*v, (q-z)*u - (p-x)*v])
  for (let i = 0; i < plan.length; i++) {
    const [l, s] = plan[i], [r, t] = plan[(i+1) % plan.length]
    face([[l,-0.6,s], [r,-0.6,t], [r,3.52,t], [l,3.52,s]], band)
  }
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) {
    face(ids.slice(i, i+3).map(j => [plan[j][0],3.52,plan[j][1]]), roof, 5)
  }

  // x bounds, depths into the block, base and roof-deck height. Short raised
  // rims leave the larger terraces below their parapet returns.
  function tier(l, r, front, back, base, top, rim = 0) {
    box(l, base, -back, r, top - 0.14, -front, brick)
    box(l - 0.025, top - 0.14, -back - 0.025, r + 0.025, top, 0.025 - front, roof, 5)
    if (!rim) return
    for (const d of [front, back - 0.22]) {
      box(l, top, -d - 0.22, r, top + rim, -d, pier)
      box(l, top + rim, -d - 0.25, r, top + rim + 0.08, 0.03 - d, cap)
    }
    for (const x of [l,r-0.22]) {
      box(x, top, 0.22-back, x+0.22, top+rim, -front-0.22, pier)
      box(x-0.03, top+rim, 0.22-back, x+0.25, top+rim+0.08, -front-0.22, cap)
    }
  }
  tier(0, length, 0, 9.56, 3.52, 26.79, 0.77)
  tier(5.26, 21.04, 9.56, 16.6, 3.52, 45.4)
  tier(0, 26.86, 16.6, 26.58, 3.52, 18)
  tier(0.08, 26.78, 16.62, 25.25, 18, 26.8, 0.74)
  tier(0.14, 26.68, 16.68, 23.85, 26.8, 35.75, 0.89)
  tier(0.2, 26.6, 17.73, 22.05, 35.75, 45.38, 0.92)
  tier(8.62, 18.32, 0, 5.82, 26.79, 35.76, 0.91)
  tier(6.75, 20.35, 2.32, 5.84, 26.79, 35.7)
  // The two shoulders have lower outer steps.
  tier(0.08, 6.75, 2.36, 9.5, 26.79, 39.13, 0.63)
  tier(20.35, 26.91, 2.36, 9.5, 26.79, 39.13, 0.63)
  tier(1.98, 6.88, 2.41, 9.44, 39.13, 45.4, 0.94)
  tier(20.83, 25.26, 2.41, 9.44, 39.13, 45.37, 0.94)
  tier(0.13, 2.03, 5.6, 9.51, 39.13, 45.43)
  tier(25.27, 26.86, 5.6, 9.51, 39.13, 45.43)
  tier(2.4, 5.84, 3.37, 8.83, 45.4, 48.64, 0.48)

  // Inset shaft with stepped back and side returns. The scan resolves a
  // separate high cap nearly thirteen metres above the shaft terrace.
  tier(6.75, 20.35, 5.84, 9.56, 26.79, 49.14)
  tier(5.35, 21.01, 9.53, 20.48, 45.4, 55.85, 0.61)
  tier(6.22, 20.18, 8.92, 19.36, 49.14, 62.52, 0.51)
  tier(7.1, 19.51, 8.45, 18.92, 55.85, 65.69, 0.51)
  tier(8.52, 18.84, 6.05, 17.49, 49.14, 72.08, 1.02)
  tier(9.92, 17.13, 7.83, 15.87, 72.08, 86.36, 0.43)
  box(9.94, 86.83, -15.85, 17.11, 87.03, -7.85, copper)
  for (const x of [9.88, 17.08]) {
    box(x, 74.76, -13.3, x + 0.12, 85.09, -10.88, band)
    for (let i = 0; i < 17; i++) {
      const y = 75.1 + i * 0.57
      box(x - 0.03, y, -13.17, x + 0.15, y + 0.125, -11, 0x575e5f)
    }
  }
  box(12.21, 74.76, -7.86, 14.82, 85.09, -7.72, band)
  box(12.38, 75, -7.73, 14.65, 84.85, -7.7, 0x575e5f)
  box(17.09, 75.02, -14.08, 17.76, 75.32, -9.98, shadow)
}

// Recesses appear almost black between the red piers. Draw returns for
// the piers and sills, not a solid box for every individual pane.
function ribbons({ face }, plane, columns, floors, width, west = false, arc = false) {
  const at = (x, y, z) => west ? [plane+z, y, -x] : [x, y, z-plane]
  const rect = (l, b, r, t, z, color, kind = 0) =>
    face([at(l,b,z), at(r,b,z), at(r,t,z), at(l,t,z)], color, kind)
  const relief = (l, y, r, h, z, color) => {
    rect(l,y,r,h,z,color)
    for (const x of [l,r]) {
      face([at(x,y,0), at(x,y,z), at(x,h,z), at(x,h,0)], rib)
    }
    face([at(l,h,z), at(r,h,z), at(r,h,0), at(l,h,0)], cap)
  }
  for (const [i, x] of columns.entries()) {
    const l = x - width / 2, r = x + width / 2
    const b = floors[0] - 0.27, h = floors.at(-1) + 1.74
    rect(l-0.08, b, r+0.08, h, 0.051, shadow)
    for (const a of [l - 0.2, r + 0.06]) relief(a, b, a+0.14, h, 0.119, pier)
    if (arc) {
      const arch = (i, rise) => {
        const q = i/4 - 1
        return at(x + q*(width/2+0.08), h + rise*(1-q*q), 0.055)
      }
      for (let j=0; j<8; j++) {
        const patch = [arch(j,0), arch(j+1,0), arch(j+1,0.22), arch(j,0.22)]
        if (j === 0) patch.pop()
        if (j === 7) patch.splice(2,1)
        face(patch, shadow)
        const trim = [arch(j,0.22), arch(j+1,0.22), arch(j+1,0.37), arch(j,0.37)]
        if (j === 0) trim.pop()
        if (j === 7) trim.splice(2,1)
        face(trim, pier)
      }
    }
    for (const [j, y] of floors.entries()) {
      rect(l, y, r, y + 1.65, 0.073, sash)
      const n = width > 1.6 ? 2 : 1
      for (let k = 0; k < n; k++) {
        const p = l + width * k/n, q = p + width/n
        rect(p+0.075, y+0.065, q-0.075, y+1.565, 0.096,
          (i+j+k)%4 === 0 ? 0x727975 : glass, 9.375)
      }
      rect(l, y+0.77, r, y+0.855, 0.112, sash)
      relief(l-0.025, y-0.085, r+0.025, y, 0.151, rib)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box } = f
  masses(f, ring)
  // Eight tiers on the low wings, three more between them. The street
  // tree masks parts of the lower register; continue the axes behind it.
  const wing = [4.54, 7.46, 10.38, 13.3, 16.22, 19.14, 22.06, 24.98]
  ribbons(f, 0, [1.66, 5.38, 21.22, 24.9], wing, 2.02, false, true)
  ribbons(f, 0, [10.26, 11.76, 14.49, 16.04], [...wing, 27.94, 30.9, 33.86], 1.06)
  ribbons(f, f.length, [1.29], wing, 0.95, true)
  for (const x of [7.96, 18.69]) {
    box(x-0.24, 3.52, 0, x+0.24, 26.55, 0.085, rib)
    for (const y of wing) box(x-0.13, y, 0.08, x+0.13, y+1.53, 0.104, sash)
  }
  for (const x of [0.26, 7.25, 8.62, 12.95, 17.98, 19.39, 26.32]) {
    box(x, 0, -0.04, x+0.34, 26.74, 0.164, pier)
  }
  box(0, 3.52, -0.05, f.length, 3.79, 0.24, rib)
  for (const x of [1.66, 5.38, 11.83, 14.38, 21.22, 24.9]) {
    box(x-1.14, 0, -0.03, x+1.14, 3.3, 0.047, sash)
    for (const a of [x-0.98, x+0.07]) box(a, 0.42, 0.045, a+0.91, 2.93, 0.071, shadow, 9.375)
  }
  box(10.33, 3, -0.05, 16.08, 3.38, 1.61, stone)
  box(10.28, 3.32, -0.06, 16.13, 3.47, 1.66, band)

  const shoulder = [27.94, 30.9, 33.86, 36.82]
  ribbons(f, 2.36, [1.16, 25.76], shoulder, 1.18)
  ribbons(f, 2.36, [3.61, 22.93], shoulder, 1.98, false, true)
  ribbons(f, 2.41, [3.61, 22.93], [39.85,42.9], 1.98, false, true)
  ribbons(f, 2.36, [5.74, 21.03], shoulder, 0.91)
  ribbons(f, 26.91, [5.47], shoulder, 1.05, true)
  ribbons(f, 5.84, [12.61, 15.27], [37.25, 40.3, 43.35, 46.4], 1.42)
  ribbons(f, 6.05, [12.58, 16.46], [50.47, 53.5, 56.53, 59.56, 62.59, 65.62, 68.65], 1.14)
  ribbons(f, 18.84, [11.29, 13.68, 16.12], [66.12, 69.23], 1.17, true)
  ribbons(f, 19.51, [11.82, 14.23, 16.67], [62.96], 1.16, true)
  ribbons(f, 20.18, [12.35, 14.78, 17.12], [57.14, 60.05], 1.19, true)
  for (const d of [11.29, 13.68, 16.12]) {
    box(18.81, 71.07, -d-0.52, 18.94, 73.04, -d+0.52, copper)
  }
}
