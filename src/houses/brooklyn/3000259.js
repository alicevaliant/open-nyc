import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const stone = 0x9e908b, shade = 0x766460, pale = 0xc9c1b6, seal = 0x554d4e
const sash = 0x373c42, silver = 0xaca697, glass = 0x829aaa, blue = 0x697884

// Local survey coordinates [south, east]. The deep bite out of the south
// edge is occupied by a different map feature, not a second roof here.
function mass(f, path, y, h, color, overDrive = false) {
  const at = (i, height) => [path[i][0], height, -path[i][1]]
  const ids = earcut(path.flat())
  for (let i = 0; i < ids.length; i += 3) {
    const tri = ids.slice(i, i + 3)
    f.face(tri.map((j) => at(j, h)), 0x85817d, 5)
    if (overDrive) f.face(tri.map((j) => at(j, y)), seal)
  }
  // Only the cantilever exposes its underside. Its first two sides are ribbon walls.
  for (let i = overDrive ? 2 : 0; i < path.length; i++) {
    const j = (i + 1) % path.length
    f.face([at(i, y), at(j, y), at(j, h), at(i, h)], color)
  }
}

function upper(f, top) {
  const z = -4.5
  for (let j = 0; j < 5; j++) {
    const y = 10.64 + 3.23 * j
    panel(f, -1, y, 71.65, y + 0.04, z + 0.021, 0x9f958e)
    for (let i = 0; i < 18; i++) {
      const x = 0.19 + 3.985 * i
      panel(f, x, y, x + 2.47, y + 3.22, z + 0.026, blue)
      panel(f, x, y + 0.57, x + 2.47, y + 2.96, z + 0.035, glass, 9.375)
      panel(f, x + 1.21, y + 0.56, x + 1.26, y + 2.98, z + 0.061, silver)
      panel(f, x, y + 1.04, x + 2.47, y + 1.09, z + 0.063, sash)
    }
  }
  f.box(-1, top, z - 0.29, 71.65, top + 0.64, z, pale)
  for (const [l, r] of [[8.8, 26.3], [53.8, 63]])
    f.box(l, top + 0.64, z - 0.29, r, top + 2.04, z, pale)
}

// The two exposed walls of the room over the drive. Leave openings in
// the stone and take the jambs back to the glass, including the spandrels.
function ribbonWall(f, banks, lights, low) {
  const sill = 5.6, head = 8.59, back = lights === 2 ? -0.085 : -0.045
  const joint = 0x847975
  function pier(l, r) {
    panel(f, l, sill, r, head, 0, stone)
    for (const y of [6.36, 7.11, 7.86]) panel(f, l, y, r, y + 0.027, 0.014, joint)
  }
  panel(f, 0, 4.3, f.length, sill, 0, stone)
  panel(f, 0, head, f.length, low, 0, stone)
  for (const y of [4.78, sill, head, 9.34, 10.05])
    panel(f, 0, y - 0.024, f.length, y, 0.014, joint)
  for (let x = 1.46; x < f.length; x += 1.46) {
    panel(f, x, 4.3, x + 0.024, sill, 0.018, joint)
    panel(f, x, head, x + 0.024, 10.5, 0.018, joint)
    if (!banks.some(([l, r]) => x + 0.024 > l && x < r))
      panel(f, x, sill, x + 0.024, head, 0.018, joint)
  }
  f.box(0, 4.27, -0.09, f.length, 4.34, 0.01, sash)
  let end = 0
  for (const [l, r] of banks) {
    pier(end, l)
    end = r
    for (const y of [sill, head])
      f.face([[l, y, 0], [r, y, 0], [r, y, back], [l, y, back]], shade)
    panel(f, l, sill, r, 6.23, back, blue)
    if (lights === 2) {
      // South pair: pale shades stop partway down, dark glazing below.
      const mid = (l + r) / 2
      panel(f, l, 6.23, mid, 7.02, back, 0x26373e, 9.375)
      panel(f, mid, 6.23, r, 7.02, back, 0x48595e, 9.375)
      panel(f, l, 7.02, r, head, back, 0x81918b)
    } else panel(f, l, 6.23, r, head, back, glass, 9.375)
    for (let i = 0; i <= lights; i++) {
      const x = l + (r - l) * i / lights
      const jamb = i === 0 || i === lights
      const fin = lights === 2 ? 0.09 : 0.052
      f.box(x - 0.04, sill, back, x + 0.04, head, jamb ? 0.015 : fin, sash)
      if (!jamb) panel(f, x - 0.03, sill, x + 0.03, head, fin + 0.01, silver)
    }
    panel(f, l, head - 0.06, r, head, back + 0.018, sash)
  }
  pier(end, f.length)
}

// Single narrow lights at the junction with the tower, not the paired
// lights of the west elevation. Only the first three are in the frame.
function upperReturn(side) {
  for (let j = 0; j < 3; j++) {
    const y = 10.64 + 3.41 * j
    const head = y + 2.32
    for (const h of [y, head]) panel(side, 4.5, h, 13.22, h + 0.035, 0.024, 0xaca399)
    panel(side, 13.22, y, 14.45, y + 0.57, 0.032, blue)
    panel(side, 13.22, y + 0.57, 14.45, head, 0.052, 0x40585e, 9.375)
    side.box(13.18, y, 0, 13.25, head, 0.09, sash)
  }
}

function entrance(f, side) {
  // A clear drive under the projecting room; the lobby is farther back
  // than the columns. A glazed return closes the end of the lobby.
  f.box(44.9, -0.64, -14.36, 71.77, 4.3, -8, sash)
  f.box(44.9, -0.52, -8, 71.77, -0.035, -0.22, 0x898583)
  f.box(44.9, -0.04, -8, 71.77, 0.04, -4, 0xb2a79b)
  panel(f, 45, 0.09, 71.76, 4.25, -7.97, 0x3e535d, 9.375)
  panel(side, 8, 0.09, 14.32, 4.25, 0.02, 0x3e535d, 9.375)
  for (const [plane, l, r, z, n] of [[f, 45, 71.76, -7.97, 20], [side, 8, 14.32, 0.02, 5]]) {
    plane.box(l, 2.95, z, r, 3.04, z + 0.1, silver)
    plane.box(l, 0, z, r, 0.18, z + 0.12, shade)
    for (let i = 0; i <= n; i++) {
      const x = l + i * (r - l) / n
      plane.box(x - 0.043, 0.1, z, x + 0.043, 4.29, z + 0.09, silver)
    }
  }
  for (const mid of [53.03, 66.41]) {
    f.box(mid - 1.34, 2.57, -8, mid + 1.34, 2.94, -7.68, sash)
    for (const sign of [-1, 1]) {
      const x = mid + sign * 0.665
      panel(f, x - 0.65, 0.02, x + 0.65, 2.57, -7.78, seal)
      panel(f, x - 0.58, 0.14, x + 0.58, 2.5, -7.76, 0x394d52, 9.375)
      const handle = x - sign * 0.45
      f.box(handle - 0.022, 0.72, -7.78, handle + 0.022, 1.53, -7.62, silver)
    }
  }
  for (const x of [50, 58, 65.2, 71.28]) {
    f.box(x - 0.37, -0.65, -4.91, x + 0.37, 4.3, -4.09, stone)
    f.box(x - 0.39, 0, -4.94, x + 0.39, 0.31, -4.06, shade)
    for (const y of [1.44, 2.38, 3.29]) f.box(x - 0.376, y, -4.92, x + 0.376, y + 0.022, -4.08, seal)
    for (const d of [1.05, 3.18, 6.5]) f.box(x - 0.11, 4.21, -d - 0.11, x + 0.11, 4.31, -d + 0.11, sash)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const [low, court, top, plant] = fit.roof
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const west = rowFrame(batch, ring[4], ring[5], -0.68)
  const side = rowFrame(batch, ring[5], ring[6], -0.68)
  mass(f, [[-1, 4.5], [35.61, 4.5], [44.9, 4.44], [44.9, 14.36], [44.31, 14.36],
    [44.31, 73.7], [80.09, 73.7], [80, 84.1], [-1, 84.1]], -0.65, court, pale)
  mass(f, [[-1, 4.5], [71.67, 4.5], [71.92, 14.49], [44.31, 14.36], [44.31, 23],
    [21, 23], [21, 64], [44.31, 64], [44.31, 73.7], [80.09, 73.7], [80, 84.1], [-1, 84.1]], court, top, pale)
  f.box(7.6, top, -30, 15.2, plant, -17, 0x9c978f)
  mass(f, [[44.9, 4.5], [71.67, 4.5], [71.92, 14.49], [44.9, 14.36]], low, court, pale)
  mass(f, [[-1, 84.1], [80, 84.1], [79.97, 88.64], [54.16, 88.57], [54.28, 97.18],
    [25.74, 97.45], [25.65, 87.94], [-1.09, 88.28]], -0.65, low, stone)
  mass(f, [[-4.71, 4.8], [-1, 4.55], [-1, 84.07], [-4.55, 84.07]], -0.65, 5.2, stone)
  mass(f, [[0, 0], [35.78, 0], [35.61, 4.52], [0.28, 4.54]], -0.65, low, stone)
  f.box(0, low, -0.25, 35.78, 10.5, 0, stone)
  f.box(8.8, 10.5, -0.25, 26.3, 11.6, 0, stone)
  upper(f, top)
  mass(f, [[44.83, 0.34], [71.56, 0], [71.92, 14.48], [44.9, 14.36]], 4.3, low, stone, true)
  entrance(f, side)
  west.box(0, low, -0.28, west.length, 10.55, 0, stone)
  west.box(9.15, 10.55, -0.29, 18.77, 11.6, 0, stone)
  side.box(0, low, -0.25, 14.46, 10.55, 0, stone)
  side.box(0, 10.55, -0.26, 1.45, 11.1, 0, stone)
  side.box(1.45, 10.89, -0.11, 4.5, 10.95, -0.05, sash)
  for (let j = 0; j < 19; j++) side.box(1.48 + j * 0.16, 10.55, -0.1, 1.5 + j * 0.16, 10.92, -0.07, sash)
  ribbonWall(west, [[0.9, 7.3], [9.85, 16.25], [18.97, 25.37]], 5, low)
  ribbonWall(side, [[1.5, 4.2]], 2, low)
  upperReturn(side)
  for (const x of [6.34, 6.98]) side.box(x, 7.76, 0, x + 0.22, 8.2, 0.26, silver)
}
