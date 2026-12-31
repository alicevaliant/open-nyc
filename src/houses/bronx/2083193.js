import { rowFrame } from '../../row-frame.js'
import { lancetHalf } from '../../kit/lancet.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'
import { depthPlan } from '../../kit/plan.js'

const rubble = 0x6a6160, dark = 0x493e3d, stone = 0x978778, pale = 0xc3b098,
  iron = 0x302932, pane = 0x38455b, slate = 0x484954, red = 0x872837

// Cut the wall around a two-centred arch. The springing and apex set the
// radius, including on the much steeper hood over the great window.
function pointed(f, x, foot, spring, top, width, border, depth, fill, z = 0) {
  const { face, box } = f
  const rise = top - spring, radius = (width * width + rise * rise) / (2 * width)
  const theta = Math.atan2(rise, radius - width), back = z - depth
  panel(f, x - width, foot, x + width, spring, back, fill, fill === pane ? 9.375 : 0)
  for (const s of [-1, 1]) {
    const l = x + s * width, r = l + s * border
    box(Math.min(l, r), foot, back - 0.02, Math.max(l, r), spring, z + 0.13, stone)
    box(l - 0.032, foot, z + 0.11, l + 0.032, spring, z + 0.18, pale)
    const edge = (a, d) => [x + s * (width - radius * (1 - Math.cos(a))),
      spring + rise * Math.sin(a) / Math.sin(theta), d]
    for (let i = 0; i < 12; i++) {
      const a = theta * i / 12, b = theta * (i + 1) / 12
      const p = edge(a, back), q = edge(b, back)
      face([[x, spring, back], p, q], fill, fill === pane ? 9.375 : 0)
      face([p, q, edge(b, z + 0.15), edge(a, z + 0.15)], dark)
      const rim = (t, d) => {
        const p = edge(t, d)
        p[0] += s * border * (1 - t / theta)
        p[1] += border * t / theta
        return p
      }
      face([edge(a, z + 0.15), edge(b, z + 0.15), rim(b, z + 0.15), rim(a, z + 0.15)], i % 2 ? stone : pale)
      face([rim(a, z + 0.15), rim(b, z + 0.15), rim(b, z), rim(a, z)], stone)
      face([edge(a, z), edge(b, z), [q[0], top + 0.02, z], [p[0], top + 0.02, z]], rubble)
    }
  }
}

function ring(f, x, y, z, radius, width, color) {
  roundel(f, { x, y, segments: 20 }, ({ band }) => band(radius, z, radius - width, z, color))
}

// Broken courses suggest the rough, uneven faces without reading each
// joint as measured. Avoid the pierced window and sloping coping.
function coursing(f, eave, peak, opening, width) {
  const middle = f.length / 2
  for (let i = 0; ; i++) {
    const y = 0.09 + i * 0.226
    if (y + 0.22 >= peak) break
    const half = middle * Math.min(1, (peak - y - 0.22) / (peak - eave))
    for (let j = -15; j < 15; j++) {
      const l = middle + (j + 0.52 * (i % 2)) * 0.53, r = l + 0.494
      if (l < middle - half || r > middle + half) continue
      if (y < opening && l < middle + width && r > middle - width) continue
      const light = Math.cos(91 * i + j * 41 + 0.67 * i * j)
      if (light > 0.39) panel(f, l, y, r, y + 0.19, 0.009, 0x746b68)
      if (light < -0.36) panel(f, l, y, r, y + 0.19, 0.009, 0x615958)
    }
  }
}

// Four lobes sharing cusps, rather than four separate rings. Sweep the
// cut edge back to the glazing; leave the center open to the same pane.
function quatrefoil({ face }, x, y) {
  const station = (a, t) => {
    const lobe = a + (t - 0.5) * Math.PI
    const dx = 0.21 * (Math.cos(a) + Math.cos(lobe))
    const dy = 0.21 * (Math.sin(a) + Math.sin(lobe))
    const k = 0.63 / Math.hypot(dx, dy)
    return [[x + dx, y + dy, -0.275], [x + dx, y + dy, -0.045],
      [x + dx * k, y + dy * k, -0.045], [x + dx * k, y + dy * k, -0.275]]
  }
  for (let j = 0; j < 4; j++) {
    const a = j * Math.PI / 2
    let p = station(a, 0)
    for (let i = 1; i <= 8; i++) {
      const q = station(a, i / 8)
      face([p[0], q[0], q[1], p[1]], dark)
      face([p[1], q[1], q[2], p[2]], pale)
      face([p[2], q[2], q[3], p[3]], dark)
      p = q
    }
  }
}

function tracery(f, x, r) {
  const pitch = 2 * r / 5, spring = 10.42
  function head(center, radius, rise, segments, half, front) {
    for (const side of [-1, 1]) {
      lancetHalf(f, { x: center, spring, side, radius, rise, segments }, ({ band }) => {
        band(-half, -0.28, -half, front, dark)
        band(-half, front, half, front, pale)
        band(half, front, half, -0.28, stone)
      })
    }
  }
  for (let i = -2; i <= 2; i++) {
    const center = x + pitch * i, rise = i === 0 ? 1.37 : 0.89
    panel(f, center - 0.017, 6.53, center + 0.017, spring, -0.22, iron)
    if (i < 2) {
      // The two central shafts show particularly broad, pale arrises.
      const m = center + pitch / 2, half = Math.abs(m - x) < pitch ? 0.1 : 0.078
      panel(f, m - half * 0.6, 6.53, m + half * 0.6, spring, 0.018, pale)
      for (const s of [-1, 1]) {
        const a = m + s * half, b = m + s * half * 0.6
        f.face([[a, 6.53, -0.28], [a, spring, -0.28], [b, spring, 0.018], [b, 6.53, 0.018]], stone)
      }
    }
    head(center, pitch / 2, rise, 5, 0.065, 0.018)
  }
  // Pair the outer lights under taller arches. The branches in the
  // photograph obscure the joins; mirror the more legible left half.
  for (const s of [-1, 1]) {
    const m = x + s * 1.5 * pitch
    head(m, pitch, 1.82, 7, 0.064, -0.034)
    for (const [cx, y, radius] of [[m, 11.52, 0.41], [x + s * 0.76, 12.48, 0.7]]) {
      roundel(f, { x: cx, y, segments: 16 }, ({ band }) => {
        band(radius, -0.28, radius, -0.092, dark)
        band(radius, -0.092, radius - 0.115, -0.092, pale)
        band(radius - 0.115, -0.092, radius - 0.115, -0.28, stone)
      })
    }
  }
  quatrefoil(f, x, 13.54)
}

function greatWindow(f) {
  coursing(f, 10.84, 19.66, 14.9, 2.53)
  const { box, face, length: w } = f
  const x = w / 2, r = 2.39, top = 14.69, eave = 10.84
  panel(f, 0, -0.6, w, 6.53, 0, rubble)
  panel(f, 0, 6.53, x - r, eave, 0, rubble)
  panel(f, x + r, 6.53, w, eave, 0, rubble)
  pointed(f, x, 6.53, 10.42, top, r, 0.2, 0.28, pane)
  const peak = [x, 19.66, 0]
  for (const s of [-1, 1]) {
    const edge = [x + s * w / 2, eave, 0]
    const inside = [x + s * r, top + 0.02, 0]
    const h = 19.66 - r * (19.66 - eave) / (w / 2)
    const cut = [x + s * r, h, 0]
    face([edge, [inside[0], eave, 0], cut], rubble)
    face([[x, top + 0.02, 0], inside, cut, peak], rubble)
    face([edge, peak, [x, 19.86, 0.17], [edge[0], eave, 0.17]], pale)
    face([[x, 19.86, 0.17], [edge[0], eave, 0.17], [edge[0], eave - 0.2, 0.17], [x, 19.66, 0.17]], stone)
  }
  box(x - 2.66, 6.33, -0.31, x + 2.66, 6.54, 0.23, pale)
  trimBands(f, x - r, x + r, [7.3, 8.39, 9.41, 10.42].map(y => [y, y + 0.041, 0, -0.27, -0.19, iron]))
  tracery(f, x, r)
  box(x - 2.15, 16.75, -0.04, x + 2.15, 16.96, 0.05, stone)
  box(x - 1.4, 17.83, -0.04, x + 1.4, 17.99, 0.05, stone)
  panel(f, x - 0.1, 16.96, x + 0.1, 17.83, 0.01, iron)
  box(x - 0.06, 19.71, -0.11, x + 0.06, 20.72, 0.13, dark)
  box(x - 0.35, 20.33, -0.1, x + 0.35, 20.44, 0.14, dark)
  ring(f, x, 20.39, 0.145, 0.253, 0.062, dark)
  for (const t of [x - 5.31, x + 5.31]) {
    box(t - 0.58, -0.6, -1.1, t + 0.58, 15.07, 0.46, rubble)
    for (const y of [1, 11.86, 14.83]) box(t - 0.68, y, -1.13, t + 0.68, y + 0.21, 0.6, stone)
    const corners = [[t - 0.62, 15.06, 0.5], [t + 0.62, 15.06, 0.5], [t + 0.62, 15.06, -1.1], [t - 0.62, 15.06, -1.1]]
    corners.forEach((p, i) => face([p, corners[(i + 1) % 4], [t, 16.36, -0.29]], dark, 0, 1 - i * 0.08))
  }
}

function roofs(f, p) {
  const { face } = f
  const at = ([x, d], h) => [x, h, -d]
  function wall(a, b, h, color = rubble) {
    face([at(a, -0.59), at(b, -0.59), at(b, h), at(a, h)], color)

  }
  const middle = (a, b) => a.map((v, i) => (v + b[i]) / 2)
  function span(l, r, a, b, front, back, eave, ridge, closed) {
    const u = at(front, ridge), v = at(back, ridge)
    wall(l, a, eave, 0x615959)
    wall(b, r, eave, 0x766d65)
    wall(a, b, eave)
    face([at(a, eave), at(b, eave), v], rubble)
    if (closed) {
      wall(r, l, eave)
      face([at(l, eave), at(r, eave), u], rubble)
    }
    face([at(l, eave), at(a, eave), v, u], slate, 0, 0.9)
    face([at(r, eave), at(b, eave), v, u], slate, 0, 1.09)
  }
  // Long roof and narrower, lower continuation, each anchored on mapped
  // end walls. The join and small southern returns are approximations.
  const end = [-7.09, 34.55]
  span(p[18], p[3], end, p[4], middle(p[18], p[3]), [-0.12, 34.6], 10.84, 19.66, false)
  span([-4.9, 34.5], [3.88, 34.5], p[9], p[8], [-0.46, 34.5], middle(p[9], p[8]), 12.26, 17.14, true)
  span(p[13], p[10], p[12], p[11], [-6.05, 30.02], [-10.86, 30.02], 7.65, 12.64, true)
  span(p[17], p[14], p[16], p[15], middle(p[17], p[14]), middle(p[16], p[15]), 4.28, 6.39, true)
  span(p[0], p[1], p[19], p[2], middle(p[0], p[1]), middle(p[19], p[2]), 4.92, 6.39, false)
}

function tower(batch, f, p, ring) {
  // The re-entrant corner on the street side is the nave intersection,
  // not the inner edge of the tower. High returns carry it about one
  // metre farther into the chancel, with mixed hits at that junction.
  const corners = [ring[5], ring[6], ring[7].map((v, i) => v + 0.15 * (v - ring[6][i]))]
  corners.push(ring[5].map((v, i) => v + corners[2][i] - ring[6][i]))
  const cap = [5, 6, 7].map(i => [p[i][0], 23.56, -p[i][1]])
  cap[2] = cap[2].map((v, i) => v + 0.15 * (v - cap[1][i]))
  cap.push(cap[0].map((v, i) => v + cap[2][i] - cap[1][i]))
  f.face(cap, slate)
  for (let i = 0; i < 4; i++) {
    const side = rowFrame(batch, corners[i], corners[(i + 1) % 4], -0.68)
    const { box, length: w } = side
    const x = w / 2
    if (i === 3) {
      panel(side, 0, -0.6, w, 16.11, 0, rubble)
      panel(side, 0, 16.11, x - 1.17, 21.57, 0, rubble)
      panel(side, x + 1.17, 16.11, w, 21.57, 0, rubble)
      pointed(side, x, 16.11, 19.8, 21.55, 1.17, 0.19, 0.32, iron)
      panel(side, 0, 21.57, w, 23.56, 0, rubble)
      for (let n = 0; n < 14; n++) {
        const y = 16.15 + n * 0.256
        box(x - 1.17, y, -0.31, x + 1.17, y + 0.085, -0.14, dark)
      }
      box(x - 0.076, 16, -0.33, x + 0.076, 20.7, 0.018, stone)
    } else panel(side, 0, -0.6, w, 23.56, 0, rubble)
    trimBands(side, 0, w, [
      [10.62, 10.62 + 0.23, 0, -0.15, 0.22, stone], [15.88, 15.88 + 0.23, 0, -0.15, 0.22, stone],
      [22.85, 22.85 + 0.23, 0, -0.15, 0.22, stone], [23.43, 24, 0, -0.36, 0.02, rubble],
    ])
    for (let j = 0; j < 5; j++) {
      const l = Math.max(0, w * j / 4 - 0.43), r = Math.min(w, w * j / 4 + 0.43)
      box(l, 23.91, -0.38, r, 24.55, 0.04, rubble)
      box(l, 24.52, -0.41, r, 24.66, 0.09, stone)
    }
  }
  f.box(5.8, 23.49, -39.04, 7.38, 25.23, -37.92, slate)
}

// Follow the stone splays continuously through both jambs and arch.
// Offsets are from the rough opening; the door sits at the inner step.
function portal(f, x, r, back) {
  const spring = 2.72
  const profile = [
    [-0.27, back], [-0.27, -0.41, dark], [-0.16, -0.26, stone],
    [-0.105, -0.26, pale], [-0.105, -0.115, dark], [0.06, 0.105, stone],
    [0.16, 0.105, pale], [0.16, 0.26, dark], [0.26, 0.26, pale], [0.26, 0, stone],
  ]
  panel(f, x - r, 0.47, x + r, spring, back, red)
  panel(f, x - r, 4.17, x + r, 4.92, 0, rubble)
  f.face([[x - r, 0.47, back], [x + r, 0.47, back], [x + r, 0.47, -0.23], [x - r, 0.47, -0.23]], stone)
  for (const side of [-1, 1]) {
    for (let i = 1; i < profile.length; i++) {
      const [a, z] = profile[i - 1], [b, d, color] = profile[i]
      const l = x + side * (r + a), h = x + side * (r + b)
      f.face([[l, 0.47, z], [l, spring, z], [h, spring, d], [h, 0.47, d]], color)
    }
    lancetHalf(f, { x, spring, side, radius: r, rise: 1.43, bow: 0.39, segments: 10 }, ({ band, fan, spandrel }) => {
      fan(back, red)
      for (let i = 1; i < profile.length; i++) {
        const [a, z] = profile[i - 1], [b, d, color] = profile[i]
        band(a, z, b, d, color)
      }
      spandrel(4.17, 0, rubble)
    })
  }
}

function porch(f) {
  coursing(f, 4.92, 6.39, 4.5, 1.18)
  const { box, face, length: w } = f
  const x = w / 2, r = 1.06, back = -0.59
  panel(f, 0, -0.55, w, 0.47, 0, dark)
  panel(f, 0, 0.47, x - r, 4.92, 0, rubble)
  panel(f, x + r, 0.47, w, 4.92, 0, rubble)
  portal(f, x, r, back)
  face([[0, 4.92, 0], [w, 4.92, 0], [x, 6.39, 0]], rubble)
  box(x - 0.018, 0.47, back - 0.01, x + 0.018, 3.88, back + 0.03, dark)
  for (const s of [-1, 1]) {
    for (let i = 1; i < 6; i++) {
      const t = x + s * i * 0.136
      panel(f, t - 0.01, 0.48, t + 0.01, 3.84 - 0.12 * i, back + 0.02, 0x6d202c)
    }
    for (const y of [1.19, 2.11]) {
      const t = x + s * 0.54
      box(t - 0.28, y, back + 0.02, t + 0.28, y + 0.052, back + 0.08, iron)
    }
    ring(f, x + s * 0.13, 1.58, back + 0.098, 0.074, 0.023, iron)
    const j = x + s * 1.94
    box(j - 0.24, -0.6, -0.77, j + 0.24, 3.73, 0.37, rubble)
    trimBands(f, j, j, [[1, 0.57], [2.38, 0.46], [3.66, 0.4]].map(([y, z]) =>
      [y, y + 0.17, 0.3, -0.72, z, stone]))
  }
  for (let i = 0; i < 3; i++) box(0.04, -0.53, -0.23, w - 0.04, 0.47 - i * 0.157, 0.42 + i * 0.33, stone)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const p = depthPlan(ring)
  roofs(f, p)
  tower(batch, f, p, ring)
  greatWindow(rowFrame(batch, ring[18], ring[3], -0.68))
  porch(f)
}
