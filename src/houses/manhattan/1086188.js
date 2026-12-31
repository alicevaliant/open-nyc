import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

// Local x runs south on Sullivan; the vault axis points toward Thompson.
const brick = 0x854d3e, coping = 0xdac9af
const metal = 0x717979, shade = 0x424443, pane = 0x455961

function vault({ face }) {
  const arc = (i, d) => {
    const x = 2.9 + i * (25.56 - 2.9) / 32
    const y = 44.748 - 13.679 + Math.sqrt(13.679 ** 2 - (x - 14.236) ** 2)
    return [x + 0.007 * d, y, -d]
  }
  for (let i = 0; i < 32; i++) {
    const a = arc(i, 0.85), b = arc(i + 1, 0.85), c = arc(i + 1, 37.25), d = arc(i, 37.25)
    face([a,b,c,d], metal, 0, 0.91 + 0.18 * Math.cos((i-16)/12))
    for (const [u,v] of [[a,b],[d,c]]) {
      face([[u[0],35,u[2]], [v[0],35,v[2]], v, u], shade)
    }
    if (i === 0 || i === 31) {
      const [u,v] = i === 0 ? [a,d] : [b,c]
      face([[u[0],34,u[2]], [v[0],34,v[2]], v, u], metal)
    }
  }
}

const reveal = 0x58342f, jamb = 0x743e34, frame = 0x303638

// Three upper lights project over dark slots: two high on the left,
// one near the sill at right. Model the visible tilt, not its hardware.
function vent({ face }, x, y) {
  const l = x-0.73, r = x+0.73
  const a = [l,y,0.5], b = [r,y,0.5], c = [r,y+0.51,0.14], d = [l,y+0.51,0.14]
  face([[l,y-0.39,0.14],[r,y-0.39,0.14],c,d], frame)
  face([a,b,c,d], 0x6d899a, 9.375)
  for (const [bottom,top] of [[a,d],[b,c]]) {
    face([bottom,top,[bottom[0],y,0.14]], shade)
  }
  face([a,b,[r,y-0.09,0.49],[l,y-0.09,0.49]], metal)
}

function sullivan(f) {
  const { face, box } = f
  const wall = (l, y, r, h) => panel(f,l,y,r,h,0.29,brick,brickFace)
  // Brick shoulders return in two steps to the metal sash. The thin
  // horizontal joints line up across the intervening piers at the heads.
  // Sill, head and rail centres. The two tall tiers have a short extra
  // division at different heights; spacing them evenly loses the pair.
  const rows = [
    [4.39,12.41,[5.3,6.1,6.9,7.7,8.5,9.35,9.65,10.45]],
    [14.33,16.69,[15.12,15.9]],
    [18.42,20.79,[19.21,20]],
    [22.49,24.89,[23.29,24.09]],
    [26.57,33.57,[27.45,28.25,29,29.8,30.2,30.95,31.75,32.55]],
  ]
  for (let i = 0; i < 5; i++) {
    const x = 6.33 + 3.57*i, l = x-1.2, r = x+1.2
    wall(i ? l-1.17 : 2.8,2.86,l,35.15)
    let edge = 2.86
    for (const [bottom,top,bars] of rows) {
      const lower = bottom === 4.39
      const h = lower ? top-1.03 : top
      wall(l,edge,r,bottom)
      edge = top
      rectReveal(f,l,bottom,r,top,{ from: 0.29, to: 0.165, color: jamb, light: [1,0.82,0.56,0.71] })
      for (const a of [l,r-0.4]) panel(f,a,bottom,a+0.4,top,0.165,jamb,brickFace)
      rectReveal(f,x-0.8,bottom,x+0.8,top,{ from: 0.165, to: 0.04, color: reveal })
      box(l-0.05,bottom-0.12,0.15,r+0.05,bottom,0.39,jamb)
      panel(f,x-0.8,bottom,x+0.8,top,0.045,frame)
      const tint = lower ? 0x293b41 : i < 2 || i === 4 ? 0x7c919e : 0x476584
      panel(f,x-0.74,bottom+0.08,x+0.74,h-0.075,0.075,tint,9.375)
      const at = bars.map(y => y-0.045)
      sashFrame(f,x-0.8,bottom,x+0.8,h,{
        stiles: [0.08,0.05,0.16,metal], rails: [0.09,0.115,lower ? metal : frame], at, inset: 0.07,
      })
      if (lower) {
        box(x-0.83,h-0.12,0.06,x+0.83,h+0.14,0.76,metal)
        box(x-0.59,h+0.14,0.05,x+0.59,top-0.24,0.145,shade)
        box(x-0.8,h-0.24,0.09,x+0.8,h-0.12,0.54,frame)
      }
    }
    wall(l,edge,r,35.15)
    if (i < 2) vent(f,x,31.18)
    if (i === 4) vent(f,x,27.21)
  }
  wall(21.81,2.86,22.96,35.15)
  face([[2.8,2.86,0],[2.8,35.15,0],[2.8,35.15,0.29],[2.8,2.86,0.29]],jamb)
  for (const [,top] of rows) panel(f,2.8,top,22.96,top+0.065,0.308,jamb)
  box(2.78,35.15,0,27.51,35.41,0.32,jamb)
  box(2.78,35.41,-0.3,27.51,35.52,0.34,metal)
  for (const x of [22.96,26.26]) box(x-0.36,0,0,x+0.36,35.22,0.38,jamb)
  panel(f,23.54,4.39,25.65,11.46,0.044,frame)
  box(23.28,11.46,0,25.92,11.74,0.47,metal)
  for (let i = 0; i < 36; i++) {
    const y = 4.39+i*0.195
    box(23.57,y,0,25.63,y+0.055,0.14,metal)
  }

  // Ground level: broad entrance shifted right of the middle axis,
  // flanked by narrower dark bays and small dome-like lights.
  let edge = 2.8
  for (const [l,r,n] of [[5.4,7.4,1],[9.03,11.06,1],[12.64,17.91,4],
    [19.8,21.62,1],[23.76,25.63,1],[27.5,27.5,0]]) {
    box(edge,-0.92,0,l,0.56,0.34,metal)
    box(edge,0.56,0,l,2.64,0.32,brick,brickFace)
    edge = r
    if (!n) break
    panel(f,l,0,r,2.64,0.025,frame)
    for (let i = 0; i < n; i++) {
      const a = l + i*(r-l)/n, b = a + (r-l)/n
      panel(f,a+0.06,0.22,b-0.06,2.1,0.055,0x1e282b,9.375)
      panel(f,a+0.075,2.16,b-0.075,2.45,0.073,n > 1 || l === 19.8 ? 0xcba979 : shade)
      if (n > 1) {
        if (i) box(a-0.07,0.105,0.035,a+0.07,2.64,0.235,frame)
        box(a+0.07,0.91,0.062,b-0.07,0.99,0.135,metal)
      }
    }
  }
  box(2.8,2.64,0,27.5,2.86,0.32,jamb)
  for (const x of [11.59,18.84,22.55,26.65]) {
    box(x-0.17,1.17,0.3,x+0.17,1.35,0.47,metal)
    box(x-0.12,1.35,0.32,x+0.12,1.43,0.44,coping)
  }
  box(11.9,-0.8,0,18.46,0.105,0.85,metal)
  // Only the start of the low wing is in frame.
  box(27.48,17.78,0,32.99,18.01,0.32,metal)
  panel(f,28.14,4.4,29.98,17.55,0.055,pane,9.375)
  for (let i = 0; i < 13; i++) panel(f,28.14,4.4+i,29.98,4.48+i,0.092,frame)
  box(27.9,13.96,0,30.16,14.42,0.18,jamb)
}

export function draw(batch, spec) {
  const [a,b] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  const { box } = f
  // The mapped polygon includes open space along the north edge. Only
  // the low Thompson wing fills that corner in the scan.
  box(2.8, -1.35, -46.4, 27.5, 35.41, 0, brick)
  box(2.95, 35.4, -44.65, 24.66, 39.12, -37.23, metal)
  box(0.41, -1.35, -52.97, 33.21, 13.89, -37.4, brick)
  box(27.45, -1.35, -37.44, 32.95, 18.01, 0, brick)
  sullivan(f)
  vault(f)
}
