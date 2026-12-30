import { rowFrame } from '../../row-frame.js'

const brick = 0x8f5048, flank = 0x80433d, belt = 0x693936, coping = 0x8b817b
const glass = 0x536370, trim = 0xc1b7a7, frame = 0x443539

// x increases toward 71st Street. Depth is measured east from the base wall.
function west({ face }, l, r, y, h, d, color, kind = 0) {
  face([[l,y,-d], [r,y,-d], [r,h,-d], [l,h,-d]], color, kind)
}

function opening(f, x, y, width, d, height = 1.84) {
  const a = x - width / 2, b = x + width / 2, low = y - height / 2, high = y + height / 2
  west(f, a-0.09, b+0.09, low-0.14, high+0.11, d-0.045, frame)
  west(f, a, b, low, high, d-0.09, glass, 9.375)
  west(f, a-0.09, b+0.09, low-0.12, low, d-0.14, trim)
  west(f, a, b, high-0.43, high-0.37, d-0.14, frame)
}

function podium(f, base) {
  // Keep the slight map shear at the river end. This level is hidden in the photograph.
  const p = (i,y) => [[0,y,0], [f.length,y,0], [f.length-0.044,y,-38.289], [-0.044,y,-38.289]][i]
  f.face([0,1,2,3].map(i => p(i,base)), coping)
  for (let i = 0; i < 4; i++) {
    const j = (i+1)%4
    for (const [y,h,tint] of [[-0.56,1.12,coping], [1.12,base-0.38,brick], [base-0.38,base,trim]]) {
      f.face([p(i,y),p(j,y),p(j,h),p(i,h)], tint, 0, [1,0.85,0.77,0.96][i])
    }
  }
}

function shaft(f, fit) {
  const { base, shoulder, pitch, axes, widths } = fit
  // Adjacent terrace strips, each closed at the shoulder. Both long faces
  // jog: the north pilasters reach the end of the block later than the south.
  const strips = [
    [9.64,27.7,0,3.4], [6.66,27.7,3.4,4.75], [6.66,25.2,4.75,9.8],
    [4.8,26.24,9.8,18.6], [5.4,24.19,18.6,29.95], [6.85,22.06,29.95,37.61],
  ]
  for (const [i,[l,r,d,end]] of strips.entries()) {
    const cap = [[l,shoulder,-d], [r,shoulder,-d], [r,shoulder,-end], [l,shoulder,-end]]
    f.face(cap, coping)
    const [a,b] = strips[i-1] ?? [l,r]
    if (!i) west(f,l,r,base,shoulder,d,brick)
    else {
      if (l !== a) west(f,l,a,base,shoulder,d,flank)
      if (r !== b) west(f,r,b,base,shoulder,d,flank)
    }
    for (const sign of [-1,1]) {
      const x = sign < 0 ? l : r
      const panel = (a,b,y,h,z,color,kind=0) => {
        const u = x+sign*z
        f.face([[u,y,-a], [u,y,-b], [u,h,-b], [u,h,-a]], color, kind, sign<0?0.91:0.82)
      }
      panel(d,end,base,shoulder,0,flank)
      const n = Math.floor((end-d)/2.54)
      for (let j = 0; j < n; j++) {
        const t = d+(j+0.5)*(end-d)/n
        for (let row = 0; row < 34; row++) {
          const y = 124-row*pitch
          panel(t-0.7,t+0.7,y-1.05,y+0.94,0.055,frame)
          panel(t-0.61,t+0.61,y-0.92,y+0.84,0.104,glass,9.375)
        }
      }
    }
  }
  west(f,6.85,22.06,base,shoulder,37.61,flank)
  for (let row = 0; row < 34; row++) {
    const y = 124-row*pitch
    for (let i = 0; i < axes.length; i++) {
      const d = [9.8,3.4,0,0,0,0][i]
      opening(f,axes[i],y+[0.71,-0.73,0,0,0,0][i],widths[i],d)
    }
    // A slim projecting stack beyond the continuous red pier.
    f.box(26.58,y-1.36,-1.09,27.86,y-1.12,0.53,belt)
    for (const x of [8.54,11.72,14.51,17.33,20.51])
      west(f,x-0.72,x+0.72,y-0.95,y+0.95,37.7,glass,9.375)
  }
  f.box(9.55,shoulder-0.31,-0.16,27.77,shoulder+0.04,0.18,belt)
}

function terraces(f, { shoulder, high }) {
  // Horizontal ledges read in the laser profile. Split the last mechanical
  // level into two raised heads instead of continuing occupied floors.
  const plan = [
    [5.08,24.97,0.98,35.75], [5.8,24.44,1.89,32.86],
    [6.19,24.32,2.13,30.65], [6.76,24.1,3.97,26.59],
    [6.98,23.15,5.48,22.27],
  ]
  for (const [i,[l,r,d,end]] of plan.entries()) {
    const y = i ? high[i-1] : shoulder, h = high[i]
    f.box(l,y,-end,r,h-0.27,-d,brick)
    f.box(l-0.13,h-0.27,-end-0.13,r+0.13,h,-d+0.16,belt)
    if (i === 4) continue
    const centre = (y+h)/2
    for (const x of [7.74,10.26,13.93,19.78,22.48]) opening(f,x,centre,x===19.78?2.7:1.36,d,2.25)
    f.box(12.95,y+0.14,-d-0.02,22.68,y+0.78,-d+1.24,flank)
    f.box(12.89,y+0.78,-d+1.09,22.74,y+1,-d+1.36,trim)
    for (const sign of [-1,1]) for (let j = 0; j < 6; j++) {
      const t = d+1.57+j*2.86
      const x = sign<0 ? l-0.08 : r+0.08
      f.face([[x,y+0.85,-t],[x,y+0.85,-t-1.52],[x,h-0.86,-t-1.52],[x,h-0.86,-t]],glass,9.375)
    }
  }
  for (const [l,r,d,h] of [[7.16,10.52,11.19,156.65],[11.85,20.18,8.96,high[5]]]) {
    f.box(l,high[4],-17.91,r,h-0.22,-d,flank)
    f.box(l-0.07,h-0.22,-17.98,r+0.07,h+0.015,-d+0.07,coping)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m,ring[0],ring[1],-0.68)
  podium(f,fit.base)
  shaft(f,fit)
  terraces(f,fit)
}
