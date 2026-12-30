import { rowFrame } from '../../row-frame.js'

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

function sullivan({ face, box }) {
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)

  // The brick piers stand proud of the glazing. Each narrow opening
  // has a shallow outer rebate and a deeper return to the sash.
  function light(x, bottom, top, bars, lower = false) {
    const w = lower ? 1.2 : 1.14, radius = lower ? 0.86 : 0.87
    const tint = lower ? 0x34454d : x > 17 || x < 8 ? 0x637b89 : 0x46627c
    const h = lower ? top - 1.03 : top
    panel(x-w, bottom, x+w, top, 0.024, reveal)
    for (const dir of [-1,1]) {
      const a = x+dir*w, b = x+dir*radius
      face([[a,bottom,0.19],[a,top,0.19],[b,top,0.047],[b,bottom,0.047]],
        dir < 0 ? jamb : reveal)
      box(a-0.06,bottom,0,a+0.06,top,0.19,brick)
      box(b-0.045,bottom,0,b+0.045,h,0.13,frame)
    }
    box(x-w,bottom-0.1,0,x+w,bottom,0.21,jamb)
    box(x-w,top,0,x+w,top+0.12,0.2,brick)
    for (let i = -7; i <= 7; i++) {
      const a = x + i*0.14
      panel(a,top+0.02,a+0.022,top+0.1,0.212,jamb)
    }
    panel(x-radius,bottom,x+radius,top,0.055,frame)
    panel(x-radius+0.035,bottom+0.08,x+radius-0.035,h-0.075,0.075,tint,9.375)
    for (let i = 1; i <= bars; i++) {
      const y = bottom + (h-bottom)*i/(bars+1)
      panel(x-radius,y-0.048,x+radius,y+0.048,0.114,lower ? metal : frame)
    }
    if (lower) {
      box(x-0.94,h,0,x+0.94,h+0.24,0.43,metal)
      box(x-0.59,h+0.24,0,x+0.59,top-0.24,0.145,shade)
      box(x-0.97,h-0.16,0,x+0.97,h,0.29,frame)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = 6.33 + 3.57*i
    light(x,4.39,12.41,8,true)
    light(x,14.33,16.69,2)
    light(x,18.42,20.79,2)
    light(x,22.49,24.89,2)
    light(x,26.57,33.57,8)
  }
  box(2.78,35.15,0,27.51,35.41,0.27,jamb)
  box(2.78,35.41,-0.3,27.51,35.52,0.29,metal)
  for (const x of [22.96,26.26]) box(x-0.36,0,0,x+0.36,35.22,0.38,jamb)
  panel(23.54,4.39,25.65,11.46,0.044,frame)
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
    box(edge,0.56,0,l,2.64,0.32,brick)
    edge = r
    if (!n) break
    panel(l,0,r,2.64,0.025,frame)
    for (let i = 0; i < n; i++) {
      const a = l + i*(r-l)/n, b = a + (r-l)/n
      panel(a+0.06,0.22,b-0.06,2.1,0.055,0x293438,9.375)
      panel(a+0.075,2.16,b-0.075,2.45,0.073,n > 1 || l === 19.8 ? 0xcba979 : shade)
      if (n > 1) box(a+0.07,0.91,0.062,b-0.07,0.99,0.135,metal)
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
  panel(28.14,4.4,29.98,17.55,0.055,pane,9.375)
  for (let i = 0; i < 13; i++) panel(28.14,4.4+i,29.98,4.48+i,0.092,frame)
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
