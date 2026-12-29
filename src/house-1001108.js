import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68, stone = 0xc4b7a2, pale = 0xe3d6c1, ash = 0xa09282
const shadow = 0x4e443d, iron = 0x25272c, joint = 0x71665b

function panel({ face }, x, y, r, h, z, tint, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], tint, kind)
}

// Round head with a dark soffit. Only the large ground arches have radial blocks.
function arch(f, cx, foot, spring, radius, ground) {
  const n = ground ? 10 : 4, l = cx - radius, r = cx + radius
  const point = (i, rad, z) => [cx + rad * Math.cos(i * Math.PI / n),
    spring + rad * Math.sin(i * Math.PI / n), z]
  panel(f, l, foot, r, spring, 0.08, iron)
  for (let i = 0; i < n; i++) {
    const a = point(i, radius, 0.08), b = point(i + 1, radius, 0.08)
    f.face([[cx, spring, 0.08], a, b], iron)
    f.face([a, b, point(i + 1, radius, 0.2), point(i, radius, 0.2)], shadow)
    if (ground) {
      const outer = radius + 0.87
      f.face([point(i, radius, 0.2), point(i + 1, radius, 0.2),
        point(i + 1, outer, 0.2), point(i, outer, 0.2)], joint)
      f.face([point(i + 0.05, radius, 0.23), point(i + 0.95, radius, 0.23),
        point(i + 0.95, outer - 0.07, 0.23), point(i + 0.05, outer - 0.07, 0.23)],
        [pale, stone, 0xb7a994][i % 3])
    }
  }
  if (ground) {
    for (const x of [l - 0.16, r]) f.box(x, foot, 0.07, x + 0.16, spring, 0.2, ash)
    for (let i = 1; i < 7; i++) {
      const x = l + radius * i / 3
      panel(f, x - 0.024, foot, x + 0.024, spring, 0.11, 0x525055)
    }
    for (let y = foot + 0.42; y < spring; y += 0.48) panel(f, l, y, r, y + 0.053, 0.13, 0x565457)
  }
}

function windowLight(f, x, y, round) {
  const l = x - 0.56, r = x + 0.56, h = y + 2.52
  if (round) arch(f, x, y, h - 0.1, 0.56, false)
  else {
    panel(f, l, y, r, h, 0.08, shadow)
    panel(f, l - 0.17, h, r + 0.17, h + 0.34, 0.19, ash)
    f.face([[l, h - 0.16, 0.08], [r, h - 0.16, 0.08], [r, h, 0.19], [l, h, 0.19]], shadow)
  }
  panel(f, l + 0.1, y + 0.06, r - 0.1, h - 0.21, 0.1, 0x42505a, 9.375)
  panel(f, l, y + 1.29, r, y + 1.35, 0.13, iron)
  f.face([[l, y, 0.19], [l + 0.1, y, 0.09], [l + 0.1, h, 0.09], [l, h, 0.19]], joint)
  panel(f, l - 0.09, y - 0.1, r + 0.09, y, 0.17, pale)
}

function gateway(f, x) {
  const large = f.length > 100 && x > 45 && x < 55
  if (large) {
    for (const i of [-1, 1]) {
      const cx = x + i * 3.46
      f.box(cx - 0.55, 0, 0, cx + 0.55, 10.7, 0.56, stone)
      for (const y of [0.5, 8.9, 9.5]) f.box(cx - 0.69, y, 0.2, cx + 0.69, y + 0.34, 0.71, pale)
    }
    arch(f, x, 0, 6.18, 2.25, true)
  } else {
    arch(f, x, 0.21, 4.37, 1.49, true)
    panel(f, x - 0.75, 7.93, x + 0.75, 10.03, 0.08, iron)
    for (let i = -1; i <= 1; i++) panel(f, x + i * 0.36, 7.93, x + i * 0.36 + 0.045, 10.03, 0.11, shadow)
  }
}

function front(f, l, r, isLiberty, coping) {
  panel(f, l, -1.32, r, coping, 0, stone)
  // Alternate offsets on rusticated courses; finer bed joints higher up.
  for (let j = 0; j < 14; j++) {
    const y = j * 0.79
    panel(f, l, y, r, y + 0.084, 0.05, joint)
    for (let x = l + (j % 2 ? 1.51 : 3.03); x < r - 0.08; x += 3.03) {
      panel(f, x, y, x + 0.054, y + 0.79, 0.035, ash)
      if (Math.floor(x + j) % 4 === 1) panel(f, x - 3.03 < l ? l : x - 3.03, y, x, y + 0.79, 0.021, pale)
    }
  }
  for (let j = 0; j < 52; j++) {
    const y = 13.3 + j * 0.63
    panel(f, l, y, r, y + 0.037, 0.045, ash)
    for (let x = l + 0.4 + (j * 3.7) % 11; x < Math.min(r, l + 43) - 1.9; x += 9.8) {
      panel(f, x, y, x + 1.86, y + 0.63, 0.026, j % 2 ? 0xb4a48f : 0xd4c8b2)
    }
  }
  const axes = isLiberty ? [5, 11.2, 17.45, 23.54, 30, 36.26, 47.8, 60.8, 67.4,
    74.1, 80.7, 87.4, 93.1, 99.2, 105.9, 112.2, 118] : [r - 4.85, r - 10.9]
  for (const x of axes) gateway(f, x)
  for (let i = 0; i < (isLiberty ? 20 : 2); i++) {
    const cx = isLiberty ? (i === 0 ? 4.51 : 4.22 + 6.02 * i) : r - 4.51 - 6.05 * i
    const single = i === 0 || i === 19
    for (const x of single ? [cx] : [cx - 1, cx + 1]) {
      windowLight(f, x, 13.19, !single)
      for (let j = 0; j < 6; j++) windowLight(f, x, 18.51 + j * 4.61, false)
    }
  }
  for (const [y, h, z, tint] of [[10.83, 11.36, 0.45, ash], [11.36, 11.68, 0.62, pale],
    [12.98, 13.21, 0.47, pale], [45.78, 46.1, 0.23, pale], [49.31, 50.34, 0.27, stone],
    [50.34, 50.62, 0.51, ash], [50.62, coping, 0.63, pale]]) {
    f.box(l, y, 0, r, h, z, tint)
  }
  panel(f, l, 11.68, r, 12.98, 0.14, joint)
  for (let x = l; x < r - 0.23; x += 0.54) panel(f, x, 11.68, x + 0.23, 12.98, 0.29, pale)
  for (let x = l + 0.63; x < r - 0.45; x += 1.15) arch(f, x, 46.1, 48.13, 0.42, false)
}

export function draw(batch, { ring, fit }) {
  const unit = TILE / 4096, top = grade + fit.roofM
  const roof = ring.map(([x, z]) => batch.vertex(x * unit, top, z * unit, 0xbab1a0, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(roof[i])
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length], f = rowFrame(batch, a, b, grade)
    const n = f.length, r = i === 0 ? 0 : i === ring.length - 1 ? n - 13.5 : n
    if (r < n) front(f, r, n, i === 0, fit.copingM)
    if (r > 0) {
      const { left, bays, code } = wallPlan(r, top, 1, 0, 14, 1924)
      function pt(t, y) {
        const at = (j) => (a[j] + (b[j] - a[j]) * t * r / n) * unit
        return batch.vertex(at(0), y, at(1), stone, y < 0 ? 0.7 : 0.96, code, left + t * bays)
      }
      batch.quad(pt(0, -2), pt(1, -2), pt(1, top), pt(0, top))
      f.box(0, fit.roofM, -0.13, r, fit.copingM, 0.01, pale)
    }
  }
}
