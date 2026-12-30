import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'

const buff = 0xb79c77, reveal = 0x77624d, drip = 0x886e54, rim = 0xd1b693
const iron = 0x28272a, cap = 0x47413e, pale = 0xe0d6bd, sash = 0x342d2a

// Carry each cross section along the surveyed sides. At the step only
// the back of the high volume is exposed. The final cut is oblique.
function shell({ face, length }, profile) {
  const rear = [[-1.597221, 39.131907], [4.292531, 39.497936]]
  function section([depth, y]) {
    return rear.map(([x, d], i) => {
      const t = depth == null ? 1 : depth / d
      return [(1 - t) * i * length + t * x, y, -t * d]
    })
  }
  const foot = ([x, , z]) => [x, -0.56, z]
  const end = [null, profile.at(-1)[1]]
  let s = section(profile[0])
  for (const row of [...profile.slice(1), end]) {
    const t = section(row), step = s[0][2] === t[0][2]
    face([s[0], s[1], t[1], t[0]], step ? reveal : 0x857d73, step ? 0 : 5)
    if (!step) for (const i of [0, 1])
      face([foot(s[i]), foot(t[i]), t[i], s[i]], 0x976d56, 0, i ? 0.84 : 0.72)
    s = t
  }
  face([foot(s[0]), foot(s[1]), s[1], s[0]], reveal)
}

function rank(f, axes, [y, head, width], top, row) {
  const { face, box } = f, radius = width / 2, spring = head - (row === 2 ? 0.14 : 0)
  let edge = 0
  for (const [i, x] of axes.entries()) {
    const l = x - radius, r = x + radius
    panel(f, edge, y, l, top, 0, buff)
    edge = r
    for (const a of [l, r])
      face([[a, y, 0], [a, spring, 0], [a, spring, -0.2], [a, y, -0.2]], reveal)
    face([[l, y, 0], [r, y, 0], [r, y, -0.2], [l, y, -0.2]], drip)
    const glass = row === 2 ? 0x77929c : row ? 0x43515a : 0x344047
    const trim = i === 2 && row === 1 ? pale : sash
    dividedLight(f, l, y, r, spring, -0.2, glass, { trim, bars: [
      { columns: 2, z: -0.164, half: j => j === 1 ? 0.018 : 0.045 },
      { rows: 2, z: -0.15, half: 0.037 },
    ] })
    if (row === 2) {
      archHead(f, { x, radius, spring, rise: 0.14, segments: 14 }, a => {
        a.fan(-0.2, glass, 9.375)
        a.band(0, -0.2, 0, 0, reveal)
        a.spandrel(top, buff)
        a.band(0, 0, 0.09, 0.12, drip)
        a.band(0.09, 0.12, 0.15, 0.19, rim)
        a.band(0.15, 0.19, 0.21, 0.19, drip)
        a.band(0.21, 0.19, 0.21, 0, rim)
      })
    } else {
      panel(f, l, spring, r, top, 0, buff)
      face([[l, head, 0], [r, head, 0], [r, head, -0.2], [l, head, -0.2]], reveal)
      corniceBands(f, l - 0.16, r + 0.16, head, [
        [head + 0.17, -0.02, 0.09, buff], [head + 0.26, -0.02, 0.19, drip],
        [head + 0.32, -0.02, 0.22, rim],
      ])
    }
    box(l - 0.16, y - 0.13, -0.04, r + 0.16, y, 0.18, drip)
    if (row) for (const a of [l, r]) box(a - 0.065, y - 0.26, 0, a + 0.065, y - 0.13, 0.13, drip)
    if (row && i === row) {
      box(x - 0.34, y, -0.21, x + 0.34, y + 0.43, 0.36, pale)
      panel(f, x - 0.29, y + 0.05, x + 0.29, y + 0.38, 0.37, cap)
      for (let k = 1; k < 5; k++) panel(f, x - 0.28, y + k * 0.07, x + 0.28, y + k * 0.07 + 0.019, 0.38, iron)
    }
  }
  panel(f, edge, y, f.length, top, 0, buff)
}

function escape({ box, face }) {
  const bar = (...args) => box(...args, iron)
  const levels = [5.04, 9.45, 13.28]
  for (const [i, y] of levels.entries()) {
    bar(0.17, y - 0.11, 0, 3.95, y, 1.14)
    bar(0.17, y + 0.96, 1.09, 3.95, y + 1.02, 1.15)
    for (let j = 0; j <= 18; j++) {
      const x = 0.19 + j * 0.207
      bar(x - 0.016, y, 1.1, x + 0.016, y + 0.97, 1.14)
    }
    for (const x of [0.19, 3.92]) {
      bar(x - 0.025, y + 0.96, 0, x + 0.025, y + 1.02, 1.12)
      for (const z of [0.2, 0.44, 0.68, 0.92]) bar(x - 0.017, y, z, x + 0.017, y + 1, z + 0.035)
      face([[x, y - 0.66, 0], [x, y - 0.59, 0], [x, y - 0.1, 1], [x, y - 0.1, 1.12]], iron)
    }
    if (i === 0) continue
    const bottom = levels[i - 1], rise = y - bottom
    for (let j = 1; j < 16; j++) {
      const x = 0.57 + j * 0.15, h = bottom + rise * j / 16
      bar(x - 0.09, h - 0.046, 0.36, x + 0.09, h, 1.06)
    }
    for (const z of [0.36, 1.06]) for (const h of [0, 0.84]) {
      const t = h ? 0.09 : 0.2
      face([[0.57, bottom + h, z], [2.97, y + h, z], [2.97, y + h + t, z], [0.57, bottom + h + t, z]], iron)
      for (let j = 1; h && j < 4; j++) {
        const x = 0.57 + j * 0.6, base = bottom + rise * j / 4
        bar(x - 0.02, base, z - 0.02, x + 0.02, base + h, z + 0.02)
      }
    }
  }
  for (const x of [1.72, 2.17]) bar(x, 4.05, 1.15, x + 0.043, 9.45, 1.2)
  for (let i = 0; i < 18; i++) bar(1.72, 4.1 + i * 0.3, 1.16, 2.2, 4.13 + i * 0.3, 1.19)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68), { length: w, box } = f
  shell(f, fit.profile)
  panel(f, 0, -0.56, w, 4.99, 0, pale)
  for (const [l, r] of [[0.36, 4.48], [5.02, 5.99]]) {
    panel(f, l, 0, r, 3.97, 0.012, sash)
    panel(f, l + 0.068, 0.13, r - 0.068, 3.89, 0.025, 0x324042, 9.375)
  }
  box(4.48, 0, 0, 5.02, 3.8, 0.13, pale)
  box(4.4, 3.8, 0, 5.1, 3.98, 0.19, rim)
  box(0, 4.76, 0, w, 4.99, 0.29, pale)
  panel(f, 0, 4.99, w, fit.rows[0][0], 0, buff)
  fit.rows.forEach((row, i) => rank(f, fit.axes, row, fit.rows[i + 1]?.[0] ?? 16.16, i))
  corniceBands(f, 0, w, 16.16, [
    [16.29, -0.03, 0.2, iron], [16.41, -0.03, 0.15, cap], [17.06, -0.03, 0.09, iron],
    [17.21, -0.03, 0.45, cap], [17.38, -0.03, 0.51, iron], [17.46, -0.03, 0.58, cap],
  ])
  for (const x of [0.21, 2.1, 4.01, 5.92]) {
    box(x - 0.12, 16.4, 0.05, x + 0.12, 16.82, 0.28, cap)
    box(x - 0.17, 16.82, 0.06, x + 0.17, 17.06, 0.42, iron)
  }
  escape(f)
}
