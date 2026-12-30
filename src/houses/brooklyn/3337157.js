import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'

const brick = 0x945947, shade = 0x713f38, trim = 0xd7ba91, stone = 0xb79879
const recess = 0x32292b, copper = 0x607973, slate = 0x595358

// Square campanile; repeat the northeast arch reading around the shaft.
function belfry(f) {
  const x = f.length / 2
  // Deep blind reveal rather than guessing what is inside the open arch.
  const spring = 29.95, sill = 28.32, radius = 1.47
  panel(f, x - radius, sill, x + radius, spring, -0.44, recess)
  archHead(f, {x, spring, radius, segments: 16}, s => {
    s.spandrel(34.1, brick)
    s.fan(-0.44, recess)
    s.band(0, -0.44, 0, 0.12, shade)
    s.band(0, 0.12, 0.18, 0.15, trim)
    s.band(0.18, 0.15, 0.38, 0.09, shade)
    s.band(0.38, 0.09, 0.38, 0, shade)
  })
  // Small rhythm of light and dark just above the arch.
  for (let i = -2; i <= 2; i++) {
    const cx = x + i * 0.61
    panel(f, cx - 0.22, 32.06, cx + 0.22, 32.42, 0.04, shade)
    archHead(f, {x: cx, spring: 32.42, radius: 0.22, segments: 6}, arc => {
      arc.fan(0.04, shade)
      arc.band(0, 0.07, 0.075, 0.09, stone)
    })
    f.box(cx - 0.29, 32, 0, cx - 0.21, 32.42, 0.08, stone)
  }
  for (const sign of [-1, 1]) {
    const edge = x + sign * radius, j = x + sign * 1.56, c = x + sign * 2.64
    panel(f, edge, sill, x + sign * x, 34.1, 0, brick)
    f.box(j - 0.09, sill, -0.44, j + 0.09, spring, 0.15, trim)
    f.box(c - 0.67, 29.05, 0, c + 0.67, 33.95, 0.09, shade)
    panel(f, c - 0.62, 32.49, c + 0.62, 33.72, 0.11, trim)
    panel(f, c - 0.09, 32.66, c + 0.09, 33.55, 0.13, shade)
    panel(f, c - 0.43, 33.01, c + 0.43, 33.19, 0.14, shade)
    f.box(c - 0.79, 32.06, 0, c + 0.79, 32.25, 0.18, trim)
  }
  // Broad vertical shadows under the bell opening. Their lower ends are obscure.
  for (const offset of [-0.83, -0.28, 0.28, 0.83]) {
    const c = x + offset
    panel(f, c - 0.15, 19.3, c + 0.15, 27.78, 0.024, shade)
    f.box(c - 0.2, 19.3, 0, c - 0.15, 27.78, 0.096, brick)
    archHead(f, {x: c, spring: 27.78, radius: 0.15, segments: 6}, s => s.fan(0.024, shade))
  }
  f.box(x - 1.67, 28.21, -0.46, x + 1.67, 28.32, 0.14, shade)
  for (let i = -9; i <= 9; i++) {
    const c = x + i * 0.39
    f.box(c - 0.1, 33.82, 0, c + 0.1, 34.12, 0.22, stone)
  }
}

function cupola({face}) {
  const angle = i => (i + 0.18 * (i % 2)) * Math.PI / 24
  const point = (i, r, y) => [3.8 + r * Math.cos(angle(i)), y, -3.8 + r * Math.sin(angle(i))]
  const section = [[2.94,34.91],[2.94,35.39],[2.7,35.64],[2.64,38.15],
    [2.75,38.25],[2.75,38.48],[2.57,38.55],[2.57,41.51],[2.79,41.64],[2.79,41.98],
    [2.49,42.2],[2.36,44.45],[2.08,46.32],[1.68,47.96],[1.08,49.58],
    [0.52,50.52],[0.26,50.67],[0.38,50.84],[0.23,51.16],[0.15,51.25],[0.15,53.74]]
  for (let i = 0; i < 48; i++) {
    const light = 0.88 + 0.18 * Math.cos(i*Math.PI/24)
    for (let j = 1; j < section.length; j++) {
      const a = section[j-1], b = section[j]
      if (j === 7 && i % 2) {
        const rim = k => [point(k, a[0], a[1]), point(k, 2.39, a[1]), point(k, 2.39, b[1]), point(k, b[0], b[1])]
        const l = rim(i), r = rim(i + 1)
        face(l, stone)
        face(r, stone)
        for (let n = 0; n < 3; n++) face([l[n], r[n], r[n+1], l[n+1]], n === 1 ? recess : stone)
        continue
      }
      const material = j >= 10 ? copper : j === 3 ? stone : trim
      face([point(i,...a), point(i+1,...a), point(i+1,...b), point(i,...b)], material, 0, light)
    }
    face([point(i,0.15,53.74),point(i+1,0.15,53.74),[3.8,53.74,-3.8]],copper)
  }
}

export function draw(m, {ring}) {
  const [a,b] = ring, f = rowFrame(m,a,b,-0.68)
  const s = TILE/4096, u = (b[0]-a[0])*s/f.length, v = (b[1]-a[1])*s/f.length
  const plan = ring.map(([x,z]) => [(u*(x-a[0])+v*(z-a[1]))*s,(u*(z-a[1])-v*(x-a[0]))*s])
  function shell(outline, y, h, color) {
    const top = roofCap(f,outline,h,slate)
    outline.forEach(([x,z],i) => {
      const j = (i+1)%outline.length, [r,d] = outline[j]
      f.face([[x,y,z],[r,y,d],top[j],top[i]],color,0,i%2 ? 0.84 : 1)
    })
  }
  shell(plan, -1.32, 4.6, brick)
  // Front aisles, then the shaft. Finish the top storey around the arches.
  shell([...plan.slice(2, 8), ...plan.slice(18)], 4.6, 11.22, brick)
  const tower = [plan.at(-1), ...plan.slice(0, 3)]
  shell(tower, 4.6, 28.32, brick)
  const [[x0,z0],,,[x1,z1]] = tower
  f.face([[x0,28.32,z0], [x1,28.32,z1], [x1,34.1,z1], [x0,34.1,z0]], brick)
  for (const i of [23, 0, 1]) belfry(rowFrame(m, ring[i], ring[(i + 1) % 24], -0.68))
  f.box(-0.2, 34.06, -7.92, 7.91, 34.47, 0.19, stone)
  f.box(-0.43, 34.47, -8.08, 8.08, 34.95, 0.43, trim)
  cupola(f)

  // Independent transverse profiles through the long nave and transepts.
  for (const [left, right] of [[-4.2, 4.2], [4.2, 12.55]]) {
    shell([[left,-10], [right,-10], [right,-52], [left,-52]], 4.6,
      x => 19.8 - Math.abs(x - 4.2) * 0.68, brick)
  }
  for (const [a, b] of [[-39.2, -44.17], [-44.17, -49.4]]) {
    shell([[-10,a], [19.1,a], [19.1,b], [-10,b]], 4.6,
      (_,z) => 17.74 - Math.abs(z + 44.17) * 0.7, brick)
  }
  // Stepped-down apse and raised corner of the low rear roof.
  for (const [left, right] of [[-1.8, 4.5], [4.5, 10.8]]) {
    shell([[left,-52], [right,-52], [right,-57], [left,-57]], 4.6,
      x => 17.95 - Math.abs(x - 4.5) * 0.66, brick)
  }
  shell([[0.7,-57], [8.7,-57], [7,-60], [2,-60]], 4.6, 14.7, brick)
  shell([[10.8,-58.8], [17.5,-58.8], [17.5,-64.6], [10.8,-64.6]], 4.6, 8.08, brick)
}
