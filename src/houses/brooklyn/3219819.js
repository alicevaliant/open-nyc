import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

// East 48th Street; x increases northward. Heights relative to the sidewalk.
const iron = 0x262523, glass = 0x484d47
const grade = -0.68
const siding = 0xf6f4ec, shade = 0xcbcbc6, trim = 0xfffdf8, stone = 0x8f8980
const slate = 0x56514e, ridge = 0x4f4d4b, brick = 0x894e43

// Each section runs from the near to the far eave. Keep both changes
// in pitch of the large roof, not a straight line from ridge to edge.
function pitched({ face }, section, front) {
  for (let i = 1; i < section.length; i++) {
    const [a, b] = section[i-1], [c, d] = section[i]
    face([a, b, d, c], slate, 0, i < 3 ? 0.91 : 0.82)
    for (const [p, q] of [[a, c], [d, b]]) {
      const at = ([x, , z], y) => [x, y, z]
      const foot = i === 1 ? section[0][0][1]-0.32 : -1
      face([p, q, at(q, foot), at(p, foot)], siding)
      if (i === 1) {
        const end = p === a ? c : d
        const x = (p === a ? a : b)[0]
        face([[x, foot, front], at(end, foot), at(end, -1), [x, -1, front]], shade)
      }
      const shift = p === a ? -0.14 : 0.14
      const edge = ([x, y, z], offset) => [x+shift, y+offset, z]
      face([p, edge(p, 0), edge(q, 0), q], slate, 5)
      face([edge(p, 0), edge(p, -0.16), edge(q, -0.16), edge(q, 0)], trim)
    }
  }
  const [a, b] = section.at(-1)
  face([a, b, [b[0], -1, b[2]], [a[0], -1, a[2]]], siding)
}

function roofs(f) {
  const { box, face, length: w } = f
  pitched(f, [
    [[0, 4.86, 0], [w, 4.86, 0]],
    [[0, 6.02, -2.47], [9.62, 6.02, -2.47]],
    [[0, 9.49, -7.14], [9.75, 9.45, -7.08]],
    [[0, 5.98, -11.89], [9.88, 5.86, -11.89]],
    [[-0.02, 4.91, -14.10], [9.93, 5.04, -13.6]],
  ], -1.6)
  pitched(f, [
    [[-5.69, 3.91, -2.36], [0, 3.91, -2.30]],
    [[-5.64, 4.56, -4.09], [0, 4.56, -4.09]],
    [[-5.54, 6.88, -7.39], [0, 6.88, -7.39]],
    [[-5.43, 5.83, -10.28], [0, 5.83, -10.28]],
    [[-5.4, 3.65, -11.19], [0, 3.87, -10.91]],
  ], -2.56)
  const a = [-10.60, 3.24, -3.28], b = [-5.60, 3.71, -3.26]
  const c = [-5.40, 3.58, -11.19], d = [-10.28, 3.12, -11.44]
  face([a, b, c, d], slate, 5)
  for (const [p, q] of [[a, d], [d, c], [c, b]]) {
    face([p, q, [q[0], -1, q[2]], [p[0], -1, p[2]]], shade)
  }
  box(-0.15, 9.39, -7.23, 9.9, 9.52, -7.01, ridge)
  box(-5.68, 6.81, -7.48, 0, 6.93, -7.3, ridge)
}

function chimneys(f) {
  const { box } = f
  for (const [x, d, bottom, top] of [[0.79, 6.98, 8.83, 10.97], [9.38, 7.06, 8.8, 11.02], [-4.91, 7.57, 6.38, 8.77]]) {
    box(x-0.34, bottom, -d-0.42, x+0.34, top, -d+0.42, brick)
    for (let h = bottom+0.12; h < top; h += 0.11) {
      panel(f, x-0.34, h, x+0.34, h+0.014, -d+0.425, 0xbb8874)
    }
    box(x-0.37, top-0.15, -d-0.454, x+0.37, top-0.086, -d+0.454, brick)
    box(x-0.36, top, -d-0.44, x+0.36, top+0.05, -d+0.44, ridge)
  }
}

function clapboard(f, l, r, h, z, step) {
  const { box } = f
  panel(f, l, -1, r, 0.61, z, stone)
  panel(f, l, 0.61, r, h, z, siding)
  for (let y = h-0.24; y > 0.61; y -= step) panel(f, l, y, r, y+0.018, z+0.012, shade)
  for (const x of [l, r-0.15]) box(x, 0.59, z, x+0.15, h-0.16, z+0.045, trim)
}

function eave({ box }, l, r, h, back, z) {
  box(l, h-0.30, back, r, h-0.15, z, shade)
  box(l-0.06, h-0.26, z-0.14, r+0.06, h-0.055, z+0.055, trim)
  box(l-0.10, h-0.075, z-0.14, r+0.10, h, z+0.13, ridge)
}

// Keep the fitted pane planes. The casing stands proud, with a return
// from the face of the white trim to the darker frame at the glass.
function casing(f, l, y, r, t, wall, pane, front, width) {
  const a = l-width, b = r+width, low = y-width, high = t+width
  rectReveal(f, a, low, b, high, { from: wall, to: front, color: shade })
  sashFrame(f, a, low, b, high, {
    stiles: [width, front, trim], rails: [width, front, trim], at: [low, t], inset: width,
  })
  rectReveal(f, l, y, r, t, { from: front, to: pane, color: shade, light: [1, 0.8, 0.55, 0.7] })
}

function sash(f, x, y, w, h, z, columns, rows, shutters = false) {
  const { box } = f, l = x-w/2, r = x+w/2, t = y+h
  casing(f, l, y, r, t, z, z+0.064, z+0.137, 0.068)
  panel(f, l, y, r, t, z+0.064, glass, 9.25)
  sashFrame(f, l, y, r, t, {
    stiles: [0.04, z+0.102, iron], rails: [0.04, z+0.102, iron], at: [y, t-0.04], inset: 0.04,
  })
  // The low lights under the eave divide vertically; the tall sashes
  // have a broad horizontal meeting rail. Keep the obscured shed estimate.
  for (let i = 1; i < columns; i++) {
    const a = l+i*w/columns
    if (rows === 3 && i === 2) box(a-0.029, y, z+0.064, a+0.029, t, z+0.112, iron)
    else panel(f, a-0.012, y, a+0.012, t, z+0.082, iron)
  }
  for (let i = 1; i < rows; i++) {
    const a = y+h*i/rows
    if (i*2 === rows) box(l, a-0.039, z+0.064, r, a+0.039, z+0.112, iron)
    else panel(f, l, a-0.012, r, a+0.012, z+0.091, iron)
  }
  box(l-0.105, y-0.081, z, r+0.105, y-0.019, z+0.206, trim)
  if (!shutters) return
  // Folded back over the siding, in front of the bent wing downpipe.
  for (const side of [-1, 1]) {
    const a = side < 0 ? l-w/2-0.068 : r+0.068, b = a+w/2
    box(a, y-0.035, z+0.138, b, t+0.055, z+0.185, iron)
    for (const base of [y+0.03, y+h/2+0.035]) {
      panel(f, a+0.047, base, b-0.047, base+h/2-0.065, z+0.194, 0x383735)
    }
    const hinge = side < 0 ? b : a
    for (const base of [y+0.06, t-0.08]) {
      box(hinge-0.03, base, z+0.09, hinge+0.03, base+0.048, z+0.156, iron)
    }
    const pin = side < 0 ? a+0.056 : b-0.056
    box(pin-0.014, y-0.15, z+0.154, pin+0.014, y, z+0.187, iron)
  }
}

function entries(f) {
  const { box } = f
  // 1640 is on a dark transom above the door, partly hidden by planting.
  casing(f, 1.48, 0.79, 2.40, 3.30, -1.60, -1.502, -1.414, 0.11)
  panel(f, 1.48, 2.94, 2.40, 3.30, -1.502, trim)
  panel(f, 1.48, 0.79, 2.40, 2.94, -1.502, shade)
  for (const l of [1.54, 1.98]) {
    for (const y of [0.89, 1.62, 2.34]) box(l, y, -1.508, l+0.35, y+0.54, -1.479, siding)
  }
  panel(f, 1.54, 2.99, 2.34, 3.24, -1.491, iron)
  box(2.30, 1.66, -1.50, 2.37, 1.74, -1.407, iron)
  box(2.81, 2.85, -1.59, 2.92, 3.17, -1.47, iron)
  box(2.78, 2.99, -1.47, 2.95, 3.17, -1.34, 0xd1b575)
  box(2.75, 3.17, -1.52, 2.98, 3.235, -1.31, iron)
  box(1.15, -0.44, -1.62, 3.58, 0.79, -0.45, stone)
  for (let i = 1; i <= 4; i++) {
    const z = -0.45+0.29*i
    box(1.15, -0.44, z-0.29, 3.58, 0.79-0.161*i, z, stone)
  }
  for (const x of [1.17, 3.51]) {
    box(x, 0.71, -0.53, x+0.095, 1.7, -0.435, trim)
    box(x-0.01, 1.7, -0.54, x+0.105, 1.81, -0.425, iron)
  }
  // The wing door has one broad glazed field. Two of the three straps
  // cross the solid lower leaf, the third runs above the glass.
  casing(f, -6.61, 0.72, -5.71, 2.76, -3.26, -3.094, -3.06, 0.075)
  panel(f, -6.53, 1.35, -5.79, 2.65, -3.14, 0x393836, 9.25)
  rectReveal(f, -6.53, 1.35, -5.79, 2.65, { from: -3.094, to: -3.14, color: iron })
  sashFrame(f, -6.61, 0.72, -5.71, 2.76, {
    stiles: [0.08, -3.094, siding], rails: [0.11, -3.094, siding], at: [2.65], inset: 0.08,
  })
  panel(f, -6.53, 0.72, -5.79, 1.35, -3.094, siding)
  for (const y of [0.93, 1.27, 2.71]) {
    box(-6.63, y-0.016, -3.10, -6.19, y+0.016, -3.054, iron)
    f.face([[-6.23, y, -3.048], [-6.17, y-0.04, -3.048],
      [-6.11, y, -3.048], [-6.17, y+0.04, -3.048]], iron)
  }
  box(-6.78, -0.4, -3.29, -5.62, 0.72, -2.53, ridge)
  for (let i = 0; i < 3; i++) box(-6.78, -0.4, -2.53+i*0.29, -5.62, 0.54-0.18*i, -2.24+i*0.29, stone)
}

function shrub({ face }, x, z, r, h) {
  function p(i, j) {
    const t = i*Math.PI/6, a = j*Math.PI/6
    const w = r*Math.sin(a)*(1+0.178*Math.sin(5*i+7*j))
    return [x+w*Math.cos(t), 0.55*h*(1-Math.cos(a))-0.27, z+w*Math.sin(t)]
  }
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 12; i++) {
      const q = [p(i, j), p(i+1, j), p(i+1, j+1), p(i, j+1)]
      if (!j) q.shift()
      if (j === 5) q.pop()
      face(q, j < 3 ? 0x3d5221 : 0x647737, 0, 0.89+0.23*Math.cos(2*i+j))
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  const { box, face, length: w } = f
  roofs(f)
  chimneys(f)
  clapboard(f, 0, w, 4.65, -1.6, 0.34)
  eave(f, -0.14, w+0.14, 4.86, -1.64, 0)
  face([[0, 4.55, 0.06], [0, 4.44, 0.06], [-0.23, 3.71, -1.62], [-0.23, 3.83, -1.62]], shade)
  box(-0.255, 0.47, -1.67, -0.175, 3.84, -1.56, shade)
  sash(f, 2.85, 3.94, 0.67, 0.54, -1.6, 4, 3)
  sash(f, 8.20, 3.91, 0.67, 0.54, -1.6, 4, 3)
  for (const x of [5.06, 7.89]) sash(f, x, 1.62, 0.95, 1.66, -1.6, 4, 6, true)
  clapboard(f, -5.63, 0, 3.7, -2.56, 0.31)
  eave(f, -5.77, 0, 3.91, -2.61, -2.28)
  sash(f, -4.14, 1.59, 0.82, 1.32, -2.56, 4, 6, true)
  sash(f, -2.17, 1.49, 0.86, 1.39, -2.56, 4, 6, true)
  box(-5.45, 1.68, -2.56, -5.13, 1.89, -2.41, iron)
  box(-2.91, 0.08, -2.55, -2.84, 2.98, -2.436, shade)
  face([[-2.91, 2.97, -2.44], [-2.84, 2.97, -2.44], [-2.45, 3.76, -2.13], [-2.53, 3.76, -2.13]], shade)
  clapboard(f, -10.60, -5.6, 3.21, -3.26, 0.145)
  face([[-10.6, 3.2, -3.26], [-5.6, 3.2, -3.26], [-5.6, 3.71, -3.26], [-10.6, 3.24, -3.28]], trim)
  sash(f, -7.66, 1.41, 0.83, 1.23, -3.26, 3, 4)
  const [[a, b], [c, d]] = ring
  const gable = rowFrame(batch, ring[0], [a+b-d, b+c-a], grade)
  sash(gable, -3.75, 4.7, 0.76, 1.62, 0, 4, 6)
  sash(gable, -6.27, 7.24, 0.57, 0.83, 0, 3, 4)
  for (let y = 5.23; y < 9.21; y += 0.24) {
    const half = (9.48-y)*1.32
    panel(gable, -7.1-half, y, -7.1+half, y+0.02, 0.01, shade)
  }
  entries(f)
  shrub(f, 0.15, -0.32, 1.13, 2.66)
  shrub(f, 0.9, -0.02, 0.55, 2.18)
  shrub(f, -0.65, -0.06, 0.62, 1.74)
  shrub(f, 7.27, -0.11, 0.66, 1.67)
  shrub(f, 8.13, -0.12, 1.39, 2.1)
}
