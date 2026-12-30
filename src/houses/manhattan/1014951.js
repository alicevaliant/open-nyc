import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'

const stone = 0xdac9b4, trim = 0xefe3cf, shade = 0xac9681, dark = 0x453b37
const glass = 0x647883, green = 0x34625a, rail = 0x689487

// The broad front gable drops to a lower pitch just before the nave seam.
function shell(f, fit) {
  const { length: w, box, face } = f
  const mid = w / 2, back = -w / 4
  const { eave, ridge } = fit
  box(0, -0.8, back, w, 16.04, -0.28, stone)
  box(0, 16.04, -3.45, w, eave, 0, stone)
  for (const [l, bottom, r, top, front, rear] of [
    [0, eave, mid, ridge, 0, -3.45],
    [mid - 4.6, 16.04, mid, 19.42, -3.45, back],
  ]) {
    for (const z of [front, rear])
      face([[l, bottom, z], [w - l, bottom, z], [r, top, z]], stone)
    for (const x of [l, w - l])
      face([[x, bottom, front], [r, top, front], [r, top, rear], [x, bottom, rear]], 0x777370)
  }
  // The horizontal bed and the two rake profiles share the same block brackets.
  box(0, 14.35, -0.28, w, 16.04, 0.1, stone)
  box(0, 14.41, 0.1, w, 14.73, 0.46, trim)
  box(0, 14.73, 0.1, w, 15.03, 0.32, stone)
  box(0, 15.03, 0.1, w, 15.16, 0.39, trim)
  lettering(f, 'SAINT VINCENT DE PAUL', mid, 15.35, 0.12, 13.48, 0.54, dark, 0.61, 0)
  for (const [l, r, y, h, n] of [[0, w, eave, eave, 20], [0, mid, eave, ridge, 10], [mid, w, ridge, eave, 10]]) {
    const band = (a, b, d, color) => {
      face([[l, y-a, d], [r, h-a, d], [r, h-b, d], [l, y-b, d]], color)
      face([[l, y-a, 0], [r, h-a, 0], [r, h-a, d], [l, y-a, d]], color, 0, 0.58)
      face([[l, y-b, 0], [r, h-b, 0], [r, h-b, d], [l, y-b, d]], color)
    }
    const depth = n === 20 ? 0.76 : 0.57
    band(1.24, 1.1, 0.18, trim)
    band(1.1, 0.46, 0.19, shade)
    band(0.46, 0.33, depth, trim)
    band(0.33, 0.11, depth - 0.05, stone)
    band(0.11, 0, depth + 0.03, trim)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = l + t * (r-l), base = y + t * (h-y)
      if (n !== 20 && base < eave + 1.12) continue
      box(x-0.13, base-0.91, 0.19, x+0.13, base-0.54, depth-0.19, stone)
      box(x-0.17, base-0.67, 0.19, x+0.17, base-0.44, depth-0.1, trim)
    }
  }
  box(mid-0.24, ridge-0.12, -0.55, mid+0.24, ridge+0.4, 0.04, stone)
  box(mid-0.085, ridge+0.4, -0.33, mid+0.085, ridge+1.94, -0.14, trim)
  box(mid-0.5, ridge+1.35, -0.32, mid+0.5, ridge+1.52, -0.15, trim)
}

// Opposed arch sweeps keep the circular reveals distinct from the glazing.
function round(f, x, y, r, z, d, trimWidth, color, kind = 0) {
  for (const sign of [-1, 1]) {
    const frame = { face: (p, ...args) => f.face(p.map(([u,v,w]) => [u, y + sign*v, w]), ...args) }
    archHead(frame, {x, spring: 0, radius: r, segments: r > 1 ? 24 : 10}, (s) => {
      s.fan(z, color, kind)
      s.band(0, z, 0, d, dark)
      s.band(0, d, trimWidth, d, trim)
      s.band(trimWidth, d, trimWidth, z, shade)
    })
  }
}

function oculus(f, x) {
  const y = 11.29
  round(f, x, y, 2.13, 0.02, 0.21, 0.115, glass, 9.375)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, u = Math.cos(a), v = Math.sin(a)
    const pt = (r,t) => [x+r*u-t*v, y+r*v+t*u, 0.065]
    f.face([pt(0.36,-0.023), pt(2.13,-0.023), pt(2.13,0.023), pt(0.36,0.023)], trim)
  }
  round(f, x, y, 0.36, 0.07, 0.09, 0.045, glass, 9.375)
}

function paired(f, x) {
  const spring = 11.78, r = 1.04
  panel(f, x-r, 7.56, x+r, spring, 0.02, dark)
  archHead(f, {x, spring, radius:r, segments:20}, (s) => {
    s.fan(0.02, dark)
    s.band(0, 0.02, 0, 0.16, shade)
    s.band(0, 0.16, 0.095, 0.16, trim)
    s.band(0.095, 0.16, 0.095, 0, stone)
  })
  round(f, x, 12.12, 0.27, 0.041, 0.084, 0.061, glass, 9.375)
  for (const s of [-1, 1]) {
    const a = x + s*0.45
    f.box(x+s*r-0.046, 7.53, 0, x+s*r+0.046, spring, 0.16, trim)
    panel(f, a-0.38, 7.56, a+0.38, 11.13, 0.05, glass, 9.375)
    archHead(f, {x:a, spring:11.13, radius:0.38, segments:10}, (head) => {
      head.fan(0.05, glass, 9.375)
      head.band(0, 0.08, 0.065, 0.08, shade)
    })
    for (let i = 1; i <= 3; i++) {
      const y = 7.56 + 0.94*i
      panel(f, a-0.38, y, a+0.38, y+0.033, 0.074, dark)
    }
  }
  f.box(x-0.055, 7.56, 0.02, x+0.055, 11.14, 0.09, shade)
  f.box(x-1.17, 7.42, 0, x+1.17, 7.56, 0.29, trim)
  panel(f, x-1.08, 6.05, x+1.08, 6.71, 0.021, shade)
  panel(f, x-1.04, 6.09, x+1.04, 6.67, 0.037, stone)
}

function pilaster(f, x) {
  const course = (y,h,r,d,c) => f.box(x-r, y, 0, x+r, h, d, c)
  course(0.21, 0.52, 0.77, 0.44, stone)
  course(0.52, 0.63, 0.71, 0.4, trim)
  course(0.63, 0.79, 0.66, 0.37, stone)
  course(0.79, 12.62, 0.59, 0.26, shade)
  for (let i = -3; i <= 3; i++) {
    const a = x + 0.18*i
    f.box(a-0.056, 0.79, 0.26, a+0.056, 12.62, 0.34, trim)
  }
  course(12.62, 12.76, 0.67, 0.41, trim)
  course(12.76, 14.22, 0.6, 0.28, shade)
  for (const i of [-1, 0, 1]) {
    const a = x + 0.36*i, b = x + 0.53*i
    f.face([[a-0.12,12.76,0.29],[a+0.12,12.76,0.29],[b+0.13,14.02,0.51],[b-0.13,14.02,0.51]], trim)
    round(f, b, 13.98, 0.105, 0.53, 0.58, 0.086, dark)
    round(f, a, 13.34, 0.073, 0.46, 0.5, 0.061, shade)
  }
  course(14.19, 14.33, 0.74, 0.47, stone)
  course(14.33, 14.41, 0.82, 0.55, trim)
}

function entrance(f, x, r, h, main) {
  const { box, face } = f
  box(x-r, 0.24, -0.28, x+r, h, -0.23, dark)
  box(x-r, h, -0.28, x+r, 16.04, 0, stone)
  for (const s of [-1, 1]) {
    const a = x + s*r/2, w = r/2-0.06
    panel(f, a-w, 0.27, a+w, h-0.51, -0.2, green)
    panel(f, a-w, 0.27, a+w, 0.56, -0.16, 0x997345)
    for (let i = 0; i < 5; i++) {
      const y = 0.6 + i*0.48
      const l = a-s*w, b = a+s*w
      face([[l,y,-0.16],[b,y+0.46,-0.16],[b,y+0.6,-0.16],[l,y+0.14,-0.16]], rail)
      face([[a,y+0.24,-0.15],[l,y+0.48,-0.15],[l,y+0.6,-0.15],[a,y+0.36,-0.15]], rail)
    }
    for (const [dx,w,d,c] of [[0.14,0.14,0.13,trim],[0.33,0.05,0.19,shade],[0.46,0.08,0.24,trim]]) {
      const b = x+s*(r+dx)
      box(b-w, 0.24, 0, b+w, h+dx, d, c)
    }
  }
  box(x-r-0.28, h, 0, x+r+0.28, h+0.28, 0.13, trim)
  box(x-r-0.38, h+0.28, 0, x+r+0.38, h+0.38, 0.19, shade)
  box(x-r-0.54, h+0.38, 0, x+r+0.54, h+0.54, 0.24, trim)
  const top = main ? 6.46 : 5.21
  box(x-r-0.54, h+0.54, 0, x+r+0.54, top-0.19, 0.13, stone)
  box(x-r-0.62, top-0.19, 0, x+r+0.62, top-0.09, 0.31, shade)
  box(x-r-0.71, top-0.09, 0, x+r+0.71, top, 0.44, trim)
  if (!main) return
  for (const s of [-1, 1]) {
    const a = x+s*1.65
    box(a-0.09, 5.16, 0.12, a+0.09, 6.34, 0.39, trim)
    const p = (t,y,z) => [x+s*t, top+0.97*(1-(t/2)**2)+y,z]
    for (let i=2;i<10;i++) {
      const u=i/5, v=u+0.2
      face([p(u,0,0.33), p(v,0,0.33), p(v,0.12,0.33), p(u,0.12,0.33)], trim)
      face([p(u,0,0.33), p(v,0,0.33), p(v,0,0), p(u,0,0)], shade)
    }
  }
  // Reduce the small figure to a silhouette over its projecting plinth.
  box(x-0.28, top, 0, x+0.28, 7.24, 0.46, stone)
  box(x-0.37, 7.24, 0, x+0.37, 7.39, 0.51, trim)
  face([[x-0.36,7.39,0.38],[x+0.36,7.39,0.38],[x+0.19,8.53,0.36],[x-0.22,8.53,0.36]], shade)
  round(f, x, 8.65, 0.116, 0.37, 0.4, 0.036, stone)
}

export function draw(batch, spec) {
  const [a,b] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  const { box, length:w } = f, mid = w/2
  shell(f, spec.fit)
  box(0, -0.65, -0.28, w, 0.24, 0.51, shade)
  box(1.76, 0, 0.51, w-1.76, 0.12, 0.86, stone)
  let left = 0
  for (const [x,r,h] of [[3.38,0.87,4],[mid,1.13,5.04],[w-3.38,0.87,4]]) {
    box(left, 0.24, -0.28, x-r, 16.04, 0, stone)
    entrance(f,x,r,h,x===mid)
    left=x+r
  }
  box(left, 0.24, -0.28, w, 16.04, 0, stone)
  for (const x of [1.02, 5.78, w-5.78, w-1.02]) pilaster(f,x)
  for (const x of [3.38,w-3.38]) paired(f,x)
  oculus(f,mid)
}
