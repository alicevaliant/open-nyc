import earcut from 'earcut'
import { lancetHalf } from '../../kit/lancet.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const stone = 0x746f69, trim = 0xafa595, slate = 0x51585b, dark = 0x322c29
const ashlar = [0x827d77, 0x676665, 0x86837f, 0x70695e, 0x6e6b68, 0x918b81]

// The courses vary in height and bond. Their joints are texture-scale relief,
// not a survey of individual stones.
function courses(face, l, r, z, base, limit) {
  let i = 0
  for (let y = base; y < limit; i++) {
    const h = [0.245, 0.305, 0.22, 0.32, 0.19][i % 5]
    let j = 0
    for (let x = l; x < r; j++) {
      const k = (i * 17 + j * 7 + i * j * 3) % 11
      const b = Math.min(r, x + 0.4 + k * 0.051)
      const t = Math.min(y + h, limit) - 0.025
      if (b - x > 0.07 && t > y) face([[x, y, z], [b - 0.022, y, z], [b - 0.022, t, z], [x, t, z]], ashlar[k % 6])
      x = b
    }
    y += h
  }
}

function pointed(face, x, sill, spring, top, r, z, glass) {
  const arc = (i, dr, dz) => {
    const t = i / 8
    return [x + (r + dr) * t, spring + (top - spring + dr) * Math.sqrt(1 - Math.abs(t)), z + dz]
  }
  face([[x-r,sill,z],[x+r,sill,z],[x+r,spring,z],[x-r,spring,z]], glass ? 0x625d59 : dark, glass ? 9.375 : 0)
  for (let i = -8; i < 8; i++) {
    face([[x,spring,z],arc(i,0,0),arc(i+1,0,0)], glass ? 0x625d59 : dark, glass ? 9.375 : 0)
    for (const [a,b,d,c] of [[0,0.08,0.09,dark],[0.08,0.3,0.16,trim],[0.3,0.36,0.18,0x897e6e]])
      face([arc(i,a,d),arc(i+1,a,d),arc(i+1,b,d),arc(i,b,d)], c)
    face([arc(i,0,0),arc(i+1,0,0),arc(i+1,0,0.09),arc(i,0,0.09)], dark)
  }
  for (const u of [x - r - 0.3, x + r])
    face([[u,sill,z+0.15],[u+0.3,sill,z+0.15],[u+0.3,spring,z+0.15],[u,spring,z+0.15]],trim)
}

function buttress({ box, face }, x, z, h, width) {
  const l = x - width / 2, r = x + width / 2
  let y = -0.04
  for (const [t, projection] of [[h * 0.44, 0.85], [h * 0.74, 0.53], [h, 0.27]]) {
    const p = z + projection
    box(l, y, z - 0.07, r, t, p, stone)
    courses(face, l, r, p + 0.011, y, t)
    box(l-0.04,t-0.08,z,r+0.04,t+0.02,p+0.052,trim)
    face([[l,t,p],[r,t,p],[r,t+0.23,z],[l,t+0.23,z]],trim)
    for (const u of [l,r]) face([[u,t,p],[u,t,z],[u,t+0.23,z]],stone)
    y = t
  }
}

function tower(f) {
  const { box, face } = f
  box(-4.48,-0.05,-4.2,0.38,14.68,0.67,stone)
  const right = (q,...args) => face(q.map(([x,y,z])=>[0.38+z,y,-x]),...args)
  for (const [wall,l,r,z] of [[face,-4.48,0.38,0.68],[right,-0.67,4.2,0.01]]) {
    const x = (l + r) / 2
    courses(wall,l,r,z,0,14.65)
    pointed(wall,x,9.93,12,12.75,0.74,z+0.03,false)
    for (let i = 0; i < 9; i++) {
      const y = 10.03 + i * 0.27, w = i === 8 ? 0.62 : 0.73
      wall([[x-w,y,z+0.17],[x+w,y,z+0.17],[x+w,y+0.115,z+0.06],[x-w,y+0.115,z+0.06]],0x879c99)
    }
  }
  for (const x of [-4.03,-0.07]) buttress(f,x,0.67,13.36,0.85)
  for (const y of [9.6,14.34]) box(-4.56,y,-4.27,0.46,y+0.15,0.76,trim)
  for (const x of [-4.5,0.14]) box(x,14.66,-4.22,x+0.25,15.38,0.68,stone)
  for (const z of [-4.22,0.43]) box(-4.49,14.67,z,0.36,15.42,z+0.25,stone)
  for (const x of [-4.28,0.14]) for (const z of [-4,0.46])
    box(x-0.32,14.57,z-0.32,x+0.32,15.58,z+0.32,trim)
}

// The shallow arch reads in depth from the north. Carry both orders of
// moulding down the jambs, well in front of the shadowed transom and doors.
function portal(f) {
  const { box, face } = f
  const x = 7.81, spring = 3.04, radius = 1.3, rise = 0.46
  const profile = [
    // offset from opening, projection, colour to next arris
    [0, 0.32, 0x605347], [0, 0.59, trim], [0.08, 0.65, 0xbfb29f],
    [0.14, 0.65, 0x64594f], [0.14, 0.86, trim], [0.22, 0.93, 0xc2b7a6],
    [0.28, 0.93, 0x716555], [0.28, 1.06, 0xb3a795], [0.4, 1.12],
  ]
  for (const side of [-1, 1]) {
    const arch = { x, spring, radius, rise, side, segments: 6 }
    lancetHalf(f, arch, section => {
      section.fan(0.32, dark)
      for (let i = 1; i < profile.length; i++) {
        const [d, z, color] = profile[i - 1]
        section.band(d, z, profile[i][0], profile[i][1], color)
      }
    })
    lancetHalf(f, { ...arch, radius: radius + 0.4, rise: rise + 0.4 }, section => {
      section.spandrel(4.26, 1.12, trim)
    })
    const jamb = ([d, z], y) => [x + side * (radius + d), y, z]
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i]
      face([jamb(a, 0.82), jamb(b, 0.82), jamb(b, spring), jamb(a, spring)], a[2])
    }
  }
  box(5.84,0.82,0,6.11,4.26,1.12,trim)
  box(9.51,0.82,0,9.75,4.26,1.12,trim)
  panel(f,6.51,0.82,9.11,spring,0.32,dark)
  for (const x of [6.51,7.83]) {
    box(x,0.82,0.33,x+1.28,3.01,0.37,0x503a31)
    for (let i = 1; i < 7; i++) box(x+i*0.18,0.84,0.37,x+i*0.18+0.028,2.99,0.39,dark)
  }
}

function entrance(f) {
  const { box, face } = f
  pointed(face,7.88,5.18,8.53,10.75,1.77,0.065,true)
  for (const x of [7.24,8.52]) box(x-0.07,5.16,0.07,x+0.07,10.25,0.21,trim)
  for (const y of [6.25,7.82,8.49]) box(6.06,y,0.07,9.7,y+0.07,0.15,dark)
  for (const x of [5.36,10.3]) buttress(f,x,0.06,9.81,0.67)
  for (const x of [12.96,14.48]) buttress(f,x,0,6.13,0.65)
  box(10.91,1.77,0,11.89,3.49,0.12,trim)
  box(11.04,1.93,0.12,11.76,3.34,0.15,dark)
  box(11.12,1.99,0.15,11.68,3.24,0.16,0x938c84,9.375)
  for (const x of [5.15,9.66]) {
    box(x,0,0,x+0.76,5.71,1.4,stone)
    courses(face,x,x+0.76,1.42,0,5.71)
    box(x-0.04,5.69,-0.02,x+0.8,5.85,1.48,trim)
  }
  portal(f)
  box(5.8,4.26,0,9.76,4.53,1.19,stone)
  face([[5.77,4.53,1.28],[9.78,4.53,1.28],[9.78,5.16,0],[5.77,5.16,0]],slate)
  box(5.74,4.45,1.16,9.85,4.58,1.32,trim)
  box(5.8,-0.06,0,9.78,0.83,1.8,trim)
  for (let i = 0; i < 5; i++) box(5.8,-0.06,1.8+i*0.3,9.78,0.69-0.14*i,2.1+i*0.3,0xada69a)
  for (const x of [5.93,9.65]) {
    for (const z of [1.82,3.12]) box(x-0.028,0,z-0.03,x+0.028,2.55-0.46*z,z+0.03,dark)
    face([[x,1.81,1.52],[x,0.97,3.33],[x,1.06,3.33],[x,1.9,1.52]],dark)
  }
}

// Leave the space behind the street grille open to the recessed doors.
function porch(f) {
  const { face, box } = f
  const timber = 0x483f38
  box(14.7,-0.04,-3.86,17.02,0.8,-0.54,stone)
  box(15.1,0.8,-0.95,16.83,0.94,-0.71,timber)
  // Four bars below the cusp and one above it; no sheet of glass assumed.
  for (const y of [1.29,1.69,2.09,2.49,3.24])
    box(15.2,y-0.026,-0.9,16.73,y+0.026,-0.84,timber)
  box(15.94,0.94,-0.95,15.99,3.04,-0.9,timber)
  box(15.92,2.97,-0.94,16.01,3.59,-0.74,timber)
  // On the open end of the porch the braces span west to east.
  const end = { face: (points, color) => face(points.map(([d,y,x]) => [x,y,-d]), color) }
  box(16.72,3.5,-3.8,16.94,3.69,-0.7,dark)
  for (const side of [-1, 1]) {
    const screen = { x: 15.965, side, radius: 0.72, spring: 2.63, rise: 0.39, segments: 5 }
    lancetHalf(f, screen, section => {
      section.band(0,-0.84,0,-0.74,dark)
      section.course(0,0.09,-0.74,timber)
      section.band(0.09,-0.74,0.09,-0.84,dark)
      section.course(0,0.09,-0.84,dark)
    })
    const knee = { x: 2.25, side, radius: 1.29, spring: 2.38, rise: 1.16, segments: 6 }
    lancetHalf(end, knee, section => {
      section.band(0,16.74,0,16.92,dark)
      section.course(0,0.19,16.92,timber)
      section.band(0.19,16.92,0.19,16.74,dark)
      section.course(0,0.19,16.74,dark)
    })
    const z = -2.25 + side * 1.41
    for (const x of [15.1,16.83]) box(x-0.12,0.8,z-0.12,x+0.12,3.68,z+0.12,dark)
    box(14.85,3.58,z-0.15,17.14,3.8,z+0.15,dark)
    const out = -2.25 + side * 1.87
    rakeBands(end, [-out,3.67], [2.25,5.17], [[-0.19,0,17.22,dark]])
    // Seven overlapping courses; preserve the ridge and eave lines.
    const row = (i, lip) => {
      const d = out + (-2.25 - out) * i / 7, h = 3.67 + 1.5 * i / 7 - lip
      return [[14.81,h,d], [17.25,h,d]]
    }
    for (let i = 0; i < 7; i++) {
      const [a,b] = row(i,0), [c,d] = row(i,0.045)
      face([a,b,d,c],slate)
      face([a,b,...row(i+1,i === 6 ? 0 : 0.045).reverse()], i % 2 ? 0x677176 : 0x717b82)
    }
  }
  box(14.91,0.8,-3.55,15.06,3.57,-0.96,dark)
  for (let j = 0; j < 4; j++) box(15.06,0.94,-3.46+j*0.61,15.09,3.4,-2.94+j*0.61,0x344047,9.375)
  for (let i = 0; i < 5; i++) box(17.02+i*0.29,-0.04,-3.7,17.31+i*0.29,0.67-0.13*i,-0.8,stone)
}

export function draw(batch, spec) {
  const [a,b] = spec.ring, f = rowFrame(batch,a,b,-0.68), { face, box, length } = f
  const k = TILE/4096, u = (b[0]-a[0])*k/length, v = (b[1]-a[1])*k/length
  const plan = spec.ring.map(([i,j])=>[(u*(i-a[0])+v*(j-a[1]))*k,(u*(j-a[1])-v*(i-a[0]))*k])
  const ids = earcut(plan.flat())
  const p = (i,y) => [plan[i][0],y,plan[i][1]]
  for (let i = 0; i < plan.length; i++) {
    const j = (i+1)%plan.length
    face([p(i,-0.39),p(j,-0.39),p(j,4.15),p(i,4.15)],stone)
  }
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i,i+3).map(j=>p(j,4.15)),slate,5)
  box(-5.02,4.14,-22.43,2.57,5.67,-4,stone)
  box(-10.51,4.14,-3.1,-4.38,5.18,0.6,stone)
  for (const z of [0.62,-3.13]) face([[-10.56,5.18,z],[-4.38,5.18,z],[-4.38,6.66,-1.12],[-10.56,6.66,-1.12]],slate)
  for (const [x,z] of [[-10.51,0],[-4.38,0]]) face([[x,5.18,z+0.62],[x,5.18,z-3.13],[x,6.66,-1.12]],stone)
  // Ridge drifts south by about half a metre toward the rear.
  for (const [x,end,y] of [[2.06,1.52,5.67],[14.96,14.66,4.84]]) {
    face([[x,y,0],[8.14,12.34,0],[7.57,12.34,-24.85],[end,y,-24.85]],slate,5)
    face([[x,4.14,0],[x,y,0],[end,y,-24.85],[end,4.14,-24.85]],stone)
    face([[x,y,0],[8.14,12.34,0],[8.14,12.34,0.21],[x,y,0.21]],stone)
    face([[x,y,0.21],[8.14,12.34,0.21],[8.14,12.72,0.21],[x,y+0.38,0.21]],trim)
    face([[x,y+0.38,0.21],[8.14,12.72,0.21],[8.14,12.72,-0.14],[x,y+0.38,-0.14]],trim)
  }
  for (const [l,m,r,z] of [[2.06,8.14,14.96,0],[1.52,7.57,14.66,-24.85]]) {
    face([[l,4.14,z],[r,4.14,z],[r,4.84,z],[l,5.67,z]],stone)
    face([[l,5.67,z],[m,12.34,z],[r,4.84,z]],stone)
  }
  courses(face,2.06,14.94,0.026,0,4.84)
  for (let i = 0; i < 25; i++) courses(face,2.06+i*0.24,14.67-i*0.267,0.026,4.84+i*0.275,5.1+i*0.275)
  tower(f)
  entrance(f)
  porch(f)
}
