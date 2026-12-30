import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'
import { wallPlan } from '../../facades.js'

const brick = 0x996e62, joint = 0x64443d, stone = 0xe9ddca, shade = 0xb4a594
const iron = 0x344041, rim = 0x65716e, sash = 0x253037, glass = 0x648092
const pitch = 7.79, radius = 2.58, spring = 10.22, rise = 0.83

function spandrel(f, x, y, h) {
  panel(f, x-radius, y, x+radius, h, -0.1, iron)
  for (const t of [y+0.08, y+0.26, h-0.22]) {
    f.box(x-radius, t, -0.12, x+radius, t+0.065, -0.04, rim)
  }
  for (const s of [-1, 1]) {
    const u = x + s*radius/2
    f.box(u-0.068, y, -0.11, u+0.068, h, 0.022, iron)
  }
  for (const side of [-1, 1]) {
    const u = x+1.86*side, v = (y+h)/2
    f.face([[u-0.34, v, -0.075], [u, v-0.22, -0.075], [u+0.34, v, -0.075], [u, v+0.22, -0.075]], rim)
  }
}

function lights(f, x, bottom, top, arched = false, color = glass) {
  const l = x-radius, r = x+radius
  dividedLight(f, l, bottom, r, top, -0.14, color, {
    trim: sash, edges: false, bars: [{ rows: arched ? 3 : 2, half: 0.044, z: -0.09 }],
  })
  for (const u of [l, r]) {
    f.face([[u, bottom, 0], [u, top, 0], [u, top, -0.14], [u, bottom, -0.14]], joint)
  }
  for (let i = -2; i <= 2; i++) {
    const u = x + radius*i/2, w = Math.abs(i) === 1 ? 0.076 : 0.046
    const h = top + (arched ? rise*Math.sqrt(1-i*i/4) : 0)
    f.box(u-w, bottom, -0.15, u+w, h, 0.014, sash)
  }
}

function vestibule(f, x) {
  const l = x-radius, r = x+radius
  for (const u of [l, r]) f.face([[u, 0, 0], [u, 3.4, 0], [u, 3.4, -1.02], [u, 0, -1.02]], shade)
  dividedLight(f, l, 0, r, 2.67, -1.02, 0x364654, {
    trim: iron, bars: [{ columns: 5, z: -0.96, half: 0.067 }],
  })
  f.box(l, 2.67, -1.04, r, 3.4, 0.01, rim)
  f.box(l, 3.32, 0, r, 3.43, 1.88, 0x70968d)
  for (let i = -2; i <= 2; i++) {
    const u = x+i*1.23
    f.box(u-0.076, 3.18, -0.08, u+0.076, 3.35, 1.93, iron)
  }
  for (const u of [x-0.37, x+0.37]) f.box(u-0.04, 0.84, -1.02, u+0.04, 1.87, -0.87, shade)
}

function arcade(f, x, entry) {
  const l = x-radius, r = x+radius
  if (entry) vestibule(f, x)
  else {
    f.box(l, -0.03, -0.16, r, 0.28, 0.1, stone)
    lights(f, x, 0.28, 2.03, false, 0x9eb5ad)
    spandrel(f, x, 2.03, 3.4)
  }
  lights(f, x, 3.4, 5.84, false, entry ? 0x526668 : 0xa3b9b0)
  spandrel(f, x, 5.84, 7.44)
  lights(f, x, 7.44, spring, true)
  archHead(f, { x, radius, spring, rise, segments: 16 }, ({ fan, band, spandrel }) => {
    fan(-0.14, glass, 9.375)
    band(0, -0.14, 0, 0.02, sash)
    band(0, 0.02, 0.11, 0.045, iron)
    spandrel(11.97, brick)
  })
  for (const side of [-1, 1]) {
    const u = x+side*radius
    for (let i = 1; i <= 3; i++) {
      const a = side*i*0.225, y = spring+rise*Math.sqrt(1-a*a)
      const line = (t) => [[x+a*radius+t, y, 0.018], [x+a*(radius+0.74)+t, 11.97, 0.018]]
      f.face([...line(-0.026), ...line(0.026).reverse()], joint)
    }
    f.box(u-0.055, 3.4, -0.13, u+0.055, spring, 0.03, iron)
  }
  f.face([[x-0.19, 11.08, 0.09], [x+0.19, 11.08, 0.09], [x+0.3, 12, 0.15], [x-0.3, 12, 0.15]], stone)
}

function upper(f, x) {
  lights(f, x, 12.5, 14.68)
  lights(f, x, 16.26, 18.56)
  lights(f, x, 20.14, 22.7)
  spandrel(f, x, 14.68, 16.26)
  spandrel(f, x, 18.56, 20.14)
  for (const s of [-1, 1]) {
    const u = x+s*radius/2
    f.box(u-0.07, 12.42, -0.07, u+0.07, 22.71, 0.05, iron)
    const a = x+s*1.6
    dividedLight(f, a-1.08, 25.24, a+1.08, 26.77, 0.024, glass, {
      trim: iron, bars: [{ columns: 2, z: 0.05, half: 0.054 }],
    })
  }
  f.box(x-0.29, 22.52, 0, x+0.29, 23.96, 0.37, stone)
}

function frontage(f, deck) {
  const w = f.length
  panel(f, 0, -1.4, w, 0, 0, shade)
  panel(f, 0, 11.97, w, 12.5, 0, stone)
  panel(f, 0, 22.7, w, deck, 0, brick)
  let start = 0
  for (let i = -2; i <= 3; i++) {
    const x = w/2+i*pitch, end = i === 3 ? w : x-radius
    f.box(start, 0, -0.1, end, 3.4, 0.1, stone)
    f.box(start, 3.18, 0, end, 3.4, 0.17, stone)
    panel(f, start, 3.4, end, 11.97, 0, brick)
    for (let j = 1; j <= 11; j++) {
      const h = 3.4+j*0.71
      panel(f, start, h, end, h+0.051, 0.018, joint)
    }
    if (i < 3) arcade(f, x, i === 0)
    start = x+radius
  }
  start = 0
  for (let i = -3; i <= 4; i++) {
    const x = w/2+i*pitch, end = i === 4 ? w : x-radius
    panel(f, start, 12.5, end, 22.7, 0, brick)
    for (const y of [12.5, 22.48]) f.box(start, y, -0.05, end, y+0.22, 0.09, stone)
    if (i < 4) upper(f, x)
    start = x+radius
  }
  corniceBands(f, 0, w, 11.97, [[12.12, -0.15, 0.12, shade], [12.27, -0.15, 0.24, stone], [12.5, -0.15, 0.32, stone]])
  corniceBands(f, 0, w, 23.78, [[23.99, -0.1, 0.43, shade], [24.2, -0.1, 0.64, stone], [24.39, -0.1, 0.49, shade], [24.62, -0.1, 0.74, stone]])
  for (let i = 0; i < 72; i++) {
    const x = w*(i+0.5)/72
    f.box(x-0.13, 23.47, -0.04, x+0.13, 23.79, 0.41, stone)
  }
  f.box(0, 27.68, -0.15, w, deck, 0.19, stone)
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring, unit = TILE/4096
  const front = rowFrame(batch, a, b, -0.68)
  const u = (b[0]-a[0])*unit/front.length, v = (b[1]-a[1])*unit/front.length
  const plan = ring.map(([x, z]) => [(x-a[0])*u+(z-a[1])*v, (z-a[1])*u-(x-a[0])*v].map(t => t*unit))
  roofCap(front, plan, fit.deck, 0x87817b)
  // Keep a generated wall treatment on the unphotographed returns.
  for (let i = 1; i < ring.length; i++) {
    const [x, z] = ring[i], [X, Z] = ring[(i+1)%ring.length]
    const { left, bays, code } = wallPlan(Math.hypot(X-x, Z-z)*unit, fit.deck-0.68, 1, 0, null, 1910)
    const vertex = (x, z, y, s) => batch.vertex(x*unit, y, z*unit, brick, 0.92, code, s)
    const y = fit.deck-0.68
    batch.quad(vertex(x, z, -2, left), vertex(X, Z, -2, left+bays), vertex(X, Z, y, left+bays), vertex(x, z, y, left))
  }
  frontage(front, fit.deck)
}
