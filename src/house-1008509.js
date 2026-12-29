import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// The two street walls have their own frames; the roof is in Lafayette coordinates.
function roof(f, { ring, fit }) {
  const { face, box } = f
  const [[a, b], [c, d]] = ring, scale = TILE / 4096 / Math.hypot(c - a, d - b)
  const outline = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * scale,
    ((z - b) * (c - a) - (x - a) * (d - b)) * scale,
  ])
  const [e, u, v] = fit.plane
  const points = outline.map(([x, z]) => [x, e + u * x - v * z, z])
  const indices = earcut(outline.flat())
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(j => points[j]), slate, 5)
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y, z] = points[i], [X, Y, Z] = points[i + 1]
    face([[x, -0.64, z], [X, -0.64, Z], [X, Y, Z], [x, y, z]], brick, 0, 0.77)
    face([[x, y, z], [X, Y, Z], [X, Y + 0.4, Z], [x, y + 0.4, z]], dark)
  }
  for (const [l, r, near, far, h] of fit.rises) {
    box(l, 23.3, -far, r, h - 0.12, -near, dark)
    box(l - 0.03, h - 0.12, -far - 0.03, r + 0.03, h, 0.03 - near, slate, 5)
  }
  // High cluster behind the Great Jones pavilion. Fit a hip to the silhouette.
  const hip = [[0.12,26.25,-29.65],[6.1,26.25,-29.65],[6.1,26.25,-24.6],[0.12,26.25,-24.6]]
  const peak = [3.83,fit.peak,-27.24]
  for (let i = 0; i < 4; i++) {
    const a = hip[i], b = hip[(i+1)%4]
    face([[a[0],24,a[2]], [b[0],24,b[2]], b, a], trim)
    face([a,b,peak], slate, 5)
    const slide = ([x,y,z],t) => [x+(3.83-x)*t,y+(fit.peak-y)*t,z+(-27.24-z)*t]
    face([slide(a,0), slide(a,1), slide([a[0]+0.09,a[1],a[2]+0.09],0)], 0x87a69b)
  }
}

const brick = 0xa5634b, dark = 0x794639, cream = 0xe5c8a1, trim = 0x814b39
const grey = 0x94847a, stone = 0x797974, iron = 0x343338, slate = 0x545c64

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Return the masonry to the glass at the base, jambs and along the full intrados.
function light(f, x, w, sill, spring, rise, band, top, wall, bars, divisions, inset = 0.31) {
  const { face } = f
  const l = x - w / 2, r = l + w
  const pane = spring < 4 ? 0x536564 : 0x657988
  const q = (a, b, c, d, color, z = -inset + 0.036) => panel(f, a, b, c, d, z, color)
  panel(f, l, sill, r, spring, -inset, pane, 9.375)
  for (const a of [l, r]) {
    face([[a, sill, 0], [a, sill, -inset], [a, spring, -inset], [a, spring, 0]], trim, 0, 0.69)
    q(a - 0.045, sill, a + 0.045, spring, iron)
  }
  face([[l, sill, 0], [r, sill, 0], [r, sill, -inset], [l, sill, -inset]], grey)
  for (const y of bars) q(l, y, r, y + 0.071, iron, -inset + 0.049)
  for (const u of divisions) {
    const a = l + u * w, h = spring + rise * Math.sqrt(4 * u * (1 - u))
    q(a - 0.07, sill, a + 0.07, h, iron)
    q(a - 0.038, sill, a + 0.038, h, grey, -inset + 0.052)
  }
  const n = rise ? (w > 2 ? 10 : 7) : 1
  const head = (i) => spring + rise * Math.sin(Math.PI * i / n)
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 * Math.cos(Math.PI * i / n)
    const b = x - w / 2 * Math.cos(Math.PI * (i + 1) / n)
    const y = head(i), h = head(i + 1)
    const p = (z, offset) => [[a, y + offset, z], [b, h + offset, z]]
    if (rise) face([[x, spring, -inset], ...p(-inset, 0)], pane, 9.375)
    face([...p(-inset, 0), ...p(0.056, 0).reverse()], dark, 0, 0.6)
    face([...p(0.056, 0), ...p(0.056, band).reverse()], trim)
    face([...p(0.056, band), ...p(0, band).reverse()], dark)
    face([...p(0, band), [b, top, 0], [a, top, 0]], wall)
  }
}

function shaft(f, x, width, flush = false) {
  const { box, face } = f
  // Leave the existing 7.5 m display clear of projecting masonry and bases.
  const block = (w, y, h, d, color) =>
    box(x-w/2,y,-0.1,x+w/2,h,flush && y < 4.4 ? 0.074 : d,color)
  block(width + 0.33, -0.62, 0.74, 0.38, stone)
  block(width + 0.14, 0.74, 1.07, 0.28, grey)
  block(width, 1.07, 2.42, 0.21, stone)
  block(width + 0.24, 2.42, 2.85, 0.36, grey)
  block(width + 0.44, 2.85, 3.03, 0.45, dark)
  block(width, 3.03, 14.3, 0.15, brick)
  for (const y of [4, 8.27, 14.24]) block(width + 0.18, y, y + 0.16, 0.26, dark)
  block(width, 14.4, 15.32, 0.13, trim)
  // Foliate capitals and the pointed shields between the great arches.
  face([[x-0.57,8.43,0.22],[x+0.57,8.43,0.22],[x,9.66,0.22]], dark)
  block(0.12, 9.48, 9.92, 0.19, trim)
  for (const [a, h, r] of [[0,4.73,0.23],[0,8.78,0.31],[-0.26,14.84,0.21],[0.26,14.84,0.21]]) {
    const [p, q] = [x+a,h]
    face([[p-r,q,0.24],[p,h+r,0.24],[p+r,q,0.24],[p,h-r,0.24]], grey)
    face([[p-r*.55,q,0.25],[p,h+r*.55,0.25],[p+r*.55,q,0.25],[p,h-r*.55,0.25]], dark)
  }
}

function arcade(f, start, end, n, lafayette) {
  const { box } = f, step = (end - start) / n
  const pier = 1.22
  for (let i = 0; i < n; i++) {
    const l = start + step * i, r = l + step, x = (l + r) / 2
    for (const [s,t] of [[l,l+pier/2],[r-pier/2,r]]) {
      panel(f,s,-0.64,t,8.34,0,brick)
      panel(f,s,8.34,t,16.91,0,cream)
    }
    const w = step - pier
    light(f,x,w,-0.56,3.18,1.02,0.58,5.38,brick,[0.38,2.87],[0.5],0.49)
    for (const s of [-1,1]) {
      const a = x+s*1.49
      panel(f,Math.min(a,x+s*w/2),5.38,Math.max(a,x+s*w/2),8.34,0,brick)
    }
    light(f,x,2.98,5.38,8.06,0,0.15,8.34,brick,[6.46],[0.29,0.71])
    panel(f,l+pier/2,8.34,r-pier/2,9.18,0,trim)
    box(l+pier/2,9.08,-0.09,r-pier/2,9.2,0.12,grey)
    light(f,x,w,9.18,14.52,1.29,0.55,16.91,cream,[10.25,11.03,13.72],[0.29,0.71],0.48)
    panel(f,x-w/2,11.46,x+w/2,12.78,-0.36,grey)
    for (const y of [11.55,12.47]) box(x-w/2,y,-0.39,x+w/2,y+0.13,-0.21,stone)
    for (const t of [-0.35,0,0.35]) {
      const a = x+t*w
      f.face([[a-0.24,12,-0.31],[a,12.24,-0.31],[a+0.24,12,-0.31],[a,11.76,-0.31]],stone)
    }
    for (const a of [x-0.21*w,x+0.21*w]) panel(f,a-0.06,11.52,a+0.06,12.5,-0.28,dark)
    for (const [y, spring, rise, span, top, dx] of [[16.91,19.4,0,1.14,20.65,0.88],[20.65,22.58,0.8,1.28,24.2,step/4]]) {
      let last = l
      for (const a of [x-dx,x+dx]) {
        panel(f,last,y,a-span/2,top,0,cream)
        light(f,a,span,y,spring,rise,0.36,top,cream,[y+1.18],[],0.24)
        for (const sign of [-1,1]) {
          const j = a + sign*(span/2+0.085)
          panel(f,j-0.085,y,j+0.085,spring+0.35,0.038,trim)
        }
        last = a + span/2
      }
      panel(f,last,y,r,top,0,cream)
    }
    if (i) shaft(f,l,pier,lafayette && l > 9 && l < 17)
  }
}

function pavilion(f, l, r, hip) {
  const { box, face } = f
  const c = (l+r)/2, a = c + (hip ? 1 : -1) * 0.66
  function row(y, spring, rise, top, wall, spans, bars) {
    let last = l
    for (const [x, w] of spans) {
      panel(f,last,y,x-w/2,top,0,wall)
      light(f,x,w,y,spring,rise,0.38,top,wall,bars,[],spring < 4 ? 0.69 : 0.27)
      last = x+w/2
    }
    panel(f,last,y,r,top,0,wall)
  }
  row(-0.63,2.96,1,4.76,brick,[[a,1.94]],[2.74])
  for (const x of [a-1.14,a+1.14]) {
    box(x-0.16,-0.4,-0.08,x+0.16,3.01,0.15,dark)
    for (const y of [0,2.74]) box(x-0.3,y,-0.1,x+0.3,y+0.21,0.25,trim)
  }
  panel(f,a-0.95,0,a+0.95,2.73,-0.61,0x573e30)
  panel(f,a-0.04,0,a+0.04,2.73,-0.59,iron)
  panel(f,l,4.76,r,6.5,0,brick)
  row(6.5,7.81,0,8.34,brick,[[c-0.95,1.26],[c+0.95,1.26]],[])
  panel(f,l,8.34,r,9.4,0,cream)
  row(9.4,12,0,13.19,cream,[[a,0.95]],[10.95])
  row(13.19,15.21,0.59,16.91,cream,[[a,0.95]],[])
  row(16.91,18.72,0.73,20.65,trim,[[c-0.8,1.12],[c+0.8,1.12]],[18.15])
  if (hip) {
    row(20.65,23.85,0.68,26.32,cream,[[c-1.44,1.06],[c,1.06],[c+1.44,1.06]],[22.12])
    box(c-0.58,26,-1.75,c+0.58,28.27,-0.52,slate)
    panel(f,c-0.42,26.53,c+0.42,28,-0.48,0x657988,9.375)
    box(c-0.67,28,-1.8,c+0.67,28.35,-0.39,0x80a59a)
  } else {
    panel(f,l,20.65,r,23.6,0,brick)
    for (const x of [c-1.27,c,c+1.27]) box(x-0.4,20.94,-0.04,x+0.4,23.26,0.08,trim)
    row(23.6,25.86,0,26.32,brick,[[a,1.04]],[24.48])
    face([[l,26.32,0],[r,26.32,0],[a,29.21,0]],trim)
    face([[a-0.75,26.64,0.04],[a+0.75,26.64,0.04],[a,28.41,0.04]],dark)
    box(a-0.072,28.97,-0.1,a+0.072,29.68,0.1,iron)
  }
  for (const y of [3,8.27,16.81,20.55,26.19]) box(l,y,-0.21,r,y+0.13,0.2,dark)
}

function escape(f, c) {
  const { face, box } = f
  for (const [i, y] of [5,9.07,12.53,16.84,20.58].entries()) {
    const h = [9.07,12.53,16.84,20.58,26.45][i]
    box(c-2.53,y-0.11,0,c+2.53,y,1.27,iron)
    for (const z of [0.18,1.22]) {
      box(c-2.5,y+0.91,z,c+2.5,y+0.97,z+0.05,iron)
      for (let j = 0; j <= 20; j++) {
        const x = c-2.5+j*0.25
        panel(f,x-0.018,y,x+0.018,y+0.91,z+0.02,iron)
      }
    }
    for (const z of [0.4,1.12]) face([[c+1.66,y,z],[c+1.89,y,z],[c-1.64,h,z],[c-1.87,h,z]],iron)
    for (let j=1;j<14;j++) {
      const a = c+1.76-3.53*j/14, b = y+(h-y)*j/14
      face([[a-0.14,b,0.4],[a+0.14,b,0.4],[a+0.14,b,1.12],[a-0.14,b,1.12]],iron)
    }
  }
}

export function draw(m, spec) {
  const { ring, front } = spec
  const street = rowFrame(m,ring[0],ring[1],-0.68)
  const side = rowFrame(m,ring.at(-1),ring[0],-0.68)
  roof(street,spec)
  for (const [f, hip, start, end, n] of [[street,false,0.51,front.lafayette,4],[side,true,front.greatJones,side.length-0.51,5]]) {
    arcade(f,start,end,n,!hip)
    pavilion(f,hip ? 0 : end,hip ? start : f.length,hip)
    const l = hip ? end : 0, r = hip ? f.length : start
    panel(f,l,-0.64,r,8.34,0,brick)
    panel(f,l,8.34,r,24.2,0,cream)
    shaft(f,hip ? end : start,1.22)
    for (const y of [8.27,16.81,20.55]) f.box(start,y,-0.095,end,y+0.13,0.16,dark)
    const a = hip ? start : 0, b = hip ? f.length : end
    f.box(a,24.2,-0.48,b,26.32,0.01,trim)
    for (const [y,h,z] of [[24.2,24.34,0.18],[25.04,25.17,0.35],[25.39,25.56,0.55],[25.91,26.18,0.32],[26.21,26.32,0.36]])
      f.box(a,y,-0.48,b,h,z,dark)
    for (let x = a+0.21; x < b-0.1; x+=0.63)
      f.box(x-0.1,24.38,0,x+0.1,25.04,0.29,brick)
  }
  escape(side,front.escape)
}
