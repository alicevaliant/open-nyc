import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'
import { cappedSteps } from '../../kit/entrances.js'
import { roofCap } from '../../kit/roofs.js'

const stone = 0xcabca7, trim = 0xe9decb, shade = 0x938575, dark = 0x433933
const wood = 0x975223, glass = 0x425561, iron = 0x302f33, slate = 0x524e50

function opening(f, l, r, y, h, row, door) {
  const { box, face } = f, x = (l + r) / 2, radius = x - l
  const arched = row === 3, spring = arched ? h - 0.43 : h, color = door ? wood : trim
  for (const a of [l, r]) {
    face([[a,y,0],[a,spring,0],[a,spring,-0.18],[a,y,-0.18]], shade)
    box(a - 0.05, y, -0.17, a + 0.05, spring, 0.035, color)
  }
  dividedLight(f, l, y, r, spring, -0.18, glass, { trim: color, bars: [
    { rows: 2, z: -0.15, half: door ? 0.065 : 0.032 },
    { columns: 1, z: -0.14, half: door ? 0.135 : 0.055 },
  ] })
  box(l - 0.11, y - 0.083, -0.19, r + 0.11, y, 0.13, trim)
  if (arched) {
    archHead(f, { x, spring, radius, rise: 0.43, segments: 14 }, a => {
      a.fan(-0.18, glass, 9.375)
      a.band(0, -0.18, 0, 0.04, shade)
      a.band(0, 0.04, 0.1, 0.04, trim)
      a.spandrel(14, stone)
    })
  } else {
    box(l - 0.095, h - 0.04, -0.185, r + 0.095, h + 0.095, 0.082, door ? wood : trim)
  }
  if (door) {
    box(l, y, -0.13, r, y + 0.32, -0.08, wood)
    panel(f, l + 0.11, y + 0.062, r - 0.11, y + 0.265, -0.068, 0x703921)
    panel(f, l + 0.14, y + 0.088, r - 0.14, y + 0.241, -0.055, wood)
    box(r - 0.18, y + 0.87, -0.09, r - 0.126, y + 1.2, 0, dark)
    for (const a of [l - 0.19, r + 0.19]) {
      box(a - 0.072, 2.87, 0, a + 0.072, 3.13, 0.12, iron)
      panel(f, a - 0.051, 2.92, a + 0.051, 3.08, 0.126, 0xffdf99)
    }
  } else if (!row) {
    for (let a = l; a < r; a += 0.136) box(a, y, 0.041, a + 0.027, h, 0.071, iron)
    box(l, 2.26, 0.07, r, 2.31, 0.09, iron)
  } else if (row === 1) {
    // A central relief and two smaller scrolls rest on the lintel.
    for (const i of [-1, 0, 1]) {
      const a = x + i * 0.2, b = h + (i ? 0.15 : 0.23), k = i ? 0.081 : 0.145
      face([[a-k,b,0.11],[a,b+k,0.11],[a+k,b,0.11],[a,b-k,0.11]], shade)
      box(a-k/2, b-k*0.7, 0, a+k/2, b+k*0.7, 0.14, trim)
    }
    for (let i = 0; i < 8; i++) {
      const a = l + (i + 0.5) * (r - l) / 8
      box(a - 0.032, 4.04, 0.05, a + 0.032, 4.59, 0.15, stone)
      box(a - 0.056, 4.22, 0.03, a + 0.056, 4.39, 0.173, trim)
    }
  }
}

function elevation(f, lights, left, scale, entry) {
  const end = f.length
  let bottom = -0.36
  for (const [row, light] of lights.entries()) {
    if (!light) continue
    const [a, b, y, h] = light, l = (a - left) * scale, r = (b - left) * scale
    panel(f, 0, bottom, end, y, 0, stone)
    const top = row === 3 ? 14 : h
    panel(f, 0, y, l, top, 0, stone)
    panel(f, r, y, end, top, 0, stone)
    opening(f, l, r, y, h, row, entry && !row)
    bottom = top
  }
  corniceBands(f, 0, end, 3.78, [[3.93,-0.02,0.21,shade],[4.06,-0.02,0.24,trim]])
  corniceBands(f, 0, end, 14, [[14.22,-0.1,0.12,stone],[14.34,-0.1,0.22,shade],
    [14.46,-0.1,0.33,trim],[14.54,-0.1,0.35,slate]])
  f.box(0, 14.85, 0.08, end, 14.89, 0.12, iron)
  for (let x = 0.03; x < end; x += 0.146) f.box(x,14.54,0.09,x+0.022,14.86,0.11,iron)
}

function attic(f, x) {
  const { box } = f
  box(x - 1.16, 14.48, -1.88, x + 1.16, 16.42, -0.24, trim)
  dividedLight(f, x - 0.66, 14.66, x + 0.66, 15.86, -0.21, dark, {
    trim, bars: [{ columns: 4, z: -0.16, half: 0.036 }],
  })
  box(x - 1.21, 15.88, -0.36, x + 1.21, 16.08, -0.055, stone)
  archHead(f, { x, spring: 16.42, radius: 1.16, rise: 0.78, segments: 18 }, a => {
    a.fan(-0.24, stone)
    a.band(0, -0.05, 0.15, -0.05, trim)
    a.band(0.15, -0.05, 0.21, -0.07, shade)
    a.band(0.21, -0.07, 0.21, -1.65, slate)
  })
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[2], -0.68), { box, face } = f
  const u = TILE / 4096, s = Math.sqrt(5) * u
  const grid = ([x, z]) => [ring[0][0] + (2*x-z)/s, ring[0][1] + (x+2*z)/s]
  const local = ([a,b]) => {
    const x = a - ring[0][0], z = b - ring[0][1]
    return [(2*x+z)*u/Math.sqrt(5), (2*z-x)*u/Math.sqrt(5)]
  }
  fit.lights.forEach((lights, i) => {
    const a = fit.bow[i], b = fit.bow[i + 1], bay = rowFrame(batch, grid(a), grid(b), -0.68)
    elevation(bay, lights, a[0], bay.length / (b[0] - a[0]), !i)
  })
  box(0.13,-0.31,0,1.59,1.31,0.82,stone)
  cappedSteps(f, { start: 0.82, height: 1.31, run: 0.229, risers: 7, bottom: -0.31,
    thickness: 0.044, nosing: 0.018, body: [0.13,1.59,shade], tread: [0.11,1.61,trim] })
  for (const x of [0.16,1.56]) {
    box(x,2.07,0.18,x+0.042,2.12,0.82,iron)
    for (const z of [0.18,0.39,0.6]) box(x,1.31,z,x+0.03,2.09,z+0.03,iron)
    for (let i = 0; i <= 9; i++) {
      const z = 0.82 + i*0.15
      box(x,0.03,z,x+0.03,2.1-i*0.125,z+0.03,iron)
    }
    face([[x,2.06,0.82],[x,0.93,2.2],[x,1,2.2],[x,2.13,0.82]],iron)
  }
  // Split at depth stations; retain the mapped notch and sloping party lines.
  const [east, turn, back, west] = ring.slice(3).map(local)
  const cut = (d, h, right = f.length + d * (east[0] - f.length) / -east[1]) =>
    [[d * west[0] / -west[1], h, -d], [right, h, -d]]
  const at = ([x,z], y) => [x,y,z]
  const lip = cut(0.24, 14.48)
  roofCap(f, [...fit.bow, ...lip.slice().reverse().map(([x,,z]) => [x,z])], 14.48, stone)
  for (const i of [0,1]) {
    const [x,h,z] = lip[i], a = fit.bow[i*3][0]
    face([[a,-0.36,0],[a,h,0],lip[i],[x,-0.36,z]],stone)
  }
  const narrow = turn[0], rear = [at(west,14.325),at(back,14.325)]
  const bands = [lip,cut(3.55,19.3),cut(5,18),cut(5.45,18),cut(5.45,20.755),
    cut(13.4,20.755),cut(13.4,17.625),cut(-east[1],17.625),cut(-turn[1],17.625,narrow),
    cut(20.3,17.625,narrow),cut(20.3,14.325,narrow),rear]
  for (let j = 1; j < bands.length; j++) {
    const a = bands[j-1], b = bands[j]
    face([a[0],a[1],b[1],b[0]], j < 4 ? slate : shade, 5)
    if (a[0][2] === b[0][2]) continue
    for (const i of [0,1]) face([a[i],b[i],at([b[i][0],b[i][2]],-0.36),at([a[i][0],a[i][2]],-0.36)],stone)
  }
  face([rear[0],rear[1],at(back,-0.36),at(west,-0.36)],stone)
  attic(f, 1.59)
  attic(f, 4.54)
}
