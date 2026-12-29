import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, b, r, h, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

function local({ length }, ring) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / length, v = (b[1] - a[1]) * unit / length
  return ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [dx * u + dz * v, dz * u - dx * v]
  })
}

const brick = 0xb78b71, buff = 0xe5cdad, stone = 0xe9dbbf, reveal = 0x886449
const terra = 0x9c543d, clay = 0xca8056, iron = 0x312c34, rim = 0x55464a
const dark = 0x24232b, glass = 0x455462, roofColor = 0x776f69
const bays = [2.42, 6.52, 10.62, 14.72, 18.82, 22.41]
const sills = [5.25, 8.93, 12.94]

function light(f, x, y, w, h, divided = false) {
  const l = x - w / 2, r = x + w / 2, t = y + h
  panel(f, l - 0.09, y, r + 0.09, t + 0.11, 0.018, reveal)
  panel(f, l - 0.04, y, r + 0.04, t + 0.06, 0.033, iron)
  panel(f, l, y, r, t, 0.052, glass, 9.375)
  panel(f, l, y + h * 0.53, r, y + h * 0.53 + 0.069, 0.074, dark)
  if (divided) for (const offset of [-0.42, 0.42]) {
    panel(f, x + offset - 0.05, y, x + offset + 0.05, t, 0.082, dark)
  }
  f.box(l - 0.14, y - 0.086, -0.04, r + 0.14, y, 0.183, stone)
  f.box(l - 0.12, t + 0.064, -0.04, r + 0.12, t + 0.31, 0.126, stone)
}

function arch(f, x, b, spring, r, rise, major = false) {
  const { face } = f, n = major ? 14 : 8
  const arc = (j, w, z) => {
    const a = j * Math.PI / n
    return [x + (r + w) * Math.cos(a), spring + (rise + w) * Math.sin(a), z]
  }
  panel(f, x - r, b, x + r, spring, 0.042, glass, 9.375)
  for (let j = 0; j < n; j++) {
    const a = j + 1
    face([arc(j, 0, 0.042), arc(a, 0, 0.042), [x, spring, 0.042]], glass, 9.375)
    for (const [u, z, v, d, col] of [[0, 0.042, 0.074, 0.19, iron],
      [0.074, 0.19, 0.19, 0.31, stone], [0.19, 0.31, 0.25, 0.016, reveal]]) {
      face([arc(j, u, z), arc(a, u, z), arc(a, v, d), arc(j, v, d)], col)
    }
    if (major) {
      face([arc(j, -0.18, 0.081), arc(a, -0.18, 0.081), arc(a, -0.25, 0.081), arc(j, -0.25, 0.081)], stone)
      face([arc(j, 0.49, 0.14), arc(a, 0.49, 0.14), arc(a, 0.58, 0.14), arc(j, 0.58, 0.14)], terra)
    }
  }
  if (major) {
    panel(f, x - 0.044, b, x + 0.044, spring + rise, 0.106, stone)
    for (const t of [-1, 1]) {
      face([[x + t * r * 0.55, spring + rise * 0.53, 0.116], [x + t * r * 0.72, spring + rise * 0.7, 0.116],
        [x + t * r * 0.76, spring + rise * 0.65, 0.116], [x + t * r * 0.59, spring + rise * 0.49, 0.116]], iron)
    }
  } else panel(f, x - r, b + 0.79, x + r, b + 0.86, 0.082, dark)
  for (const e of [x - r, x + r]) {
    const t = Math.sign(e - x)
    face([[e, b, 0.042], [e, spring, 0.042], [e + 0.074 * t, spring, 0.19], [e + 0.074 * t, b, 0.19]], reveal)
  }
}

// Canted cheeks and a square centre light share the two pressed metal spandrels.
function oriel(f, x) {
  const outline = [[-1.46, 0.01], [-0.56, 0.68], [0.56, 0.68], [1.46, 0.01]]
  for (let j = 0; j < 3; j++) {
    const [a, z] = outline[j], [b, d] = outline[j+1]
    const p = (u, y, t) => [x + a + (b - a) * u, y, z + (d - z) * u + t]
    function strip(l, r, y, h, t, c, k = 0) {
      f.face([p(l,y,t), p(r,y,t), p(r,h,t), p(l,h,t)], c, k, j === 1 ? 1 : 0.82)
    }
    strip(0, 1, 5.08, 16.47, 0.012, iron)
    for (const y of sills) {
      strip(0.107, 0.893, y, y + 2.38, 0.035, glass, 9.375)
      strip(0.08, 0.92, y + 1.18, y + 1.25, 0.055, rim)
      for (const h of [y - 0.1, y + 2.38, y + 2.54]) strip(0, 1, h, h + 0.084, 0.086, rim)
    }
    for (const y of [8.24, 12.11]) {
      strip(0.09, 0.91, y - 0.28, y + 0.29, 0.04, dark)
      for (const u of [0.3, 0.7]) {
        f.face([p(u - 0.176,y,0.065),p(u,y - 0.22,0.065),p(u + 0.176,y,0.065),p(u,y + 0.22,0.065)],rim)
      }
    }
    for (const y of [15.83, 16.05, 16.31]) strip(0, 1, y, y + 0.093, 0.12, rim)
    f.face([p(0,16.47,0.014),p(1,16.47,0.014),p(1,16.47,-d),p(0,16.47,-z)],iron)
  }
  for (const [u,z] of outline) f.box(x + u - 0.069, 5.04, z - 0.11, x + u + 0.069, 16.5, z + 0.135, iron)
}

function upper(f, side) {
  const { box, length: w } = f, centers = side ? [2.42, 6.35] : bays
  panel(f, 0, 4.8, w, 27.05, 0, buff)
  for (const y of sills) {
    if (side) for (const x of centers) light(f, x, y, 2.64, 2.36, true)
    else for (const x of [1.4, 3.25, 17.8, 19.68, 22.42]) light(f, x, y, 1.18, 2.36)
  }
  for (const x of centers) {
    const squeeze = x > 21 ? 0.78 : 1
    if (side || (x > 5 && x < 16)) {
      arch(f, x, 16.36, 17.38, 1.35, 1.3, true)
      if (!side) oriel(f, x)
    } else for (const s of [-1,1]) arch(f, x + s * 0.91 * squeeze, 16.36, 18.03, 0.56 * squeeze, 0.59)
    for (const s of [-1,1]) {
      light(f, x + s * 0.91 * squeeze, 20.34, 1.08 * squeeze, 1.94)
    }
    const offsets = !side && x > 5 && x < 16 ? [-1.18, 0, 1.18] : [-0.68, 0.68]
    for (const dx of offsets) arch(f, x + dx, 24.06, 25.43, 0.417, 0.455)
  }
  const piers = side ? [0.27,4.36,w - 0.29] : [0.32,4.45,8.55,12.65,16.75,20.85,w - 0.28]
  for (const x of piers) {
    if (x < 17.5) {
      box(x - 0.23, 5.06, -0.051, x + 0.23, 16.19, 0.14, brick)
      for (let j = 0; j < 10; j++) {
        const y = 5.26 + j * 1.09
        panel(f,x - 0.226,y,x + 0.226,y + 0.37,0.163,buff)
      }
    }
    box(x - 0.114, 19.94, -0.02, x + 0.114, 23.76, 0.198, stone)
    for (const y of [16.24,20.05,23.84]) {
      box(x - 0.181, y - 0.35, -0.03, x + 0.181, y, 0.28, clay)
      box(x - 0.32, y - 0.085, -0.055, x + 0.32, y + 0.124, 0.4, terra)
    }
  }
  for (const h of [16.36,20.16,23.96]) {
    const spans = h === 16.36 && !side ? [[0,4.68],[16.5,w]] : [[0,w]]
    for (const [l,r] of spans) {
      box(l,h - 0.22,-0.046,r,h - 0.094,0.191,terra)
      box(l,h - 0.094,-0.046,r,h,0.316,clay)
    }
  }
  box(0,26.83,-0.08,w,27.05,0.32,iron)
  box(0,27.05,-0.078,w,27.89,0.158,dark)
  const count = side ? 11 : 29
  for (let j = 0; j < count; j++) {
    const x = w * (j + 0.5) / count
    box(x - 0.118,27.18,0.011,x + 0.118,27.84,0.586,iron)
    box(x - 0.158,27.56,0.128,x + 0.158,27.84,0.993,rim)
  }
  box(0,27.84,-0.084,w,28.066,1.096,iron)
  box(0,28.066,-0.128,w,28.155,1.201,rim)
}

// The two sloping edges of the L are not parallel. Interpolate each end
// of the apron along its own side wall and carry the deck into the dogleg.
function roof(frame, { ring, fit: { deck, crest, upper } }) {
  const { box, face } = frame
  const plan = local(frame, ring)
  const top = plan.map(([x, z]) => [x, deck, z])
  const line = (d, y) => [5, 2].map((end, i) => {
    const [x] = plan[i], [r, z] = plan[end]
    return [x - (r - x) * d / z, y, -d]
  })
  const [l, r] = line(2.264, deck), [a, b] = line(1.036, crest)
  const [c, e] = line(0, crest)
  face([l, r, top[4], top[5]], roofColor, 5)
  face([r, top[2], top[3], top[4]], roofColor, 5)
  face([l, a, b, r], roofColor, 5)
  face([a, c, e, b], roofColor, 5)
  face([a, c, top[0], l], brick)
  face([b, e, top[1], r], brick)
  for (let i = 1; i < 5; i++) {
    const p = top[i], q = top[i + 1]
    face([p, q, [q[0], -1.2, q[2]], [p[0], -1.2, p[2]]], brick, 0, 0.76)
  }
  box(14.6, deck - 0.1, -7.96, 18.65, upper - 0.12, -0.49, brick)
  box(14.56, upper - 0.12, -8, 18.69, upper, -0.45, roofColor, 5)
}

function base(f, side) {
  const { box, face, length: w } = f, end = side ? w : 20.85
  panel(f, 0, -1.22, w, 5.1, -0.26, dark)
  box(0,4.03,-0.29,end,4.77,0.11,0xb6ada0)
  box(0,4.77,-0.28,end,5.08,0.48,0x665d58)
  const posts = side ? [0.58, 4.31, w - 0.38] : [0.37,4.45,8.55,12.65,16.75,end - 0.32]
  for (const x of posts) {
    box(x - 0.34,-1.21,-0.275,x + 0.34,3.77,0.124,stone)
    box(x - 0.415,3.54,-0.26,x + 0.415,3.9,0.231,buff)
    box(x - 0.504,3.9,-0.272,x + 0.504,4.04,0.287,stone)
  }
  for (let j = 1; j < posts.length; j++) {
    const a = posts[j-1] + 0.34, b = posts[j] - 0.34
    panel(f, a, 0.42, b, 3.36, -0.181, 0x292b32, 9.375)
    for (let k = 1; k < 3; k++) {
      const x = a + k * (b - a) / 3
      box(x - 0.044, 0.1, -0.19, x + 0.044, 3.42, -0.086, dark)
    }
    if (!side && (j === 2 || j === 4)) {
      panel(f, a, 1.37, b, 3.5, 0.016, rim)
      for (let k = 0; k < 10; k++) panel(f, a, 1.37 + k * 0.21, b, 1.416 + k * 0.21, 0.048, iron)
    }
    const t = j === 5 ? 1.36 : 0.61
    face([[a,3.97,0.06],[b,3.97,0.06],[b,3.68,t],[a,3.68,t]],0x92243d)
    panel(f, a, 3.44, b, 3.68, t, 0x822039)
  }
  if (side) return
  const c = 22.49
  box(end,-1.19,-0.28,w,4.91,0.028,0x98877c)
  arch(f,c,0,3.01,1.097,1.06,true)
  box(end,4.84,-0.137,w,5.1,0.42,0x625a58)
  for (const x of [21.06,23.93]) {
    box(x - 0.173,-0.86,-0.045,x + 0.173,3.76,0.341,0xb6aca2)
    box(x - 0.239,3.66,-0.04,x + 0.239,3.84,0.46,stone)
  }
}

function escape({ face, box }) {
  for (const y of sills.concat([16.54,20.43,24.13])) {
    box(0.97,y - 0.35,0.03,5.97,y - 0.21,1.48,dark)
    for (const b of [y + 0.33,y + 0.81]) box(0.97,b,1.422,5.97,b + 0.058,1.49,dark)
    for (let j = 0; j < 23; j++) {
      const x = 0.97 + j * 0.224
      face([[x,y - 0.22,1.455],[x + 0.04,y - 0.22,1.455],[x + 0.04,y + 0.83,1.455],[x,y + 0.83,1.455]], iron)
    }
    for (const x of [0.989,5.92]) {
      box(x - 0.03,y + 0.81,0.06,x + 0.03,y + 0.865,1.443,dark)
      face([[x,y - 1.29,0],[x,y - 1.17,0],[x,y - 0.21,1.412],[x,y - 0.31,1.412]],iron)
    }
    if (y > 23) continue
    for (const z of [1.58,2.18]) {
      for (const t of [-0.32,0.69]) {
        face([[1.53,y + t + 3.8,z],[1.53,y + t + 3.9,z],[5.79,y + t + 0.08,z],[5.79,y + t,z]],dark)
      }
    }
    for (let j = 0; j < 18; j++) {
      const x = 1.53 + j * 4.26 / 18, h = y + 3.53 - j * 3.8 / 18
      face([[x,h,1.56],[x + 0.24,h,1.56],[x + 0.24,h,2.19],[x,h,2.19]],dark)
      face([[x,h,2.18],[x + 0.044,h,2.18],[x + 0.044,h + 1,2.18],[x,h + 1,2.18]],iron)
    }
  }
}

export function draw(batch, spec) {
  const { ring } = spec
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  const side = rowFrame(batch, ring[5], ring[0], -0.68)
  roof(front, spec)
  for (const f of [front, side]) {
    base(f, f === side)
    upper(f, f === side)
  }
  side.box(0,26.22,-0.41,side.length - 1.07,28.155,-0.02,roofColor,5)
  escape(side)
}
