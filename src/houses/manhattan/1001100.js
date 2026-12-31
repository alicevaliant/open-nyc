import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'
import { rakeBands } from '../../kit/rake.js'
import { trimBands } from '../../kit/trim.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'

const stone = 0xccc1aa, light = 0xeadfc8, shade = 0xa29280
const metal = 0x494340, pane = 0x35434d

// Relief approximation of the circular ornaments, not tracings of the carving.
function roundel({ face }, x, y, z, r) {
  function point(i, scale, d) {
    const t = Math.PI * i / 6
    return [x + r * scale * Math.cos(t), y + r * scale * Math.sin(t), d]
  }
  for (let i = 0; i < 12; i++) {
    face([point(i, 1, z), point(i + 1, 1, z), point(i + 1, .65, z + .12), point(i, .65, z + .12)],
      i < 6 ? light : shade)
    face([point(i, .65, z + .12), point(i + 1, .65, z + .12), [x, y, z + .05]], stone)
  }
}

// The small pediments crown the middle lights, not the whole triplets.
function triplet(f, l, r) {
  const { face, box } = f
  const c = (l + r) / 2
  dividedLight(f, l, 9.5, r, 12.36, .032, pane, { trim: metal, bars: [{ rows: 2, z: .06, half: .06 }] })
  for (const x of [l, r]) box(x - .13, 9.5, .01, x + .13, 12.36, .35, stone)
  for (const x of [c - .78, c + .78]) {
    box(x - .15, 9.5, .01, x + .15, 12.36, .62, light)
    trimBands(f, x, x, [[9.5, 9.76, .23, .04, .69, stone], [12.05, 12.28, .22, .04, .71, stone]])
  }
  box(l, 12.27, .02, r, 12.64, .43, stone)
  box(c - 1.18, 12.32, .03, c + 1.18, 12.64, .78, light)
  face([[c - 1.4, 12.64, .45], [c + 1.4, 12.64, .45], [c, 13.32, .45]], shade)
  for (const side of [-1, 1]) {
    const end = c + side * 1.4
    rakeBands(f, [end, 12.64], [c, 13.32], [[0, .29, .84, light]], { back: .02 })
    face([[end, 12.64, .02], [c, 13.32, .02], [c, 13.32, .84], [end, 12.64, .84]], stone, 0, .6)
    face([[end, 12.64, .02], [end, 12.93, .02], [end, 12.93, .84], [end, 12.64, .84]], stone)
  }
}

function balcony(f, c) {
  for (const x of [c - 2.06, c, c + 2.06]) {
    corniceBands(f, x - .2, x + .2, 8.26, [[8.62, .04, .8, shade], [8.97, .04, 1.15, stone]])
  }
  corniceBands(f, c - 2.73, c + 2.73, 8.97, [[9.27, .03, 1.32, light], [9.5, .03, 1.17, shade]])
  corniceBands(f, c - 2.64, c + 2.64, 9.5, [[10.04, .84, 1.18, stone], [10.21, .79, 1.27, light]])
  for (const x of [c - 2.64, c + 2.36]) {
    corniceBands(f, x, x + .28, 9.5, [[10.04, .03, .84, stone], [10.21, .03, .79, light]])
  }
}

// A broad middle sash and two narrow sidelights carry through the dark fields.
function tallBay(f, l, r) {
  const { box } = f
  const c = (l + r) / 2
  const frame = 0x393434
  dividedLight(f, l, 13.13, r, 29.92, .032, 0x29343e, { trim: metal, bars: [{ rows: 9, z: .064, half: .06 }] })
  panel(f, l, 29.92, r, 31.9, .032, frame)
  for (const x of [l, r]) box(x - .11, 13.13, .01, x + .11, 31.91, .24, frame)
  for (const x of [c - .86, c + .86]) box(x - .11, 13.13, .02, x + .11, 29.96, .31, frame)
  for (const y of [16.85, 20.58, 28.05]) {
    box(l, y - .4, .07, r, y + .4, .16, frame)
    box(l, y - .4, .16, r, y - .27, .22, metal)
  }
  trimBands(f, l, r, [[23.77, 24.84, .02, .03, .37, frame], [24.84, 25.06, .13, .09, .55, metal],
    [29.83, 30.09, .1, .08, .42, metal]])
  archHead(f, { x: c, spring: 30.09, radius: .8, segments: 8 }, ({ fan, band }) => {
    fan(.06, pane, 9.375)
    band(0, .06, 0, .27, frame)
    band(0, .27, .19, .35, metal)
  })
}

// Broadway, historic elevation through the triplets of attic openings.
function order(f) {
  const { box, length: w } = f
  function lightwell(l, r, y, h, columns, rows, offset = 0) {
    dividedLight(f, l, y, r, h, offset + .032, pane, { trim: metal, bars: [
      { columns, z: offset + .055, half: i => i % 2 ? .036 : .082 },
      { rows, z: offset + .065, half: .05 },
    ] })
    for (const x of [l, r]) box(x - .1, y, .01, x + .1, h, offset + .22, shade)
  }
  for (const y of [7.35, 9.5, 32.57, 36.55, 42.8]) {
    corniceBands(f, 0, w, y - .64, [
      [y - .49, 0, .42, shade], [y - .22, 0, .62, stone], [y, 0, .81, light],
    ])
  }
  for (let x = .71; x < w; x += 1.36) roundel(f, x, 8.09, .008, .55)
  for (const x of [7.2, 14.78]) {
    lightwell(x, x + 1.06, 1.61, 5.15, 1, 1, .25)
    roundel(f, x + .53, 5.57, .27, .51)
  }
  for (const x of [8.83, 13.55]) box(x - .27, .1, .015, x + .27, 6.7, .46, light)
  for (const [l, r] of [[0, 2.42], [6.64, 9.26], [13.08, 15.97], [20.04, w]]) {
    box(l, 9.5, .002, r, 29.6, .36, light)
    for (const s of [l + .2, r - .2]) box(s - .11, 11, .35, s + .11, 29.4, .45, stone)
    for (let y = .34; y < 6.51; y += .8) box(l, y, .01, r, y + .74, .26, stone)
    roundel(f, (l + r) / 2, 11.31, .36, .69)
    for (let i = 0; i < 5; i++) {
      const x = l + (i + .5) * (r - l) / 5
      box(x - .15, 29.55, .015, x + .15, 30.45 + Math.abs(i - 2) * .27, .56, light)
    }
    for (const x of [l + .54, r - .54]) roundel(f, x, 30.78, .57, .6)
    corniceBands(f, l - .25, r + .25, 31.01, [[31.42, 0, .57, shade], [31.79, 0, .76, light]])
  }
  for (const [l, r] of [[2.56, 6.5], [9.4, 12.94], [16.11, 19.9]]) {
    const c = (l + r) / 2
    const center = c > 8 && c < 14
    lightwell(l, r, center ? .12 : 1.06, 6.65, 4, 2)
    box(l, 3.89, .075, r, 4.31, .19, metal)
    triplet(f, l, r)
    if (center) balcony(f, c)
    tallBay(f, l, r)
    for (const x of [l - .13, c, r + .13]) {
      lightwell(x - .68, x + .68, 37.05, 41.75, 2, 2)
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = w / 2 + (i - 5) * 1.96
    lightwell(x - .49, x + .49, 32.83, 35.81, 1, 1)
    box(x - 1.24, 34.68, .02, x - .72, 35.88, .54, light)
    roundel(f, x - .98, 35.06, .54, .35)
  }
}

export function draw(batch, { ring }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -.68)
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = f.length / (dx * dx + dz * dz)
  const p = ring.map(([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) * scale,
    ((z - a[1]) * dx - (x - a[0]) * dz) * scale])
  function mass(plan, height) {
    const top = roofCap(f, plan, height, shade)
    for (let i = 0; i < top.length; i++) {
      const [x, y, z] = top[i], [u, h, v] = top[(i + 1) % top.length]
      f.face([[x, -.6, z], [u, -.6, v], [u, h, v], [x, y, z]], stone)
    }
  }
  const back = [23, p[4][1] + (23 - p[4][0]) / (p[5][0] - p[4][0]) * (p[5][1] - p[4][1])]
  const cut = [23, -30], side = [p[3][0] + (-30 - p[3][1]) / (p[4][1] - p[3][1]) * (p[4][0] - p[3][0]), -30]
  mass([...p.slice(0, 3), cut, back, ...p.slice(5)], 52.73)
  mass([p[2], p[3], side, cut], 33.29)
  mass([cut, side, p[4], back], 52.48)
  f.box(1.4, 52.72, -36.6, 22.76, 54.9, -2.3, shade)
  f.box(7.9, 54.89, -11.3, 15.16, 59.88, -5.8, stone)
  order(f)
}
