import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const green = 0x62998c, seam = 0x94c2ae, oxide = 0x365851, slate = 0x383c49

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
    const skirt = rowFrame(m, point(i, .77), point(j, .77), -.68)
    const w = skirt.length
    panel(skirt, 0, 30.6, w, cornice, 0, green, 0, shade)
    // Small blind lancets on the patinated drum, not open belfry windows.
    for (const x of [w * .25, w * .75]) {
      const r = w * .19, spring = cornice - .82
      panel(skirt, x-r, 30.84, x+r, spring, .026, oxide)
      panel(skirt, x-r+.07, 30.84, x+r-.07, spring, .038, 0x486a6a)
      skirt.face([[x-r,spring,.026],[x+r,spring,.026],[x,spring+.48,.026]], oxide)
      for (const sign of [-1, 1]) {
        const a = x + sign*r, b = a + sign*.056
        panel(skirt, a, 30.84, b, spring, .063, seam)
        skirt.face([[a,spring,.063],[b,spring,.063],[x,spring+.59,.063],[x,spring+.48,.063]], seam)
      }
    }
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
    const rib = (t, s) => {
      const [x,y,z] = at(i,level(t),taper(t))
      const d = (.097 - t*.054) / Math.hypot(u,v)
      return [x + d*(s ? .1*u-s*v : 1.16*u), y, z + d*(s ? .1*v+s*u : 1.16*v)]
    }
    for (const s of [-1,1])
      face([rib(0,s),rib(0,0),rib(1,0),rib(1,s)],s===1 ? seam : green)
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
