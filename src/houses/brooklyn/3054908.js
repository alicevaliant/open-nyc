import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { bars } from '../../kit/bars.js'
import { lancetHalf } from '../../kit/lancet.js'

// St. Mary's, Classon Avenue. Local x north, z toward Classon.
const rose = 0x906e65, ash = 0xa37d6d, pale = 0xbf9e8a, dark = 0x513e3c
const slate = 0x72534a, lead = 0x46444c, copper = 0x89c9bd, iron = 0x25232c
const pane = 0x33404e
const tones = [ash, rose, 0x83675f, 0x99756d, 0xb09a90, 0x7f5d54, 0x9c827b]

// Sparse larger blocks over a midtone mortar bed. Skip the opening rectangles.
function courses(f, l, r, y, h, z, cuts) {
  for (let i = 0; y + (i + 1) * 0.34 <= h; i++) {
    const b = y + i * 0.34
    for (let j = 0; ; j++) {
      const a = l + (j - 0.5 * (i % 2)) * 0.76
      if (a >= r) break
      const u = Math.max(l, a), v = Math.min(r, a + 0.74)
      if (v <= u + 0.02 || cuts.some(([x,t,w,p]) => v > x && u < w && b < p && b + 0.34 > t)) continue
      panel(f, u, b, v, b + 0.322, z + 0.014, tones[(3*i + j*j + 5*j + i*j) % tones.length])
    }
  }
}

// Two curved halves meet at a point. Architraves are proud of the wall;
// the dark intrados runs back to the glass or bell shutters.
function lancet(f, x, z, y, spring, w, rise, type) {
  const shutter = type === 'bell', tracery = type === 'east'
  const color = shutter ? 0x201b20 : pane, kind = shutter ? 0 : 9.375
  const molding = Math.min(0.15, w * 0.27)
  panel(f, x-w, y, x+w, spring, z+0.033, color, kind)
  for (const s of [-1,1]) {
    lancetHalf(f, { x, spring, side: s, radius: w, rise, segments: 8 }, ({ fan, band }, i) => {
      fan(z+0.033,color,kind)
      band(0,z+0.03,0,z+0.184,dark)
      band(0,z+0.184,molding,z+0.184,i%3 ? ash : pale)
      band(molding,z+0.184,molding,z,rose)
    })
    const a = x + s*w
    f.box(Math.min(a,a+s*molding), y, z-0.015, Math.max(a,a+s*molding), spring, z+0.184, ash)
    if (tracery) f.box(a-0.18, spring-0.1, z, a+0.18, spring+0.04, z+0.24, pale)
  }
  f.box(x-w-molding, y-0.12, z, x+w+molding, y, z+0.24, dark)
  if (shutter) {
    for (let b = y+0.14; b < spring+rise-0.1; b += 0.22) {
      const r = w*(1-Math.max(0,(b-spring)/rise)**2)
      f.face([[x-r,b,z+0.138],[x+r,b,z+0.138],[x+r,b+0.12,z+0.055],[x-r,b+0.12,z+0.055]], lead)
    }
  } else if (tracery) {
    // Three narrow pointed lights inside the larger Classon arch.
    const third = w/3
    for (const a of [x-third,x+third]) f.box(a-0.08,y,z+0.03,a+0.08,spring,z+0.19,pale)
    for (const a of [x-2*third,x,x+2*third]) {
      for (const side of [-1,1]) {
        const light = { x: a, spring, side, radius: third-0.08, rise: 0.57, segments: 5 }
        lancetHalf(f,light,({ band }) => {
          band(0,z+0.03,0,z+0.19,dark)
          band(0,z+0.19,0.08,z+0.19,pale)
          band(0.08,z+0.19,0.08,z+0.03,ash)
        })
      }
    }
    f.box(x-w-0.21,y-0.09,z,x+w+0.21,y,z+0.37,pale)
    for (let i=1;i<6;i++) {
      const b = y+(spring-y)*i/6
      panel(f,x-w,b,x+w,b+0.055,z+0.061,0x303039)
    }
  } else if (w > 0.35) panel(f,x-0.03,y,x+0.03,spring+rise*0.68,z+0.057,iron)
}

function south(f) {
  return {
    face(points, ...args) { f.face(points.map(([x,y,z]) => [-z,y,x]), ...args) },
    box(l,y,z,r,h,d,...args) { f.box(-d,y,l,-z,h,r,...args) },
  }
}

function roof(f, section, a, b, color) {
  for (let i=1;i<section.length;i++) {
    const [l,y] = section[i-1], [r,h] = section[i]
    f.face([[l,y,a],[r,h,a],[r,h,b],[l,y,b]], color, 0, i%2 ? 0.93 : 1.12)
    for (const z of [a,b]) panelSlope(f,l,y,r,h,z)
  }
  for (const [x,y] of [section[0],section.at(-1)])
    f.face([[x,-1.4,a],[x,y,a],[x,y,b],[x,-1.4,b]], rose)
}

function panelSlope(f,l,y,r,h,z) {
  f.face([[l,-1.4,z],[r,-1.4,z],[r,h,z],[l,y,z]],rose)
  f.face([[l,y,z+0.07],[r,h,z+0.07],[r,h-0.19,z+0.07],[l,y-0.19,z+0.07]],dark)
}

function pier(f,x,z,y,h,w) {
  f.box(x-w,y,z-0.04,x+w,h,z+0.42,rose)
  f.box(x-w-0.05,y,z-0.02,x+w+0.05,y+0.61,z+0.49,ash)
  for (const a of [h*0.58,h]) {
    f.face([[x-w,a,z+0.49],[x+w,a,z+0.49],[x+w,a+0.38,z],[x-w,a+0.38,z]],pale)
    f.box(x-w-0.04,a-0.11,z+0.01,x+w+0.04,a,z+0.5,dark)
  }
}

function nave(f) {
  roof(f, [[-5.48,6.4],[-1.27,9.19],[3.36,14.61],[8.04,9.12],[12.45,6.13]],-34.93,-6.79,slate)
  const side = south(f)
  for (let i=0;i<9;i++) {
    const a = -8.27-i*3.045
    lancet(side,a,5.48,1.17,4,0.81,1.07)
    pier(side,a+1.44,5.48,-0.7,5.3,0.195)
  }
  f.box(-5.65,6.18,-34.95,-5.34,6.41,-6.7,dark)
  f.box(12.34,5.96,-34.96,12.61,6.15,-6.75,dark)
  f.box(3.29,14.48,-34.97,3.43,14.67,-6.7,lead)
  // Beneath the lower east gable the window splits into three lights.
  roof(f, [[-0.13,8.55],[3.51,12.68],[7.25,8.34]],-6.86,0.06,slate)
  courses(f,-0.1,7.23,0,8.31,0.06,[[1.87,2.95,5.21,9.2]])
  lancet(f,3.54,0.06,3.09,7.31,1.54,1.78,'east')
  for (const x of [0.27,6.91]) pier(f,x,0.06,-0.65,6.12,0.345)
  f.box(-0.14,0.18,0,7.3,0.43,0.19,ash)
  f.box(0.63,9.1,0.015,6.38,9.25,0.18,pale)
  for (const [x,y] of [[-0.13,8.55],[7.25,8.34]]) {
    f.face([[x,y,0.14],[3.51,12.68,0.14],[3.51,12.83,0.14],[x,y+0.15,0.14]],ash)
    f.face([[x,y+0.15,0.14],[3.51,12.83,0.14],[3.51,12.68,-0.09],[x,y,-0.09]],pale)
  }
  // Low forward aisle roofs, pitching toward Classon; clipped north corner.
  roof(side,[[-6.81,7.16],[-1.02,4.91]],0.09,3.22,slate)
  const p = [[7.22,5.35,-2],[10.85,5.4,-1.95],[12.52,5.89,-3.97],
    [12.46,6.17,-6.8],[9.7,7.88,-6.8],[7.23,7.92,-6.8]]
  for (let i=0;i<p.length;i++) {
    const a=p[i], b=p[(i+1)%p.length]
    f.face([a,b,[b[0],-1.4,b[2]],[a[0],-1.4,a[2]]],ash)
  }
  const nose = [10.24,6.98,-4.39]
  const peak = [9.46,7.81,-5.63]
  const end = [7.23,7.78,-5.63]
  for (const tri of [[p[0],p[1],nose],[p[0],nose,peak],[p[0],peak,end],
    [p[1],p[2],nose],[p[2],p[3],nose],[nose,p[3],p[4]],[nose,p[4],peak],
    [peak,p[4],p[5]],[peak,p[5],end]]) f.face(tri,slate)
}

function turret(f) {
  const at = (i,r,y) => [-3.34+r*Math.sin(i*Math.PI/6), y, 0.07+r*Math.cos(i*Math.PI/6)]
  for (let i=0;i<12;i++) {
    const strip = (lo,hi,r,s,color) => f.face([at(i,r,lo),at(i+1,r,lo),at(i+1,s,hi),at(i,s,hi)],color)
    strip(-1.4,13.22,1.21,1.21,i%3 ? ash : rose)
    // Carry the varied blockwork onto the visible facets behind the slit lights.
    if (i < 3 || i > 8) {
      for (let j=0;j<24;j++) {
        const y = 0.2+j*0.44
        if (y < 9.25 && y+0.44 > 8.9) continue
        strip(y,y+0.419,1.225,1.225,tones[(3*i + j*j + i*j + j) % tones.length])
      }
    }
    f.face([at(i,1.28,13.27),at(i+1,1.28,13.27),at(i,0,13.27)],lead)
    for (const h of [9.1,11.05,13.08]) {
      strip(h-0.19,h,1.21,1.32,dark)
      strip(h,h+0.12,1.32,1.32,pale)
      strip(h+0.12,h+0.19,1.32,1.2,ash)
    }
    for (const y of (i%2 ? [11.3,1.38,5.36] : [11.3])) {
      const h = y>11 ? 12.28 : y+1.41
      const a=at(i+0.29,1.23,h), b=at(i+0.71,1.23,h)
      f.face([at(i+0.29,1.23,y),at(i+0.71,1.23,y),b,a],iron)
      f.face([a,b,at(i+0.5,1.23,h+0.22)],iron)
      if (y>11) for (const s of [-1,1]) f.face([at(i+0.5+s*0.37,1.25,h),at(i+0.5,1.25,h+0.39),
        at(i+0.5,1.25,h+0.55),at(i+0.5+s*0.37,1.25,h+0.15)],pale)
    }
  }
}

// Keep the inner closure back at the tower wall. The photographed south
// opening shows stone and a narrow dark light through the arch, not door leaves.
function porch(f,x,z,side) {
  const front = z+0.62, back = z+0.03, spring = 2.48
  if (side) {
    courses(f,x-1.06,x+1.06,0,4,z,[])
    panel(f,x-0.54,1.42,x-0.23,3.31,back,pane,9.375)
    panel(f,x-0.54,2.28,x-0.23,2.35,back+0.02,iron)
  } else {
    panel(f,x-1.04,0.18,x+1.04,spring,back,iron)
    for (const a of [x-0.5,x+0.5]) {
      panel(f,a-0.46,0.26,a+0.46,spring-0.04,z+0.054,0x463332)
      panel(f,a-0.34,0.4,a+0.34,spring-0.23,z+0.078,0x302324)
    }
  }
  f.box(x-1.44,0,z-0.07,x+1.44,0.18,z+0.76,dark)
  for (const s of [-1,1]) {
    const a = x+s*1.04, b = x+s*1.58, eave = x+s*1.72
    const profile = { x, spring, side: s, radius: 1.04, rise: 1.35, segments: 8 }
    lancetHalf(f,profile,({ fan, band, spandrel },i) => {
      if (!side) fan(back,iron)
      band(0,z,0,front,dark)
      spandrel(4,front,rose)
      band(0,front,0.14,front+0.075,i%3 ? ash : pale)
      band(0.14,front+0.075,0.14,front,ash)
    })
    f.box(Math.min(a,b),0,z,Math.max(a,b),spring,front,ash)
    f.face([[a,spring,front],[b,spring,front],[b,3.26,front],[a,4,front]],rose)
    f.face([[b,spring,z],[b,spring,front],[b,3.26,front],[b,3.26,z]],dark)
    f.face([[a,4,front],[x,5.44,front],[x,4,front]],rose)
    const u = x+s*1.31
    f.box(u-0.31,2.21,z,u+0.31,2.32,front+0.06,dark)
    f.box(u-0.34,2.32,z,u+0.34,spring,front+0.12,pale)
    rakeBands(f,[eave,3.26],[x,5.64],[[-0.2,0,z+0.84,ash,slate]],{ back: z })
    f.face([[eave,3.06,z],[x,5.44,z],[x,5.44,z+0.84],[eave,3.06,z+0.84]],dark)
  }
}

// A narrow, copper-hooded vent stands clear of the taper at each quarter.
function vent(f,at,i) {
  const p = (x,y,r) => {
    const [a,,b] = at(i,r,y), angle = i*Math.PI/4
    return [a+x*Math.cos(angle),y,b-x*Math.sin(angle)]
  }
  const base = 20.29, head = 22.38, peak = 22.79
  f.face([p(-0.25,base,1.53),p(0.25,base,1.53),p(0.25,head,1.53),p(-0.25,head,1.53)],lead)
  for (const [y,r] of [[base,1.2],[head,1.53]]) {
    f.face([p(-0.37,y,r),p(0.37,y,r),p(0.37,y,1.58),p(-0.37,y,1.58)],lead)
  }
  f.face([p(-0.37,head,1.58),p(0.37,head,1.58),p(0,peak,1.58)],copper)
  for (const s of [-1,1]) {
    const a = s*0.25, b = s*0.37
    f.face([p(a,base,1.58),p(b,base,1.58),p(b,head,1.58),p(a,head,1.58)],copper)
    f.face([p(a,base,1.52),p(a,base,1.58),p(a,head,1.58),p(a,head,1.52)],lead)
    f.face([p(b,base,1.2),p(b,base,1.58),p(b,head,1.58),p(b,head,1.2)],copper,0,0.8)
    f.face([p(b,head,1.64),p(0,peak,1.64),p(0,peak,1.15),p(b,head,1.15)],copper,0,1.2)
  }
}

function tower(f) {
  const side = south(f)
  f.box(-8.06,-1.4,-5.83,-3,18.65,-0.8,rose)
  for (const [wall,x,z] of [[f,-5.53,-0.8],[side,-3.315,8.06]]) {
    courses(wall,x-2.5,x+2.5,0,18.45,z,[[x-1.06,13.2,x+1.06,17.65],
      [x-0.49,8.45,x+0.49,11.77],[x-1.5,0,x+1.5,4.6]])
    for (const a of [x-2.19,x+2.19]) pier(wall,a,z,-0.42,16.42,0.255)
    lancet(wall,x,z,13.3,16.25,0.91,1.07,'bell')
    lancet(wall,x,z,8.8,11.12,0.302,0.408)
    // The side arch skewed west of the photo opening on the tower axis.
    const entry = wall === side ? x+0.31 : x
    porch(wall,entry,z,wall === side)
    for (const h of [8.16,13.03,18.39]) wall.box(x-2.61,h,z-0.06,x+2.61,h+0.14,z+0.26,ash)
  }
  f.box(-8.19,18.57,-5.95,-2.89,18.76,-0.67,dark)
  const at = (i,r,y) => [-5.53+r*Math.sin(i*Math.PI/4),y,-3.407+r*Math.cos(i*Math.PI/4)]
  for (let i=0;i<8;i++) {
    const a=at(i,i%2 ? 3.78 : 2.675,18.76), b=at(i+1,i%2 ? 2.675 : 3.78,18.76)
    f.face([a,b,at(i+1,1.51,20.29),at(i,1.51,20.29)],lead,0,0.86+i%3*0.12)
    f.face([at(i,1.51,20.29),at(i+1,1.51,20.29),at(i,0,37)],copper,0,0.72+i%4*0.109)
    if (i%2 === 0) vent(f,at,i)
  }
}

export function draw(batch,spec) {
  const [a] = spec.ring
  // Perpendicular to the long south wall; the short east gable is slightly skew.
  const f = rowFrame(batch,a,[a[0]-10,a[1]-63],-0.68)
  nave(f)
  tower(f)
  turret(f)
  // Short iron rail across the east window, well behind the walk.
  for (const h of [0.2,1.16]) f.box(-0.25,h,0.93,7.4,h+0.054,1,iron)
  bars(f, { x: -0.23, count: 43, pitch: 0.181 }, i => {
    const w = i%7 ? 0.013 : 0.039
    return [[w,-0.36,1.27+w*3,0.94,0.98,iron]]
  })
}
