import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// 305 Riverside Drive. On both faces, bays are measured from the shared corner.
const brick = 0xab825e, limestone = 0xd5c5b2, pale = 0xe9dcc6, joint = 0x837060
const reveal = 0x624f43, sash = 0x302e2d, pane = 0x3c4955

function frontage({ face, box, length }, axes, fit) {
  function panel(l, b, r, t, z, color, kind = 0) {
    face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]], color, kind)
  }
  const spans = (b, t, color) => panel(0, b, length, t, 0, color)
  spans(-0.58, 2.16, 0x9e9285)
  spans(2.16, 3.4, limestone)
  for (let y = 2.3; y < 10; y += 0.395) {
    const gaps = fit.rows.slice(0, 2).some(h => y > h - 0.1 && y < h + 2.17)
    let left = 0
    if (gaps) for (const x of axes) {
      panel(left, y, x - 0.52, y + 0.038, 0.016, joint)
      left = x + 0.52
    }
    panel(left, y, length, y + 0.038, 0.016, joint)
  }
  // Cut openings in strips; put each sash behind the surrounding masonry.
  for (const [i, b] of fit.rows.entries()) {
    const color = i < 3 ? limestone : brick
    const t = b + (i < 4 ? 2.04 : i === 11 ? 1.66 : 1.87)
    const width = i < 2 ? 0.44 : 0.52
    let left = 0
    for (const x of axes) {
      const l = x - width, r = x + width
      panel(left, b, l, t, 0, color)
      left = r
      panel(l, b, r, t, -0.159, sash)
      panel(l+0.06, b+0.06, r-0.06, t-0.06, -0.143, pane, 9.375)
      panel(l, (b+t)/2-0.034, r, (b+t)/2+0.034, -0.117, sash)
      for (const u of [l,r]) face([[u,b,0],[u,t,0],[u,t,-0.16],[u,b,-0.16]], reveal)
      face([[l,t,0],[r,t,0],[r,t,-0.16],[l,t,-0.16]], reveal)
      face([[l,b,0.13],[r,b,0.13],[r,b,-0.16],[l,b,-0.16]], pale)
      panel(l,b-0.1,r,b,0.13,pale)
      for (const u of [l,r]) face([[u,b,0],[u,b,0.13],[u,b-0.1,0.13],[u,b-0.1,0]], limestone)
      face([[l,b-0.1,0.13],[r,b-0.1,0.13],[r,b-0.1,0],[l,b-0.1,0]], joint)
      if (i < 2) {
        face([[l,t,0.02],[r,t,0.02],[x,t+0.14,0.02]], sash)
        for (const a of [l, x-0.18, r-0.15]) panel(a,b,a+0.032,t,0.03,sash)
        continue
      }
      if (i < 9) {
        panel(l-0.23,t,r+0.23,t+0.285,0.074,pale)
        face([[x-0.104,t-0.03,0.11],[x+0.104,t-0.03,0.11],
          [x+0.179,t+0.47,0.11],[x-0.179,t+0.47,0.11]], limestone)
      }
      if (i === 3 || i >= 9) {
        for (const u of [l-0.13,r]) panel(u,b-0.1,u+0.13,t+0.11,0.08,pale)
        panel(l-0.16,t,r+0.16,t+0.145,0.088,pale)
        if (i < 11) {
          panel(l-0.24,t+0.28,r+0.24,t+0.38,0.114,joint)
          box(l-0.3,t+0.38,0,r+0.3,t+0.51,0.27,pale)
        }
      }
    }
    panel(left, b, length, t, 0, color)
    spans(t, fit.rows[i+1] ?? fit.roof, color)
  }
  for (const [y,t,z,color] of [
    [2.07,2.22,0.11,limestone], [2.82,2.94,0.095,pale],
    [9.54,9.76,0.13,joint], [9.76,10.02,0.255,limestone], [10.02,10.22,0.38,pale],
    [12.88,13.08,0.2,joint], [13.08,13.55,0.27,limestone], [13.55,13.76,0.38,pale],
    [15.59,15.79,0.04,limestone], [33.79,33.96,0.12,joint], [33.96,34.21,0.25,pale],
    [40.64,40.88,0.17,limestone], [40.88,41.05,0.35,pale], [43.63,43.88,0.16,pale],
  ]) box(0,y,-0.015,length,t,z,color)
}

export function draw(batch, { ring, fit }) {
  const [a,b,c] = ring, front = rowFrame(batch,a,b,-0.68)
  const { length, face, box } = front
  frontage(front, fit.west103FromCorner.map(x => length-x).reverse(), fit)
  frontage(rowFrame(batch,b,c,-0.68), fit.riversideFromCorner, fit)

  const scale = TILE / 4096, u = (b[0]-a[0])*scale/length, v = (b[1]-a[1])*scale/length
  const plan = ring.map(([x,z]) => [scale*((x-a[0])*u+(z-a[1])*v),scale*((x-a[0])*v-(z-a[1])*u)])
  // The scan continues the gap in the rear roof about eleven metres inward.
  plan.splice(5, 0, [21.74,26.24], [21.74,15.6], [13.52,15.6])
  const p = (i,h) => [plan[i][0], h, -plan[i][1]]
  const indices = earcut(plan.flat())
  for (let i=0; i<indices.length; i+=3)
    face(indices.slice(i,i+3).map(k => p(k,fit.roof)), 0x857f75, 5)
  for (let i=2; i<plan.length; i++) {
    const j = (i+1)%plan.length
    face([p(i,-0.58),p(j,-0.58),p(j,fit.roof),p(i,fit.roof)], brick, 0, 0.86)
  }
  const outline = plan.map(([x,d]) => [a[0]+(x*u+d*v)/scale,a[1]+(x*v-d*u)/scale])
  for (const [i, pt] of outline.entries()) {
    const wall = rowFrame(batch,pt,outline[(i+1)%outline.length],-0.68)
    wall.box(0,fit.roof,-0.34,wall.length,fit.parapet,0,limestone)
    wall.box(0,fit.parapet-0.04,-0.38,wall.length,fit.parapet+0.07,0.07,pale)
  }
  box(13.53,0,-26.25,21.74,2.47,-15.6,0x898076)
  box(8,fit.roof,-9,11.47,51.82,-5.1,0x958477)
  box(14,fit.roof,-12,21.16,47,-9.5,brick)
  box(15.2,fit.roof,-15,18.7,47,-12,brick)
  box(28.5,fit.roof,-22.7,34.25,46.75,-14.5,0xb8ab98)
}
