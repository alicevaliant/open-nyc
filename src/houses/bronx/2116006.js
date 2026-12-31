import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'
import { rowFrame } from '../../row-frame.js'

const granite = 0x906e65, joint = 0x674f48, grey = 0x9ea3a3, steel = 0x52616b
const light = 0xd2d6d4, dark = 0x293741, glass = 0x45687f

// Depths positive into the lot. The rolled front edge covers a recessed clerestory.
function roof({ face, box }, profile) {
  for (let i = 1; i < profile.length; i++) {
    const [a, y] = profile[i - 1], [b, top] = profile[i]
    const end = a < 4.5 ? 57.4 : 46.95
    const corner = (x, h) => [[x, y - h, -a], [x, top - h, -b]]
    face([...corner(8.18, 0), ...corner(end, 0).reverse()], light, 5)
    face([...corner(8.18, 0.85), ...corner(end, 0.85).reverse()], grey)
    for (const x of [8.18, end]) {
      face([...corner(x, 0), ...corner(x, 0.85).reverse()], light)
      face([...corner(x, 0.16), ...corner(x, 0.24).reverse()].map(([u,v,z]) => [u - 0.016,v,z]), steel)
    }
    const base = Math.max(1.7, a)
    if (b <= base) continue
    const h = y + (top - y) * (base - a) / (b - a)
    for (const x of [8.4, i < 6 ? 57.2 : 46.89]) {
      face([[x, 13.68, -base], [x, 13.68, -b], [x, top - 0.8, -b], [x, h - 0.8, -base]], b < 12 ? glass : granite, b < 12 ? 9.375 : 0)
    }
  }
  box(8.18,17.49,0.7,57.4,18.34,0.75,light)
  box(8.18,18.09,0.75,57.4,18.17,0.77,steel)
  box(8.4,13.52,-1.73,57.2,17.49,-1.7,dark,9.375)
  for (let x = 8.4; x < 57.2; x += 2.27) box(x,13.5,-1.75,x+0.066,17.52,-1.64,grey)
  for (let d = 1.7; d < 11.8; d += 1.52) box(8.32,13.65,-d-0.065,8.45,17.38+Math.max(0,d-5)*0.51,-d,grey)
  box(8.4,0,-17.88,46.95,25.04,-17.78,granite)
  // Metal screen higher than the plant deck, not a solid extra floor.
  box(46.95,0,-14.2,60.81,23.41,-4.12,grey,5)
  box(46.95,23.4,-14.2,47.3,26.62,-4.1,grey)
  box(46.95,23.4,-4.42,60.81,26.62,-4.1,light)
  box(57.3,23.4,-14.2,60.81,26.62,-4.42,grey)
  for (let h=23.6; h<26.6; h+=0.22) box(46.95,h,-4.11,60.81,h+0.055,-4.02,steel)
  for (let x=47; x<60.81; x+=1.93) box(x,23.42,-4.12,x+0.05,26.63,-3.97,light)
}

// Three narrow ground bays beneath the projecting corner are stone, not glass.
const plinthStart = 8.4 + 3 * 41.2 / 36

function serviceWing(f) {
  const { box } = f
  // Build around the apertures so each has full stone jambs, head and sill.
  box(0,-0.46,-1.92,0.4,3.7,0,granite)
  box(5.95,-0.46,-1.92,8.4,3.7,0,granite)
  box(0,3.7,-1.92,8.4,5.4,0,granite)
  box(8.4,2.38,-1.75,10.6,3.8,0,granite)
  box(10.6,-0.46,-1.75,plinthStart,3.8,0,granite)
  box(0,5.4,-0.32,8.4,6.12,0,granite)
  box(0,6.12,-0.34,8.4,6.21,0.05,joint)
  for (const [l,y,r] of [[5.95,1.2,8.4],[5.95,2.38,plinthStart],[0,3.7,plinthStart],[0,4.9,8.4]]) {
    panel(f,l,y,r,y+0.045,0.035,0x795b52)
  }
  for (let i=1; i<7; i++) {
    const x=1.2*i
    panel(f,x,3.75,x+0.045,6.12,0.03,0x795b52)
  }

  // Shutter in a deep pocket; the five dark lights interrupt the slats.
  panel(f,0.4,-0.46,5.95,3.7,-0.32,steel)
  for (let i=0; i<18; i++) {
    const y=0.2*i
    if (y<1.37 || y>1.67) panel(f,0.4,y,5.95,y+0.03,-0.285,0x42525d)
  }
  for (let i=0; i<5; i++) {
    const x=1.1+1.03*i
    box(x-0.34,1.33,-0.32,x+0.34,1.71,-0.25,dark)
    panel(f,x-0.28,1.38,x+0.28,1.66,-0.21,0x1c2b33,9.375)
  }
  panel(f,8.4,-0.46,10.6,2.38,-0.19,grey)
  panel(f,9.48,0,9.52,2.38,-0.16,steel)
  bars(f,{ x:9.39, count:2, pitch:0.22 },[[0.023,0.88,1.2,-0.19,-0.09,steel]])

  box(10.15,3.03,0,10.77,3.67,0.045,dark)
  for (let i=1; i<5; i++) {
    const y=3.03+0.13*i
    box(10.15,y,0.045,10.77,y+0.035,0.09,steel)
  }

  // The ribbon in the setback has a horizontal rail across all the lights.
  const sill=6.89, head=7.97
  box(0,5.39,-1.92,8.4,sill,-1.56,granite)
  box(0,head,-1.92,8.4,10.16,-1.56,granite)
  box(0,sill,-1.92,0.24,head,-1.56,granite)
  box(7.02,sill,-1.92,8.4,head,-1.56,granite)
  panel(f,0.24,sill,7.02,head,-1.82,glass,9.375)
  bars(f,{ x:1.28, count:5, pitch:1.36 },[[0.04,sill,head,-1.82,-1.73,grey]])
  box(0.24,7.33,-1.82,7.02,7.41,-1.72,grey)
}

function wings({ face, box }) {
  // Tapering back lot: low court behind the left wing and a high terrace on the diagonal.
  const rear = [[0.34,24.05],[17.14,23.91],[19.71,27.32],[60.79,14.1]]
  const cap = (points,h) => {
    face(points.map(([x,d]) => [x,h,-d]), grey, 5)
    for (let i=0; i<points.length; i++) {
      const [x,d]=points[i], [r,e]=points[(i+1)%points.length]
      face([[x,-0.46,-d],[r,-0.46,-e],[r,h,-e],[x,h,-d]],granite)
    }
  }
  cap([[0.34,17.87],[17.14,17.87],rear[1],rear[0]],4.12)
  cap([[17.14,17.88],[49.04,17.88],rear[2],rear[1]],21.73)
  cap([[46.95,14.2],[60.48,14.2],[49.04,17.88],[46.95,17.88]],23.41)
  cap([[29.08,15.18],[39.1,15.18],[39.1,21.08],[29.08,23.86]],26.4)
  box(0,-0.46,-17.87,8.4,9.26,-1.92,granite)
  box(0,9.25,-17.87,0.38,10.16,-1.92,granite)
  box(0,9.25,-17.87,8.4,10.16,-15.24,granite)
  box(8.4,-0.46,-17.87,46.95,13.76,-1.75,granite)
  box(46.95,-0.46,-4.12,60.89,13.76,-1.75,granite)
  // Punched strips on the north wing.
  box(49.6,-0.46,-1.79,60.89,13.76,0,granite)
  for (let x=50.6; x<60.89; x+=1.28) box(x,0,0,x+0.014,13.76,0.014,joint)
  for (let y=1.04; y<13.76; y+=1.06) box(49.6,y,0,60.89,y+0.019,0.015,joint)
  box(58.9,-0.12,0,59.62,2.38,0.084,grey)
  for (const h of [5.42,10.15]) {
    box(49.62,h,0,56.54,h+1.29,0.052,glass,9.375)
    for (let i=1; i<5; i++) box(49.6+1.38*i,h,0,49.69+1.38*i,h+1.29,0.106,grey)
    box(57.82,h,0,59.34,h+1.29,0.055,dark,9.375)
  }
}

function curtain({ box,face }, rows) {
  // A projecting glazed box with a wraparound left return and strong alternate fins.
  for (let i=1; i<rows.length; i++) {
    const low=rows[i-1], high=rows[i], major=i%2===1
    const shade=[0x476574,0x426782,0x4b7187,0x416680,0x476987][(i-1)>>1]
    face([[8.4,low,1],[49.6,low,1],[49.6,high,1],[8.4,high,1]],shade,9.375)
    const bottom=high-(major ? 0.13 : 0.03), metal=major ? steel : grey
    for (const x of [8.34,49.6]) {
      face([[x,low,1],[x,low,-1.75],[x,high,-1.75],[x,high,1]],glass,9.375)
    }
    box(49.52,bottom,-1.75,49.68,high+0.023,1,metal)
    // Above the lower roof the blue return continues to the clerestory's stone break.
    if (high>9.26) {
      const y=Math.max(low,9.26)
      face([[8.34,y,-1.75],[8.34,y,-8.5],[8.34,high,-8.5],[8.34,high,-1.75]],glass,9.375)
    }
    const left=major ? 8.11 : 8.24
    box(left,bottom,high>9.26 ? -8.5 : -1.75,8.46,high+0.023,1,metal)
    box(left,bottom,1,49.68,high+0.023,major ? 1.34 : 1.24,metal)
  }
  for (const d of [1,3,5,7,8.5]) {
    box(8.26,d===1 ? 6.2 : 9.26,-d-0.04,8.41,13.88,-d+0.04,grey)
  }
  box(8.25,13.84,-8.5,8.43,13.92,-1.75,light)
  for (let i=0; i<=18; i++) {
    const x=8.4+41.2*i/18
    box(x-(i ? 0.034 : 0.09),4.45,0.94,x+0.034,13.88,1.108,i%2?steel:grey)
  }
  box(8.25,13.84,-1.75,49.62,13.92,1.14,light)
  box(8.34,3.8,-1.75,49.62,4.46,2.32,grey)
  box(8.42,4.32,2.32,49.61,4.47,2.39,light)
  box(plinthStart,-0.46,-1.75,49.6,3.8,-0.21,dark,9.375)
  for (let i=3; i<36; i++) {
    const x=8.4+41.2*i/36
    box(x,0,-0.23,x+0.065,3.79,-0.08,grey)
  }
  box(plinthStart,-0.36,-0.2,36.02,1.23,0,granite)
  box(plinthStart,1.21,-0.2,36.1,1.33,0.17,light)
  box(44.62,-0.32,-0.19,49.6,3.8,0,steel)
  for (let i=0; i<7; i++) {
    const x=36.06+i*1.42
    box(x,0,-0.2,x+0.095,2.69,0.11,light)
    if (i<6) box(x+0.29,0.93,-0.18,x+0.34,1.42,0.16,light)
  }
  box(36,2.63,-0.2,44.7,2.75,0.14,light)
  box(35.82,2.96,-0.17,44.91,3.14,1.25,grey)
  // A narrow red vertical standard stands off the north part of the blue wall.
  box(39.4,13.26,1,39.52,13.37,3.1,steel)
  box(39.4,4.87,1.42,39.52,13.28,3.04,0xb93d29)
  box(39.4,4.91,1.42,39.53,6.03,3.04,0xdd852b)
}

export function draw(batch, {ring,fit}) {
  const f=rowFrame(batch,ring[0],ring[1],-0.68)
  wings(f)
  serviceWing(f)
  roof(f,fit.profile)
  curtain(f,fit.courses)
}
