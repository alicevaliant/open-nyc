import { rowFrame } from './row-frame.js'

// 130 West 30th Street. The right-hand portal and the eight close-set
// windows are on the long uninterrupted plane below the first setback.
const brick = 0xbaa183, light = 0xd9bf99, umber = 0x886944, shadow = 0x665341
const stone = 0xe8dfcc, deep = 0x968875, relief = 0xc6a982, cream = 0xf0dfbd
const iron = 0x292e32, pane = 0x627585, bronze = 0x9c713d, brass = 0xd0a55d

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function reveal(f, l, y, r, h, depth, z, color) {
  const ring = d => [[l, y, d], [r, y, d], [r, h, d], [l, h, d]]
  const front = ring(z), back = ring(depth)
  for (let i = 0; i<4; i++) {
    const j = (i+1)%4
    f.face([front[i], front[j], back[j], back[i]], color, 0, [1, 0.79, 0.58, 0.89][i])
  }
}

// Section strips from the laser returns. Outer bays fall away earlier than
// the centre; the two tall shoulders do not have the same height.
function mass(batch, ring, f) {
  const { face, box, length: w } = f
  for (let j = 1; j<4; j++) {
    const side = rowFrame(batch, ring[j], ring[(j+1)%4], -0.68)
    panel(side, 0, -1, side.length, 34.84, 0, brick)
    if (j === 1) {
      for (let floor = 0; floor<8; floor++) {
        const h = 7.37+3.5*floor
        for (const x of [2.4, 5.7]) {
          panel(side, x-0.75, h, x+0.75, h+2.17, 0.017, iron)
          panel(side, x-0.66, h+0.1, x+0.66, h+2.07, 0.033, 0x424d54, 9.375)
          panel(side, x-0.66, h+1, x+0.66, h+1.08, 0.05, iron)
        }
      }
    }
  }
  face([[0, 34.84, 0], [w, 34.84, 0], [w+0.12, 34.84, -26.55], [0.12, 34.84, -26.55]], shadow)
  box(0.16, 34.83, -26.32, w-0.06, 38.49, -0.94, brick)
  box(0.17, 38.49, -26.32, w-0.07, 49.18, -24.92, brick)
  box(5.86, 38.49, -24.91, 19.13, 48.57, -1.23, brick)
  for (const [l, r] of [[0.17, 5.86], [19.13, w-0.07]]) {
    box(l, 38.49, -24.91, r, 48.57, -2.63, brick)
    box(l, 48.57, -24.59, r, 52.56, -4.28, brick)
    box(l, 52.56, -24.59, r, 59.38, -5.83, brick)
  }
  box(5.86, 48.57, -24.59, 19.13, 59.38, -4.38, brick)
  box(0.3, 59.38, -23.24, w-0.25, 66.48, -6.93, brick)
  box(0.35, 66.48, -19.88, 6.31, 70.43, -6.96, brick)
  box(18.9, 66.48, -14.49, w-0.32, 73.78, -6.95, brick)
  box(21.6, 66.48, -19.5, w-0.34, 69.51, -14.48, brick)
  box(6.31, 66.48, -21.42, 18.9, 75.72, -11.26, brick)
  box(12.38, 75.72, -15.37, 17.26, 78.22, -13.64, shadow)
}

function sash(f, x, y, z, recess) {
  const l = x-0.86, r = x+0.86, h = y+2.29, d = z-recess
  if (recess) reveal(f, l, y, r, h, d, z, shadow)
  panel(f, l, y, r, h, d, iron)
  panel(f, l+0.067, y+0.09, r-0.067, h-0.08, d+0.016, pane, 9.375)
  panel(f, l, y+0.89, r, y+1, d+0.039, iron)
  for (const a of [x-0.42, x+0.42]) panel(f, a-0.022, y+0.09, a+0.022, y+0.91, d+0.048, iron)
  panel(f, l-0.04, y-0.07, r+0.04, y, z+0.037, deep)
}

function spandrel(f, l, r, y, h) {
  panel(f, l, y, r, h, -0.022, umber)
  for (let j = 0; j<5; j++) {
    const b = y+j*(h-y)/5, t = b+(h-y)*0.146
    panel(f, l, b, r, t, 0.017, j%2 ? brick : light)
    for (let k = 0; k<3; k++) {
      const start = l+0.08+k*0.52+(j%2)*0.18
      panel(f, start, b, start+0.22, t, 0.043, j%2 ? light : shadow)
    }
  }
}

function streetWall(f) {
  const { box, length: w }=f
  panel(f, 0, 5.56, 2.89, 34.84, 0, brick)
  panel(f, 19.02, 7.36, 21.24, 34.84, 0, brick)
  panel(f, 22.96, 7.36, w, 34.84, 0, brick)
  for (let h = 7.39; h<34.46; h+=0.26) {
    for (const [l, r] of [[0, 2.89], [19.02, 21.24], [22.96, w]])
      panel(f, l, h, r, h+0.018, 0.012, 0xad957c)
  }
  for (let j = 0; j<9; j++) {
    const x = j === 8 ? 22.1 : 4+2*j, l = x-0.86, r = x+0.86
    if (j<8) {
      box(j === 0 ? 2.89 : l-0.28, 5.56, -0.19, l, 34.83, 0.061, brick)
      if (j === 7) box(r, 5.56, -0.19, 19.02, 34.83, 0.061, brick)
      panel(f, l-0.06, 5.58, l, 34.8, 0.079, light)
      spandrel(f, l, r, 5.56, 7.36)
    }
    for (let level = 0; level<8; level++) {
      const y = 7.36+level*3.5
      sash(f, x, y, 0, 0.155)
      const top = Math.min(34.8, y+3.5)
      if (j<8) spandrel(f, l, r, y+2.29, top)
      else panel(f, l, y+2.29, r, top, 0, brick)
    }
  }
  box(0, 34.55, -0.32, w, 34.84, 0.12, light)
  // Continue only the legible rhythm on the first recessed planes.
  for (let j = 0; j<9; j++) {
    const x = j === 8 ? 22.1 : 4+2*j
    sash(f, x, 35.36, -0.915, 0)
    for (let level = 0; level<3; level++) sash(f, x, 38.86+level*3.5, x>6 && x<19 ? -1.203 : -2.607, 0)
  }
}

function glazing(f) {
  // Unlettered metal-framed glazing. The strip furthest east is foreshortened.
  const { box } = f
  box(0, -1, -0.54, 0.89, 5.56, 0, brick)
  box(0.89, -1, -0.27, 2.92, 5.56, -0.18, shadow)
  box(2.92, -1, -0.28, 3.19, 5.56, 0.054, brick)
  box(10.54, -1, -0.28, 11.06, 5.56, 0.064, brick)
  box(18.78, -1, -0.28, 19.02, 5.56, 0.054, brick)
  for (const [l, r] of [[3.19, 10.54], [11.06, 18.78]]) {
    reveal(f, l, 0, r, 5.56, -0.24, 0, iron)
    box(l, -1, -0.26, r, 0.45, -0.059, deep)
    panel(f, l, 0.45, r, 5.56, -0.239, 0x45545f, 9.375)
    panel(f, l, 3.55, r, 3.93, -0.194, 0x697982, 9.375)
    for (const y of [0.41, 3.94, 5.42]) box(l, y, -0.24, r, y+0.14, -0.058, iron)
    for (let i = 0; i<=8; i++) {
      const x = l+i*(r-l)/8
      box(x-0.052, i%2 ? 4 : 0.46, -0.24, x+0.052, 5.56, -0.04, iron)
    }
  }
}

function oval({ face }, x, y, a, b, z, d, color) {
  const edge = i => [x+a*Math.cos(i*Math.PI/8), y+b*Math.sin(i*Math.PI/8), z]
  for (let j = 0; j<16; j++) face([edge(j), edge(j+1), [x, y, z+d]], color)
}

function bracket(f, x) {
  const { box, face } = f
  box(x-0.24, 5.67, 0.078, x+0.24, 7.21, 0.23, relief)
  box(x-0.33, 5.57, 0.08, x+0.33, 5.81, 0.45, deep)
  box(x-0.31, 5.81, 0.11, x+0.31, 5.89, 0.49, cream)
  for (const s of [-1, 1]) {
    const a = x+s*0.16
    box(a-0.083, 5.89, 0.21, a+0.083, 6.5, 0.37, stone)
    box(a-0.118, 6.21, 0.23, a+0.118, 6.54, 0.42, relief)
    for (const dx of [-0.07, 0, 0.07]) panel(f, a+dx-0.013, 5.91, a+dx+0.013, 6.2, 0.381, deep)
    for (const dx of [-0.081, 0, 0.081]) oval(f, a+dx, 6.27, 0.057, 0.08, 0.43, 0.045, cream)
    for (let k = 0; k<6; k++) {
      const y = 6.4+k*0.164, u = x+s*(0.24+0.084*Math.sin(k*0.58))
      face([[u-s*0.16, y, 0.36], [u+s*0.047, y-0.077, 0.36], [u, y+0.175, 0.39]], k%2 ? cream : deep)
    }
  }
  oval(f, x, 6.78, 0.305, 0.47, 0.375, 0.21, relief)
  oval(f, x, 7.06, 0.235, 0.289, 0.486, 0.17, stone)
  for (const s of [-1, 1]) {
    oval(f, x+s*0.149, 7.244, 0.107, 0.105, 0.51, 0.069, cream)
    oval(f, x+s*0.11, 7.086, 0.061, 0.032, 0.618, 0.016, shadow)
  }
  oval(f, x, 6.94, 0.166, 0.104, 0.638, 0.063, cream)
  oval(f, x, 6.983, 0.091, 0.063, 0.695, 0.032, deep)
}

// Abstract the shallow chariot relief as overlapping planes and a spoked wheel.
function frieze(f) {
  const { box, face } = f
  box(20.25, 5.42, 0.052, 23.89, 7.08, 0.134, deep)
  box(20.31, 5.49, 0.13, 23.83, 7.01, 0.155, 0xab8b67)
  const line = (x, y, u, v, r, c) => {
    const length = Math.hypot(u-x, v-y), dx = r*(v-y)/length, dy = r*(x-u)/length
    face([[x-dx, y-dy, 0.174], [u-dx, v-dy, 0.174], [u+dx, v+dy, 0.192], [x+dx, y+dy, 0.192]], c)
  }
  for (let i = 0; i<2; i++) {
    const x = 21.11+0.46*i, y = 6.28-0.29*i
    oval(f, x, y, 0.48, 0.14, 0.174, 0.08, cream)
    line(x-0.28, y, x-0.43, y+0.27, 0.107, stone)
    oval(f, x-0.57, y+0.28, 0.22, 0.092, 0.2, 0.04, cream)
    line(x-0.25, y, x-0.62, y-0.22, 0.044, cream)
    line(x+0.28, y, x+0.61, y-0.24, 0.045, cream)
    line(x+0.36, y+0.058, 22.94, y+0.15, 0.028, deep)
  }
  for (let j = 0; j<14; j++) {
    const wheel = (n, r) => [23.36+r*Math.sin(n*Math.PI/7), 5.89+r*Math.cos(n*Math.PI/7)]
    line(...wheel(j, 0.288), ...wheel(j+1, 0.288), 0.034, cream)
    if (j%2) line(23.36, 5.89, ...wheel(j, 0.288), 0.018, deep)
  }
  line(22.65, 6.15, 23.52, 6.15, 0.067, cream)
  line(23.12, 6.24, 23, 6.59, 0.092, cream)
  line(23, 6.52, 22.6, 6.43, 0.042, cream)
  oval(f, 22.92, 6.77, 0.112, 0.134, 0.184, 0.078, cream)
  line(20.95, 6.79, 22.5, 6.79, 0.03, deep)
}

function portal(f) {
  const { box, length: w } = f
  const left = 20.38, right = 23.67, depth = -1.08
  box(24.59, -1, -0.49, w, 7.36, 0, brick)
  box(19.02, 4.83, depth, 24.59, 7.36, 0.051, stone)
  box(left-0.04, 4.83, 0.047, right+0.04, 4.92, 0.1, deep)
  for (let x = 20.37; x<23.63; x+=0.82) panel(f, x, 4.92, x+0.012, 5.43, 0.068, deep)
  for (const [l, r, x] of [[19.02, left, 19.73], [right, 24.59, 24.13]]) {
    box(l, -1, depth, r, 0.89, 0.065, deep)
    box(l, 0.89, depth, r, 4.83, 0.051, stone)
    box(x-0.26, 0.89, 0.038, x+0.26, 5.6, 0.111, cream)
    for(let y = 1; y<4.75; y+=0.76) panel(f, l, y, r, y+0.014, 0.116, relief)
    bracket(f, x)
  }
  frieze(f)
  reveal(f, left, 0, right, 4.83, depth, 0.06, stone)
  for(let h = 1; h<4.75; h+=0.76)
    f.face([[left+0.012, h, 0.05], [left+0.012, h, depth], [left+0.012, h+0.013, depth], [left+0.012, h+0.013, 0.05]], relief)
  panel(f, left, -0.3, right, 4.83, depth-0.035, bronze)
  box(left, 2.43, depth-0.05, right, 2.79, depth+0.09, bronze)
  box(left, 2.39, depth+0.08, right, 2.45, depth+0.135, brass)
  box(left, 2.75, depth+0.07, right, 2.83, depth+0.14, brass)
  for (let i = 0; i<4; i++) {
    const x = left+0.088+i*0.802
    panel(f, x, 0.19, x+0.703, 2.32, depth+0.02, 0x383737, 9.375)
    panel(f, x, 2.86, x+0.703, 4.69, depth+0.02, 0x504236, 9.375)
    box(x-0.065, 0, depth, x, 4.75, depth+0.073, brass)
    for (const u of [x+0.06, x+0.642]) panel(f, u-0.015, 0.28, u+0.015, 2.26, depth+0.045, bronze)
    panel(f, x, 0.58, x+0.703, 0.638, depth+0.048, brass)
    panel(f, x, 3.66, x+0.703, 3.72, depth+0.045, bronze)
    if (i === 1 || i === 2) box(i === 1 ? x+0.55 : x+0.08, 0.84, depth, i === 1 ? x+0.59 : x+0.12, 1.55, depth+0.17, brass)
  }
  box(19.24, 1.57, 0.08, 19.57, 2.04, 0.141, iron)
  box(20.362, 1.56, -0.79, 20.42, 2.02, -0.46, bronze)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(batch, ring, f)
  streetWall(f)
  glazing(f)
  portal(f)
}
