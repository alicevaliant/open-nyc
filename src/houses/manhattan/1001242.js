import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, iron = 0xe7dfce, lip = 0xfff5e0, shade = 0x9a9081, sash = 0xada496

// A projecting cast profile. Cornice below the four upper rows is deeper.
function course(strip, y, i) {
  const depth = i === 5 || i === 9 ? 0.6 : 0.35
  const line = [[-0.34, -0.24], [0.12, -0.24], [depth, -0.14], [depth, -0.04],
    [0.17, -0.04], [0.17, 0.19], [depth - 0.04, 0.21], [depth - 0.04, 0.28], [-0.34, 0.28]]
  const colors = [shade, shade, lip, iron, iron, shade, lip, iron]
  for (let j = 0; j < colors.length; j++) {
    const [z, b] = line[j], [d, h] = line[j + 1]
    strip(y + b, z, y + h, d, colors[j])
  }
}

function elevation({ face, length }, axes, levels, front) {
  const start = front ? 1.6 : 0, end = front ? length : length - 1.6
  const panel = (l, b, r, h, z, c, kind) => face([[l,b,z],[r,b,z],[r,h,z],[l,h,z]], c, kind)
  // The photograph cuts off at shop fascia height. Keep a neutral dark base.
  panel(start, -0.6, end, levels[0], -0.18, 0x383938)
  for (let i = 0; i < levels.length; i++) {
    const y = levels[i]
    course((b,z,h,d,c) => face([[start,b,z],[end,b,z],[end,h,d],[start,h,d]], c), y, i)
    if (i + 1 === levels.length) break
    const top = levels[i + 1], base = y + 0.18
    const bays = !front && !i ? [2.45, 5.9, 9.16, 12.26, 15.35, 18.02] : axes
    let prev = start
    for (const x of bays) {
      const arch = front && i === 0 && x === 9.77
      const radius = i ? 0.67 : arch ? 1.14 : 0.95
      const left = x - radius, right = x + radius
      const rise = arch ? 1.12 : 0.23, spring = top - 0.41 - rise
      panel(prev,base,left,top,0,iron)
      // The narrow pilasters and stepped capitals alternate with broader piers.
      const p = (left + prev) / 2, width = Math.min((left - prev) * 0.37, 0.32)
      panel(p - width, base, p + width, spring, 0.1, lip)
      for (const side of [p - width,p + width])
        face([[side,base,0],[side,base,0.1],[side,spring,0.1],[side,spring,0]], shade)
      const cap = width + 0.1
      const edge = [[spring - 0.43, 0.1], [spring - 0.15, 0.29], [spring, 0.29], [spring, 0.36], [spring + 0.15, 0.36], [spring + 0.15, 0]]
      for (let j = 0; j < edge.length - 1; j++) {
        const [b,z] = edge[j], [h,d] = edge[j+1]
        face([[p-cap,b,z],[p+cap,b,z],[p+cap,h,d],[p-cap,h,d]], j % 2 ? lip : shade)
      }
      for (const a of [p - cap,p + cap])
        face([[a,spring-0.43,0.1],[a,spring-0.15,0.29],[a,spring+0.15,0.36],[a,spring+0.15,0]],shade)
      panel(left,base,right,top,-0.29,i ? 0x364457 : 0x53657a,9.375)
      if (i) {
        const mid = (base + spring) / 2
        panel(left,mid,right,mid + 0.095,-0.22,sash)
        panel(x - 0.027,base,x + 0.027,spring,-0.24,iron)
      }
      for (const a of [left,right]) face([[a,base,-0.29],[a,base,0],[a,spring,0],[a,spring,-0.29]], shade)
      const steps = arch ? 10 : 3
      const point = (j,z) => [x - radius * Math.cos(j * Math.PI / steps),spring + rise * Math.sin(j * Math.PI / steps),z]
      for (let j = 0; j < steps; j++) {
        const a = point(j,0), b = point(j + 1,0)
        face([a,b,[b[0],top,0],[a[0],top,0]],iron)
        face([a,b,point(j + 1,-0.29),point(j,-0.29)],shade,0,0.69)
      }
      if (!i) {
        panel(left,-0.3,right,y - 0.18,-0.12,0x29343c,9.375)
        panel(x - 0.045,-0.3,x + 0.045,y,-0.07,0x1d232a)
      }
      prev = right
    }
    panel(prev,base,end,top,0,iron)
  }
}

// Round off the sharp map vertex between Fulton and Nassau. Carry each
// molding across the turn and leave the central curved light exposed.
function corner({ face }, levels, side) {
  const [u,v] = side
  for (let j = 0; j < 8; j++) {
    function point(k,y,z) {
      const t = k / 8, a = (1 - t) ** 2, b = t ** 2
      const x = 1.6 * (a * u + b), d = 1.6 * a * v
      const dx = t - (1 - t) * u, dz = -(1 - t) * v, s = z / Math.hypot(dx,dz)
      return [x - dz * s, y, d + dx * s]
    }
    function strip(b,z,h,d,c,kind) {
      face([point(j,b,z),point(j+1,b,z),point(j+1,h,d),point(j,h,d)],c,kind)
    }
    strip(-0.6,0,levels[0],0,0x343332)
    for (let i = 0; i < levels.length; i++) {
      const y = levels[i]
      course(strip, y, i)
      if (!levels[i+1]) break
      const glass = j >= 2 && j < 6
      strip(y,0,levels[i+1],0,glass ? 0x293b49 : iron,glass ? 9.375 : 0)
      if (glass && i) {
        const mid = (y + levels[i+1]) / 2
        strip(mid,0.04,mid + 0.11,0.04,sash)
      }
    }
  }
}

export function draw(m, {ring, fit}) {
  const { levels, fulton, nassau } = fit
  const front = rowFrame(m, ring[0], ring[1], grade)
  const side = rowFrame(m, ring.at(-1), ring[0], grade)
  elevation(front, nassau, levels, true)
  elevation(side, fulton, levels, false)
  const angle = ([x,z],[a,b]) => Math.atan2(b-z,a-x)
  const turn = angle(ring[0],ring.at(-1)) - angle(ring[0],ring[1])
  corner(front,levels,[Math.cos(turn), Math.sin(turn)])
  // Keep the map's taller inner block and service roofs. Only the back
  // contact with the retained 42 m minimum-height part needs a small curb.
  const roof = levels.at(-1)
  function lid(poly, y) {
    const ids = poly.map(([x,z]) => m.vertex(x*TILE/4096,y+grade,z*TILE/4096,0x726e69))
    for (const i of earcut(poly.flat())) m.indices.push(ids[i])
  }
  const cut = p => ring[0].map((v,i) => v + (p[i]-v)*0.7/Math.hypot(p[0]-ring[0][0],p[1]-ring[0][1]))
  lid([cut(ring[1]),...ring.slice(1),cut(ring.at(-1))],roof)
  const curb = [ring[3],ring[4],[-725,826],[-707,802]]
  lid(curb,42-grade)
  for (let i = 0; i < curb.length; i++) {
    const {face,length:w} = rowFrame(m,curb[i],curb[(i+1)%4],grade)
    face([[0,roof,0],[w,roof,0],[w,42-grade,0],[0,42-grade,0]],iron)
  }
  for (let i = 1; i < ring.length-1; i++) {
    const {face,length:w} = rowFrame(m,ring[i],ring[i+1],grade)
    // The overlapping core already closes the inner notch.
    if (i === 5 || i === 6) continue
    face([[0,-0.6,0],[w,-0.6,0],[w,roof,0],[0,roof,0]],iron)
    if (i === 2) {
      for (const y of levels.slice(0,-1)) for (let j=0; j<12; j++) {
        const x = (j+0.5)*w/12
        face([[x-0.69,y+0.3,0.06],[x+0.69,y+0.3,0.06],[x+0.69,y+3.3,0.06],[x-0.69,y+3.3,0.06]],0x52627a,9.375)
      }
    }
  }
}
