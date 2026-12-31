import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

// 219 East 49th. Metres east along the street; positive z toward the curb.
const cobalt = 0x37425a, mortar = 0x505c71, nickel = 0xc6c4b9
const ivory = 0xeee6d8, iron = 0x25222a, terra = 0x995045
const left = 0.525, right = 5.105

function shell(f, { ring, fit }) {
  const { face, box, length: w } = f
  const [a, b, c, d] = ring
  const u = TILE / 4096, dx = (b[0] - a[0]) * u / w, dz = (b[1] - a[1]) * u / w
  function end(p) {
    const x = (p[0] - a[0]) * u, z = (p[1] - a[1]) * u
    return [dx*x + dz*z, dz*x - dx*z]
  }
  const [xl, depth] = end(d), [xr] = end(c)
  const edge = (x, to, y, s) => [x + (to - x) * s / depth, y, -s]
  const a1 = (s, y) => edge(0, xl, y, s), b1 = (s, y) => edge(w, xr, y, s)
  const [h, k] = fit.plane, step = fit.step, lip = h + k * step
  for (const [s, e, y, top] of [[0, step, h, lip], [step, depth, fit.rear, fit.rear]]) {
    for (const at of [a1, b1]) {
      face([at(s,-1.4), at(e,-1.4), at(e,top), at(s,y)], 0xa17e71, 0, 0.82)
    }
    face([a1(s,y), b1(s,y), b1(e,top), a1(e,top)], 0x918980, 5)
  }
  for (const [s, y] of [[step, lip], [depth, -1.4]]) {
    face([a1(s,y), b1(s,y), b1(s,fit.rear), a1(s,fit.rear)], 0x937466)
  }
  for (const [l, r, y] of [[0.25,1.54,fit.west], [4.54,5.49,fit.east]]) {
    box(l, h - 0.06, -2.56, r, y - 0.07, -1.1, 0x928b80)
    box(l - 0.02, y - 0.07, -2.58, r + 0.02, y, -1.08, 0x756f68, 5)
  }
  box(0, h - 0.01, -0.26, w, fit.parapet - 0.05, -0.01, cobalt)
  box(0, fit.parapet - 0.05, -0.29, w, fit.parapet, 0.036, 0x4e515d)
}

// Continuous stack bond: align the thin joints even on the narrow piers.
function bond(f, l, b, r, t) {
  panel(f, l, b, r, t, 0, cobalt)
  const pitch = f.length / 31
  for (let i = 1; i < 31; i++) {
    const x = pitch * i
    if (x > l && x < r) panel(f, x - 0.006, b, x + 0.006, t, 0.009, mortar)
  }
  for (let i = Math.ceil(b / 0.066); i * 0.066 < t; i++) {
    const y = i * 0.066
    panel(f, l, y, r, y + 0.009, 0.006, 0x444e62)
  }
}

// Reveal returns meet the inner panel instead of painting glass over brick.
function recess(f, l, b, r, h, z, color, outer = 0) {
  rectReveal(f, l, b, r, h, { from: outer, to: z, color, light: [0.89,0.7,0.61,0.78] })
}

function blocks(f, l, b, r, h, z, cols, rows, tint, joints) {
  panel(f, l, b, r, h, z, tint)
  for (let i = 1; i < cols; i++) {
    const x = l + (r - l) * i / cols
    panel(f, x - 0.009, b, x + 0.009, h, z + 0.007, joints)
  }
  for (let j = 1; j < rows; j++) {
    const y = b + (h - b) * j / rows
    panel(f, l, y - 0.009, r, y + 0.009, z + 0.009, joints)
  }
}

function ribbon(f, b, transom, h, high) {
  const { box } = f
  recess(f, left, b, right, h, -0.07, mortar)
  const l = high ? 1.49 : 1.44, r = 4.16
  const tint = high ? 0xbcb4a0 : 0x968e80, joints = high ? 0xd8c7b5 : 0xbab09e
  for (const [a, c] of [[left,l], [r,right]]) blocks(f, a, b, c, h, -0.07, 7, 11, tint, joints)
  blocks(f, l, transom, r, h, -0.07, 20, 3, tint, joints)
  recess(f, l, b, r, transom, -0.17, terra, -0.07)
  for (let i = 0; i < 5; i++) {
    const x = l + i * (r - l) / 5, end = x + (r - l) / 5
    // Broad folds read through the glass at opposite ends of the two bands.
    if (i === (high ? 0 : 4)) {
      const width = (end - x) / 5
      for (let j = 0; j < 5; j++) {
        const a = x + j * width
        panel(f, a, b, a + width, transom, -0.17, high ? 0xeee1c6 : 0x938c83, 9.375, j % 2 ? 0.8 : 1)
      }
    } else panel(f, x, b, end, transom, -0.17, high ? 0xd1c6b4 : 0x4d4c51, 9.375)
    box(x, b, -0.17, x + 0.036, transom, -0.05, terra)
    box(end - 0.014, b, -0.17, end, transom, -0.05, 0xc77f66)
  }
  for (const y of [b, transom - 0.045]) box(l, y, -0.17, r, y + 0.045, -0.05, terra)
  sashFrame(f, l, b, r, h, {
    stiles: [0.047, -0.07, -0.022, nickel],
    rails: [0.048, -0.07, -0.022, nickel], at: [transom], inset: 0.047,
  })
  box(left, b - 0.04, -0.09, right, b, 0.047, nickel)
  if (high) {
    trimBands(f, left, right, [
      [h - 0.066, h - 0.012, 0, -0.07, 0.17, 0x242d36],
      [h - 0.012, h + 0.056, 0.043, -0.08, 0.33, 0x404955],
      [h + 0.056, h + 0.094, 0.043, -0.08, 0.348, 0x90999a],
    ])
    box(left, b - 0.497, -0.016, right, b - 0.446, 0.104, 0x475058)
  }
}

// A broad red-brown frame below two courses of larger blocks is visible
// through the branches at the lower balcony. The upper rail hides that zone.
function balconyBack(f, b, h, glazed) {
  const z = -1.27, block = (l, y, r, t, cols, rows) =>
    blocks(f, l, y, r, t, z, cols, rows, 0x504b4a, 0x373337)
  if (!glazed) return block(left, b, right, h, 15, 6)

  const l = 1.44, r = 4.19, head = h - (h - b) / 3
  block(left, b, l, h, 3, 6)
  block(r, b, right, h, 3, 6)
  block(l, head, r, h, 9, 2)
  const frame = 0x936354, front = z + 0.095
  panel(f, l, b, r, head, z, 0x171b26, 9.375)
  sashFrame(f, l, b, r, head, {
    stiles: [0.073, z, front, frame],
    rails: [0.068, z, front, frame], at: [b, head - 0.068], inset: 0.073,
  })
  for (let i = 1; i < 4; i++) {
    const x = l + i * (r - l) / 4
    f.box(x - 0.036, b + 0.068, z, x + 0.036, head - 0.068, front, frame)
  }
}

function loggia(f, b, h, glazed) {
  const { box } = f
  // The charcoal return is quite distinct from the pale inner soffit.
  recess(f, left, b, right, h, -0.24, 0x324050)
  recess(f, left, b, right, h, -1.27, ivory, -0.24)
  balconyBack(f, b, h, glazed)
  box(2.69, h - 0.115, -0.94, 2.96, h, -0.55, iron)
  box(2.73, h - 0.126, -0.89, 2.92, h - 0.114, -0.6, nickel)
  box(left, h, -0.02, right, h + 0.05, 0.117, 0x5c6f78)
  box(left, b - 0.037, -0.121, right, b, 0.046, 0x9e9183)
  for (const x of [1.97, 3.66]) {
    box(x - 0.098, b - 0.112, -0.04, x + 0.098, b, 0.059, nickel)
    box(x - 0.022, b, -0.061, x + 0.022, b + 0.3, -0.009, nickel)
  }
  box(left, b + 0.265, -0.074, right, b + 0.322, 0.003, 0xe0ded3)
}

function planter(f) {
  const { box, face } = f
  const path = [[0.02, 0.6]]
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * i / 24
    path.push([3.42 + 0.68 * Math.sin(a), -0.08 + 0.68 * Math.cos(a)])
  }
  path.push([4.1, -0.15])
  for (let i = 1; i < path.length; i++) {
    const p = (j, y, inset = 0) => [path[j][0], y, path[j][1] - inset]
    for (const [b, h, z, color] of [[-0.35,0.17,0.044,terra], [0.17,1.019,0,ivory], [1.019,1.065,0,nickel]]) {
      face([p(i-1,b,z), p(i,b,z), p(i,h,z), p(i-1,h,z)], color, 0, 1 - i * 0.016)
    }
    face([p(i-1,1.065), p(i,1.065), [2,1.065,-0.19]], 0x565236)
  }
  face([[0.02,-0.4,-0.19], [0.02,1.065,-0.19], [0.02,1.065,0.6], [0.02,-0.4,0.6]], ivory)
  for (const x of [0.02,4.1]) {
    face([[2,1.065,-0.19], [x,1.065,-0.19], [x,1.065,x > 1 ? -0.15 : 0.6]], 0x565236)
  }
  box(0.06, 1.03, -0.15, 3.98, 1.147, 0.24, 0x35452d)
  for (let i = 0; i < 30; i++) {
    const x = 0.08 + i * 0.125
    box(x, 1.05, -0.08, x + 0.134, 1.16 + (i * 5 % 9) / 75, 0.28, i % 2 ? 0x57652d : 0x454f29)
  }
  box(0.135, 1.06, 0.095, 0.233, 2.63, 0.201, ivory)
}

function entry(f) {
  const { box, face, length: w } = f
  box(0, 2.6, -0.213, w, 2.655, 0.21, ivory)
  for (const [l, r] of [[0, 0.91], [4.08,4.4], [5.04,w]]) {
    box(l, -1.4, -0.45, r, 0.16, -0.17, iron)
    box(l, 0.16, -0.45, r, 2.6, -0.17, ivory)
  }
  blocks(f, 0.91, 0.12, 4.08, 2.6, -0.235, 27, 21, 0x464443, 0x6e675e)
  box(4.4, 2.085, -0.45, 5.04, 2.6, -0.17, ivory)
  box(4.4, 0, -0.49, 5.04, 2.085, -0.39, 0x99152a)
  box(4.4, -1.4, -0.49, 5.04, 0, -0.17, iron)
  for (const y of [0.19,0.82,1.45]) {
    box(4.55, y, -0.39, 5, y + 0.474, -0.37, 0x43171e)
    panel(f, 4.57, y + 0.026, 4.98, y + 0.455, -0.357, 0x32303a, 9.375)
  }
  box(4.436, 0.87, -0.39, 4.471, 1.264, -0.32, 0xba996a)
  lettering(f, '219', 5.3, 2.375, -0.152, 0.233, 0.1, iron, 1, 0)
  for (const [x,y,z,r,color] of [[5.31,2.09,-0.107,0.135,iron], [5.31,2.09,-0.099,0.111,0xffdfab], [1.68,0.413,0.613,0.043,iron]]) {
    const arc = (i, depth) => [x + r * Math.sin(i*Math.PI/10), y + r * Math.cos(i*Math.PI/10), depth]
    for (let i = 0; i < 20; i++) {
      face([[x,y,z], arc(i,z), arc(i+1,z)], color, color === iron ? 0 : 9)
      face([arc(i,z), arc(i+1,z), arc(i+1,z-0.07), arc(i,z-0.07)], iron)
    }
  }
  planter(f)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  entry(f)
  for (const [l, r] of [[0,left], [right,f.length]]) bond(f, l, 2.655, r, spec.fit.parapet - 0.05)
  for (const [b, t] of [[2.655,4.02], [5.9,7.36], [8.9,10.27], [12.18,13.49], [14.99,spec.fit.parapet - 0.05]]) {
    bond(f, left, b, right, t)
  }
  loggia(f, 4.02, 5.9, true)
  ribbon(f, 7.36, 8.43, 8.9, false)
  loggia(f, 10.27, 12.18, false)
  ribbon(f, 13.49, 14.57, 14.99, true)
}
