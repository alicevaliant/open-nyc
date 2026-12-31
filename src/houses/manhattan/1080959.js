import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { lancetHalf } from '../../kit/lancet.js'
import { panel } from '../../kit/panel.js'

const green = 0x62998c, seam = 0x94c2ae, oxide = 0x365851, slate = 0x383c49

// Two blind panels per facet. Carry each jamb profile around the head:
// dark return, pale ridge, then a bevel back into the green drum.
function arcade(f, cornice, shade) {
  panel(f, 0, 30.6, f.length, cornice, 0, green, 0, shade)
  const spring = cornice - .86, radius = f.length * .132, back = 0x48646b
  const profile = [
    [0, .018, .03, .116, oxide],
    [.03, .116, .095, .14, seam],
    [.095, .14, .15, 0, green],
  ]
  for (const x of [f.length * .25, f.length * .75]) {
    panel(f, x - radius, 30.84, x + radius, spring, .018, back)
    for (const side of [-1, 1]) {
      for (const [a, z, b, d, color] of profile) {
        const l = x + side * (radius + a), r = x + side * (radius + b)
        f.face([[l, 30.84, z], [l, spring, z], [r, spring, d], [r, 30.84, d]], color)
      }
      lancetHalf(f, { x, spring, side, radius, rise: .44, segments: 3, bow: .35 }, ({ fan, band }) => {
        fan(.018, back)
        for (const course of profile) band(...course)
      })
    }
  }
}

// The existing square tower rises to world y=30. Only its octagonal
// superstructure changes. The other spire is not this map feature.
export function draw(m, { ring, fit }) {
  const cx = ring.reduce((s, p) => s + p[0], 0) / 8
  const cz = ring.reduce((s, p) => s + p[1], 0) / 8
  const { face } = rowFrame(m, [cx, cz], [cx + 1, cz], -.68)
  const point = (i, k) => [cx + (ring[i][0] - cx) * k, cz + (ring[i][1] - cz) * k]
  const { cornice, shoulder, tip } = fit
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    const shade = [1, .95, .84, .79, .82, .89, .91, 1.03][i]
    arcade(rowFrame(m, point(i, .77), point(j, .77), -.68), cornice, shade)
    const u = ring[i][0] - cx, v = ring[i][1] - cz
    const scale = TILE / 4096
    const at = (n, y, k) => [(ring[n][0]-cx)*k*scale, y, (ring[n][1]-cz)*k*scale]
    function lift(y, k, h, t, colour) {
      face([at(i,y,k), at(j,y,k), at(j,h,t), at(i,h,t)], colour, 0, shade)
    }
    lift(30.61,.91,30.79,.91,oxide)
    lift(30.79,.91,30.9,.77,green)
    lift(cornice-.22,.77,cornice-.13,.818,oxide)
    lift(cornice-.13,.818,cornice,.818,seam)
    lift(cornice,.818,cornice,.76,green)
    // Slate courses run across the cone, with raised standing ribs down its arrises.
    const level = t => cornice + (shoulder-cornice)*t
    const taper = t => .76 - .597*t
    for (let n = 0; n < 34; n++) {
      const a = n/34, b = (n+1)/34
      lift(level(a),taper(a),level(b),taper(b), n%2 ? slate : 0x3d4250)
    }
    // Fold the rib down onto the two actual roof planes at each arris.
    // A short second length shows between the bottom two cap collars.
    function rib(y, k, width) {
      const [x, , z] = at(i, y, k)
      const foot = n => {
        const [a, , b] = at(n, y, k)
        const t = width / Math.hypot(a - x, b - z)
        return [x + (a - x) * t, y, z + (b - z) * t]
      }
      const d = width / Math.hypot(u, v)
      const crest = [x + d * u, y, z + d * v]
      return [foot((i + 7) % 8), crest, foot(j)]
    }
    function fold(a, b) {
      face(b, green)
      face([a[0], a[1], b[1], b[0]], green)
      face([a[1], a[2], b[2], b[1]], seam)
    }
    fold(rib(cornice, .76, .115), rib(shoulder, .163, .053))
    const start = rib(shoulder + .23, .189, .053)
    face(start, oxide)
    fold(start, rib(43.17, .149, .046))
    // Flared collars and the narrow, edge-on finial.
    let y = shoulder, k = .163
    for (const [h, t, color] of [
      [shoulder+.09,.189,oxide],[shoulder+.23,.189,seam],[43.17,.149,green],
      [43.22,.163,oxide],[43.32,.163,seam],[43.98,.102,green],
      [44.03,.125,oxide],[44.15,.125,seam],[44.58,.072,green],
      [44.64,.085,oxide],[44.77,.085,seam],[45.02,.034,oxide],
      [45.95,.034,oxide],[46.06,.049,green],[46.29,.049,oxide],[tip,.022,oxide],
    ]) {
      lift(y,k,h,t,color)
      y = h
      k = t
    }
    face([at(i,y,k), at(j,y,k), [0,y,0]], oxide)
  }
}
