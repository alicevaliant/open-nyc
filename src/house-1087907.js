import { rowFrame } from './row-frame.js'

// Western lot only. The long dark ribbons continue across the lot line in
// the High Line photograph; the inclined east wing belongs to the next BIN.
const charcoal = 0x242935, seam = 0x151b25, silver = 0xd7e0df, zinc = 0xadb9c1
const aluminum = 0x82929d, roof = 0x727d84, shade = 0x343f4c
const panes = [0x678291, 0x45646f, 0x839b9c, 0x95aaac]

function panel({face},l,y,r,h,z,color,kind=0) {
  face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function ribbon(f, l, r, y, h, z, row, light) {
  const {box,face}=f
  const frame=light ? aluminum : seam
  const back=z-0.165
  const stops=light ? [l, l+0.66, 5.32, 6.32, r] : [l, 0.91, 4.69, 5.48, 6.34, r]
  for(let i=1; i<stops.length; i++) {
    const a=stops[i-1], b=stops[i]
    const color=light ? [0x75979b,0x8da8a3,0x6d898a,0x829c9e][i-1] : panes[(i+row)%4]
    panel(f,a,y,b,h,back,color,9.375)
    if(i>1) box(a-0.029,y,back,a+0.029,h,z-0.055,frame)
  }
  for (const x of [l,r]) {
    face([[x,y,z],[x,h,z],[x,h,back],[x,y,back]],shade)
    box(x-0.047,y,back,x+0.047,h,z+0.021,frame)
  }
  for (const t of [y,h]) box(l,t-0.038,back,r,t+0.038,z+0.026,frame)
  box(l,y-0.041,z,r,y+0.012,z+0.047,aluminum)
}

function front(f) {
  const {box,face,length:w}=f
  // A dark recess below the seven residential strips. The canopy, a pole
  // and foliage cut off the lobby; don't infer a door or a tenant here.
  box(0,-0.45,-1.15,0.61,3.28,0,charcoal)
  box(0.6,-0.45,-1.17,w,3.28,-0.75,seam)
  box(0.61,-0.08,-0.77,w,0.04,0,shade)
  box(0.61,3.25,-0.76,w,3.34,-0.02,shade)
  box(2.76,3.12,-0.08,w,3.48,1.02,shade)
  box(2.76,3.46,0,w,3.51,1.04,aluminum)
  let low=3.28
  for(let i=0;i<7;i++) {
    const y=4.32+3.16*i, h=y+1.96
    panel(f,0,low,w,y,0,charcoal)
    panel(f,0,y,0.27,h,0,charcoal)
    panel(f,w-0.064,y,w,h,0,charcoal)
    ribbon(f,0.27,w-0.06,y,h,0,i,false)
    for (let x=0.86;x<w;x+=1.07) panel(f,x,low,x+0.014,y,0.009,seam)
    low=h
  }
  panel(f,0,low,w,27.16,0,charcoal)
  box(0,27.09,-0.77,w,27.16,0.047,aluminum)
  panel(f,0,26.09,w,27.12,-0.73,shade)
  for(let i=0;i<3;i++) {
    const h=28.76+i*3.23, y=h-1.95
    const l=0.07, r=7.85
    panel(f,l,i ? y-1.28 : 26.05,r,y,-4.9,silver)
    panel(f,l,y,1.35,h,-4.9,silver)
    panel(f,r-0.064,y,r,h,-4.9,silver)
    ribbon(f,1.35,r-0.06,y,h,-4.9,i,true)
    panel(f,l,h-0.024,1.35,h,-4.89,zinc)
  }
  panel(f,0.07,35.22,7.85,37.74,-4.9,silver)
  panel(f,0.07,36.88,7.85,37.74,-5.52,aluminum)
  box(0.07,37.66,-5.54,7.85,37.74,-4.85,zinc)
  for(const y of [36.01,37.42])panel(f,0.07,y,7.85,y+0.023,-4.89,zinc)
  face([[0,26.1,-0.2],[w,26.1,-0.2],[7.85,26.1,-4.9],[0.07,26.1,-4.9]],roof,5)
}

function west({face}) {
  // The color boundary follows the kink above the blank party wall.
  const p=(z,y,offset=0)=>[-0.014*z-offset,y,z]
  const edge=[[0,27.16],[-4.9,27.16],[-6.93,23.05],[-11.65,23.05]]
  for(let i=1;i<edge.length;i++) {
    const [z,y]=edge[i-1],[b,h]=edge[i]
    face([p(z,-0.45),p(z,y),p(b,h),p(b,-0.45)],charcoal)
    if(i>1) face([p(z,y),p(z,37.74),p(b,37.74),p(b,h)],silver)
  }
  function rule(z,b,y,color) {
    face([p(z,y,0.018),p(z,y+0.026,0.018),p(b,y+0.026,0.018),p(b,y,0.018)],color)
  }
  for(let i=0;i<7;i++)rule(0,-11.65,3.89+3.16*i,seam)
  for(const y of [27.9,28.76,29.12,31.99,32.4,35.22,35.57,37.29])rule(-4.9,-11.65,y,aluminum)
  for(const y of [23.41,25.37,26.22])rule(-6.96,-11.65,y,zinc)
  for(let j=0;j<11;j++) {
    const z=-0.67-j*1.01
    face([p(z,0,0.015),p(z,22.88,0.015),p(z-0.016,22.88,0.015),p(z-0.016,0,0.015)],seam)
  }
  for(let j=0;j<5;j++) {
    const z=-5.5-j*1.35,y=z>-6.93?27.15:23.05
    face([p(z,y,0.016),p(z,37.69,0.016),p(z-0.021,37.69,0.016),p(z-0.021,y,0.016)],zinc)
  }
}

function back({box,face,length:w}) {
  face([[0.16,-0.43,-11.65],[8.05,-0.43,-11.65],[8.05,37.74,-11.65],[0.16,37.74,-11.65]],zinc)
  face([[w,-0.43,0],[w,27.16,0],[7.85,27.16,-4.9],[7.85,-0.43,-4.9]],charcoal)
  face([[7.85,-0.43,-4.9],[7.85,37.74,-4.9],[8.05,37.74,-11.65],[8.05,-0.43,-11.65]],zinc)
  // Low rear returns, separated from the principal roof by over 30 metres.
  const rim=[[0.16,3.83,-11.64],[8.05,3.83,-11.64],[8.12,5.83,-14.59],[0.21,5.83,-14.99]]
  face(rim,roof,5)
  for(let j=0;j<3;j++) {
    const p=rim[j+1],q=rim[(j+2)%4]
    face([p,q,[q[0],-0.44,q[2]],[p[0],-0.44,p[2]]],shade)
  }
  face([[0.07,36.9,-5.09],[7.85,36.9,-5.09],[8.05,36.9,-11.65],[0.16,36.9,-11.65]],roof,5)
  box(0.16,36.87,-11.65,8.05,37.74,-11.27,aluminum)
  box(0.14,36.87,-11.28,0.84,37.74,-5.53,zinc)
  box(0.07,26.05,-4.89,0.87,27.14,-0.71,charcoal)
  box(1.02,36.86,-10.38,2.03,40.05,-8.31,shade)
  box(1,39.98,-10.4,2.05,40.13,-8.29,aluminum)
  for(const x of [1.27,1.74]) {
    box(x-0.095,40.09,-8.7,x+0.095,41.34,-8.49,silver)
    box(x-0.13,41.22,-8.74,x+0.13,41.39,-8.45,seam)
  }
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  front(f)
  west(f)
  back(f)
}
