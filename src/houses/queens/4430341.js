import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { sashFrame } from '../../kit/sash.js'
import { TILE } from '../../geo.js'

// Kingsland Homestead. Zero depth is the porch edge, not the house wall.
const clapboard = 0xd9ba80, joinery = 0xfae2aa, dark = 0x735939
const roof = 0x5c5747, slate = 0x494737, iron = 0x383831

// Real reveals and a broad meeting rail. The lower pair have open shutters.
function opening(f, x, upper, door) {
  const { box } = f
  const a = x - .49, b = x + .49, y = door ? .59 : upper ? 4.62 : 1.54, h = upper ? 6.14 : 3.19
  for (const edge of [a, b - .075]) box(edge, y, -.17, edge + .075, h, .085, joinery)
  box(a - .055, h - .07, -.16, b + .055, h + .04, .105, joinery)
  box(a - .055, y - .06, -.165, b + .055, y + .025, .145, joinery)
  if (door) {
    box(a + .075, y, -.19, b - .075, h - .07, -.103, 0x28322d)
    for (const l of [a + .11, x + .03]) {
      for (const t of [y + .09, y + .74]) box(l, t, -.105, l + .35, t + (t < 1 ? .53 : 1.63), -.072, 0x37423c)
    }
    box(b - .19, 1.52, -.08, b - .115, 1.59, .015, 0xc8a560)
    return
  }
  // Four lights across. Upstairs the bottom sash is only two rows high;
  // the outer sash sits forward of it on the far side of the meeting rail.
  const mid = upper ? 5.22 : 2.46
  function sash(bottom, top, z, rails) {
    panel(f, a + .075, bottom, b - .075, top, z, upper ? 0x51606a : 0x41525a, 9.25)
    bars(f, { x: x - .207, count: 3, pitch: .207 }, [[.016, bottom, top, z, z + .04, joinery]])
    sashFrame(f, a + .075, bottom, b - .075, top, {
      rails: [.032, z, z + .032, joinery], at: rails.map(t => t - .016),
    })
  }
  sash(y + .025, mid - .03, -.138, upper ? [4.95] : [1.93, 2.19])
  sash(mid + .03, h - .07, -.09, upper ? [5.49, 5.75] : [2.74, 3])
  box(a + .075, mid - .03, -.15, b - .075, mid + .03, -.022, joinery)
  if (!upper) for (const l of [a - .402, b]) {
    const r = l + .402, bottom = y + .025, top = h - .07
    panel(f, l, bottom, r, top, .061, 0xd9cfb9)
    sashFrame(f, l, bottom, r, top, {
      stiles: [.055, .018, .105, 0xede3ca], rails: [.076, .018, .105, 0xede3ca],
      at: [bottom, (bottom + top - .076) / 2, top - .076], inset: .055,
    })
  }
}

function elevation(f, bays, front) {
  const { box, length } = f
  // Six intervals from the upper sills to the seam above the heads.
  // Clip each lap to the wall patch without restarting the courses at bays.
  function siding(l, r, y, h) {
    box(l, y, -.21, r, h, -.025, clapboard)
    function strip(a, b, z0, z1, color) {
      const bottom = Math.max(y, a), top = Math.min(h, b)
      if (top - bottom < .0001) return
      const z = t => z0 + (z1 - z0) * (t - a) / (b - a)
      f.face([[l, bottom, z(bottom)], [r, bottom, z(bottom)],
        [r, top, z(top)], [l, top, z(top)]], color)
    }
    const pitch = .267
    for (let i = Math.floor((y - 4.62) / pitch); 4.62 + i * pitch < h; i++) {
      const t = 4.62 + i * pitch
      strip(t, t + .03, -.012, .014, 0xa58a5e)
      strip(t + .03, t + pitch, .014, -.012, clapboard)
    }
  }
  box(0, -1, -.22, length, .59, .009, 0x887153)
  for (const upper of [false, true]) {
    const bottom = upper ? 3.98 : .59, top = upper ? 6.83 : 3.98
    let l = 0
    for (const x of bays) {
      const door = front && x === bays[0] && !upper
      siding(l, x - .49, bottom, top)
      if (!door) siding(x - .49, x + .49, bottom, upper ? 4.62 : 1.54)
      siding(x - .49, x + .49, upper ? 6.14 : 3.19, top)
      opening(f, x, upper, door)
      l = x + .49
    }
    siding(l, length, bottom, top)
  }
  for (const l of [0, length - .115]) box(l, .58, -.014, l + .115, 6.83, .049, joinery)
}

// Profiles are [depth, level] in metres. Stitch the slopes separately from
// the end infill so the short gable verges and the eaves can overhang.
function cover(f, l, r, profile) {
  const { face } = f
  for (let i = 1; i < profile.length; i++) {
    const [a, y] = profile[i-1], [b, h] = profile[i]
    const strip = (t, u, color, bias) => {
      const p = (x, k) => [x, y + (h-y)*k + bias, -a - (b-a)*k]
      face([p(l-.14,t), p(r+.14,t), p(r+.14,u), p(l-.14,u)], color)
    }
    strip(0, 1, roof, 0)
    const n = Math.ceil(Math.hypot(b-a,h-y)/.19)
    for (let j = 1; j < n; j++) strip(j/n, (j+.09)/n, slate, .008)
    for (const [x, out] of [[l, l-.14],[r, r+.14]]) {
      const base = profile[0][1] - .05, end = x === l ? x + .017 : x - .017
      face([[end,base,-a],[end,base,-b],[end,h,-b],[end,y,-a]], clapboard)
      face([[out,y,-a],[out,h,-b],[out,h-.125,-b],[out,y-.125,-a]], joinery)
    }
  }
}

function veranda(f) {
  const { box, face } = f
  box(-.08,.486,-2.64,9.33,.588,.097,0xa17a50)
  box(0,-.42,-2.61,9.28,.48,-.08,0x433e35)
  for (let i = 0; i < 5; i++) box(0,i*.098,-.046,9.28,i*.098+.062,.034,joinery)
  for (let j = 0; j < 3; j++) {
    const x = 9.3 + j * .298, y = .441 - j * .147
    box(x,-.5,-2.45,x+.30,y,-.08,clapboard)
    box(x,y-.045,-2.46,x+.34,y+.006,-.064,0x8f4633)
  }
  for (const x of [.125,2.43,5.63,9.13]) {
    const p = (a,y,r) => [x + r*Math.cos(a*Math.PI/6), y, -.118 + r*Math.sin(a*Math.PI/6)]
    for (let j = 0; j < 12; j++) face([p(j,.66,.104),p(j,3.08,.084),p(j+1,3.08,.084),p(j+1,.66,.104)], 0xf2ead4)
    for (const y of [.588,3.06]) box(x-.131,y,-.249,x+.131,y+.091,.013,0xf6ecd9)
  }
  box(-.09,3.15,-.256,9.34,3.306,.058,clapboard)
  box(-.11,3.27,-.187,9.36,3.34,.115,joinery)
  const p = (x,t) => [x,3.34+t,-2.65*t+.08]
  face([p(-.13,0),p(9.4,0),p(9.4,1),p(-.13,1)], roof)
  for (let j=1; j<14; j++) {
    const y = 3.34 + j/14, z = .08 - 2.65*j/14
    box(-.125,y-.008,z-.014,9.395,y+.009,z+.018,slate)
  }
  for (const x of [-.08,9.335]) face([[x,3.16,.04],[x,3.34,.04],[x,4.34,-2.63],[x,3.16,-2.63]],clapboard)
  for (const [x,y] of [[2.78,2.4],[8.68,2.22]]) box(x-.23,y,-2.63,x+.23,y+.315,-2.546,iron)
}

export function draw(batch, { ring }) {
  const [a,b] = ring, f = rowFrame(batch,a,b,-1.78)
  const d = Math.hypot(b[0]-a[0],b[1]-a[1]), u = (b[0]-a[0])/d, v = (b[1]-a[1])/d
  const map = (x,t) => [a[0]+(u*x+v*t)*4096/TILE, a[1]+(v*x-u*t)*4096/TILE]
  elevation(rowFrame(batch,map(0,2.62),map(9.28,2.62),-1.78), [1.79,5.22,7.44], true)
  elevation(rowFrame(batch,map(9.28,2.62),map(9.28,14),-1.78), [3.12,8.58], false)
  const { box } = f
  box(0,-1,-14,9.28,6.83,-13.78,clapboard)
  box(0,-1,-13.81,.17,6.83,-2.64,clapboard)
  for (const z of [-14,-2.62]) box(-.12,6.61,z-.14,9.4,6.835,z+.142,joinery)
  cover(f,0,9.28,[[2.62,6.84],[6.2,9.69],[8.25,10.29],[10.5,9.56],[14,6.84]])
  // The chimney is offset toward the exposed gable, not centered on the house.
  box(6.89,9.2,-9.02,7.98,11.53,-8.01,0x94503d)
  box(6.84,9.57,-9.08,8.02,10.49,-7.95,0x958d7d)
  box(6.81,11.49,-9.1,8.06,11.63,-7.93,0xc2b59b)
  box(6.92,11.627,-8.97,7.95,11.653,-8.06,dark)
  box(-5.28,-1,-15.49,.02,5.17,-8.23,clapboard)
  for (let j=0; j<16; j++) {
    const y = .58 + j*.29
    panel(f,-5.28,y,0,y+.02,-8.219,0xa58a5e)
  }
  box(-5.28,0,-8.24,-5.15,5.16,-8.19,joinery)
  box(-5.39,5.05,-8.265,.01,5.173,-8.1,joinery)
  cover(f,-5.28,.04,[[8.23,5.18],[11.97,8.18],[15.49,5.18]])
  veranda(f)
}
