import { TILE } from '../../geo.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { traceryBar } from '../../kit/rake.js'
import { turned } from '../../kit/profiles.js'
import { panel } from '../../kit/panel.js'

const brick = 0xac6757, dark = 0x895244, ivory = 0xefe2c8, ash = 0xb6a790
const iron = 0x23242c, blue = 0x384158, slate = 0x4e535e

function envelope({ face, box, length: w }, ring) {
  // Preserve the taper on both sides and the oblique rear edge.
  const [a, b, c, d] = ring
  const toLocal = ([x, z]) => {
    const scale = (TILE / 4096) ** 2 / w
    const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
    return [(x - a[0]) * u + (z - a[1]) * v, (z - a[1]) * u - (x - a[0]) * v]
  }
  const [l, L] = toLocal(d), [r, R] = toLocal(c)
  const section = (depth, y) => [[l * depth / -L, y, -depth], [w + (r - w) * depth / -R, y, -depth]]
  function cross([[x, y, z], [u, , v]], base) {
    face([[x, base, z], [u, base, v], [u, y, v], [x, y, z]], dark)
  }
  for (const [start, end, h, top] of [
    [0, 3.65, 11.22, 17.17], [3.65, 10.48, 17.17, 17.17],
    [10.48, 13.94, 18, 18], [13.94, 16.52, 21.18, 21.18],
    [16.52, 23.45, 18, 18], [23.45, null, 7.11, 7.11],
  ]) {
    const near = section(start, h), far = end ? section(end, top) : [[l, top, L], [r, top, R]]
    face([...near, far[1], far[0]], start ? 0x887f79 : slate, 5)
    for (let i = 0; i < 2; i++) {
      const [x, , z] = near[i], [u, , v] = far[i]
      face([[x, -0.7, z], [u, -0.7, v], far[i], near[i]], dark)
    }
    if (start === 10.48) cross(near, 17.17)
    if (start === 13.94) cross(near, 18)
    if (end === 16.52) cross(far, 18)
    if (end === 23.45) cross(far, 7.11)
    if (!end) cross(far, -0.7)
  }
  // Smaller patches standing above the decks, not full-width storeys.
  for (const [x, right, front, rear, base, top] of [
    [5.85, 8.08, 6.4, 8.77, 17.17, 18.68], [0, 5.1, 10.52, 12.06, 18, 20.24],
    [5.18, 10.65, 10.53, 12.18, 18, 21.37], [0.2, 2.93, 16.52, 20.1, 18, 20.52],
  ]) box(x, base - 0.05, -rear, right, top, -front, 0x887668, 5)
  for (const x of [0.1, 10.65]) {
    box(x, 14.96, -4.44, x + 0.66, 19.08, -2.47, dark)
    box(x - 0.07, 19.08, -4.51, x + 0.73, 19.26, -2.4, brick, 5)
  }
}

function light(f, x, bottom, top, width, z, rails, sash = 2) {
  const l = x - width / 2, r = x + width / 2
  panel(f, l, bottom, r, top, z, 0x38434b, 9.375)
  for (const a of [l, r - 0.06]) f.box(a, bottom, z - 0.01, a + 0.06, top, z + 0.08, ivory)
  // Use the measured rails where visible, four even rows elsewhere.
  const levels = rails ?? Array.from({ length: 5 }, (_, i) => bottom + 0.035 + (top - bottom - 0.07) * i / 4)
  for (const [i, y] of levels.entries()) {
    const b = i % sash === 0 ? 0.035 : 0.023
    panel(f, l, y - b, r, y + b, z + 0.043, ivory)
  }
  for (let i = 1; i < 4; i++) {
    const p = l + i * width / 4
    panel(f, p - 0.024, bottom, p + 0.024, top, z + 0.028, ivory)
  }
}

function shutters(f, x, y, h, width) {
  const { face } = f
  // The tall pair has a narrow extra panel just below the star field.
  const rails = [y]
  if (h - y > 2.5) rails.push(y + 1.07)
  rails.push(y + (h - y) * 0.46)
  rails.push(h - 0.32, h - 0.062)
  for (const side of [-1, 1]) {
    const center = x + side * (width / 2 + 0.345), l = center - 0.285, r = center + 0.285
    panel(f, l, y, r, h, 0.074, blue)
    rectReveal(f, l, y, r, h, { to: 0.115, color: iron })
    sashFrame(f, l, y, r, h, {
      stiles: [0.048, 0.115, blue], rails: [0.062, 0.115, blue], at: rails, inset: 0.048,
    })
    for (let i = 1; i < rails.length; i++) {
      rectReveal(f, l + 0.048, rails[i - 1] + 0.062, r - 0.048, rails[i], {
        from: 0.074, to: 0.115, color: iron, light: [1.25, 1, 0.7, 0.9],
      })
    }
    for (let i = 0; i < 8; i++) {
      const p = i * Math.PI / 4
      const ray = (a, t) => [center + Math.sin(a) * t, h - 0.53 + Math.cos(a) * t, 0.08]
      face([ray(p - 0.47, 0.036), ray(p, 0.09), ray(p + 0.47, 0.036)], 0x13161c)
    }
  }
}

function hood({ box, face }, x, h) {
  // Shallow eaves rise sharply toward the middle. The recess under the
  // curve is open back to the wall rather than a flat filled pediment.
  box(x - 0.96, h - 0.075, -0.04, x + 0.96, h + 0.035, 0.21, ash)
  for (const side of [-1, 1]) {
    const pier = x + side * 0.85
    box(pier - 0.22, h - 0.04, -0.02, pier + 0.22, h + 0.065, 0.51, ivory)
    const section = (dx, rise) => {
      const p = (y, z) => [x + side * dx, h + rise + y, z]
      return [p(0.16, 0), p(0.16, 0.71), p(0.116, 0.71), p(0.036, 0.65), p(0.036, 0)]
    }
    let prev = section(0, 0.54)
    for (const [dx, rise] of [[0.16, 0.51], [0.32, 0.41], [0.53, 0.17],
      [0.67, 0.065], [0.86, 0.012], [1.09, 0]]) {
      const next = section(dx, rise)
      const colors = [slate, iron, ivory, ash]
      for (let i = 0; i < colors.length; i++) {
        face([prev[i], next[i], next[i + 1], prev[i + 1]], colors[i], i === 0 ? 5 : 0)
      }
      prev = next
    }
    face([prev[0], prev[1], prev[2], prev[4]], slate)
    face([prev[2], prev[3], prev[4]], ivory)
  }
}

function front(f) {
  const { length: w, box, face } = f, mid = w / 2
  let lower = -0.7
  for (const [y, h, gap, width, rails, sash] of [
    [0.55, 2.56, 2.65, 1.14],
    [3.69, 6.62, 4.24, 1.53, [3.74, 4.13, 4.61, 5.07, 5.56, 6.02, 6.46], 2],
    [8.23, 10.41, 4.24, 1.34, [8.27, 8.54, 8.86, 9.24, 9.58, 9.89, 10.2], 3],
  ]) {
    panel(f, 0, lower, w, y === 0.55 ? 0.07 : y, 0, brick, brickFace)
    let last = 0
    for (const x of [mid - gap, mid, mid + gap]) {
      const door = x === mid && y < 1, b = door ? 0.07 : y
      const size = door ? 1.54 : width, l = x - size / 2, r = x + size / 2
      panel(f, last, y < 1 ? 0.07 : y, l, h, 0, brick, brickFace)
      if (y < 1 && !door) panel(f, l, 0.07, r, b, 0, brick, brickFace)
      const z = door ? -0.3 : -0.16
      for (const p of [l, r]) face([[p, b, 0], [p, b, z], [p, h, z], [p, h, 0]], dark)
      face([[l, h, 0], [r, h, 0], [r, h, z], [l, h, z]], dark)
      box(l - 0.05, b - 0.076, z, r + 0.05, b, 0.071, ash)
      if (door) {
        panel(f, l, b, r, h, z, 0x272323)
        for (const p of [l, x, r - 0.07]) box(p, b, z, p + 0.07, h, z + 0.05, iron)
        for (const p of [l - 0.17, r]) box(p, 0, -0.01, p + 0.17, h, 0.17, ivory)
        hood(f, x, h)
      } else {
        light(f, x, b, h, width, z, rails, sash)
        box(l - 0.025, rails ? rails.at(-1) + 0.035 : h - 0.07, z, r + 0.025, h, 0.058, ivory)
        shutters(f, x, y, h, width)
        for (let i = 0; i < 9; i++) {
          const pt = (s, t) => [x + (s / 9 - 0.5) * (width + 0.36 * t), h + 0.22 * t, 0.018]
          face([pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1)], i % 2 ? dark : 0x9e5947)
        }
      }
      last = r
    }
    panel(f, last, y < 1 ? 0.07 : y, w, h, 0, brick, brickFace)
    lower = h
  }
  panel(f, 0, lower, w, 11.22, 0, brick, brickFace)
  for (const y of [3.42, 8.09]) {
    box(0, y - 0.07, -0.02, w, y, 0.068, dark)
    box(0, y, -0.015, w, y + 0.12, 0.102, brick)
  }
  for (const [y, h, z] of [[10.72, 10.81, 0.16], [11, 11.11, 0.36], [11.11, 11.22, 0.43]]) {
    box(0, y, -0.01, w, h, z, ivory)
  }
  for (let i = 0; i < 30; i++) {
    const p = (i + 0.5) * w / 30
    box(p - 0.072, 10.81, 0, p + 0.072, 11, 0.29, ash)
  }
}

function dormer(f, x) {
  const { face, box } = f
  box(x - 0.84, 11.48, -1.64, x + 0.84, 13.23, -0.32, ash)
  light(f, x, 11.81, 13.19, 1.16, -0.305)
  for (const a of [x - 0.8, x + 0.61]) box(a, 11.57, -0.34, a + 0.19, 13.24, -0.19, ivory)
  for (let i = 0; i < 12; i++) {
    function arc(j, radius, z) {
      const u = (j - 6) / 6
      return [x + radius * u, 13.18 + radius * 0.53 * (1 - u * u), z]
    }
    const a = arc(i, 0.96, -0.12), b = arc(i + 1, 0.96, -0.12)
    const left = arc(i, 0.62, -0.12), right = arc(i + 1, 0.62, -0.12)
    face([a, b, right, left], ivory)
    face([left, right, arc(i + 1, 0.62, -0.27), arc(i, 0.62, -0.27)], ash)
    if (i === 3 || i === 6 || i === 9) {
      traceryBar(f, [x, 13.18], left, 0.046, -0.25, ivory)
    }
    face([a, b, arc(i + 1, 0.96, -1.72), arc(i, 0.96, -1.72)], slate, 5)
    face([[x, 13.18, -0.27], arc(i, 0.62, -0.27), arc(i + 1, 0.62, -0.27)], 0x46505b, 9.375)
  }
}

function gateBird(f, x) {
  // The birds perch on dark globes. Fold each raised wing along its ridge.
  turned(f, x, 1.1, {
    segments: 8, color: blue,
    profile: [[2.42, 0.085], [2.54, 0.16], [2.67, 0.09], [2.78, 0.135], [2.91, 0.055]],
  })
  for (const side of [-1, 1]) {
    const p = (a, y, z) => [x + side * a, y, z]
    const root = p(0.055, 2.74, 1.1), ridge = p(0.29, 2.93, 1.18)
    const tip = p(0.48, 2.84, 1.04), crest = p(0.22, 3.07, 1.1)
    f.face([root, p(0.09, 2.9, 1.11), crest, ridge], blue)
    f.face([crest, p(0.41, 3, 1.06), tip, ridge], slate)
    f.face([ridge, tip, p(0.28, 2.83, 1.07), root], iron)
  }
  f.box(x - 0.05, 2.88, 1.05, x + 0.064, 2.99, 1.18, blue)
  f.face([[x + 0.05, 2.91, 1.15], [x + 0.16, 2.92, 1.15], [x + 0.05, 2.98, 1.15]], iron)
}

function court(f) {
  const { face, box, length: w } = f
  const posts = [0.36, 2.19, 4.56, 7.4, 9.77, w - 0.36]
  for (const [i, x] of posts.entries()) {
    box(x - 0.23, -0.29, 0.87, x + 0.23, 2.28, 1.33, dark)
    box(x - 0.31, 2.28, 0.79, x + 0.31, 2.42, 1.41, ash)
    if (i === 2 || i === 3) gateBird(f, x)
    else turned(f, x, 1.1, {
      segments: 8, color: ash,
      profile: [[2.42, 0.08], [2.55, 0.15], [2.66, 0.11], [2.7, 0.025]],
    })
    if (i === 0) continue
    const l = posts[i - 1] + 0.23, r = x - 0.23
    if (i !== 3) box(l, -0.15, 0.94, r, 0.28, 1.26, brick)
    for (const y of [i === 3 ? 0.12 : 0.38, 1.98]) box(l, y, 1.065, r, y + 0.057, 1.14, iron)
    for (let a = l + 0.06; a < r - 0.03; a += 0.137) box(a, i === 3 ? 0.08 : 0.28, 1.08, a + 0.033, 2.14, 1.12, iron)
  }
  for (const x of [3.92, 8.25]) {
    const brass = 0xba9145
    box(x - 0.115, 4.34, 0, x + 0.115, 4.81, 0.12, brass)
    for (const z of [0.09, 0.135]) {
      face([[x - 0.022, 4.55, z], [x + 0.022, 4.55, z], [x + 0.022, 7.24, z + 1.91],
        [x - 0.022, 7.24, z + 1.91]], brass)
    }
    face([[x, 4.55, 0.09], [x, 4.55, 0.135], [x, 7.24, 2.045], [x, 7.24, 2]], brass)
    // Retain the two blue banners without the dated institutional lettering.
    face([[x, 5.44, 0.74], [x, 7.09, 1.91], [x - 0.28, 4.56, 2.1], [x - 0.33, 4.21, 0.9]], 0x374d98)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  envelope(f, ring)
  front(f)
  for (const x of [1.99, 5.76, 9.52]) dormer(f, x)
  court(f)
}
