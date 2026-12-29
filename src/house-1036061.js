import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const granite = 0x34333b, joint = 0x211f26, bronze = 0x816650, gilt = 0xb89c78
const limestone = 0xc7bbaa, arris = 0xe3d8c6, shade = 0x978c81, sash = 0x393a40

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Five broad ranks in the photo. The pavement contact falls below the crop;
// keep that backing glass flush, behind independently placed shop geometry.
function gallery(f, n, belt) {
  const pitch = f.length / n
  const left = 3 * pitch, right = 4 * pitch
  for (let i = 0; i < n; i++) {
    const portal = n === 8 && i === 3
    const l = i * pitch + 0.43, r = (i + 1) * pitch - 0.43
    if (!portal) {
      panel(f, l, 0.22, r, 3.73, 0.009, 0x354047, 9.375)
      for (const x of [l, (l + r) / 2, r]) panel(f, x - 0.055, 0.2, x + 0.055, 3.75, 0.022, joint)
    }
    for (let k = portal ? 3 : 0; k < 5; k++) {
      const y = 4.48 + 3.89 * k, h = y + 2.86
      const metal = k === 4 ? gilt : bronze
      panel(f, l - 0.09, y - 0.09, r + 0.09, h + 0.09, 0.035, metal)
      panel(f, l, y, r, h, 0.055, [0x445059, 0x43424a, 0x535963][(i + k) % 3], 9.375)
      for (let a = 1; a < 5; a++) {
        const x = l + ((r - l) * a) / 5
        panel(f, x - 0.072, y, x + 0.072, h, 0.105, joint)
      }
      panel(f, l, h - 0.72, r, h - 0.57, 0.088, joint)
      if (k === 4) continue
      f.box(l, h + 0.12, 0.01, r, h + 0.88, 0.115, 0x624d40)
      for (let j = 0; j < 6; j++) {
        const x = l + ((r - l) * j) / 6
        panel(f, x + 0.05, h + 0.21, x + (r - l) / 6 - 0.05, h + 0.78, 0.132, bronze)
      }
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = pitch * i
    const l = Math.max(0, x - 0.34), r = Math.min(f.length, x + 0.34)
    const low = n === 8 && (i === 3 || i === 4) ? 13.8 : 4.15
    f.box(l, low, -0.01, r, 19.5, 0.22, granite)
    panel(f, l + 0.06, low, r - 0.06, 19.41, 0.24, 0x292732)
    for (const a of [l, r - 0.045]) panel(f, a, 18.82, a + 0.045, 19.52, 0.245, gilt)
  }
  f.box(0, belt - 1.17, 0, f.length, belt, 0.17, granite)
  f.box(0, belt - 0.17, 0.17, f.length, belt, 0.25, joint)
  if (n === 8) entrance(f, left, right)
}

function entrance(f, l, r) {
  const center = (l + r) / 2
  panel(f, l, 0.05, r, 11.05, 0.016, 0x48505a, 9.375)
  for (let i = -2; i <= 2; i++) {
    const x = center + i * 0.77
    panel(f, x - 0.053, 0, x + 0.053, 11.1, 0.032, joint)
  }
  for (let i = 1; i < 8; i++) panel(f, l, 1.38 * i, r, 1.38 * i + 0.084, 0.041, joint)
  for (const x of [l + 0.23, r - 0.23]) {
    panel(f, x - 0.73, 0, x + 0.73, 4.15, 0.047, shade)
    f.box(x - 0.73, 4.15, 0, x + 0.73, 11.06, 0.39, limestone)
    for (let i = -2; i <= 2; i++) {
      const a = x + 0.275 * i
      f.box(a - 0.062, 4.15, 0.38, a + 0.062, 11.07, 0.51, arris)
    }
  }
  // Stepped lintel, abstracted relief and the round clock; omit lettering.
  f.box(l - 0.55, 11, 0, r + 0.55, 11.86, 0.57, shade)
  f.box(l - 0.65, 11.85, 0, r + 0.65, 12.08, 0.71, arris)
  f.box(l - 0.4, 12.08, 0, r + 0.4, 13.41, 0.38, limestone)
  for (let i = -10; i <= 10; i++) {
    const x = center + 0.31 * i
    panel(f, x - 0.05, 11.15, x + 0.05, 11.65, 0.59, granite)
    if (Math.abs(i) < 3) continue
    const h = 13.6 + 1.08 * Math.exp(-(((Math.abs(i) - 6) / 2) ** 2))
    f.box(x - 0.116, 12.1, 0.36, x + 0.116, h, 0.47, arris)
  }
  for (const [radius, z, color] of [[0.8, 0.52, bronze], [0.67, 0.54, arris]]) {
    const pt = (a) => [center + radius * Math.cos(a), 12.98 + radius * Math.sin(a), z]
    for (let i = 0; i < 24; i++) {
      f.face([[center, 12.98, z], pt(i * Math.PI / 12), pt((i + 1) * Math.PI / 12)], color)
    }
  }
}

function lights(f, x, y, z, n) {
  const w = n === 1 ? 1.32 : 4.22
  const l = x - w / 2, r = l + w
  panel(f, l - 0.06, y - 0.07, r + 0.06, y + 2.33, z + 0.035, sash)
  panel(f, l, y, r, y + 2.19, z + 0.062, 0x657581, 9.375)
  for (let k = 1; k < n; k++) {
    const a = l + w * k / n
    panel(f, a - 0.073, y, a + 0.073, y + 2.21, z + 0.1, sash)
  }
  panel(f, l, y + 1.01, r, y + 1.15, z + 0.105, sash)
}

function shoulder(f, avenue, belt) {
  const groups = avenue ? [2.72, 8.29, 13.86] : [8.54, 14.05, 19.56, 25.07, 30.58]
  const singles = avenue ? [18.15, 20.67] : [1.71, 4.18, 34.94, 37.89, 41.05, 44.18]
  // Front planes step back on the east end several floors before the middle.
  for (let k = 0; k < 10; k++) {
    const y = belt + 0.26 + k * 3.64
    const inset = k < 7 ? 0 : k === 7 ? 0.83 : 1.75
    const z = -inset
    const a = avenue ? 0.1 : inset
    const b = avenue ? f.length - inset : k < 5 ? f.length : 33.8
    f.box(a, y + 2.34, z - 0.08, b, y + 2.54, z + 0.21, arris)
    panel(f, a, y + 2.54, b, y + 2.71, z + 0.043, shade)
    for (const x of groups) lights(f, x, y, z, 4)
    if (!avenue && k >= 5) {
      const e = k <= 6 ? -1.7 : k === 7 ? -3.9 : -5.9
      for (const x of singles.slice(2)) lights(f, x, y, e, 1)
      f.box(33.8, y + 2.34, e - 0.04, 45.7, y + 2.54, e + 0.21, arris)
    }
    for (const x of singles) {
      if (x > b - 0.7 || x < a + 0.7) continue
      lights(f, x, y, z, 1)
    }
  }
  for (const x of avenue ? [16.63, 19.46] : [2.91, 5.57, 33.31]) {
    f.box(x - 0.18, belt, -0.03, x + 0.18, 48.84, 0.29, limestone)
    f.box(x - 0.27, 48.84, -0.03, x + 0.27, 49.25, 0.38, shade)
  }
}

function tier(f, plan, bottom, top, color) {
  const at = ([x, d], y) => [x, y, -d]
  for (let i = 0; i < plan.length; i++) {
    const a = plan[i], b = plan[(i + 1) % plan.length]
    const light = a[1] === b[1] ? 1 : 0.84
    f.face([at(a, bottom), at(b, bottom), at(b, top), at(a, top)], color, 0, light)
  }
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map((j) => at(plan[j], top)), 0x938b82, 5)
  }
}

function base(f, ring, fit) {
  const [[x, z], [x1, z1]] = ring
  const dx = x1 - x, dz = z1 - z
  const k = TILE / (4096 * Math.hypot(dx, dz))
  const plan = ring.map(([u, v]) => [((u - x) * dx + (v - z) * dz) * k, ((u - x) * dz - (v - z) * dx) * k])
  tier(f, plan, -1, fit.belt, granite)
  tier(f, plan, fit.belt, 41.8, limestone)
  // Each change of plan leaves a horizontal terrace. Keep the tower back
  // from both streets rather than extending the map's 151 m slab to grade.
  let bottom = 41.8
  for (const [top, step, east] of fit.steps) {
    const body = [[step, step], [33.8, step], [33.8, east], [45.7, east], [45.7, 22.2], [step, 22.2]]
    tier(f, body, bottom, top, limestone)
    bottom = top
  }
}

function tower(f, fit) {
  tier(f, [[3, 2], [33.8, 2], [33.8, 6.6], [45.7, 6.6], [45.7, 22.2], [3, 22.2]], 60.72, fit.east, limestone)
  tier(f, [[3, 3], [30, 3], [30, 6.6], [37, 6.6], [37, 22.2], [3, 22.2]], fit.east, fit.ledge, limestone)
  for (const [l, r] of [[4, 10], [28.5, 35]]) {
    tier(f, [[l, 8], [r, 8], [r, 22.2], [l, 22.2]], fit.ledge, fit.neck, limestone)
  }
  for (let i = 0; i < 5; i++) {
    const y = 61.48 + 3.58 * i
    const z = i === 0 ? -2 : i < 3 ? -3 : -8
    const centers = i < 3 ? [6.2, 11.55, 16.9, 22.25, 27.6] : [6.8]
    for (const x of centers) lights(f, x, y, z, 4)
    if (i > 2) lights(f, 32, y, z, 4)
  }
  const plan = [[10, 6.1], [28.5, 6.1], [28.5, 22.2], [10, 22.2]]
  tier(f, plan, fit.ledge, 134, limestone)
  // Two vertical ribs bracket the middle three stacks of windows. The
  // narrower upper steps are approximations of the high return clusters.
  for (let j = 0; j < 4; j++) {
    const [l, d] = plan[j], [r, e] = plan[(j + 1) % 4]
    const w = Math.abs(r - l) + Math.abs(d - e)
    const side = {
      face(points, color, kind = 0) {
        const rot = points.map(([x, y, z]) => [l + ((r - l) * x + (e - d) * z) / w, y, -d + ((d - e) * x + (r - l) * z) / w])
        f.face(rot, color, kind, j % 2 ? 0.86 : 1)
      },
    }
    const pitch = w / 7
    for (let i = 0; i < 7; i++) {
      const x = pitch * (i + 0.5)
      if (i >= 2 && i <= 4) panel(side, x - pitch / 2, 79.65, x + pitch / 2, 133, 0.031, shade)
      for (let k = j === 0 ? -2 : 0; k < 15; k++) {
        const y = 80.44 + k * 3.55, a = pitch * 0.35
        panel(side, x - a, y, x + a, y + 2.17, 0.085, 0x718391, 9.375)
        panel(side, x - a, y + 0.99, x + a, y + 1.14, 0.135, sash)
      }
    }
    for (const i of [2, 3, 4, 5]) {
      const x = pitch * i, lo = i === 2 || i === 5 ? 0.38 : 0.21
      panel(side, x - lo, 79.65, x + lo, 133.8, 0.32, arris)
      for (const a of [x - lo, x + lo]) {
        side.face([[a, 79.65, 0], [a, 79.65, 0.32], [a, 133.8, 0.32], [a, 133.8, 0]], shade)
      }
    }
    panel(side, pitch * 2 - 0.4, 132.2, pitch * 5 + 0.4, 133.3, 0.21, arris)
  }
  let last = 134
  for (const [l, d, r, e, top] of fit.crown) {
    tier(f, [[l, d], [r, d], [r, e], [l, e]], last, top, limestone)
    f.box(l, top - 0.33, -d, r, top, 0.14 - d, shade)
    last = top
  }
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  const avenue = rowFrame(batch, ring[5], ring[0], -0.68)
  base(front, ring, fit)
  gallery(front, 8, fit.belt)
  gallery(avenue, 4, fit.belt)
  shoulder(front, false, fit.belt)
  shoulder(avenue, true, fit.belt)
  tower(front, fit)
}
