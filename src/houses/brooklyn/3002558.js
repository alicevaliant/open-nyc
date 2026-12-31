import { rowFrame } from '../../row-frame.js'
import { corniceBands } from '../../kit/cornice.js'
import { rectReveal } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { TILE } from '../../geo.js'

const pale = 0xe2dbcb, wall = 0xd1c8ba, band = 0xb3a79b, ledge = 0x8d8075
const base = 0x968e86, iron = 0x302f31, glass = 0x49515d, slope = 0x777572
const east = 18.9, west = 63.7, recess = 3.58

// Each elevation works in metres to the right and out from its own face.
function elevation({ face, box, length }) {
  function panel(l,b,r,t,z,color,kind = 0) {
    face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],color,kind)
  }
  function light(x,b,w,h) {
    const l = x-w/2, r = x+w/2, t = b+h
    panel(l-0.09,b-0.08,r+0.09,t+0.13,0.026,ledge)
    panel(l,b,r,t,0.046,iron)
    panel(l+0.085,b+0.09,r-0.085,t-0.09,0.066,glass,9.375)
    const split = b+h*0.62
    panel(l,split-0.046,r,split+0.046,0.089,iron)
    panel(l-0.16,b-0.16,r+0.16,b-0.06,0.135,band)
  }
  function cornice(l,r,h) {
    box(l,h-2.16,-0.14,r,h-1.91,0.21,band)
    box(l,h-1.91,0,r,h-1.51,0.48,ledge)
    const n = Math.round((r-l)/1.04)
    for (let i=0; i<n; i++) {
      const x = l+(i+0.5)*(r-l)/n
      box(x-0.2,h-1.94,0.47,x+0.2,h-1.45,0.89,pale)
      panel(x-0.08,h-0.79,x+0.08,h-0.23,0.23,pale)
    }
    box(l,h-1.52,-0.06,r,h-1.24,1.06,pale)
    box(l,h-1.24,-0.11,r,h-1,0.46,band)
    box(l,h-0.99,-0.14,r,h-0.08,0.14,wall)
    box(l,h-0.14,-0.25,r,h+0.095,0.35,pale)
  }
  return { face, box, length, panel, light, cornice }
}

// In both tiers a fine lower rail sits below a much heavier transom.
function triple(f,x,w,b,t,rail,transom,z,color) {
  const l = x-w/2, r = x+w/2
  f.panel(l,b,r,t,z+0.046,iron)
  dividedLight(f,l+0.09,b+0.1,r-0.09,t-0.1,z+0.066,color,{
    trim: iron, edges: false, bars: [{ columns: 3, half: w*0.033, z: z+0.11 }],
  })
  f.panel(l,rail-0.035,r,rail+0.035,z+0.09,iron)
  f.panel(l,transom-0.1,r,transom+0.1,z+0.09,iron)
}

function streetBase(f,l,r,pairs) {
  const { box, panel } = f
  const stone = 0xb8ada1
  corniceBands(f,l,r,-0.18,[[1.43,0,0.24,base],[1.6,0,0.31,band]])
  // The twelve rusticated courses stop at the jambs, not across the spandrels.
  function pier(a,b) {
    box(a,1.6,0,b,10.72,0.19,ledge)
    for (let i=0;i<12;i++) {
      const y = 1.6+i*0.76
      rectReveal(f,a,y+0.03,b,y+0.73,{ from: 0.19, to: 0.26, color: stone, light: [0.62,0.85,1,0.78] })
      panel(a,y+0.03,b,y+0.73,0.26,stone)
    }
  }
  let start = l
  for (const x of pairs) {
    const a = x-1.44, b = x+1.44
    pier(start,a)
    start = b
    triple(f,x,2.88,1.9,6.16,3.32,4.7,0,0x717981)
    triple(f,x,2.88,7.76,10.72,8.82,9.94,0,glass)
    box(a,1.6,0,b,1.9,0.16,band)
    box(a,6.16,0,b,7.76,0.16,ledge)
    panel(a+0.16,6.39,b-0.16,7.25,0.18,band)
    box(a,7.48,0.14,b,7.69,0.23,stone)
  }
  pier(start,r)
  corniceBands(f,l,r,10.72,[[10.94,0,0.34,band],[11.1,0,0.4,pale],
    [12.21,0,0.15,wall],[12.49,0,0.38,band]])
}

function wing(f,l,r,pairs,fit,street) {
  const { box, panel, light, cornice } = f
  if (street) streetBase(f,l,r,pairs)
  for (const x of pairs) {
    panel(x-2,12.62,x+2,44.55,0.011,0xc7beb2)
    for (const b of fit.wingSills) {
      for (const u of [x-0.87,x+0.87]) light(u,b,1.12,2.19)
      panel(x-1.73,b+2.27,x+1.73,b+2.48,0.12,pale)
    }
  }
  box(l,15.38,-0.09,r,15.61,0.27,band)
  box(l,15.61,-0.08,r,15.84,0.45,pale)
  box(l,39.05,0,r,39.21,0.18,pale)
  cornice(l,r,fit.wingEave)
}

function tower(f,fit) {
  const { panel, box, light, cornice } = f
  for (const b of fit.towerSills) {
    for (const x of [29.47,51.46]) light(x,b,1.09,2.25)
    for (const x of [34.95,40.16,45.44]) {
      light(x-0.82,b,1.13,2.2)
      light(x+0.82,b,1.13,2.2)
      panel(x-1.6,b+2.27,x+1.6,b+2.46,0.149,pale)
    }
  }
  for (const x of [32.21,37.56,42.81,48.21]) {
    box(x-0.42,43.32,0,x+0.42,56.49,0.32,wall)
    box(x-0.62,56.37,0,x+0.62,56.97,0.64,pale)
    box(x-0.6,43.21,0,x+0.6,43.93,0.54,band)
  }
  for (const y of [37.98,42.94]) box(26.55,y,0,55.28,y+0.25,0.37,band)
  cornice(26.55,55.28,59.2)
}

function colonnade(f,fit) {
  const { face, box, panel } = f
  // The back wall at d=3.58 is separate from the shafts, not a flat applique.
  panel(east,-0.1,west,10.76,-recess+0.012,0x8e8072)
  for (let h=1.24; h<10.65; h+=0.74) panel(east,h,west,h+0.037,-recess+0.021,0x60574d)
  for (const u of [22.62,26.77,55.82,59.97]) {
    triple(f,u,1.78,1.67,5.62,2.98,4.3,-recess,0x696762)
    triple(f,u,1.78,7.14,9.72,8.03,8.97,-recess,glass)
    box(u-0.91,5.62,-recess,u+0.91,7.14,-recess+0.12,0x9a8979)
  }
  for (const x of [35.07,39.22,43.37,47.52]) {
    panel(x-1.85,0,x+1.85,10.18,-recess+0.052,iron)
    for (const u of [x-1.09,x,x+1.09]) {
      panel(u-0.48,0.27,u+0.48,9.92,-recess+0.095,0x363a3e,9.25)
      panel(u+0.28,1.1,u+0.33,1.64,-recess+0.137,0xb3a17e)
    }
    for (const y of [2.8,3.25,5.54,7.58,9.26])
      panel(x-1.81,y,x+1.81,y+0.15,-recess+0.122,iron)
  }
  for (const x of [30.92,51.67]) {
    box(x-1.05,0,-recess,x+1.05,10.43,-recess+0.32,0xab9a88)
    box(x-1.23,0,-recess+0.29,x+1.23,1.31,-recess+0.46,ledge)
    box(x-1.22,9.95,-recess+0.29,x+1.22,10.36,-recess+0.52,band)
  }
  for (const x of [24.69,28.85,33,37.15,41.3,45.45,49.6,53.75,57.9]) {
    box(x-0.09,4.83,-recess,x+0.09,5.23,-recess+0.65,iron)
    box(x-0.16,4.92,-recess+0.46,x+0.16,5.43,-recess+0.81,iron)
    panel(x-0.12,4.99,x+0.12,5.36,-recess+0.83,0xcbb995)
  }
  const steps = 12
  const profile = [[1.36,0.99],[1.53,0.99],[1.68,0.88],[9.94,0.69],[10.03,0.86],[10.2,0.89]]
  for (const x of fit.columns) {
    const center = -1.32
    box(x-1.08,-0.33,center-1.06,x+1.08,1.2,center+1.06,base)
    box(x-1.14,1.2,center-1.13,x+1.14,1.36,center+1.13,band)
    const vertex = (j,[y,r]) => {
      const a = 2*Math.PI*j/steps
      return [x+r*Math.sin(a),y,center+r*Math.cos(a)]
    }
    for (let j=0; j<steps; j++) for (let i=1; i<profile.length; i++) {
      const a = profile[i-1], b = profile[i]
      face([vertex(j,a),vertex(j+1,a),vertex(j+1,b),vertex(j,b)],
        i===3 ? wall : pale,0,0.86+0.21*Math.cos((j+1)*Math.PI/6))
    }
    box(x-1.04,10.2,center-1.04,x+1.04,10.41,center+1.04,pale)
    box(x-0.95,10.41,-recess,x+0.95,10.59,-0.14,band)
    box(x-1.08,10.59,-recess,x+1.08,10.76,-0.08,wall)
  }
  box(east,10.76,-0.09,west,11.05,0.09,wall)
  box(east,11.05,-0.12,west,11.18,0.24,pale)
  box(east,11.18,-0.11,west,12.48,0.104,wall)
  box(east,12.48,-0.11,west,12.65,0.32,pale)
  box(east,12.65,-0.23,west,13.06,0.5,ledge)
  box(east,13.06,-0.28,west,13.27,0.72,pale)
  box(east,13.27,-0.39,west,14.12,0,band)
  box(east,14.12,-0.42,west,14.22,0.13,pale)
}

// In plan coordinates, x runs west along Joralemon and d south into the lot.
export function draw(batch, { ring, fit }) {
  const [a,b] = ring, f = elevation(rowFrame(batch,a,b,-0.68))
  const { length, face, box } = f
  const unit = TILE/4096, u = (b[0]-a[0])*unit/length, v = (b[1]-a[1])*unit/length
  const plan = ring.map(([x,y]) => [unit*((x-a[0])*u+(y-a[1])*v),unit*((x-a[0])*v-(y-a[1])*u)])
  const grid = (x,d) => [a[0]+(x*u+d*v)/unit, a[1]+(x*v-d*u)/unit]
  const local = (a,b) => elevation(rowFrame(batch,grid(...a),grid(...b),-0.68))
  const point = ([x,d],h) => [x,h,-d]
  const walls = (path,b,t) => {
    for (const [i,a] of path.entries()) {
      const c = path[(i+1)%path.length]
      face([point(a,b),point(c,b),point(c,t),point(a,t)],wall,0,i===0 ? 1 : 0.92)
    }
  }
  const through = d => [[0,0],[east,0],[east,d],[west,d],[west,0],...plan.slice(1)]
  walls(through(recess),-0.55,fit.porticoRoof)
  walls(through(20.8),fit.porticoRoof,fit.wingEave)
  box(east,10.76,-20.8,west,fit.porticoRoof,0,wall)
  box(27.9,fit.porticoRoof,-16.1,37,18.87,-12.3,band)
  box(44.1,fit.porticoRoof,-16.1,53.9,18.87,-12.3,band)
  colonnade(f,fit)
  wing(f,0,east,[3.82,9.23,14.49],fit,true)
  wing(f,west,length,[67.81,73.09,78.24],fit,true)
  for (const side of [local([west,20.8],[west,0]),local([east,0],[east,20.8])])
    wing(side,0,20.8,[2.52,7.36,12.38,17.21],fit,false)

  // Paired lights continue across the short walls on either side of the tower.
  const back = local([0,20.8],[length,20.8])
  for (const x of [20.36,21.96,24.42,26,56.73,58.32,60.87,62.53])
    for (const y of fit.wingSills) back.light(x,y,1.03,2.2)
  back.cornice(east,26.55,fit.wingEave)
  back.cornice(55.28,west,fit.wingEave)

  // Fold each side of a ridge to its actual eaves, including Court Street's splay.
  function hip(eaves,ridges,joins) {
    for (const [i,a] of eaves.entries()) {
      const j = (i+1)%eaves.length
      const pts = [point(a,fit.wingEave),point(eaves[j],fit.wingEave),point(ridges[joins[j]],fit.wingRidge)]
      if (joins[i] !== joins[j]) pts.push(point(ridges[joins[i]],fit.wingRidge))
      face(pts,slope,5,0.78+0.06*(i%4))
    }
  }
  hip([[0,0],[east,0],plan[11],plan[12],plan[13]],[[9.45,9.4],[9.45,42.9]],[0,0,1,1,1])
  hip([[west,0],...plan.slice(1,7),[west,39.7]],[[73,9.4],[73,29.7],[78.4,42.3]],
    [0,0,2,2,2,2,1,1])
  hip([[9.5,20.8],[73,20.8],[73,39.7],[9.5,39.27]],[[18.9,30],[63.7,30]],[0,1,1,0])

  const central = [[26.55,19.6],[55.28,19.6],plan[9],plan[10]]
  walls(central,fit.porticoRoof,59.2)
  tower(local([0,19.6],[length,19.6]),fit)
  function course(a,b,low,high,color) {
    for (const [i,p] of a.entries()) {
      const j = (i+1)%a.length
      face([point(p,low),point(a[j],low),point(b[j],high),point(b[i],high)],color,5,0.98-0.083*i)
    }
  }
  const inset = [[28.82,21.14],[53.04,21.14],[53.04,46.34],[28.82,46.34]]
  const peak = [[39,31.49],[43,31.49],[43,35.76],[39,35.76]]
  course(central,inset,59.2,59.47,band)
  walls(inset,59.47,64.03)
  course(inset,peak,64.03,70.32,slope)
  box(39,70.32,-35.76,43,76.41,-31.49,band)
}
