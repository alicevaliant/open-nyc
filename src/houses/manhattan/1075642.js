import { rakeBands } from '../../kit/rake.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xd6beb1, pale = 0xf2dece, dark = 0x473939, wall = 0xb19387
const copper = 0xa3bebf, bronze = 0x594b42, roof = 0x8b7870, hip = 0x93adb7

function panel(face, l, y, r, top, z, tint, kind = 0) {
  face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], tint, kind)
}

function plaza({ face, box }, axes) {
  for (const x of axes) box(x - 0.26, -0.16, -0.04, x + 0.26, 11.35, 0.28, stone)
  for (const y of [0, 5.44, 10.86]) box(axes[0], y, -0.02, axes[3], y + 0.46, 0.31, stone)
  for (let j = 0; j < 3; j++) {
    const l = axes[j] + 0.26, r = axes[j + 1] - 0.26
    for (const [y, h] of [[0.46, 5.44], [5.90, 10.86]]) {
      panel(face, l, y, r, h, 0.032, dark)
      if (j === 1 && y < 1) {
        const mid = (l + r) / 2
        for (const x of [l + 0.11, mid + 0.08]) {
          const end = x + (r - l) / 2 - 0.19
          box(x, y, 0.04, end, h - 0.23, 0.087, bronze)
          for (const bottom of [0.69, 1.53, 2.37, 3.21, 4.05]) {
            panel(face, x + 0.09, bottom, end - 0.09, bottom + 0.79, 0.11, 0x785249)
          }
        }
        for (let i = 0; i < 3; i++) box(l, -0.09, 0.20, r, 0.15 * (3 - i), 0.55 + i * 0.27, stone)
      } else {
        // The bottom and side joints are narrow; the head sits farther
        // below the crosspiece, with a second, shaded stone return.
        const a = l + 0.12, b = r - 0.12
        box(a, y + 0.15, 0.02, b, h - 0.28, 0.15, y > 1 ? 0x9f837c : wall)
        face([[a, h - 0.28, 0.15], [b, h - 0.28, 0.15], [b, h - 0.10, 0.05], [a, h - 0.10, 0.05]], 0x705956)
        for (let k = 1; k <= 4; k++) panel(face, a, y + k, b, y + k + 0.021, 0.16, 0x92766d)
      }
    }
  }
  // Broad vertical fin to the right of the stone fields, below the raking cap.
  box(21.34, -0.09, -0.04, 22.79, 11.81, 0.10, stone)
  box(21.59, -0.09, 0.09, 22.24, 12.49, 0.34, pale)
  panel(face, 22.5, 0.16, 22.78, 10.12, 0.115, bronze)
  for (const [l, r] of [[0.04, 5.3], [22.77, 27.38]]) {
    box(l, -0.08, -0.02, r, 11.78, 0.075, wall)
    for (let i = 1; i <= 11; i++) panel(face, l, i, r, i + 0.02, 0.086, 0x936f65)
    for (let i = 1; i <= 3; i++) {
      const x = l + i * (r - l) / 4
      panel(face, x, 0, x + 0.018, 11.73, 0.091, 0xa27f74)
    }
  }
}

// Each face of the central cube has three deeply divided lights. Rotate
// a common set of axes about the measured dome centre, not the lot centre.
function lights({ face }, [cx, cd]) {
  for (const [u, v] of [[1,0], [0,1], [-1,0], [0,-1]]) {
    function plane(points, color, kind) {
      face(points.map(([x, y, z]) => [cx + u * x - v * z, y, -cd + v * x + u * z]), color, kind)
    }
    for (let i = -1; i <= 1; i++) {
      const x = i * 5.78
      panel(plane, x - 2.4, 11.21, x + 2.4, 16.33, 8.69, 0x526878, 9.375)
      for (const s of [-2.44, -1.44, -0.8, 0.8, 1.44, 2.44]) {
        panel(plane, x + s - 0.05, 11.21, x + s + 0.05, 16.33, 8.77, stone)
      }
      for (const y of [11.26, 12.20, 12.77, 14.87, 15.55, 16.3]) {
        panel(plane, x - 2.47, y, x + 2.47, y + 0.09, 8.78, pale)
      }
      for (const s of [-1, 1]) {
        const j = x + s * 2.47
        plane([[j, 11.21, 8.67], [j, 16.39, 8.67], [j, 16.39, 8.91], [j, 11.21, 8.91]], bronze)
        panel(plane, j - 0.06, 11.21, j + 0.06, 17.09, 8.91, pale)
      }
      // Diamond screen at the centre of the largest pane.
      for (let j = -2; j <= 2; j++) for (const s of [-1, 1]) {
        const a = Math.max(-0.74, -1 - j * 0.54), b = Math.min(0.74, 1 - j * 0.54)
        const p = 13.88 + j * 0.54
        plane([[x+s*a, p+a, 8.72], [x+s*b, p+b, 8.72], [x+s*b, p+b+0.046, 8.72], [x+s*a, p+a+0.046, 8.72]], dark)
      }
    }
    panel(plane, -8.68, 16.41, 8.68, 16.67, 8.74, bronze)
    panel(plane, -8.68, 16.67, 8.68, 16.74, 8.79, pale)
    for (const [span, top] of [[8.67, 17.90], [5.64, 18.87], [2.89, 19.83]]) {
      // A projecting lip and short stone separators break up each slot.
      const y = top - 0.65
      panel(plane, -span, top - 0.95, span, y, 8.73, dark)
      panel(plane, -span, y, span, top, 8.92, stone)
      for (const h of [y, top]) {
        plane([[-span, h, 8.68], [span, h, 8.68], [span, h, 8.92], [-span, h, 8.92]], h === y ? bronze : pale)
      }
      for (const side of [-1, 1]) {
        const x = side * span
        plane([[x, y, 8.68], [x, top, 8.68], [x, top, 8.92], [x, y, 8.92]], wall)
        for (const offset of [2.89, 5.64, 8.67]) {
          if (offset > span) break
          const end = side * offset
          panel(plane, end - side * 0.21, top - 0.95, end, y, 8.88, stone)
        }
      }
    }
  }
}

// Four hips intersect successively clipped square terraces. Offsets are
// measured normal to the two outside faces, not from the sloping ridges.
function crown({ face }, { dome, low, deck }) {
  const [cx, cd, center, radius] = dome
  const half = 8.68
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const at = (x, d, y) => [cx + u * x, y, -cd - v * d]
    const right = u < 0 ? 14.41 : 12.94, far = v < 0 ? 13.15 : 13.98
    const rise = (x, d) => Math.max(low + 0.03, 24.85 - Math.max(x, d))
    const a = at(half, half, rise(half, half)), b = at(right, half, rise(right, half))
    const c = at(right, far, rise(right, far)), e = at(half, far, rise(half, far))
    const cut = Math.min(right, far), ridge = at(cut, cut, rise(cut, cut))
    skylight(face, a, b, ridge)
    const plazaCorner = u > 0 && v < 0
    skylight(face, a, e, ridge, plazaCorner)
    if (plazaCorner) plazaRake(face, a, e)
    // One shared raised joint, not a second copy on each sheet of glass.
    const lift = ([x, y, z]) => [x, y + 0.18, z]
    face([a, ridge, lift(ridge), lift(a)], stone)
    face([right > far ? b : e, c, ridge], hip, 5, right > far ? 0.91 : 1)
    for (const [p, q] of [[a,b], [b,c], [c,e], [e,a]]) {
      face([p, q, [q[0], low, q[2]], [p[0], low, p[2]]], stone)
    }
  }
  for (const [cut, bottom, y] of [[8.54, low, 17.90], [5.64, 17.90, 18.87], [2.89, 18.87, deck]]) {
    const p = [[-cut, half], [cut, half], [half, cut], [half, -cut], [cut, -half], [-cut, -half], [-half, -cut], [-half, cut]]
    for (let i = 0; i < p.length; i++) {
      const pt = (i, height) => [cx + p[i % 8][0], height, -cd + p[i % 8][1]]
      face([pt(i, bottom), pt(i + 1, bottom), pt(i + 1, y), pt(i, y)], stone, 0, 0.86 + (i % 3) * 0.06)
      face([[cx, y, -cd], pt(i, y), pt(i + 1, y)], roof, 5)
    }
  }
  const count = 48
  function circle(i, r, y) {
    const t = i * Math.PI * 2 / count
    return [cx + r * Math.cos(t), y, -cd + r * Math.sin(t)]
  }
  const shell = (i, j) => {
    const theta = 1.32 * (1 - j / 12)
    return circle(i, radius * Math.sin(theta), center + radius * Math.cos(theta))
  }
  for (let i = 0; i < count; i++) {
    const shade = 0.87 + 0.12 * Math.cos(i * Math.PI * 2 / count)
    face([circle(i, 6.54, deck), circle(i + 1, 6.54, deck), shell(i + 1, 0), shell(i, 0)], 0x849194, 0, shade)
    for (let j = 0; j < 11; j++) {
      face([shell(i, j), shell(i + 1, j), shell(i + 1, j + 1), shell(i, j + 1)], copper, 5, shade + j * 0.013)
    }
    for (let j = 0; j < 11; j++) {
      const seam = (s, t) => {
        const [x, y, z] = shell(s, t)
        return [cx + (x - cx) * 1.004, y + 0.019, -cd + (z + cd) * 1.004]
      }
      face([seam(i, j), seam(i + 0.049, j), seam(i + 0.049, j + 1), seam(i, j + 1)], 0x5d797e)
    }
    face([shell(i, 11), shell(i + 1, 11), shell(i, 12)], copper, 5)
  }
}

// The rake projects past the plaza fin. In this frame x runs inward
// and relief is measured across the blade, toward the corner glass.
function plazaRake(face, a, e) {
  const frame = { face: (points, color) => face(points.map(([d, y, x]) => [x, y, -d]), color) }
  const foot = [-0.64, 12.49], peak = [-a[2], 17.45]
  rakeBands(frame, foot, peak, [[-0.09, 0, 22.58, stone, pale]], { back: 22.08 })
  rakeBands(frame, foot, peak, [[-1.36, 0, 22.08, wall], [-1.36, -0.36, 22.58, stone]])
  rakeBands(frame, foot, peak, [[-0.36, -0.09, 22.46, bronze]], { back: 22.58 })
  face([[22.08, 11.13, 0.64], [22.58, 11.13, 0.64], [22.58, 16.09, a[2]], [22.08, 16.09, a[2]]], wall)
  panel(face, 22.08, 11.13, 22.58, 12.49, 0.64, stone)
  panel(face, 22.13, 11.69, 22.53, 11.98, 0.65, bronze)
  // The splayed cheek above the glass leaves a dark groove below the cap.
  const low = [22.58, 12.13, 0.64], high = [22.58, 17.09, a[2]]
  face([low, high, a, e], pale)
  face([low, high, [22.46, 17.09, a[2]], [22.46, 12.13, 0.64]], wall)
  face([low, e, [e[0], 11.31, e[2]], [22.58, 11.31, 0.64]], stone)
  panel(face, 22.8, 11.62, 27.38, 11.78, 0.106, bronze)
}

function skylight(face, a, b, c, hasRake = false) {
  face([a, b, c], hip, 9.375)
  const at = (p, q, t, dy) => p.map((v, i) => v + (q[i] - v) * t + (i === 1 ? dy : 0))
  for (const [p, q, r] of [[a,b,c], [c,a,b]]) for (let i = 1; i < 6; i++) {
    const t = i / 6, u = t + 0.019
    face([at(p,q,t,0.056), at(p,r,t,0.056), at(p,r,u,0.056), at(p,q,u,0.056)], pale)
  }
  if (hasRake) return
  const edge = (t, dy) => at(at(a,b,t,dy), at(a,c,t,dy), 0.133, 0)
  face([a, b, at(a,b,1,0.67), at(a,b,0,0.67)], pale)
  face([at(a,b,0.01,0.67), at(a,b,1,0.67), edge(1,0.67), edge(0.01,0.67)], pale)
  face([edge(0.01,0.67), edge(1,0.67), edge(1,0), edge(0.01,0)], bronze)
}

function crescent({ box, face }, [x,d,z,r]) {
  const y = z + r + 1.29
  box(x - 0.047, z + r - 0.08, -d - 0.047, x + 0.047, y, -d + 0.047, bronze)
  for (let i = 0; i < 16; i++) {
    function point(j, inner) {
      const a = Math.PI * (0.25 + j * 1.5 / 16), radius = inner ? 0.31 : 0.4
      return [x + radius * Math.cos(a) + (inner ? 0.093 : 0), y + radius * Math.sin(a), -d]
    }
    face([point(i,false), point(i+1,false), point(i+1,true), point(i,true)], 0xb78d44)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { low, wing, dome } = fit
  for (const [i, a] of ring.entries()) {
    const wallFrame = rowFrame(batch, a, ring[(i + 1) % ring.length], -0.68)
    const top = i >= 2 && i <= 4 ? wing : low
    panel(wallFrame.face, 0, -0.58, wallFrame.length, top, 0, i === 0 ? dark : wall)
    if (i === 0) plaza(wallFrame, fit.axes)
  }
  // The tab at right is a low side projection, not a full-height wing.
  const pts = ring.map(([x,z]) => {
    const dx = x - ring[0][0], dz = z - ring[0][1]
    const tx = ring[1][0] - ring[0][0], tz = ring[1][1] - ring[0][1]
    const scale = f.length / (tx * tx + tz * tz)
    return [(dx * tx + dz * tz) * scale, low, (dz * tx - dx * tz) * scale]
  })
  const [a,b,c,d,e,g,h,j] = pts
  f.face([a,b,c,g], roof, 5)
  f.face([a,g,h,j], roof, 5)
  const tab = [c,d,e,g].map(([x,,z]) => [x, wing, z])
  f.face(tab, roof, 5)
  f.face([c,g,tab[3],tab[0]], wall)
  crown(f, fit)
  lights(f, dome)
  crescent(f, dome)
}
