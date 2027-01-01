import { eyeScreen, monitor } from './times-screen.js'
import { lettering as text } from './lettering.js'
import { TILE } from './geo.js'
import { countdown } from './times-tower.js'
import { campaign } from './times-art.js'
import { plaza } from './times-plaza.js'
import { Batch } from './tiles.js'

// All anchors are in the bundled OpenFreeMap 14/4824/6157 tile. Walk each
// wall backwards around its ring: +x is right as seen from outside, +d out.
const unit = TILE / 4096
const at = (x, y) => [unit * x, unit * (y - 12288)]
const ink = 0x111325,
  steel = 0x3b4456,
  brass = 0xb88653,
  white = 0xfff6d7
const pink = 0xff217c,
  gold = 0xffbe39,
  aqua = 0x40ffeb,
  glow = 9

function frame(m, [x0, z0], [x1, z1]) {
  const span = Math.hypot(x1 - x0, z1 - z0)
  const c = (x1 - x0) / span,
    s = (z1 - z0) / span
  const point = (x, d) => [x0 + c * x - s * d, z0 + s * x + c * d]
  function face(points, color, kind = 0, light = 1) {
    const ids = points.map(([x, y, d], i) => {
      const [X, Z] = point(x, d)
      const tint = Array.isArray(color) ? color[i] : color
      if (kind === monitor) return m.vertex(X, y, Z, tint, y, kind, x)
      return m.vertex(X, y, Z, tint, light, kind)
    })
    if (ids.length === 4) m.quad(...ids)
    else m.indices.push(...ids)
  }
  // x center, y bottom, d front. Depth projects back into the facade.
  function panel(x, y, d, w, h, color, depth = 0, kind = 0, topKind = 0) {
    const l = x - w / 2,
      r = x + w / 2
    const rect = (z) => [
      [l, y, z],
      [r, y, z],
      [r, y + h, z],
      [l, y + h, z],
    ]
    const front = rect(d)
    face(front, color, kind)
    if (!depth) return
    const back = rect(d - depth)
    face(back, color, 0, 0.78)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([front[i], front[j], back[j], back[i]], color, i === 2 ? topKind : 0, [0.55, 0.81, 1.12, 0.72][i])
    }
  }
  return { face, panel, point, span }
}

function screenText(f, word, x, y, d, w, h, color, weight) {
  text(f, word, x, y, d, w, h, color, weight, monitor)
}

// Each poster is original vector art in a metric frame. Separate the drawn
// layers in depth so the long view down Broadway doesn't shimmer at night.
function poster(f, x, y, w, h, title, bottom, top, accent) {
  const { face, panel } = f
  const r = Math.min(w, h)
  panel(x, y - 0.26, 0.72, w + 0.52, h + 0.52, ink, 0.76)
  panel(x, y - 0.16, 0.735, w + 0.32, h + 0.32, steel)
  panel(x, y, 0.77, w, h, [bottom, bottom, top, top], 0, monitor)
  if (title === 'RAIL' || title === 'VEIL' || title === 'FIZZ')
    return campaign(f, x, y, w, h, title, text)
  const band = (cx, cy, d, width, height, color) => panel(cx, cy, d, width, height, color, 0, monitor)
  function disc(cx, cy, d, radius, color, n = 36) {
    function p(i) {
      const t = (i * Math.PI * 2) / n
      return [cx + radius * Math.cos(t), cy + radius * Math.sin(t), d]
    }
    for (let i = 0; i < n; i++) face([[cx, cy, d], p(i), p(i + 1)], color, monitor)
  }
  function sparkle(cx, cy, radius) {
    for (const a of [-1, 1])
      face(
        [
          [cx + a * radius, cy, 0.85],
          [cx, cy + radius * 0.21, 0.85],
          [cx - a * radius, cy, 0.85],
          [cx, cy - radius * 0.21, 0.85],
        ].map(([u, v, z]) => (a > 0 ? [u, v, z] : [cx + v - cy, cy + u - cx, z])),
        white,
        monitor,
      )
  }
  if (title === 'BLOOM') {
    // Rosettes with offset petals. Keep the outer ring clear of the bezel.
    const cy = y + h * 0.58
    for (let j = 0; j < 2; j++) {
      const n = j ? 9 : 13
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n + j * 0.3
        const petal = (a, b) => [
          x + r * (Math.sin(t) * a + Math.cos(t) * b),
          cy + r * (Math.cos(t) * a - Math.sin(t) * b),
          0.82 + j * 0.04,
        ]
        const p = j ? 0.24 : 0.37
        face(
          [petal(0, 0), petal(p * 0.71, 0.05), petal(p, 0), petal(p * 0.71, -0.05)],
          j ? white : accent,
          monitor,
        )
      }
    }
    disc(x, cy, 0.91, r * 0.1, pink)
    disc(x, cy, 0.96, r * 0.065, gold)
    screenText(f, title, x, y + h * 0.05, 0.87, w * 0.81, h * 0.128, white, 1.17)
  } else if (title === 'JAZZ') {
    const key = w / 21
    for (let i = 0; i < 21; i++) {
      const left = x - w / 2 + i * key
      band(left + key / 2, y, 0.83, key * 0.96, h * 0.31, white)
      if (![2, 6].includes(i % 7)) band(left + key, y + h * 0.13, 0.88, key * 0.58, h * 0.18, ink)
      band(
        left + key / 2,
        y + h * 0.32,
        0.84,
        key * 0.63,
        h * (0.09 + 0.15 * Math.sin(i * 0.91) ** 2),
        accent,
      )
    }
    screenText(f, title, x, y + h * 0.61, 0.87, w * 0.77, h * 0.3, white, 1.25)
  } else if (title === 'TIMES') {
    // The two-line masthead of the north tower. Radial fan of light.
    const cy = y + h * 0.73
    for (let i = 0; i < 24; i++) {
      const p = (j) => [
        x + r * 0.24 * Math.cos((j * Math.PI) / 12),
        cy + r * 0.24 * Math.sin((j * Math.PI) / 12),
        0.83,
      ]
      face([[x, cy, 0.83], p(i), p(i + 0.7)], i % 2 ? accent : white, monitor)
    }
    disc(x, cy, 0.88, r * 0.165, pink)
    const radius = r * 0.122
    disc(x, cy, 0.94, radius, 0xffffff)
    screenText(f, title, x, y + h * 0.306, 0.87, w * 0.9, h * 0.162, white, 1.3)
    screenText(f, 'SQUARE', x, y + h * 0.146, 0.87, w * 0.9, h * 0.12, accent)
    return () => eyeScreen(f, x, cy, radius * 0.37)
  } else if (title === 'MOON' || title === 'CITY') {
    const cy = y + h * 0.45
    disc(x, cy, 0.83, r * 0.27, accent)
    for (let i = 0; i < 10; i++) {
      sparkle(
        x + (i % 2 ? -1 : 1) * (0.31 + 0.036 * (i % 5)) * w,
        y + h * (0.37 + ((i * 7) % 10) * 0.032),
        (i % 3 ? 0.013 : 0.027) * r,
      )
    }
    for (let i = 0; i < 17; i++) {
      const cx = x + ((i - 8) * w) / 17
      const bh = h * (0.09 + (i === 8 ? 0.33 : 0.031 * ((i * 5) % 8)))
      band(cx, y, 0.89, w / 17, bh, i % 2 ? ink : 0x291258)
      if (i === 8) {
        band(cx, y + bh, 0.89, w / 27, h * 0.048, ink)
        band(cx, y + bh + h * 0.048, 0.89, w / 170, h * 0.085, ink)
      }
      for (let j = 1; j < 6 && j * h * 0.051 < bh; j++)
        band(cx, y + j * h * 0.044, 0.95, w / 29, h * 0.012, (j + i) % 3 ? bottom : white)
    }
    screenText(f, title, x, y + h * 0.76, 0.89, w * 0.78, h * 0.17, white, 1.2)
  } else {
    // A split sunrise. Cut the lower half of the sun into ribbons.
    const a = 0.41 * r,
      cx = x - w * 0.21,
      cy = y + h * 0.5
    disc(cx, cy, 0.83, a, accent)
    for (let i = 0; i < 7; i++) {
      const k = (i + 1) / 8
      band(cx, cy - k * a, 0.89, Math.sqrt(1 - k * k) * a * 2.06, k * a * 0.118, bottom)
    }
    screenText(f, title, x + w * 0.2, y + h * 0.31, 0.95, w * 0.52, h * 0.4, white, 1.16)
  }
}

// 2 Times Square: the hotel tower, paired side screens and low wrap sit on
// different rings (2586192492/2586192450). Approximate OUTFRONT's Summit,
// Giant Twins and Cube dimensions, using original campaigns throughout.
function northEnd(wall) {
  const f = wall(3553, 1083, 3591, 1099)
  const x = f.span / 2
  const drawEye = poster(f, x, 19.7, 17.62, 19, 'TIMES', 0x581668, 0x151a77, aqua)
  poster(f, x, 39.8, 17.62, 22.2, 'FIZZ', 0x0789b8, 0xa9f1e8)
  poster(f, x, 63.2, 17.09, 20, 'CITY', 0x3310ae, 0x061545, pink)
  for (const y of [18.4, 39, 62.3, 83.5]) {
    // Solid ledges and inset channels, with warm, individually spaced lamps.
    f.panel(x, y, 1.1, f.span + 0.5, 0.44, steel, 1.2)
    f.panel(x, y + 0.11, 1.15, f.span, 0.21, ink)
    for (let j = 0; j < 28; j++)
      f.panel(((j + 0.5) * f.span) / 28, y + 0.16, 1.19, 0.34, 0.11, gold, 0, glow)
  }
  for (const side of [-1, 1]) {
    const u = x + side * (x + 0.09)
    f.panel(u, 18.1, 1.02, 0.44, 65.85, steel, 1.08)
    for (let i = 0; i < 11; i++)
      f.panel(u, 18.4 + i * 5.94, 1.06, 0.18, 5.35, i % 3 ? white : aqua, 0, glow)
    // The twins wrap onto the two diverging avenue walls. Alternate the
    // light bars like the levels of the keyboards on the side returns.
    const wing = side < 0 ? wall(3562, 1061, 3553, 1083) : wall(3591, 1099, 3600, 1077)
    const w = wing.span
    wing.panel(w / 2, 32.9, 0.74, w, 29.5, ink, 0.84)
    wing.panel(w / 2, 33, 0.78, w - 0.22, 29.3, [0x39259c, 0x5912bb, 0xfa285b, 0x9c1468], 0, monitor)
    for (let i = 0; i < 22; i++) {
      const l = 3 + 5 * Math.sin(i * 0.24) ** 2
      wing.panel(w / 2, 33.8 + 1.29 * i, 0.84, l, 0.8, [gold, white, white, pink], 0, monitor)
    }
  }
  const base = wall(3548, 1105, 3570, 1118)
  for (const side of [base, wall(3557, 1085, 3548, 1105), wall(3570, 1118, 3584, 1096)]) {
    poster(side, side.span / 2, 6.25, side.span - 0.35, 10.6, 'JAZZ', 0x400936, 0xf03c48, gold)
  }
  for (const y of [5.66, 17.16]) {
    base.panel(base.span / 2, y, 1.42, base.span + 1.12, 0.51, ink, 1.55)
    base.panel(base.span / 2, y + 0.15, 1.46, base.span + 1, 0.14, gold, 0, glow)
  }
  return drawEye
}

// TSX: one continuous LED skin around 47th, not a grid of posters. Follow
// the outer envelope of the 20 m podium and its offset upper return. The
// 27.84 m rise and 12.8 m stage ribbon follow SNA Displays' Square specs.
function theater(wall) {
  const corners = [
    [3652, 1208],
    [3616, 1187],
    [3609, 1185],
    [3606, 1188],
    [3602, 1201],
    [3579, 1245],
  ]
  let run = 0
  for (let i = 1; i < corners.length; i++) {
    const f = wall(...corners[i - 1], ...corners[i])
    const w = f.span
    f.panel(w / 2, 6, 0, w, 28.45, ink, 1.5)
    f.panel(w / 2, 6.3, 0.035, w, 27.84, [0xa20b55, 0xa20b55, 0x120735, 0x120735], 0, monitor)
    // Sweeping music staff drawn in arc length, so the light trails bend
    // around the corner and still register at every seam.
    const n = Math.ceil(w / 1.15)
    for (let j = 0; j < 9; j++) {
      const curve = (k, r) => {
        const x = (k * w) / n
        const t = run + x
        return [x, 18 + j * 0.7 + (6 - j * 0.43) * Math.sin(t * 0.19 + j * 0.12) + r, 0.09]
      }
      for (let k = 0; k < n; k++) {
        const r = j === 3 ? 0.64 : 0.13
        f.face(
          [curve(k, 0), curve(k + 1, 0), curve(k + 1, r), curve(k, r)],
          j === 3 ? gold : j % 2 ? pink : 0xff5268,
          monitor,
        )
      }
    }
    run += w
    if (i === 1) screenText(f, 'ENCORE', w / 2, 27, 0.16, w * 0.82, 4.7, white, 1.2)
    if (i !== corners.length - 1) continue
    const x = w / 2
    screenText(f, 'OVERTURE', x, 28.5, 0.16, w * 0.89, 3.85, white, 1.18)
    // Paired curtains, scalloped pools of footlight and splayed wings
    // inside the screen opening. The apron extends 10 ft over the street.
    f.panel(x, 9, 0.17, 10.1, 10.4, ink)
    f.panel(x, 9.3, 0.23, 9.2, 9.2, [0x663961, 0x663961, 0x10192a, 0x10192a], 0, monitor)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const a = x + side * (4.6 - j * 0.48)
        const b = x + side * (4.6 - j * 0.19)
        f.face(
          [
            [a, 18.5, 0.33],
            [a - side * 0.49, 18.5, 0.33],
            [b - side * 0.2, 9.3, 0.33],
            [b, 9.3, 0.33],
          ],
          [0xfe244c, 0x801337, 0x46091f, 0xca0b35],
          monitor,
        )
      }
      f.panel(x + side * 5, 9.1, 0.85, 0.34, 10.1, steel, 0.74)
      for (let j = 0; j < 10; j++) f.panel(x + side * 5, 9.6 + j * 0.96, 0.9, 0.16, 0.25, gold, 0, glow)
    }
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 1.1,
        b = x + j * 1.45
      f.face(
        [
          [a - 0.1, 18.5, 0.28],
          [a + 0.1, 18.5, 0.28],
          [b + 0.68, 9.4, 0.28],
          [b - 0.68, 9.4, 0.28],
        ],
        [white, white, 0x773575, 0x773575],
        monitor,
      )
      f.panel(a, 18.2, 0.38, 0.39, 0.27, white, 0, glow)
    }
    f.panel(x, 7.65, 3.05, 12.8, 1.62, ink, 3.1, monitor)
    for (const y of [7.76, 9.04]) f.panel(x, y, 3.09, 12.71, 0.08, gold, 0, glow)
    screenText(f, 'LIVE ON BROADWAY', x, 8, 3.12, 10.38, 0.85, white)
  }
  const crown = wall(3605, 1224, 3589, 1252)
  const x = crown.span / 2
  poster(crown, x, 36, 13.43, 20.88, 'BLOOM', 0x761158, 0x2539bf, 0xff2d79)
  for (const u of [x - 7, x + 7]) {
    crown.panel(u, 35, 0.83, 0.41, 109.6, steel, 0.9)
    crown.panel(u, 57, 0.87, 0.14, 87, aqua, 0, glow)
  }
  for (const f of [crown, wall(3626, 1272, 3589, 1252)]) {
    f.panel(f.span / 2, 140.6, 0.68, f.span, 4.87, ink, 0.73)
    f.panel(f.span / 2, 140.75, 0.73, f.span, 4.55, [pink, pink, 0x391280, 0x391280], 0, monitor)
  }
}

// Recessed strips beneath the sign boxes catch the eye on approach from
// Broadway. Keep the soffits above the walk mesh and out of the poster art.
function canopy(f) {
  const w = f.span
  f.panel(w / 2, 5.62, 2.22, w, 0.43, ink, 2.32)
  f.panel(w / 2, 5.76, 2.25, w, 0.11, gold, 0, glow)
  const n = Math.floor(w / 1.4)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n
    f.face(
      [
        [x - 0.32, 5.59, 1.76],
        [x + 0.32, 5.59, 1.76],
        [x + 0.32, 5.59, 0.72],
        [x - 0.32, 5.59, 0.72],
      ],
      white,
      glow,
    )
    f.panel(x, 5.95, 2.27, 0.24, 0.08, white, 0, glow)
  }
}

// Snøhetta's long granite benches on the Broadway pedestrian island. Run
// each flank parallel to its own edge of polygon 149428383, leaving the
// desire line to the red steps open. Recess the light below the stone lip.
function seating(f) {
  const x = f.span / 2
  f.panel(x, -1.12, 0.37, f.span - 0.5, 0.73, 0x514c50, 0.74)
  f.panel(x, -0.4, 0.56, f.span, 0.26, 0x888687, 1.12)
  for (const side of [-1, 1]) {
    f.panel(x, -0.46, side * 0.39, f.span - 0.56, 0.06, 0xffbc72, 0, glow)
    for (const u of [1.1, f.span - 1.1]) {
      f.panel(u, -0.36, side * 0.57, 0.38, 0.18, steel)
      f.panel(u, -0.32, side * 0.58, 0.24, 0.1, ink)
    }
  }
  for (let j = 1; j < 6; j++) {
    const u = (j * f.span) / 6
    f.face(
      [
        [u - 0.012, -0.134, -0.56],
        [u + 0.012, -0.134, -0.56],
        [u + 0.012, -0.134, 0.56],
        [u - 0.012, -0.134, 0.56],
      ],
      steel,
    )
  }
}

function marquees(m) {
  const wall = (a, b, c, d) => frame(m, at(a, b), at(c, d))
  const wide = (f, y, h, ...art) => poster(f, f.span / 2, y, f.span - 0.9, h, ...art)
  seating(wall(3407, 1406, 3414, 1384))
  seating(wall(3463, 1346, 3451, 1365))
  const drawEye = northEnd(wall)
  theater(wall)
  const palace = wall(3579, 1246, 3559, 1282)
  wide(palace, 6.45, 21.55, 'VEIL', 0x120d2e, 0x4b3275)
  wide(palace, 29, 11, 'JAZZ', 0x081249, 0x264efa, aqua)
  wide(wall(3559, 1282, 3607, 1309), 6.45, 10.2, 'NOVA', 0x251e77, 0xbe3199, gold)
  wide(wall(3411, 1152, 3433, 1114), 24, 31, 'BLOOM', 0x891845, 0xe64750, gold)
  wide(wall(3633, 1152, 3727, 1205), 8, 19, 'RAIL', 0x0b4a58, 0xf4a43f)
  wide(wall(3438, 1248, 3447, 1215), 6, 13, 'CITY', 0xef5a29, 0xab1a71, gold)
  wide(wall(3451, 1199, 3462, 1156), 6, 7.3, 'SOL', 0x1427a8, 0x2678d4, aqua)

  // West side: a cylindrical ticker between the two wings of the Marquis.
  wide(wall(3389, 1415, 3397, 1387), 6.4, 24, 'MOON', 0x177bff, 0x231968, aqua)
  wide(wall(3417, 1317, 3426, 1288), 6.4, 24, 'JAZZ', 0x4e0e80, 0xc42e68, gold)
  const arc = [
    [3396, 1370],
    [3407, 1366],
    [3415, 1360],
    [3419, 1351],
    [3420, 1341],
    [3417, 1331],
    [3412, 1324],
  ]
  for (let i = 1; i < arc.length; i++) {
    const f = frame(m, at(...arc[i - 1]), at(...arc[i]))
    const x = f.span / 2
    // Faceted street window bays under the cylindrical ribbon. Set the
    // transoms back behind the stainless fins and the projecting light strip.
    f.panel(x, -0.94, 0.38, f.span + 0.12, 7.1, ink)
    for (const j of [-1, 1]) {
      const u = x + j * f.span * 0.25
      f.panel(u, -0.54, 0.42, f.span * 0.5 - 0.18, 3.71, 0x674339, 0, 9.25)
      f.panel(u, 3.28, 0.42, f.span * 0.5 - 0.18, 1.93, 0x213342, 0, 9.375)
      f.panel(u, 2.61, 0.45, f.span * 0.5 - 0.18, 0.048, brass)
      f.panel(u, 5.65, 0.44, f.span * 0.5 - 0.18, 0.08, white, 0, glow)
    }
    f.panel(0.08, -0.9, 0.53, 0.15, 7.05, steel, 0.16)
    f.panel(x, 6.15, 0.41, f.span + 0.22, 31, ink, 0.5)
    for (let j = 0; j < 3; j++) {
      const y = 6.5 + j * 10.3
      const color = [pink, 0x3642f4, 0x0192aa][j]
      f.panel(x, y, 0.45, f.span + 0.14, 9.8, color, 0, monitor)
      for (const h of [0.2, 9.4]) f.panel(x, y + h, 0.48, f.span + 0.14, 0.11, white, 0, monitor)
      screenText(
        f,
        ['LIGHTS', 'NYCITY', 'TONITE'][j][i - 1],
        x,
        y + 2.35,
        0.51,
        f.span * 0.86,
        5.1,
        white,
        1.2,
      )
    }
  }
  const east = wall(3519, 1355, 3462, 1461)
  const split = east.span * 0.61
  poster(east, split / 2, 6.5, split - 0.85, 13, 'RAIL', 0x0b4a58, 0xf4a43f)
  poster(
    east,
    (split + east.span) / 2,
    6.5,
    east.span - split - 0.85,
    13,
    'DANCE',
    0xdb1450,
    0x740e96,
    gold,
  )
  for (const f of [east, palace, wall(3389, 1415, 3397, 1387), wall(3417, 1317, 3426, 1288)]) canopy(f)
  wide(wall(3520, 1419, 3507, 1443), 20.8, 20, 'CITY', 0x374aff, 0x251771, pink)
  wide(wall(3322, 1573, 3372, 1481), 6.2, 18, 'JAZZ', 0x28153e, 0xd11e52, gold)
  wide(wall(3449, 1497, 3411, 1608), 6.2, 12, 'NOVA', 0x124e93, 0x381bac, aqua)
  wide(wall(3381, 1667, 3343, 1798), 6.2, 18, 'SOL', 0xcd1851, 0x770b52, gold)
  wide(wall(3233, 1735, 3298, 1617), 6.2, 24, 'DANCE', 0x4229ce, 0x181b74, pink)

  // Incandescent blade projecting from the narrow return by the Minskoff.
  const f = wall(3360, 1477, 3365, 1452)
  for (const h of [6.9, 14, 21.1]) f.panel(5, h, 2.5, 0.28, 0.21, steel, 2.55)
  f.panel(5, 6.2, 3.24, 0.65, 15.9, brass, 2.41)
  for (const side of [-1, 1]) {
    const x = 5 + side * 0.325
    const b = frame(m, f.point(x, 2 + side), f.point(x, 2 - side))
    b.panel(1, 6.28, 0.02, 2.23, 15.72, 0x6a1126)
    for (const [i, ch] of [...'BROADWAY'].entries())
      text(b, ch, 1, 20.05 - 1.88 * i, 0.086, 1.53, 1.57, white, 1.25)
    for (const u of [0, 2])
      for (let i = 0; i < 58; i++) b.panel(u, 6.4 + i * 0.27, 0.055, 0.09, 0.09, gold, 0, glow)
  }
  // Downtown stack and faceted ball centered on the mapped mast.
  wide(wall(3265, 1849, 3252, 1841), 6, 22, 'CITY', 0xec2084, 0x102476, gold)
  wide(wall(3252, 1898, 3227, 1886), 81, 27, 'TIMES', 0xc71049, 0x291069, gold)
  wide(wall(3252, 1898, 3265, 1849), 6, 16, 'MOON', 0x3567ff, 0x1f2451, white)
  countdown(wall)
  const ball = wall(3230, 1912, 3231, 1912)
  const point = (i, j) => {
    const a = (i * Math.PI) / 8,
      b = (j * Math.PI) / 8
    return [1.9 * Math.cos(a) * Math.cos(b), 131 + 1.9 * Math.sin(b), 1.9 * Math.sin(a) * Math.cos(b)]
  }
  for (let j = -4; j < 4; j++) {
    for (let i = 0; i < 16; i++) {
      const a = point(i, j),
        b = point(i + 1, j),
        c = point(i + 1, j + 1),
        d = point(i, j + 1)
      if (j > -4) ball.face([a, b, c], (i + j) % 2 ? aqua : white, glow)
      if (j < 3) ball.face([a, c, d], (i + j) % 2 ? 0x4587ff : pink, glow)
    }
  }
  return drawEye
}

const grade = -0.672
function duffy(m) {
  const ground = frame(m, [0, 0], [1, 0])
  // Central apron within transportation polygon 149548743. Long bands of
  // granite inlay lead from Cohan to the foot of the steps.
  const flags = frame(m, at(3497, 1265), at(3508, 1269))
  plaza(flags, grade)
  // Illustrative stone joints on the walking face only, below the inlay.
  flags.panel(0, -1.09, 1.65, 12.8, grade + 1.09, 0xb2b4b6, 58, 0, -10)
  for (let i = 0; i < 37; i++) {
    const z = 1.58 - i * 1.57
    flags.face(
      [
        [-6.4, grade + 0.005, z],
        [6.4, grade + 0.005, z],
        [6.4, grade + 0.005, z - 0.06],
        [-6.4, grade + 0.005, z - 0.06],
      ],
      0x858d95,
    )
  }
  // Ring of 2586192400, interpolated independently at both sides (the top
  // widens and skews west). 27 treads; rise 16 ft 1 in. In lieu of a
  // transparent pass, model the side glazing as opaque reflected bands.
  const left = at(3519, 1183),
    right = at(3539, 1194)
  const endLeft = at(3529, 1143),
    endRight = at(3557, 1159)
  const rise = 4.9 / 27
  function p(u, step, h) {
    const lerp = (a, b, t) => a + t * (b - a)
    const xy = (i) => lerp(lerp(left[i], right[i], u), lerp(endLeft[i], endRight[i], u), step / 27)
    return [xy(0), grade + h, xy(1)]
  }
  function band(a, b, i, j, h, k, color, kind) {
    ground.face([p(a, i, h), p(b, i, h), p(b, j, k), p(a, j, k)], color, kind)
  }
  // The east end of the toe runs past the granite apron onto lower paving.
  band(0, 1, 0, 0, -0.45, 0, ink)
  // Model the light in the glass section, not an extra skin over the stair.
  // The bright edge turns onto the tread and fades into the next riser's shadow.
  for (let i = 0; i < 27; i++) {
    const h = (i + 1) * rise
    band(0, 1, i, i, h - rise, h - 0.05, [0x9a0621, 0x9a0621, 0xfa1430, 0xfa1430], glow)
    band(0, 1, i, i, h - 0.05, h - 0.027, [0xb00419, 0xb00419, 0x640c21, 0x640c21], glow)
    band(0, 1, i, i, h - 0.027, h, [0xff4332, 0xff4332, 0xff9872, 0xff9872], glow)
    band(0, 1, i, i + 0.06, h, h, [0xff9872, 0xff9872, 0xee1829, 0xee1829], glow)
    band(0, 1, i + 0.06, i + 1, h, h, [0xd60a24, 0xd60a24, 0x750d21, 0x750d21], glow)
    for (let j = 1; j < 8; j++) {
      const u = j / 8
      band(u - 0.001, u + 0.001, i, i + 1, h + 0.004, h + 0.004, 0x700f19)
    }
    // Run the reflection up the rake beneath the luminous sawtooth. Inlay
    // each joint in the side instead of laying a fin across the riser.
    for (const u of [0, 1]) {
      const a = i % 3 === 0 ? i + 0.06 : i
      const b = i + 1
      const side = (t) => p(u, t, t * rise - 0.05)
      const horizon = (t) => p(u, t, t * rise * 0.43 - 0.12)
      if (a > i)
        ground.face([p(u, i, -0.45), p(u, a, -0.45), side(a), side(i)], [steel, white, white, steel])
      ground.face(
        [p(u, a, -0.45), p(u, b, -0.45), horizon(b), horizon(a)],
        [0x142235, 0x142235, 0x435970, 0x60758b],
      )
      ground.face(
        [horizon(a), horizon(b), side(b), side(a)],
        [0xabccdc, 0x779fb9, 0x41344c, 0x7a526b],
      )
      ground.face(
        [side(i), side(b), p(u, b, h), p(u, i, h)],
        [0x640c21, 0x960c20, 0xff4332, 0xff7653],
        glow,
      )
    }
  }
  for (const u of [0, 0.5, 1]) {
    for (let i = 0; i < 28; i += 2) {
      const a = p(u, i, 0)
      ground.panel(a[0], a[1] + i * rise - 0.015, a[2] + 0.032, 0.065, 1.02, 0x9db3c9, 0.065)
    }
    // Keep both top surfaces on their original lines. Give the lower rail
    // depth too, so it remains visible from alongside the flight.
    function rail(w, bottom, top) {
      const l = u - w,
        r = u + w
      for (const x of [l, r])
        ground.face(
          [p(x, 0, bottom), p(x, 27, bottom + 4.9), p(x, 27, top + 4.9), p(x, 0, top)],
          [steel, steel, 0xbcd3df, 0xbcd3df],
        )
      band(l, r, 0, 27, bottom, bottom + 4.9, ink)
      band(l, r, 0, 27, top, top + 4.9, white)
      band(l, r, 0, 0, bottom, top, steel)
      // The upper handrail ends in the crossbar; the lower one ends free.
      if (top < 0.95) band(l, r, 27, 27, bottom + 4.9, top + 4.9, steel)
    }
    rail(0.004, 0.95, 1.03)
    if (u !== 0.5) rail(0.002, 0.375, 0.42)
  }
  band(0, 1, 27, 27, 0, 4.9, 0x324762)
  band(-0.004, 1.004, 27, 27, 5.85, 5.93, steel)
  band(0, 1, 26.61, 27, 5.93, 5.93, white)
  const booth = frame(m, endRight, endLeft)
  const x = booth.span / 2
  booth.panel(x, grade - 0.45, 0.09, booth.span, 0.55, ink, 0.11)
  for (let i = 0; i < 9; i++) {
    const a = x + (i - 4) * 1.38
    booth.panel(a, grade + 0.11, 0.08, 1.32, 2.96, 0xc9dae4, 0.1)
    booth.panel(a, 0.3, 0.093, 1.14, 1.37, 0x17243a)
    booth.panel(a, 0.47, 0.111, 1.06, 1.13, [0x14212f, 0x24344c, 0x8fa9bb, 0x51627c])
    booth.panel(a, 0.28, 0.31, 1.17, 0.083, brass, 0.24)
    booth.panel(a, 1.81, 0.11, 0.88, 0.24, 0xc11136, 0, glow)
    text(booth, 'ABCDEFGHI'[i], a, 1.846, 0.122, 0.15, 0.167, white)
  }
  booth.panel(x, 2.46, 0.26, booth.span - 0.15, 1.59, ink, 0.28)
  text(booth, 'TICKETS', x, 2.72, 0.3, 9.6, 1, 0xff472d, 1.23)
}

// Interpret the bronze silhouettes and granite proportions, not replicas.
// NYC Parks monuments 416 and 282; OSM POIs 26395316951 and 24351107911.
function monument(m, a, b, cross) {
  const f = frame(m, at(a, b), at(a + 11, b + 4))
  const rock = cross ? 0x596666 : 0xbebcb5,
    bronze = 0x3f574c
  const slab = (x, y, w, h, d, color, z = 0) => f.panel(x, grade + y, z + d / 2, w, h, color, d)
  if (cross) {
    slab(0, 0, 2.94, 0.16, 2.43, rock)
    slab(0, 0.16, 2.55, 0.17, 2.24, rock)
    slab(0, 0.33, 1.63, 0.63, 1.61, 0x465354)
    slab(0, 0.96, 1.48, 1.1, 1.48, rock)
    slab(0, 0.34, 0.61, 5.35, 0.47, rock, -0.94)
    slab(0, 4.23, 2.34, 0.58, 0.46, rock, -0.94)
    for (let i = 0; i < 28; i++) {
      const p = (i, r) => [
        r * Math.sin((i * Math.PI) / 14),
        grade + 4.52 + r * Math.cos((i * Math.PI) / 14),
        -0.72,
      ]
      f.face([p(i, 0.73), p(i, 0.91), p(i + 1, 0.91), p(i + 1, 0.73)], rock)
    }
  } else {
    slab(0, 0, 2.21, 0.14, 2.21, 0x65686c)
    slab(0, 0.14, 1.09, 2.12, 1.85, rock)
    f.panel(0, 0.61, 0.94, 0.67, 0.49, bronze)
  }
  const y = cross ? 2.06 : 2.26,
    h = cross ? 2.28 : 2.61
  // Rings are height as a fraction of the casting, then center and radii.
  function casting(rings) {
    const sample = ([t, x, z, w, d], i) => {
      const angle = (i * Math.PI) / 5
      return [x + Math.cos(angle) * w, grade + y + h * t, z + Math.sin(angle) * d]
    }
    for (let i = 0; i < 10; i++) {
      const light = 0.88 + 0.32 * Math.sin((i * Math.PI) / 5 - 0.8)
      for (let j = 1; j < rings.length; j++) {
        const a = rings[j - 1],
          b = rings[j]
        f.face([sample(a, i), sample(a, i + 1), sample(b, i + 1), sample(b, i)], bronze, 0, light)
      }
      const top = rings.at(-1)
      f.face(
        [[top[1], grade + y + h * top[0], top[2]], sample(top, i), sample(top, i + 1)],
        bronze,
        0,
        1.28,
      )
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 0.18,
      z = side * 0.16
    casting([
      [0, x, z + 0.07, 0.125, 0.22],
      [0.04, x, z + 0.06, 0.115, 0.2],
      [0.07, x, z, 0.08, 0.1],
      [0.24, x, z + 0.04, 0.1, 0.125],
      [0.48, x * 0.8, 0, 0.14, 0.14],
    ])
    const hand = side === 1 && !cross ? 0.42 : 0.23
    casting([
      [0.49, side * hand, 0.13, 0.065, 0.09],
      [0.55, side * hand, 0.13, 0.084, 0.11],
      [0.65, side * 0.38, 0.01, 0.095, 0.12],
      [0.78, side * 0.31, 0, 0.13, 0.14],
      [0.815, side * 0.26, 0, 0.06, 0.09],
    ])
  }
  casting([
    [cross ? 0.27 : 0.4, 0, -0.03, 0.39, 0.31],
    [0.52, 0, 0, 0.315, 0.24],
    [0.61, 0, 0, 0.275, 0.19],
    [0.78, 0, 0, 0.35, 0.21],
    [0.825, 0, 0, 0.16, 0.14],
    [0.855, 0, 0.045, 0.1, 0.115],
    [0.88, 0, 0.08, 0.13, 0.15],
    [0.94, -0.02, 0.06, 0.147, 0.16],
    [0.985, -0.02, 0.045, 0.12, 0.13],
    [1, -0.02, 0.04, 0.06, 0.08],
  ])
  if (!cross) slab(0.43, y, 0.036, 1.41, 0.04, bronze, 0.14)
  text(
    f,
    cross ? 'DUFFY' : 'COHAN',
    0,
    0.79,
    cross ? 0.758 : 0.95,
    cross ? 0.84 : 0.58,
    0.105,
    brass,
    0.75,
    0,
  )
}

export function times() {
  const m = new Batch()
  const drawEye = marquees(m)
  duffy(m)
  monument(m, 3526, 1192, true)
  monument(m, 3497, 1265, false)
  // Keep the night overlay last so switching modes needs only a draw range.
  const dayCount = m.indices.length
  drawEye()
  return { ...m.pack(), dayCount }
}
