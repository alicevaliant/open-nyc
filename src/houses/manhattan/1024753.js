import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { roundel } from '../../kit/roundels.js'
import { turned } from '../../kit/profiles.js'

// 261 West 47th Street. Architectural fabric only; leave the projecting
// advertising, lettering and changing displays out of the reconstruction.
const brick = 0xe2ded3, stone = 0xd3c4b4, light = 0xefe3d3, joint = 0x998b81
const shadow = 0x726660, dark = 0x302f32, steel = 0x968f85, pane = 0x50626a
const roof = 0x706c67, side = 0x998c7f

function entrance(f) {
  const {box,face,length:w} = f
  const l = 5.5, r = 14.42, h = 3.28
  // Ashlar piers in front of a darker, inset bank of doors.
  for (const [a,b] of [[0,l],[r,w]]) {
    box(a,-0.42,-0.98,b,0.75,0.065,joint)
    box(a,0.75,-0.98,b,4.58,0,shadow)
    // Eleven courses read at the east corner. Return the stones to the
    // joint bed so the cut edges show from along the sidewalk.
    for (let j=0; j<11; j++) {
      const y = 0.76+j*0.33
      for (let end=b+(j%2)*0.36; end>a; end-=0.72) {
        const left=Math.max(a,end-0.70), right=Math.min(b,end)
        panel(f,left,y,right,y+0.31,0.052,brick)
        rectReveal(f,left,y,right,y+0.31,{from:0.052,to:0,color:stone,light:[0.58,0.84,1,0.75]})
      }
    }
  }
  box(l,h,-1,r,4.58,0,stone)
  panel(f,l,-0.41,r,h,-0.94,dark)
  face([[l,0,0],[r,0,0],[r,0,-0.95],[l,0,-0.95]],joint)
  for (let i=0; i<8; i++) {
    const a = 5.76+i*1.05
    box(a,0,-0.96,a+1.025,2.64,-0.8,0x453d37)
    panel(f,a+0.085,0.24,a+0.95,2.48,-0.774,pane,9.375)
    for (const y of [0.53,1.13,1.98]) box(a+0.085,y,-0.81,a+0.95,y+0.047,-0.735,dark)
    box(a+0.25,0.96,-0.78,a+0.79,1.02,-0.64,steel)
  }
  for (const [a,b] of [[1.29,2.83],[2.98,4.58],[15,16.31],[16.45,17.73]]) {
    box(a,0.78,0,b,3.04,0.18,dark)
    panel(f,a+0.084,0.88,b-0.084,2.94,0.19,0x564f4a)
    box(a-0.06,0.74,0,b+0.06,0.84,0.22,steel)
  }
  box(18.48,0,0,19.62,2.55,0.09,joint)
  panel(f,18.8,0.8,19.36,1.72,0.107,dark)
  box(18.37,1.76,0.03,19.76,2.7,0.25,dark)
}

function canopy({box}) {
  // The scan supports the projection and top surface of the canopy.
  box(5.83,3.58,-0.03,16.99,4.29,3.51,steel)
  box(5.78,3.55,-0.04,17.04,3.64,3.55,dark)
  box(5.78,4.27,-0.02,17.04,4.35,3.55,0xc6c5c0)
  for (let j=0; j<28; j++) {
    const x=5.85+0.397*j
    box(x,3.64,3.5,x+0.386,4.27,3.525,j%3===0 ? 0x989e9b : 0xb3b3ab)
  }
  // The alternating metal strips run back along the exposed east end.
  for (let j=0; j<9; j++) {
    const z=0.06+0.383*j
    box(16.98,3.64,z,17.02,4.27,z+0.37,j%2 ? 0x989e9b : 0xb3b3ab)
  }
}

function upperLights(f) {
  const {box,face,length:w} = f
  const bottom=4.67, top=6.47, centers=[3.45,7.02,9.42,11.69,13.98,17.44]
  panel(f,0,4.58,w,bottom,0,brick)
  panel(f,0,top,w,7.16,0,brick)
  panel(f,0,11.91,w,16.32,0,brick)
  let last=0
  for (const x of centers) {
    const l=x-0.46, r=x+0.46
    panel(f,last,bottom,l,top,0,brick)
    last=r
    for (const p of [l,r]) {
      face([[p,bottom,0],[p,top,0],[p,top,-0.21],[p,bottom,-0.21]],shadow)
      box(p-0.104,bottom,-0.15,p+0.104,6.86,0.168,stone)
    }
    box(l-0.26,top,-0.22,r+0.26,6.83,0.13,stone)
    box(l-0.22,4.58,-0.23,r+0.22,4.74,0.25,stone)
    box(x-0.155,6.57,0.12,x+0.155,7.16,0.24,light)
    for (let j=0; j<4; j++) {
      const y=6.58+j*0.135
      face([[x-0.14,y+0.13,0.26],[x,y,0.26],[x+0.14,y+0.13,0.26]],joint)
    }
    // The right-hand field appears closed where visible around the pole.
    panel(f,l,bottom,r,top,-0.21,x>17 ? joint : pane,x>17 ? 0 : 9.375)
    if (x>17) continue
    for (const dx of [-0.21,0,0.21]) box(x+dx-0.018,bottom,-0.215,x+dx+0.018,top,-0.09,stone)
    for (const y of [5.13,5.57,6.01]) box(l,y,-0.21,r,y+0.044,-0.055,light)
  }
  panel(f,last,bottom,w,top,0,brick)
}

function ring({face},x,y,z,r,rad,c,n=24) {
  const point=(i,d)=>[x+d*Math.cos(2*Math.PI*i/n),y+d*Math.sin(2*Math.PI*i/n),z]
  for (let i=0; i<n; i++)
    face([point(i,r),point(i,rad),point(i+1,rad),point(i+1,r)],c)
}

function pilaster(f,x) {
  const {box,face}=f
  box(x-0.49,4.77,0,x+0.49,12.68,0.19,stone)
  for (const y of [4.82,5.04,12.54]) box(x-0.568,y,0,x+0.568,y+0.09,0.27,light)
  // Cut the channels between narrow fillets; the drum joints show most
  // distinctly on the flat lands, not as dark bars across the full shaft.
  const strip=(a,d,b,e,color,shade)=>face([[a,5.13,d],[b,5.13,e],
    [b,12.54,e],[a,12.54,d]],color,0,shade)
  strip(x-0.49,0.19,x-0.49,0.27,stone,0.78)
  strip(x+0.49,0.19,x+0.49,0.27,stone,0.83)
  for (let j=-4; j<=3; j++) {
    const p=x+j*0.132
    const a=j===-4 ? x-0.49 : p+0.044, b=j===3 ? x+0.49 : p+0.088
    strip(a,0.27,b,0.27,light,1)
    for (let y=5.55; y<12.5; y+=0.51) panel(f,a,y,b,y+0.017,0.273,joint)
    if (j===-4) continue
    strip(p-0.044,0.27,p-0.03,0.223,stone,0.72)
    strip(p-0.03,0.223,p,0.207,stone,0.87)
    strip(p,0.207,p+0.03,0.223,stone,0.94)
    strip(p+0.03,0.223,p+0.044,0.27,stone,1)
  }
  box(x-0.51,12.64,0,x+0.51,13.43,0.25,shadow)
  for (let j=-2; j<=2; j++) {
    const a=x+0.196*j,b=x+0.274*j
    face([[a-0.067,12.65,0.27],[a+0.064,12.65,0.27],[b+0.114,13.32,0.44],[b-0.122,13.32,0.44]],stone)
    ring(f,b,13.23,0.45,0.045,0.123,light,10)
  }
  box(x-0.71,13.37,0,x+0.71,13.51,0.49,light)
}

// The sides of the blind panels break inward at each corner. Retain a
// continuous brick bond across the recess, behind the little stepped keys.
function blindPanel(f,l,r) {
  const bottom=7.16, top=11.91
  panel(f,l,bottom,r,top,-0.085,brick,brickFace,0.93)
  rectReveal(f,l,bottom,r,top,{to:-0.085,color:joint,light:[1.1,0.95,0.7,0.84]})
  f.box(l,7.07,0,r,bottom,0.08,stone)
  f.box(l,top,0,r,12,0.08,stone)
  for (const x of [l,r]) {
    const edge=x===l ? x-0.085 : x
    f.box(edge,7.07,0,edge+0.085,12,0.08,stone)
    const a=x===l ? x : x-0.32
    for (const y of [bottom,top-0.32]) {
      f.box(a,y,-0.085,a+0.32,y+0.32,0.065,stone)
      f.box(a-0.025,y+0.11,0.06,a+0.345,y+0.21,0.135,light)
    }
  }
}

// The two outer wreaths stand proud of rectangular tablets. Model their
// rounded section, not the individual leaves or the occluded iconography.
function wreath(f,x) {
  f.box(x-0.97,12.34,0.08,x+0.97,13.17,0.14,joint)
  f.box(x-0.91,12.4,0.135,x+0.91,13.11,0.18,brick)
  roundel(f,{x,y:12.7,segments:24},({radial})=>{
    radial(0.34,0.08,0.36,0.3,shadow)
    radial(0.36,0.3,0.46,0.405,0xbbaea0)
    radial(0.46,0.405,0.54,0.32,light)
    radial(0.54,0.32,0.59,0.08,shadow)
  })
  f.box(x-0.11,12.49,0.17,x+0.11,13.23,0.32,stone)
}

// Shallow diagonal cuts along the belt below the lights. Only the east
// end is clear of the canopy and street furniture in the oblique view.
function belt(f) {
  const {box,face,length:w}=f
  box(0,4.38,-0.08,w,4.49,0.18,joint)
  box(0,4.49,-0.1,w,4.55,0.39,stone)
  box(0,4.55,-0.08,w,4.74,0.29,shadow)
  box(0,4.74,-0.1,w,4.79,0.44,light)
  for (let j=0; j<68; j++) {
    const a=j*w/68, b=(j+1)*w/68
    const l=[a,4.55,0.38], r=[b-0.14,4.55,0.38]
    const t=[b,4.74,0.38], s=[a+0.14,4.74,0.38]
    face([l,r,t,s],stone)
    face([r,[r[0],4.55,0.29],[b,4.74,0.29],t],joint)
    face([l,[a,4.55,0.29],[s[0],4.74,0.29],s],light)
  }
}

function relief(f) {
  const {box,length:w}=f
  for (const x of [1.38,5.14,15.6,19.13]) pilaster(f,x)
  let last=0
  for (const [l,r] of [[2.2,4.44],[5.98,14.87],[16.32,18.44]]) {
    panel(f,last,7.16,l,11.91,0,brick)
    blindPanel(f,l,r)
    last=r
    box(l,12.13,0,r,13.31,0.082,stone)
    if (r-l>3) {
      panel(f,l+0.17,12.48,r-0.17,13.15,0.093,joint)
      panel(f,l+0.22,12.53,r-0.22,13.1,0.107,stone)
    } else wreath(f,(l+r)/2)
  }
  panel(f,last,7.16,w,11.91,0,brick)
  belt(f)
  for (const [y,t,z,c] of [[13.5,13.65,0.33,light],[13.65,14.48,0.14,stone],[14.47,14.63,0.47,light],
    [14.63,14.91,0.29,shadow],[14.91,15.13,0.81,stone],[15.13,15.23,0.83,light],
    [16.21,16.32,0.2,stone]]) box(0,y,-0.1,w,t,z,c)
  // Repeated rectangular pockets seen from below the projecting lip.
  box(0,14.79,0.69,w,14.92,0.79,light)
  for (let i=0; i<=40; i++) {
    const x=(w-0.08)*i/40
    box(x,14.76,0.28,x+0.08,14.92,0.71,stone)
  }
  for (let i=0; i<9; i++) {
    const x=1.25+2.2*i
    ring(f,x,14.045,0.16,0.19,0.29,joint)
    ring(f,x,14.045,0.19,0.07,0.15,light,12)
    if (i<8) {
      panel(f,x+0.39,13.87,x+1.81,14.23,0.168,joint)
      for (let j=0; j<6; j++) {
        const a=x+0.44+0.226*j
        f.face([[a,14.19,0.18],[a+0.09,14.19,0.18],[a+0.21,13.92,0.18],[a+0.12,13.92,0.18]],light)
      }
    }
  }
  for (const l of [2,16.04]) {
    panel(f,l,15.23,l+2.49,16.21,0.02,shadow)
    for (let j=0; j<10; j++) {
      const x=l+0.249*(j+0.5)
      turned(f,x,0.104,{color:light,segments:8,profile:[
        [15.22,0.063],[15.36,0.05],[15.46,0.093],
        [15.57,0.093],[16.02,0.05],[16.12,0.09],[16.22,0.09],
      ]})
    }
  }
}

function mass(f) {
  const {box,face,length:w} = f
  // Vertices in the street frame. The east return starts behind the main front.
  const edge=[[0,0],[w,0],[20.2,-1.62],[22.84,-1.5],[23.11,-32.49],
    [4.94,-37.61],[4.84,-33.96],[-0.25,-34.82]]
  const p=(a,y)=>[a[0],y,a[1]]
  const wall=(a,b,h,y=-0.42)=>face([p(a,y),p(b,y),p(b,h),p(a,h)],side)
  for (let i=1; i<8; i++) wall(edge[i],edge[(i+1)%8],7.35)
  // Stop the internal low deck behind the three new blind recesses.
  face([[0,7.35,-0.1],[w,7.35,-0.1],p(edge[2],7.35),p(edge[7],7.35)],roof,5)
  for (const poly of [[7,2,3,6],[6,3,4,5]])
    face(poly.map(i=>p(edge[i],7.35)),roof,5)
  wall(edge[1],edge[2],16.32,7.35)
  wall(edge[2],edge[3],11.2,7.35)
  wall(edge[3],[22.88,-6.2],11.2,7.35)
  face([p(edge[2],11.2),p(edge[3],11.2),[22.88,11.2,-6.2],[20.2,11.2,-6.2]],roof,5)
  wall([20.2,-1.62],[20.2,-6.2],15.6,7.35)
  wall([-0.24,-33.9],[0,0],15.32,7.35)
  face([[0,15.32,0],[0,16.32,0],[-0.01,16.32,-1.62],[-0.01,15.32,-1.62]],side)
  face([[0,16.32,0],[w,16.32,0],[20.2,16.32,-1.62],[-0.01,16.32,-1.62]],brick,5)
  wall([-0.01,-1.62],[20.2,-1.62],16.32,15.2)

  // Cross-sections of the hip, ridge and near-flat outer strips. Ridge
  // shifts east with depth where the two fitted gradients meet.
  const a=[[-0.01,15.32,-1.62],[5.6,15.46,-1.62],[10.8,16.1,-1.62],
    [19.5,15.37,-1.62],[20.2,15.37,-1.62]]
  const b=[[-0.04,15.32,-6.2],[5.6,16.24,-6.2],[11.66,18.49,-6.2],
    [19.5,15.48,-6.2],[20.2,15.48,-6.2]]
  const c=[[-0.14,15.32,-19.7],[5.6,15.54,-19.7],[13.52,18.49,-19.7],
    [19.5,16.21,-19.7],[20.2,16.21,-19.7]]
  for (const [u,v] of [[a,b],[b,c]])
    for (let j=0; j<4; j++) face([u[j],u[j+1],v[j+1],v[j]],roof,5)
  face([b[4],[22.88,15.48,-6.2],[23,16.21,-19.7],c[4]],roof,5)
  wall([20.2,-6.2],[22.88,-6.2],15.48,7.35)
  face([[22.88,7.35,-6.2],[23,7.35,-19.7],[23,16.21,-19.7],[22.88,15.48,-6.2]],side)

  const stage=[[-0.14,-19.7],[23,-19.7],[23.08,-29.61],[4.5,-33.73],[-0.24,-33.9]]
  wall([4.5,-19.7],stage[1],20.85,7.35)
  for (let i=1; i<4; i++) wall(stage[i],stage[i+1],i===3?15.32:20.85,7.35)
  box(-0.14,7.35,-33.85,4.5,15.32,-19.72,side)
  const high=[[4.5,-19.7],stage[1],stage[2],stage[3]]
  face(high.map(a=>p(a,20.85)),roof,5)
  wall(high[0],high[3],20.85,15.32)
  box(4.5,20.85,-32.56,8.13,23.68,-23.14,side)
  box(4.64,23.68,-32.49,6.99,27.6,-30.03,roof)
  for (const x of [12.9,19.73]) {
    box(x,20.85,-26.3,x+2.16,26.18,-20.84,side)
    box(x-0.06,26.15,-26.35,x+2.22,26.35,-20.78,roof)
  }
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  mass(f)
  entrance(f)
  batch.overhang(() => canopy(f))
  upperLights(f)
  relief(f)
}
