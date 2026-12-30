import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { cappedSteps } from '../../kit/entrances.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { bars } from '../../kit/bars.js'

const wall = 0xc4b59e, masonry = 0xae9c85, sill = 0xd6c8b0, shadow = 0x826e5d
const iron = 0x282630, metal = 0x43404a, trim = 0x382e2b, glass = 0x45515c
const landing = 2.33

function shell(f) {
  // Both party walls run 2/25 of the frontage to the east as they recede.
  const w = f.length, rear = w * 71 / 25
  const station = (d) => d * 2 / 71
  const height = (_, z) => 13.431 - 0.0679 * Math.min(-z, 12.5) + 0.08046 * Math.max(0, -z - 12.5)
  for (const [a, b] of [[0, 12.5], [12.5, rear]]) {
    const l = station(a), r = station(b)
    const top = roofCap(f, [[l,-a], [l+w,-a], [r+w,-b], [r,-b]], height, 0x837d78)
    for (const i of b === rear ? [1,2,3] : [1,3]) {
      const p = top[i], q = top[(i+1)%4]
      f.face([[p[0], -1.32, p[2]], [q[0], -1.32, q[2]], q, p], masonry)
    }
  }
}

// Every opening cuts through the street plane, with a shaded jamb to the sash.
function opening(f, x, radius, base, spring, rise, top, detail) {
  const entry = detail === 'door'
  const l = x - radius, r = x + radius, z = entry ? -0.32 : -0.16
  for (const a of [l,r]) {
    f.face([[a,base,0], [a,spring,0], [a,spring,z], [a,base,z]], shadow)
  }
  archHead(f, { x, radius, spring, rise, segments: 14 }, ({ band, fan, spandrel }) => {
    spandrel(top, wall)
    band(0, 0, 0, z, shadow)
    band(0, z, -0.063, z, trim)
    fan(z - 0.008, entry ? iron : glass, entry ? 0 : 9.375)
  })
  if (entry) {
    panel(f, l, base, r, spring, z, 0x24222a)
    panel(f, l + 0.115, base + 0.14, r - 0.115, spring - 0.59, z + 0.02, trim)
    panel(f, l, spring - 0.59, r, spring - 0.52, z + 0.04, metal)
    f.box(l, base - 0.09, z, r, base, 0.01, sill)
    return
  }
  dividedLight(f, l, base, r, spring, z, glass, {
    trim, bars: [
      { columns: 1, z: z + 0.016, half: 0.056 },
      { rows: 2, z: z + 0.024, half: 0.034 },
    ],
  })
  f.box(l - 0.103, base - 0.109, z, r + 0.103, base, 0.18, sill)
  if (detail === 'unit') {
    f.box(x-0.42, base, z, x+0.42, base+0.51, 0.4, 0x989697)
    panel(f, x-0.366, base+0.05, x+0.366, base+0.46, 0.41, metal)
    for (let i = 1; i < 7; i++) {
      const y = base + 0.05 + i * 0.058
      panel(f, x-0.365, y, x+0.365, y+0.017, 0.42, 0x797982)
    }
  } else if (detail === 'guard') {
    // Short guard at the left upper light.
    f.box(l, base+0.47, 0.053, r, base+0.51, 0.098, iron)
    bars(f, { x: l + 0.02, count: 9, span: r - l - 0.04, divisions: 8 }, [
      [0.012, base, base+0.47, 0.061, 0.09, iron],
    ])
  }
}

function front(f) {
  panel(f, 0, -1.32, f.length, landing, 0, masonry)
  let bottom = landing
  // Centers, half-widths, sills, spring levels and rises read on the oblique wall.
  for (const [top, bays] of [
    [6.2, [[0.99,0.68,landing,5.43,0.23,'door'], [3.85,0.54,2.66,5.20,0.17,'unit']]],
    [9.47, [[1.24,0.55,6.79,8.81,0.18,'unit'], [3.83,0.52,6.75,8.77,0.17]]],
    [13.431, [[1.16,0.53,9.98,11.69,0.18,'guard'], [3.79,0.51,9.92,11.64,0.18,'unit']]],
  ]) {
    let start = 0
    for (const [x, r, y, spring, rise, detail] of bays) {
      panel(f, start, bottom, x-r, top, 0, wall)
      if (y > bottom) panel(f, x-r, bottom, x+r, y, 0, wall)
      opening(f, x, r, y, spring, rise, top, detail)
      start = x+r
    }
    panel(f, start, bottom, f.length, top, 0, wall)
    bottom = top
  }
}

function crown(f) {
  corniceBands(f, 0, f.length, 12.46, [
    [12.55,-0.01,0.29,iron], [12.61,-0.01,0.24,metal], [12.7,-0.01,0.19,iron],
    [13.17,-0.01,0.12,0x332e35], [13.24,-0.01,0.32,metal], [13.32,-0.01,0.45,iron],
    [13.45,-0.16,0.65,metal], [13.50,-0.16,0.72,iron], [13.58,-0.16,0.78,metal],
  ])
  for (const x of [0.17, 2.56, f.length-0.17]) {
    corniceBands(f, x-0.124, x+0.124, 12.28, [
      [12.38,-0.015,0.17,iron], [12.47,-0.015,0.24,metal], [12.96,0.08,0.36,iron],
      [13.08,0.08,0.44,metal], [13.19,0.08,0.52,iron], [13.32,0.08,0.6,metal],
    ])
  }
}

function stoop(f) {
  const start = 0.65, run = 0.235, risers = 13
  f.box(0.06, -0.16, 0, 1.96, landing-0.06, start, masonry)
  f.box(0.04, landing-0.06, 0, 1.98, landing, start+0.022, sill)
  const end = cappedSteps(f, {
    start, height: landing, run, risers, bottom: -0.16, thickness: 0.058, nosing: 0.022,
    body: [0.06,1.96,masonry], tread: [0.04,1.98,sill],
  })
  for (const x of [0.115,1.905]) {
    f.box(x-0.035, landing+0.89, 0, x+0.035, landing+0.956, start, iron)
    const cross = (y, z) => [[x-0.035,y,z], [x+0.035,y,z], [x+0.035,y+0.066,z], [x-0.035,y+0.066,z]]
    const a = cross(landing+0.89, start), b = cross(landing/risers+0.89, end)
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4
      f.face([a[i],a[j],b[j],b[i]], iron)
    }
    for (let i = -2; i <= 12; i++) {
      const y = landing * (1-Math.max(i,0)/risers), d = start + i*run
      const r = i === 12 || i === 0 ? 0.037 : 0.019
      f.box(x-r, y-0.04, d-r, x+r, y+0.92, d+r, iron)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  front(f)
  crown(f)
  stoop(f)
}
