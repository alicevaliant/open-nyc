import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const red = 0xaa5940, base = 0x988779, shadow = 0x363e49
const zinc = 0xcbd2d4, seam = 0x56636c, aluminum = 0x8e9da6

function plane({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

// A common metal rail cuts across four panes vertically. The broad side
// lights on Pearl have a blind center flanked by two clear strips.
function ribbon(f, x, r, y, h, n, blind = false) {
  const { face, box } = f, step = (r - x) / n
  for (const a of [x, r]) face([[a,y,0],[a,h,0],[a,h,-0.21],[a,y,-0.21]], shadow)
  for (let i = 0; i < n; i++) {
    const a = x + i * step, b = a + step
    const clear = !blind || i < 2 || i >= n - 2
    const tint = [0x597387, 0x7fa3ae, 0x486076, 0x8eafbf, 0x64829b][i % 5]
    plane(f, a, y, b, h, -0.21, clear ? tint : 0x73859b, clear ? 9.375 : 0)
    if (clear) {
      plane(f, a + 0.03, y, b - 0.03, y + (h-y)*0.22, -0.19, 0x45596e, 9.375)
      plane(f, a, y, a + 0.067, h, -0.105, shadow)
    }
  }
  for (let i = 0; i <= 4; i++) {
    const mid = y + (h - y) * i / 4
    box(x, mid - 0.045, -0.215, r, mid + 0.045, 0.045, shadow)
    plane(f, x, mid + 0.003, r, mid + 0.044, 0.048, aluminum)
  }
}

function classroom(f, fit, pearl) {
  const w = f.length, left = pearl ? 2.52 : 0
  if (pearl) {
    plane(f, 0, -1.4, 1.74, 15.89, 0, red)
    plane(f, 1.74, -1.4, left, 2.7, 0, red)
    ribbon(f, 1.74, left, 2.7, 15.89, 1)
    for (let i = 1; i < 23; i++) {
      const y = 2.7 + 13.19*i/23
      f.box(1.74, y, -0.21, left, y + 0.054, 0.03, aluminum)
    }
  }
  let bottom = 2.37
  for (const [y, h] of pearl ? fit.pearlBands : fit.bands) {
    const top = y > 13
    const color = top ? zinc : red
    const l = pearl ? 3.93 : 1.32, r = pearl ? 5.52 : 2.67
    const start = pearl ? 6.86 : 4.55, end = pearl ? 15.74 : w - 0.8
    plane(f, left, bottom, w, y, 0, red)
    plane(f, left, y, l, h, 0, color)
    plane(f, r, y, start, h, 0, color)
    plane(f, end, y, w, h, 0, color)
    ribbon(f, l, r, y, h, 2)
    ribbon(f, start, end, y, h, pearl ? 10 : 52, pearl)
    if (top) {
      for (let i = 0; i <= 4; i++) {
        const a = y + (h - y) * i / 4
        f.box(0, a, -0.015, w, a + 0.05, 0.098, seam)
      }
    }
    bottom = h
  }
  plane(f, 0, bottom, w, fit.deck, 0, zinc)
  for (let i = 0; i <= 3; i++) {
    const y = bottom + (fit.deck - bottom) * i / 3
    f.box(0, y - 0.062, -0.03, w, y, 0.09, seam)
  }
}

function street(f) {
  const { box, length: w } = f
  plane(f, 0, -1.4, 4.77, 2.37, 0, red)
  box(0, -0.8, -0.06, 4.77, 0.32, 0.041, base)
  box(4.77, -0.65, -0.12, 18.57, 2.37, 0.047, 0x68635f)
  for (let i = 0; i < 5; i++) {
    const x = 5.02 + i * 2.66
    box(x, 0.09, 0.045, x + 2.57, 1.97, 0.089, i % 2 ? 0x777572 : 0x86807c)
  }
  ribbon(f, 18.57, 28.24, -0.4, 2.37, 9)
  ribbon(f, 36.43, 42.32, -0.4, 2.37, 6)
  plane(f, 42.32, -1.4, w, 2.37, 0, red)
  box(0, 2.37, 0, w, 2.44, 0.067, 0x773e30)
  for (const x of [2.14, 9.1, 16.02, 22.94]) {
    box(x - 0.14, 2.82, -0.02, x + 0.14, 3.06, 0.22, zinc)
    box(x - 0.18, 2.78, 0, x + 0.18, 2.84, 0.29, seam)
  }
  for (const x of [28.24, 36.43]) box(x - 0.09, -0.5, -1.01, x + 0.09, 2.39, 0.09, shadow)
  plane(f, 28.24, -0.8, 36.43, 2.37, -1, 0x26303e, 9.375)
  for (let i = 0; i < 6; i++) {
    const x = 28.24 + 8.19 * i / 6
    box(x, -0.35, -1, x + 0.079, 2.36, -0.88, 0x723930)
    box(x + 0.06, 0.74, -1, x + 1.36, 0.84, -0.87, 0x733d33)
    box(x + 0.14, 0.81, -0.9, x + 0.2, 1.17, -0.8, aluminum)
  }
  box(24.75, 2.35, -1.02, 40.8, 3.02, 1.59, 0xdfae52)
  box(24.71, 3.02, -0.07, 40.84, 3.09, 1.65, 0x8d522e)
  lettering(f, 'THE PECK SLIP SCHOOL', 32.58, 2.53, 1.6, 6.58, 0.31, 0x241e1c, 1, 0)
}

function roof(f, ring, fit) {
  const { face, box, length: w } = f, { deck } = fit
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0])*scale/w, v = (b[1] - a[1])*scale/w
  const loop = ring.map(([x,z]) => [scale*((x-a[0])*u + (z-a[1])*v), scale*((z-a[1])*u - (x-a[0])*v)])
  const well = [[45.4,-16.3],[45.4,-21.3],[48.5,-21.3],[48.5,-16.3]]
  const pts = [...loop, ...well], indices = earcut(pts.flat(), [loop.length])
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i,i+3).map(j => [pts[j][0],deck,pts[j][1]]), 0x908e83, 5)
  }
  function wall([x,z],[r,d],y,color) {
    face([[x,y,z],[r,y,d],[r,deck,d],[x,deck,z]], color, 0, 0.83)
  }
  for (let i = 1; i < loop.length - 1; i++) wall(loop[i], loop[i+1], -1.4, red)
  well.forEach((p,i) => wall(p, well[(i+1)%4], 7.83, shadow))
  face(well.map(([x,z]) => [x,7.83,z]), seam, 5)
  // Closely spaced seams on the Pearl Street rooftop block.
  box(-0.95, deck, -16.22, 8.46, 24.66, -10.68, zinc)
  for (let i = 1; i <= 14; i++) {
    const y = deck + i * 0.51
    box(-1.04, y-0.061, -16.25, 8.54, y+0.041, -10.6, seam)
  }
  // Continuous chords and paired diagonal braces in the photograph. Use
  // two crossed strips per slender strut so both directions have thickness.
  function bar([x,y,z],[r,h,d]) {
    const s = 0.083, dx = Math.abs(r-x) > Math.abs(h-y) ? 0 : s, dy = dx ? 0 : s
    face([[x-dx,y-dy,z],[x+dx,y+dy,z],[r+dx,h+dy,d],[r-dx,h-dy,d]], aluminum)
    if (z !== d) face([[x,y-s,z],[x,y+s,z],[r,h+s,d],[r,h-s,d]], zinc)
    else face([[x,y,z-s],[x,y,z+s],[r,h,d+s],[r,h,d-s]], zinc)
  }
  const top = 22.61
  for (let i = 0; i <= 12; i++) {
    const x = 2.45 + 4.58*i, a = [x,top,-0.87], b = [x,top,-9.82]
    bar(a,b)
    for (const [l,h,d] of [a,b]) {
      bar([l,deck,d],[l,h,d])
      if (i < 12) {
        bar([l,h,d],[l+4.58,h,d])
        bar([l,h,d],[l+2.29,deck,d])
        bar([l+2.29,deck,d],[l+4.58,h,d])
      }
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const pearl = rowFrame(batch, ring.at(-1), ring[0], -0.68)
  roof(f, ring, fit)
  classroom(f, fit, false)
  street(f)
  classroom(pearl, fit, true)
  plane(pearl, 2.52, -1.4, pearl.length, 2.37, 0, red)
  pearl.box(0, -1.4, -0.08, pearl.length, 0.32, 0.06, base)
  for (const x of [1.6, 11.97]) pearl.box(x, 0.43, 0, x+1.41, 1.43, 0.05, shadow)
}
