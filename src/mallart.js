import { Batch } from './tiles.js'
import { rad } from './geo.js'

// Literary Walk, south to north. Centres in metres: OSM contributors (ODbL),
// POIs 5619500531, 4224389631, 4224389591, 5619501551. The Scots face each
// other across the Mall; approaches (especially Shakespeare's) are estimated.
// Overall dimensions: NYC Parks Monuments, numbers 1431, 197, 1411 and 658
// https://data.cityofnewyork.us/d/6rrm-vxj9 . Proportions and gestures after
// the Conservancy's portraits: centralparknyc.org/locations/{william-shakespeare,
// robert-burns,sir-walter-scott,fitz-greene-halleck}. Not scans.
const sites = [
  // figure, x, z, viewing bearing, height, width, depth, bronze fraction, name
  [shakespeare, 2660.8, -6218.65, -62, 5.461, 2.438, 2.438, 0.49, 'SHAKESPEARE'],
  [burns, 2644.06, -6262.55, -73, 4.521, 3.048, 3.048, 0.53, 'ROBERT BURNS'],
  [scott, 2663.07, -6256.67, 107, 5.486, 4.115, 1.676, 0.55, 'WALTER SCOTT'],
  [halleck, 2680.27, -6315.06, 106, 4.089, 1.651, 1.956, 0.49, 'FITZ GREENE|HALLECK'],
]

const bronze = 0x68675a,
  patina = 0x556158,
  dark = 0x42473f,
  gold = 0x9e8a69,
  skin = 0x877963,
  cloth = 0x716e5e,
  iron = 0x353934
const tau = Math.PI * 2
const unit = (a) => {
  const d = Math.hypot(...a)
  return a.map((x) => x / d)
}
const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d]
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)

// One local frame, +z towards the visitor, +x to their right. Carve the
// stone in metres, then work on the portraits in life-size centimetres.
function studio(m, x, z, bearing, y) {
  const c = Math.cos(bearing * rad),
    s = Math.sin(bearing * rad)
  function frame(height, scale, pose = (p) => p) {
    function vertex(p, color, light) {
      const [u, h, v] = pose(p)
      return m.vertex(
        x + scale * (u * c - v * s),
        y + height + h * scale,
        z + scale * (v * c + u * s),
        color,
        light,
      )
    }
    function panel(points, color, light = 1) {
      m.quad(...points.map((p) => vertex(p, color, light)))
    }
    // Connect parallel rings; singleton rings are poles, not collapsed quads.
    function join(a, b) {
      const n = Math.max(a.length, b.length)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        if (a.length === 1) m.indices.push(a[0], b[i], b[j])
        else if (b.length === 1) m.indices.push(a[i], b[0], a[j])
        else m.quad(a[i], b[i], b[j], a[j])
      }
    }
    // Sections [x,y,z,half width,half depth]. Use horizontal slices for
    // clothing and heads. For limbs, carry the section around the elbow.
    function carve(points, color = bronze, n = 10, follow = false) {
      let prev,
        left = [1, 0, 0],
        front = [0, 0, 1]
      for (const [k, [x, y, z, r, d = r]] of points.entries()) {
        if (follow) {
          const a = points[Math.max(k - 1, 0)],
            b = points[Math.min(k + 1, points.length - 1)]
          const tangent = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
          if (!k && Math.abs(tangent[2]) > 0.9) front = [0, 1, 0]
          left = unit(cross(tangent, front))
          front = cross(left, tangent)
        }
        // Light catches a roll of cloth where the section narrows towards
        // the sky; the opposite side of that turn stays in shadow.
        const prevRadius = points[Math.max(0, k - 1)][3]
        const nextRadius = points[Math.min(k + 1, points.length - 1)][3]
        const exposure = follow
          ? 0
          : (0.13 * (prevRadius - nextRadius)) / Math.max(1, r, prevRadius, nextRadius)
        const ring = Array.from({ length: r ? n : 1 }, (_, i) => {
          const t = (tau * i) / n,
            u = Math.cos(t),
            v = Math.sin(t)
          const p = [x, y, z].map((a, j) => a + r * u * left[j] + d * v * front[j])
          const light = r
            ? 0.86 - 0.24 * u + 0.13 * v + 0.09 * Math.cos(2 * t + 2.4) + exposure
            : k
              ? 1.1
              : 0.6
          return vertex(p, color, light)
        })
        if (prev) join(prev, ring)
        prev = ring
      }
    }
    function tube(path, color = bronze, n = 7) {
      const a = path[0],
        b = path.at(-1)
      // Short rounded tips also close the underside of the larger folds.
      const tip = (p, q) => [
        ...mix(p, q, (-0.25 * p[3]) / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])).slice(0, 3),
        0,
      ]
      carve([tip(a, path[1]), ...path, tip(b, path.at(-2))], color, n, true)
    }
    function oval(x, y, z, w, h, d, color = bronze, n = 8) {
      carve(
        [
          [x, y - h, z, 0],
          [x, y - 0.6 * h, z, 0.8 * w, 0.8 * d],
          [x, y, z, w, d],
          [x, y + 0.65 * h, z, 0.76 * w, 0.76 * d],
          [x, y + h, z, 0],
        ],
        color,
        n,
      )
    }
    // Two opposing rails, joined across. Used for folds, pages and lapels.
    function ribbon(rows, color = cloth) {
      for (let i = 1; i < rows.length; i++) {
        const [a, b] = rows[i - 1],
          [d, c] = rows[i]
        panel([a, b, c, d], color, i % 2 ? 0.95 : 1.04)
      }
    }
    function turn(x, y, z, yaw, pitch = 0) {
      const a = Math.cos(yaw),
        b = Math.sin(yaw),
        d = Math.cos(pitch),
        e = Math.sin(pitch)
      return frame(height, scale, ([u, h, v]) => {
        const f = v * d - h * e
        return pose([x + u * a + f * b, y + h * d + v * e, z + f * a - u * b])
      })
    }
    return { vertex, panel, join, carve, tube, oval, ribbon, turn }
  }
  return frame
}

// A stroke alphabet in six units of cap height. Recesses are dark even
// in full sun. Only the principal inscription is represented.
const letters = {
  A: '002640 1333',
  B: '00063645443303 3342413000',
  C: '4536160501103041',
  E: '46060040 0333',
  F: '000646 0333',
  G: '45361605011030414323',
  H: '0006 0343 4046',
  I: '0646 2620 0040',
  K: '0006 0246 1340',
  L: '060040',
  N: '00064046',
  O: '011030414536160501',
  P: '00063645443303',
  R: '00063645443303 2340',
  S: '453616050413334241301001',
  T: '0646 2620',
  U: '060110304146',
  W: '0610233046',
  Z: '06460040',
}
function nameplate({ panel }, name, y, z, width) {
  const step = width / name.length
  for (const [i, l] of [...name].entries()) {
    if (l === ' ') continue
    for (const path of letters[l].split(' ')) {
      for (let k = 2; k < path.length; k += 2) {
        const u = +path[k - 2],
          v = +path[k - 1],
          dx = path[k] - u,
          dy = path[k + 1] - v
        const thickness = 0.39 / Math.hypot(dx, dy)
        const corner = (t, q) => [
          (i - 0.5 * name.length + 0.16 + (u + t * dx + q * dy * thickness) * 0.17) * step,
          y + (v + t * dy - q * dx * thickness) * step * 0.195,
          z + 0.007,
        ]
        panel([corner(0, 1), corner(0, -1), corner(1, -1), corner(1, 1)], 0x564942)
      }
    }
  }
}
function granite({ vertex, join }, profile, width, depth, color) {
  let prev
  for (const [h, f, light = 1] of profile) {
    const ring = f
      ? [
          [1, -1],
          [1, 1],
          [-1, 1],
          [-1, -1],
        ].map(([u, v]) =>
          vertex(
            [(width * f * u) / 2, h, (depth * f * v) / 2],
            color,
            light * (0.95 - 0.1 * u + 0.05 * v),
          ),
        )
      : [vertex([0, h, 0], color, light)]
    if (prev) join(prev, ring)
    prev = ring
  }
}

export function mallart(ground) {
  const m = new Batch(),
    walk = []
  for (const [figure, x, z, angle, total, w, d, fraction, name] of sites) {
    const frame = studio(m, x, z, angle, ground(x, z)),
      stone = frame(0, 1)
    const h = total * (1 - fraction),
      start = m.indices.length
    const halleckSite = figure === halleck,
      bard = figure === shakespeare
    const core = halleckSite ? 0.66 : bard ? 0.56 : figure === scott ? 0.68 : 0.69
    const color = halleckSite ? 0xb4ad9c : bard ? 0xc3afa0 : 0xba9680
    granite(
      stone,
      [
        [-0.54, 1, 0.62],
        [0.19, 1, 0.83],
        [0.24, 0.95, 1.12],
        [0.25, 0.86, 0.68],
        [0.39, 0.86, 0.93],
        [0.42, 0.84, 1.09],
        [0.43, core + 0.07, 0.76],
        [0.49, core + 0.07],
        [0.62, core + 0.015, 1.1],
        [0.67, core + 0.015, 0.72],
        [0.685, core, 0.8],
        [h - 0.38, core, 1],
      ],
      w,
      d,
      color,
    )
    if (halleckSite)
      granite(
        stone,
        [
          [h - 0.38, core],
          [h - 0.1, 0.52, 1.15],
          [h, 0.52],
          [h, 0],
        ],
        w,
        d,
        color,
      )
    else
      granite(
        stone,
        [
          [h - 0.38, core, 0.7],
          [h - 0.35, core + 0.05, 0.85],
          [h - 0.28, core + 0.07],
          [h - 0.24, core + 0.07],
          [h - 0.21, core + 0.05, 1.12],
          [h - 0.2, core - 0.02, 0.85],
          [h - 0.13, core - 0.02],
          [h - 0.035, core - 0.09, 1.11],
          [h, core - 0.09],
          [h, 0],
        ],
        w,
        d,
        color,
      )
    walk.push(...m.indices.slice(start))
    if (halleckSite) {
      const [first, last] = name.split('|')
      nameplate(stone, first, h * 0.59, (d * core) / 2, w * core * 0.82)
      nameplate(stone, last, h * 0.5, (d * core) / 2, w * core * 0.58)
    } else nameplate(stone, name, h * 0.54, (d * core) / 2, w * core * 0.82)
    granite(
      stone,
      [
        [h, core - 0.13, 0.74],
        [h + 0.055, core - 0.13],
        [h + 0.075, core - 0.15],
        [h + 0.075, 0],
      ],
      w,
      d,
      dark,
    )
    figure(frame(h + 0.075, (total - h - 0.075) / (bard ? 184 : 149)))
  }
  return { ...m.pack(), walkIndex: new Uint32Array(walk) }
}

// The head frame pivots just behind the ears. Narrow the lower jaw,
// flatten the eye sockets beneath the brows and give the nose a bridge.
function portrait({ carve, tube, oval }, who) {
  const bard = who === shakespeare,
    scot = who === scott
  carve(
    [
      [0, -12, 6, 0],
      [0, -11, 4, 4, 5],
      [0, -9, 2, 6.1, 8],
      [0, -6, 1, 7, 9],
      [0, -3, 0, 7.9, 10],
      [0, -0.5, 0, 7.7, 9.4],
      [0, 1, 0, 8.1, 10.3],
      [0, 5, -0.6, 8.2, 10.2],
      [0, 8, -1, 7, 8.4],
      [0, 10.5, -1, 4.5, 5.9],
      [0, 11.6, -1, 0],
    ],
    skin,
    14,
  )
  carve(
    [
      [0, -5, 10, 0],
      [0, -4.6, 10.7, 1.55, 1.3],
      [0, -3.7, 11, 1.4, 2.5],
      [0, 0.9, 9.7, 1, 1.3],
      [0, 1.5, 9, 0],
    ],
    gold,
    7,
  )
  for (const side of [-1, 1]) {
    const x = side * 3.6
    oval(7.65 * side, -2, 0.25, 1.55, 3, 2.1, bronze, 6)
    oval(8.7 * side, -1.8, 0.66, 0.65, 1.7, 1.14, dark, 5)
    oval(x, -1, 8.6, 2.3, 1.1, 1.05, dark, 6)
    oval(x, -1.14, 9.18, 1.48, 0.64, 0.81, skin, 6)
    oval(x, -1.14, 9.83, 0.49, 0.53, 0.23, dark, 5)
    tube(
      [
        [0.55 * side, 0.3, 10, 0.6],
        [x, 0.82, 9.45, 1.0],
        [6.3 * side, -0.3, 6.4, 0.3],
      ],
      bronze,
      6,
    )
    oval(1.4 * side, -4.55, 10.5, 0.9, 0.7, 0.95, bronze, 5)
    // Overlapping locks above the ear. The playwright has a bare dome,
    // Halleck side whiskers, the two Scots different swept forelocks.
    for (let i = 0; i < 5; i++) {
      const t = i * 0.52 - 0.42,
        u = Math.cos(t) * side,
        v = -Math.sin(t)
      tube(
        [
          [6 * u, bard ? 1 : 7, 7 * v - 1, 1],
          [8.6 * u, 1.7, 9 * v, 1.85],
          [(bard ? 9 : 8) * u, -1 - i, 10 * v, 2.5],
          [8 * u, -5 - i, 9 * v, 0.74],
        ],
        i % 2 ? dark : patina,
        6,
      )
    }
    if (bard || who === halleck)
      tube(
        [
          [7 * side, -2, 4, 1.2],
          [6 * side, -7, 5, 1.4],
          [side * (bard ? 2 : 4), -10, 7, 0.88],
        ],
        dark,
      )
    if (bard)
      tube(
        [
          [0, -5, 11, 0.67],
          [side * 2.4, -5.7, 10.4, 1.19],
          [5 * side, -6.6, 8.3, 0.42],
        ],
        dark,
      )
  }
  oval(0, -7, 9.91, 2.8, 0.42, 0.62, dark, 7)
  oval(0, -7.56, 9.86, 2.25, 0.5, 0.79, skin, 6)
  if (bard) {
    carve(
      [
        [0, -15, 9.7, 0],
        [0, -12, 8.6, 2.8, 2.4],
        [0, -10, 8.5, 3.7, 2.63],
        [0, -9, 8.4, 2, 2],
      ],
      dark,
    )
    for (const side of [-1, 1]) {
      tube(
        [
          [side * 2, -9, 8.7, 0.67],
          [side * 1.7, -11.4, 10.5, 0.9],
          [side * 0.7, -14.8, 10, 0.31],
        ],
        patina,
        5,
      )
      for (let i = 0; i < 3; i++) oval(side * 9.3, 1 - i * 2.3, 2 - i, 1.75, 1.92, 2.1, bronze, 5)
    }
    return
  }
  oval(0, 5, -2, 9.4, 8, 10.52, patina, 10)
  const part = scot ? -1 : 4
  for (let i = -3; i <= 3; i++) {
    const a = i * 2.5
    tube(
      [
        [a * 0.6, -3, -8, 1.65],
        [a * 0.92, 5, -9 + Math.abs(i), 2.2],
        [a * 0.82, 11 - Math.abs(i), 0, 2.8],
        [a, 9 - Math.abs(i), 7 - 0.36 * i * i, 2.32],
        [a + (a - part) * 0.25, scot ? 3.4 + (i % 2) : 4.5, 10 - 0.65 * i * i, 0.42],
      ],
      i % 2 ? dark : patina,
      6,
    )
  }
}

function sleeve({ tube }, shoulder, elbow, wrist) {
  tube(
    [
      [...shoulder, 7],
      [...mix(shoulder, elbow, 0.19), 9.8],
      [...mix(shoulder, elbow, 0.6), 7.4],
      [...mix(shoulder, elbow, 0.84), 8.6],
      [...elbow, 7.5],
      [...mix(elbow, wrist, 0.15), 8.22],
      [...mix(elbow, wrist, 0.28), 7],
      [...mix(elbow, wrist, 0.9), 5.3],
      [...wrist, 5.6],
    ],
    bronze,
    9,
  )
  tube(
    [
      [...mix(elbow, wrist, 0.87), 5.6],
      [...mix(elbow, wrist, 0.93), 5.92],
      [...wrist, 5.05],
      [...mix(elbow, wrist, 1.04), 3.2],
    ],
    patina,
  )
}
// Four curled fingers layered over the outside of a book or resting on
// the hip. Use the hand frame to turn the fingers down over an edge.
function grip({ oval, tube }, side) {
  oval(0, 0, 0, 5.7, 5, 3.3, skin)
  for (let i = 0; i < 4; i++) {
    const y = 2.9 - i * 1.94,
      x = side * (8 + (i === 1 ? 1 : i === 3 ? -1 : 0))
    tube(
      [
        [0, y, 1, 1.37],
        [x * 0.66, y, 2.3, 1.15],
        [x, y - 0.5, 1, 0.91],
        [x * 1.11, y - 1, -1, 0.57],
      ],
      skin,
      5,
    )
  }
  tube(
    [
      [side, 1, -1, 2],
      [side * 4, 4, -1.5, 1.58],
      [side * 7, 5, -3, 0.8],
    ],
    skin,
    5,
  )
}

function book({ panel }, w, h, d) {
  for (const side of [-1, 1]) {
    const a = d * side
    panel(
      [
        [-w, -h, a],
        [w, -h, a],
        [w, h, a],
        [-w, h, a],
      ],
      dark,
    )
    panel(
      [
        [-w, side * h, -d],
        [w, side * h, -d],
        [w, side * h, d],
        [-w, side * h, d],
      ],
      gold,
    )
    panel(
      [
        [side * w, -h, -d],
        [side * w, h, -d],
        [side * w, h, d],
        [side * w, -h, d],
      ],
      side === 1 ? gold : patina,
    )
  }
  for (const y of [-h + 1.5, h - 1.9])
    panel(
      [
        [-w, y, d + 0.08],
        [w, y, d + 0.08],
        [w, y + 0.42, d + 0.08],
        [-w, y + 0.42, d + 0.08],
      ],
      gold,
    )
}

function foot({ carve, oval }, buckle = false) {
  carve(
    [
      [0, 0, 7, 0],
      [0, 0.2, 7, 5.8, 13.7],
      [0, 1.65, 7, 6.1, 14],
      [0, 2.1, 7, 5.7, 13.6],
      [0, 4, 7, 5.8, 13.4],
      [0, 5.3, 6, 5.2, 12],
      [0, 7, 0.8, 5.7, 7],
      [0, 10, 0, 4.25, 5],
      [0, 11, 0, 0],
    ],
    dark,
    10,
  )
  if (buckle) oval(0, 6.7, 8, 4.12, 1.6, 2.68, gold, 6)
}

function leg({ tube }, hip, knee, ankle, trousers = false) {
  tube(
    [
      [...hip, 11],
      [...mix(hip, knee, 0.3), 12],
      [...mix(hip, knee, 0.77), 10],
      [...knee, 8.86],
      [...mix(knee, ankle, 0.11), trousers ? 7.6 : 6.14],
      [...mix(knee, ankle, 0.32), trousers ? 8 : 7.45],
      [...mix(knee, ankle, 0.7), trousers ? 7 : 4.4],
      [...ankle, trousers ? 6.3 : 4.3],
    ],
    trousers ? bronze : cloth,
    10,
  )
  if (trousers)
    tube(
      [
        [...mix(knee, ankle, 0.83), 7],
        [...mix(knee, ankle, 0.88), 6],
        [...mix(knee, ankle, 0.92), 7.1],
        [...ankle, 6.6],
      ],
      patina,
    )
}

function shakespeare(m) {
  const { turn, oval, tube, ribbon, carve } = m
  // Weight on the straight leg; left hand hooked above the belt.
  leg(m, [-10, 94, 0], [-15, 53, 9], [-18, 7, 6])
  leg(m, [10, 94, 0], [6, 52, -3], [2, 7, -8])
  foot(turn(-18, 0, 6, -0.31), true)
  foot(turn(2, 0, -8, 0.18), true)
  for (const i of [-1, 1]) {
    const x = 10 * i
    oval(x, 94, 0, 13.7, 17, 14, patina)
    for (let j = 0; j < 9; j++) {
      const u = Math.cos((tau * j) / 9),
        v = Math.sin((tau * j) / 9)
      tube(
        [
          [x + 7 * u, 80, 8 * v, 2.5],
          [x + 12 * u, 84, 12 * v, 2.63],
          [x + 14 * u, 93, 14 * v, 3],
          [x + 10 * u, 104, 10 * v, 1.8],
        ],
        cloth,
        6,
      )
    }
    // Doublet skirts part over the pleats.
    ribbon(
      [
        [
          [i * 3, 93, 16],
          [i * 25, 95, 5],
        ],
        [
          [0, 105, 15],
          [i * 20, 105, 4],
        ],
        [
          [0, 113, 14],
          [i * 18, 113, 6],
        ],
      ],
      bronze,
    )
  }
  carve(
    [
      [0, 96, 0, 22, 14],
      [0, 110, 0, 18, 13],
      [0, 118, -1, 17, 12],
      [0, 139, 0, 23, 15],
      [0, 149, 0, 24, 13],
      [0, 154, -1, 19, 10],
      [0, 158, 0, 6, 6],
    ],
    bronze,
    16,
  )
  tube(
    [
      [0, 103, 14, 0.5],
      [0, 117, 11.6, 0.9],
      [0, 140, 15, 0.7],
      [0, 152, 11, 0.8],
    ],
    dark,
  )
  for (let j = 0; j < 10; j++)
    oval(
      0.83,
      105 + j * 4.6,
      [13.55, 13.13, 12.34, 11.8, 12.84, 13.55, 14.86, 15.22, 14.63, 12.83][j],
      1,
      1.04,
      1,
      gold,
      5,
    )
  for (const i of [-1, 1]) {
    tube(
      [
        [i, 107, 13.35, 0.25],
        [i * 11, 110, 11, 1.42],
        [i * 18, 117, 2, 0.31],
      ],
      cloth,
      6,
    )
    tube(
      [
        [i, 114, 12.5, 0.26],
        [i * 8, 113, 11, 0.91],
        [i * 18, 121, 2, 0.48],
      ],
      cloth,
      5,
    )
  }
  carve(
    [
      [0, 153, 0, 7, 7],
      [0, 163, 1, 6.5, 7],
      [0, 168, 3, 6, 7],
    ],
    skin,
  )
  for (const i of [-1, 1]) {
    ribbon(
      [
        [
          [0, 156, 10],
          [i * 6, 162, 4],
        ],
        [
          [i * 10, 148, 14],
          [i * 14, 157, 3],
        ],
      ],
      gold,
    )
    // Epaulettes, and folds descending to the hem of the half-cape.
    oval(21 * i, 150, 0, 5, 4.2, 14, patina)
    tube(
      [
        [i * 18, 151, 10, 0.7],
        [i * 22, 152, 13, 1.25],
        [i * 24, 145, 10, 0.69],
      ],
      cloth,
      6,
    )
    oval(i * 22, 148, 12.7, 1.36, 1.5, 1.14, gold, 6)
    // The diagonal wrinkles on his sleeve follow the bend of the elbow.
    for (let j = 0; j < 3; j++) {
      const x = i > 0 ? 37 - j * 3 : -30 + j
      const z = i > 0 ? 5 : 11
      tube(
        [
          [x - i * 6, 122 + j * 3, z + 2, 0.31],
          [x, 121 + j * 3, z + 9, 1.32],
          [x + i * 6, 127 + j * 3, z + 4, 0.39],
        ],
        cloth,
        6,
      )
    }
    for (let j = 0; j < 3; j++) {
      const x = i * (18 + j * 3)
      tube(
        [
          [x, 152, 4, 1.3],
          [x, 145, -11, 4.6],
          [x * 0.86, 111, -13, 4.1],
          [x * 1.13, 76 + 3 * j, -13 + j * 2, 3],
        ],
        patina,
        6,
      )
    }
  }
  carve(
    [
      [0, 74, -14, 23, 4],
      [0, 79, -14, 27, 6],
      [0, 109, -11, 21, 5],
      [0, 152, -7, 23, 7],
    ],
    patina,
  )
  sleeve(m, [22, 146, 0], [39, 123, 6], [27, 104, 8])
  grip(turn(26, 104, 9, 0.24, -0.1), -1)
  sleeve(m, [-21, 146, 0], [-31, 120, 13], [-10, 131, 20])
  book(turn(-5, 136, 17, -0.62, 0.24), 7.1, 10, 2.4)
  grip(turn(-5, 132, 21, -0.4, -0.3), 1)
  portrait(turn(-1, 172, 4, 0.22, -0.23), shakespeare)
}

// A high stock and broad lapels, with three different silhouettes behind
// them. Carry the head forward to read, tip it back to compose a line.
function coat(m, who) {
  const { carve, oval, tube, ribbon, turn } = m
  const read = who === scott,
    sing = who === burns
  const z = read ? -2 : sing ? -19 : -12
  carve(
    [
      [0, 50, -13, 0],
      [0, 55, -13, 24, 16],
      [0, 66, -12, 25, 18],
      [0, 78, -12, 19, 14],
      [0, 91, (z - 12) / 2, 19, 13],
      [0, 104, z, 23, 16],
      [0, 114, z, 25, 14],
      [0, 118, z, 20, 11],
      [0, 122, z, 8, 8],
    ],
    bronze,
    16,
  )
  const neck = z + (read ? 7 : 3)
  carve(
    [
      [0, 113, z, 8, 8],
      [0, 123, neck, 7, 8],
      [0, 130, neck, 6.5, 7],
    ],
    skin,
  )
  for (let j = 0; j < 3; j++) oval(0, 118 + j * 2.34, neck, 8.78, 3, 9.7, j === 1 ? dark : patina, 10)
  for (const i of [-1, 1]) {
    ribbon(
      [
        [
          [i * 7, 123, neck + 3],
          [i * 16, 117, z + 1],
        ],
        [
          [i * 6, 113, z + 15],
          [i * 17, 111, z + 12],
        ],
        [
          [i * 4, 105, z + 17],
          [i * 14, 106, z + 14],
        ],
        [
          [0, 88, 10 + z * 0.5],
          [i * 2, 89, 11 + z * 0.5],
        ],
      ],
      cloth,
    )
    tube(
      [
        [i * 8, 120, neck + 4, 0.9],
        [i * 6, 112, z + 15, 1.6],
        [i * 5, 105, z + 17, 1.18],
        [0, 88, 10 + z * 0.5, 0.6],
      ],
      patina,
      5,
    )
    ribbon(
      [
        [
          [i * 15, 112, z + 12],
          [i * 11, 107, z + 15],
        ],
        [
          [i * 20, 106, z + 10],
          [i * 13, 104, z + 14],
        ],
      ],
      patina,
    )
  }
  if (!sing)
    for (let i = 0; i < 4; i++)
      oval(
        0,
        82 + i * 6,
        read ? [4, 5.38, 7.9, 10.4][i] : [1.7, 1.6, 2, 3.2][i],
        1.34,
        1.4,
        1.21,
        gold,
        5,
      )
  for (let j = 0; j < 4; j++) {
    tube(
      [
        [-24, 72 + j * 2.5, -12, 1],
        [-14, 71 + j * 2.74, 1, 1.7],
        [0, 75 + j * 2.4, 6 - j * 0.42, 1.6],
        [18, 82 + j * 2, -5, 1.1],
      ],
      j % 2 ? patina : bronze,
      6,
    )
  }
  if (who === halleck) {
    for (const i of [-1, 1]) oval(i * 3, 118, neck + 10, 3.8, 2.6, 2.5, dark)
    oval(0, 118, neck + 11.5, 2, 2.6, 2.4, gold)
  }
  portrait(
    turn(
      0,
      136,
      neck + (read ? 6 : 2),
      read ? 0.18 : sing ? -0.32 : 0.59,
      read ? -0.36 : sing ? 0.26 : 0.1,
    ),
    who,
  )
}

// Pleated cloth drawn over the knees, each rib deepening in the fall.
function drape({ tube }, rails, n) {
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1)
    const path = rails.map(([a, b], i) => {
      const p = mix(a, b, t)
      p[1] += Math.sin(j * 0.6 + i * 1.23) * 2.1
      p[2] += Math.cos(j * 2.1 + i * 0.8) * 1.5
      if (i === rails.length - 1) p[3] *= 0.71
      return p
    })
    // Ease the larger folds across the knee and over the shoulder.
    const curve = [path[0]]
    for (let i = 1; i < path.length - 1; i++) {
      curve.push(mix(path[i], path[i - 1], 0.2), mix(path[i], path[i + 1], 0.2))
    }
    tube([...curve, path.at(-1)], j % 2 ? patina : cloth, 6)
  }
}

function boulder({ carve }, x, y, z, w, d) {
  carve(
    [
      [x, 0, z, w, d],
      [x - 2, 6, z, w + 2, d],
      [x + 1, y * 0.64, z, w - 3, d - 3],
      [x + 2, y - 6, z + 3, w - 3, d - 4],
      [x, y, z, w - 6, d - 8],
      [x, y + 1, z, 0],
    ],
    patina,
    9,
  )
}

function burns(m) {
  const { turn, tube, carve, ribbon, oval } = m
  boulder(m, 0, 54, -17, 36, 29)
  boulder(m, 41, 78, -26, 18, 19)
  // An uneven rock face, picked out in facets below the open hand.
  for (let j = 0; j < 5; j++) {
    const x = 30 + j * 5
    tube(
      [
        [x - 2, 14 + j * 3, -15, 2],
        [x, 32, -10, 3.5],
        [x + 4, 55, -12, 2.4],
        [x, 74 - j, -12, 1.1],
      ],
      j % 2 ? patina : bronze,
      5,
    )
  }
  coat(m, burns)
  for (const i of [-1, 1]) {
    const x = i * 16,
      k = i > 0 ? 6 : 0
    leg(m, [i * 11, 59, -10], [x, 57 + k, 22], [x + i * 3, 8, 41 - k])
    foot(turn(x + i * 3, 0, 41 - k, i * 0.13), true)
    carve(
      [
        [x + i * 1.6, 39, 29 - k * 0.43, 8.34, 8.5],
        [x + i * 1.3, 41, 28 - k * 0.4, 9.2, 9.6],
        [x, 53, 22 + k * 0.1, 10, 10],
        [x, 59 + k, 21, 9.8, 10],
        [x, 64 + k, 21, 7, 7],
        [x, 67 + k, 21, 0],
      ],
      patina,
    )
  }
  sleeve(m, [22, 111, -19], [40, 94, -18], [55, 76, -19])
  grip(turn(56, 74, -18, 0.25, -0.8), 1)
  tube(
    [
      [57, 77, -19, 4],
      [57, 70, -17, 4],
      [59, 65, -18, 1],
    ],
    skin,
  )
  sleeve(m, [-21, 111, -17], [-27, 85, -6], [-16, 92, 13])
  grip(turn(-14, 93, 16, 0.38, 0.11), 1)
  for (let j = 0; j < 3; j++) {
    tube(
      [
        [4, 55 + j * 3, 19, 0.61],
        [10, 61 + j * 3, 28, 1.44],
        [16, 61 + j * 3, 33, 1.1],
        [27, 58 + j * 3, 27, 0.41],
      ],
      bronze,
      6,
    )
  }
  // A broad feather, split on one edge, rather than a wire pen.
  tube(
    [
      [-6, 89, 17, 0.23],
      [-16, 96, 18, 0.67],
      [-37, 103, 18, 0.32],
    ],
    gold,
    5,
  )
  for (const i of [-1, 1])
    ribbon(
      [
        [
          [-16, 96, 18],
          [-16, 96 + i, 18],
        ],
        [
          [-22, 98, 18],
          [-23, 98 + 3 * i, 19],
        ],
        [
          [-30, 101, 18],
          [-29, 101 + 2.3 * i, 18],
        ],
        [
          [-37, 103, 18],
          [-36, 103 + 0.45 * i, 18],
        ],
      ],
      cloth,
    )
  // Mantle thrown diagonally, down to the scroll at his right foot.
  drape(
    m,
    [
      [
        [16, 117, -16, 4],
        [25, 111, -16, 4],
      ],
      [
        [12, 102, -3, 4],
        [22, 94, -4, 5],
      ],
      [
        [-3, 78, 7, 4],
        [15, 81, 4, 4],
      ],
      [
        [-20, 72, 22, 5],
        [3, 72, 22, 4],
      ],
      [
        [-26, 61, 28, 5],
        [-5, 60, 29, 4],
      ],
      [
        [-34, 18, 19, 4],
        [-24, 31, 29, 4],
      ],
    ],
    5,
  )
  ribbon(
    [
      [
        [-31, 3, 37],
        [0, 3, 49],
      ],
      [
        [-37, 6, 21],
        [-9, 7, 32],
      ],
      [
        [-38, 4, 11],
        [-11, 4, 23],
      ],
    ],
    gold,
  )
  tube(
    [
      [-32, 4, 37, 3.12],
      [0, 4, 49, 3.12],
    ],
    cloth,
  )
  oval(-31, 4, 37, 3.3, 3, 3, dark)
  // Ploughshare and curved beam tucked against the rock.
  tube(
    [
      [37, 4, 24, 2.5],
      [40, 10, 14, 3],
      [43, 24, -7, 3.3],
      [49, 28, -23, 1.9],
    ],
    dark,
  )
  ribbon(
    [
      [
        [20, 2, 30],
        [44, 2, 16],
      ],
      [
        [32, 9, 14],
        [43, 14, 7],
      ],
    ],
    cloth,
  )
}

// Maida's long muzzle points up to Scott; feathered ears, mane and
// forepaws break the silhouette at the opposite corner from his boots.
function maida({ tube, oval }) {
  oval(-36, 11, 2, 11, 11, 26, patina)
  tube(
    [
      [-34, 12, -9, 4],
      [-43, 7, -15, 3],
      [-49, 5, 0, 2.6],
      [-47, 5, 15, 1.1],
    ],
    bronze,
    6,
  )
  tube(
    [
      [-42, 31, 23, 3.5],
      [-37, 34, 22, 3.1],
      [-32, 39, 22, 2.6],
    ],
    dark,
    6,
  )
  for (let j = 0; j < 6; j++) {
    const x = -45 + j * 2.6
    tube(
      [
        [x, 24, 26, 1.5],
        [x - 2, 19, 30, 2.2],
        [x + 1, 14, 29, 2],
        [x + 1, 9 + (j % 2), 25, 0.73],
      ],
      j % 2 ? cloth : bronze,
      5,
    )
  }
  tube(
    [
      [-38, 5, 13, 6],
      [-40, 14, 18, 10],
      [-42, 25, 23, 7],
      [-41, 34, 22, 5],
    ],
    cloth,
  )
  oval(-41, 34, 22, 6.9, 8.5, 7.5, bronze)
  tube(
    [
      [-42, 32, 23, 5],
      [-37, 37, 21, 5.3],
      [-31, 43, 20, 3.1],
    ],
    cloth,
  )
  oval(-31, 43, 20, 3, 2.6, 3, dark, 6)
  for (const i of [-1, 1]) {
    oval(-38, 37, 22 + i * 5, 1.4, 1.3, 1.1, iron, 6)
    tube(
      [
        [-45, 37, 22 + i * 4, 3.4],
        [-47, 32, 22 + i * 6, 3.6],
        [-48, 26, 22 + i * 7, 1.4],
      ],
      dark,
    )
    tube(
      [
        [-38 + i * 4, 12, 20, 3.7],
        [-36 + i * 4, 4, 26, 3],
        [-27 + i * 5, 3, 31, 2.55],
      ],
      bronze,
    )
    oval(-27 + i * 5, 2.6, 31, 4, 2.54, 3.14, cloth)
    for (let j = 0; j < 4; j++)
      tube(
        [
          [-42 + j * 2, 26, 22 + i * 4, 1.9],
          [-44 + j * 2, 19, 19 + i * 8, 2.2],
          [-43 + j * 2, 10, 15 + i * 9, 0.71],
        ],
        bronze,
        5,
      )
  }
}
function scott(m) {
  const { tube, turn, ribbon } = m
  // Integral low rock plinth, extending under the hound and the boots.
  m.carve(
    [
      [0, -3, 0, 58, 36],
      [0, -1, 0, 61, 43],
      [0, 1, 0, 60, 44],
      [0, 3, 0, 56, 40],
      [0, 3.2, 0, 0],
    ],
    patina,
    16,
  )
  boulder(m, 5, 53, -19, 34, 23)
  coat(m, scott)
  for (let i = 0; i < 4; i++)
    tube(
      [
        [-31, 19 + i * 7, -14, 4],
        [0, 21 + i * 6, -26, 6],
        [27, 17 + i * 6, -21, 5],
      ],
      patina,
      7,
    )
  // Both feet angle to one side. Wrap the knees in broad overlapping folds.
  for (const i of [-1, 1]) {
    const x = 13 + i * 9
    leg(m, [i * 10, 59, -12], [x, 62, 21], [x + 7, 8, 21])
    foot(turn(x + 7, 0, 21, 0.43))
  }
  ribbon(
    [
      [
        [-28, 117, -10],
        [24, 117, -15],
      ],
      [
        [-34, 62, -22],
        [32, 58, -25],
      ],
      [
        [-32, 31, -26],
        [35, 36, -30],
      ],
    ],
    patina,
  )
  drape(
    m,
    [
      [
        [-24, 70, 0, 5],
        [20, 75, 2, 5],
      ],
      [
        [-13, 75, 18, 5],
        [28, 75, 18, 5],
      ],
      [
        [-13, 66, 29, 6],
        [33, 65, 26, 5],
      ],
      [
        [-16, 40, 35, 5],
        [34, 58, 34, 5],
      ],
      [
        [-15, 15, 32, 5],
        [36, 41, 33, 5],
      ],
    ],
    7,
  )
  drape(
    m,
    [
      [
        [12, 119, -16, 5],
        [21, 118, -18, 4],
      ],
      [
        [26, 105, -12, 6],
        [26, 102, -23, 5],
      ],
      [
        [31, 76, 11, 5],
        [33, 59, -19, 5],
      ],
      [
        [30, 82, 22, 5],
        [31, 43, -12, 5],
      ],
    ],
    4,
  )
  for (let j = 0; j < 3; j++) {
    tube(
      [
        [-18, 38 + j * 6, 34, 2],
        [-3, 48 + j * 6, 40, 2.4],
        [21, 62 + j * 4, 38, 2.2],
        [32, 64 + j * 4, 29, 1],
      ],
      bronze,
      7,
    )
  }
  sleeve(m, [-20, 110, -1], [-22, 85, 12], [-2, 88, 29])
  sleeve(m, [22, 111, -4], [34, 87, 5], [26, 85, 25])
  book(turn(12, 85, 28, -0.26, 0.44), 12, 8.7, 1.3)
  grip(turn(3, 90, 32, -0.16, 0.17), 1)
  grip(turn(24, 86, 32, -0.32, 0.28), -1)
  tube(
    [
      [13, 86, 32, 0.38],
      [5, 91, 34, 0.69],
      [0, 99, 34, 0.42],
    ],
    gold,
    5,
  )
  maida(m)
}
function chair({ tube, oval, carve }) {
  oval(0, 49, -12, 29, 6, 24, dark, 12)
  oval(0, 86, -30, 26, 35, 6, patina, 12)
  for (const i of [-1, 1]) {
    const x = i * 23
    for (const z of [-28, 6]) {
      carve(
        [
          [x, 0, z, 4],
          [x, 3, z, 4.5],
          [x, 7, z, 2],
          [x, 36, z, 2.7],
          [x, 40, z, 4.4],
          [x, 49, z, 3],
        ],
        dark,
        7,
      )
      oval(x, 5, z, 3.6, 2.3, 3.6, cloth, 6)
    }
    tube(
      [
        [x, 47, -30, 3],
        [x, 108, -31, 3.4],
        [x, 116, -32, 2.7],
      ],
      dark,
    )
    oval(x, 116, -32, 4.3, 5.3, 4.3, cloth, 6)
    tube(
      [
        [x, 49, 6, 3],
        [x, 72, 7, 3.2],
        [x, 76, 5, 3.1],
        [x, 76, -29, 3],
      ],
      patina,
    )
  }
}
function halleck(m) {
  const { tube, turn, ribbon } = m
  chair(m)
  coat(m, halleck)
  for (let i = 0; i < 3; i++) {
    tube(
      [
        [14, 45 + i * 4, 28, 0.57],
        [8, 54 + i * 3, 33, 1.32],
        [0, 56 + i * 3, 30, 1.42],
        [-5, 61 + i * 3, 14, 0.59],
      ],
      cloth,
      6,
    )
  }
  leg(m, [11, 58, -12], [12, 56, 25], [14, 7, 34], true)
  foot(turn(14, 0, 34, 0.16))
  // Left over right in the visitor's view: one shoe hangs free of the base.
  leg(m, [-11, 61, -11], [12, 75, 26], [-7, 24, 39], true)
  foot(turn(-7, 17, 39, -0.46, -0.42))
  ribbon(
    [
      [
        [-18, 100, -3],
        [-25, 67, 18],
      ],
      [
        [12, 88, 6],
        [9, 77, 25],
      ],
      [
        [27, 80, -6],
        [29, 68, 3],
      ],
    ],
    cloth,
  )
  drape(
    m,
    [
      [
        [-23, 87, -10, 3],
        [-18, 70, 19, 3],
      ],
      [
        [-30, 62, 3, 3],
        [-26, 45, 13, 3],
      ],
      [
        [-31, 7, 4, 3],
        [-25, 17, 21, 3],
      ],
    ],
    4,
  )
  sleeve(m, [-22, 112, -10], [-29, 80, -7], [-30, 64, 15])
  // Fanned leaves beside his dropped arm and a separate raised card.
  book(turn(-31, 60, 17, 1.16, -0.44), 8, 10, 2.6)
  grip(turn(-34, 65, 18, -0.9, -0.61), 1)
  sleeve(m, [22, 111, -13], [29, 80, -3], [26, 96, 18])
  book(turn(22, 99, 19, -0.24, 0.87), 7.3, 6.4, 0.65)
  grip(turn(26, 96, 21, -0.29, 0.62), -1)
  tube(
    [
      [13, 94, 23, 0.32],
      [30, 99, 21, 0.45],
    ],
    gold,
    5,
  )
}
