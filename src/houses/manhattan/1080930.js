import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { cappedSteps } from '../../kit/entrances.js'
import { dividedLight } from '../../kit/windows.js'
import { panel } from '../../kit/panel.js'

const brick = 0xaa6654, red = 0xb87460, mortar = 0xd79e80, shade = 0x784539
const metal = 0x303439, glass = 0x547184, cap = 0x776f6b, stone = 0xd2c7ba
const foot = -0.65

// Heights break across the lot as well as along it. Keep both little jogs
// in the connector and use the mapped side lines even at the section cuts.
function shell(f, ring, [high, low, link, raised, rear]) {
  const [[a,b],[c,d]] = ring, k = (TILE / 4096) ** 2 / f.length
  const [A,B,C,D,E,F,G,H,I,J] = ring.map(([x,z]) => [
    ((x-a)*(c-a)+(z-b)*(d-b))*k, ((z-b)*(c-a)-(x-a)*(d-b))*k])
  const cut = ([x,z],[u,v],depth) => [x+(u-x)*(-depth-z)/(v-z), -depth]
  const p = cut(B,C,6.4), q = [8,-6.4], r = [8,0]
  const e = cut(A,J,22), w = cut(B,C,22)
  const l = cut(A,J,40), m = cut(F,G,40), s = cut(A,J,48), t = cut(F,G,48)
  function wall([x,z],[u,v],y,h) {
    f.face([[x,y,z],[u,y,v],[u,h,v],[x,h,z]], brick, 0, 0.84)
  }
  function section(plan, sides, h) {
    roofCap(f, plan, h, cap)
    for (const path of sides) for (let i=1; i<path.length; i++) wall(path[i-1],path[i],foot,h)
  }
  section([A,r,q,p,w,e], [[e,A],[p,w]], high)
  section([r,B,p,q], [[B,p]], low)
  section([e,w,C,D,E,F,m,l], [[w,C,D,E,F,m],[l,e]], link)
  section([l,m,t,s], [[m,t],[s,l]], raised)
  section([s,t,G,H,I,J], [[t,G,H,I,J,s]], rear)
  wall(r,q,low,high)
  wall(q,p,low,high)
  wall(e,w,link,high)
  wall(l,m,link,raised)
  wall(s,t,rear,raised)
}

function roundLight(f, [x,y,r]) {
  // Brick edging, bevel, reveal and glazing in the recessed panel.
  for (let i=0; i<36; i++) {
    const point = (j, radius, z) => [x+radius*Math.cos(j*Math.PI/18), y+radius*Math.sin(j*Math.PI/18), z]
    const band = (a,b,z,d,color) => f.face([point(i,a,z),point(i+1,a,z),point(i+1,b,d),point(i,b,d)],color)
    band(r+0.15,r,0.015,0.026,i%2 ? red : brick)
    band(r,r-0.046,0.026,0.052,mortar)
    band(r-0.046,r-0.105,0.052,0.018,metal)
    f.face([[x,y,0.018],point(i,r-0.105,0.018),point(i+1,r-0.105,0.018)],glass,9.375)
  }
}

// Running bond at the near jambs, narrower stacked work around the light.
function joints(f, l, r, y, h, stack) {
  const n = Math.round((h-y)/0.085), step = stack ? 0.195 : 0.248
  for (let i=0; i<n; i++) {
    const bottom = y+i*(h-y)/n, top = y+(i+1)*(h-y)/n
    panel(f,l,bottom,r,bottom+0.009,0.006,0xc68c72)
    for (let x=l+(stack || i%2 ? step : step/2); x<r-0.01; x+=step)
      panel(f,x,bottom+0.009,x+0.009,top,0.006,0xc68c72)
  }
}

function portal(f, { entry:[a,b], head, oculus }) {
  const { box, face } = f
  const base = 0.46
  joints(f,0,a,0,6.38,false)
  joints(f,b,8.7,0,6.38,false)
  joints(f,a,b,head,4,true)
  joints(f,3.11,5.17,4,5.98,true)
  // Return the two jambs to the recessed screen, not a flat dark patch.
  for (const x of [a,b]) face([[x,base,0],[x,head,0],[x,head,-2],[x,base,-2]],shade)
  face([[a,head,0],[a,head,-2],[b,head,-2],[b,head,0]],0x655348)
  dividedLight(f,a,base,b,head,-2,0x273136,{ trim:metal, bars:[
    {columns:6, z:-1.97, half:0.047},{rows:1, z:-1.96, half:0.07}] })
  for (const y of [0.55,1.37,2.88]) box(a,y,-1.95,b,y+0.105,-1.89,metal)
  for (const x of [4.05,4.27]) box(x,1.25,-1.89,x+0.034,2.39,-1.83,stone)
  for (const x of [2.3,5.6]) {
    const point = (i,y) => [x+0.225*Math.cos(i*Math.PI/10),y,-0.46+0.225*Math.sin(i*Math.PI/10)]
    for (let i=0; i<20; i++) {
      const light = 0.76+0.22*Math.sin((i+0.5)*Math.PI/10)
      face([point(i,base),point(i+1,base),point(i+1,head),point(i,head)],red,0,light)
      for (let y=base+0.086; y<head-0.01; y+=0.086) {
        const tile = (j,h) => {
          const [u,,z] = point(j,h)
          return [x+1.02*(u-x),h,-0.46+1.02*(z+0.46)]
        }
        face([tile(i,y),tile(i+1,y),tile(i+1,y+0.008),tile(i,y+0.008)],0x995641,0,light)
      }
    }
  }
  box(a,foot,-2,b,base,0,stone)
  const end = cappedSteps(f,{ start:0,height:base,risers:3,run:0.32,bottom:foot,thickness:0.05,
    nosing:0.016,body:[a,b,0xa39990],tread:[a,b,stone] })
  for (const x of [a+0.06,3.52,5.7,b-0.06]) {
    box(x-0.024,base,-0.3,x+0.024,1.37,-0.25,metal)
    box(x-0.024,0.15,end-0.05,x+0.024,1.06,end,metal)
    box(x-0.024,1.32,-0.3,x+0.024,1.37,0,metal)
    for (const u of [x-0.024,x+0.024]) face([[u,1.32,0],[u,1.37,0],[u,1.06,end],[u,1.01,end]],metal)
    face([[x-0.024,1.37,0],[x+0.024,1.37,0],[x+0.024,1.06,end],[x-0.024,1.06,end]],metal)
  }
  for (const [l,r] of [[a,3.11],[5.17,b]]) {
    box(l,4,0,r,6.35,0.13,red)
    for (let i=1; i<9; i++) {
      const x = l+(r-l)*i/9
      panel(f,x,4,x+0.015,6.35,0.139,mortar)
    }
  }
  box(3.11,5.98,0,5.17,6.35,0.13,red)
  roundLight(f,oculus)
}

function elevation(f, fit) {
  const { head, entry:[a,b], heights:[high,low] } = fit
  const wall = (l,y,r,h) => panel(f,l,y,r,h,0,brick)
  function lights(bays,l,r,y,h,ground = false) {
    for (const [x,u,n=2] of bays) {
      wall(l,y,x,h)
      for (const j of [x,u]) f.face([[j,y,0],[j,h,0],[j,h,-0.2],[j,y,-0.2]],shade)
      f.face([[x,h,0],[u,h,0],[u,h,-0.2],[x,h,-0.2]],shade)
      f.box(x,y-0.045,-0.21,u,y,0.052,stone)
      dividedLight(f,x,y,u,h,-0.2,ground ? 0x415766 : glass,{ trim:metal, bars:[
        {columns:n,z:-0.17,half:ground ? 0.067 : 0.037},
        {rows:ground ? 2 : 4,z:-0.15,half:ground ? 0.096 : 0.039}] })
      l = u
    }
    wall(l,y,r,h)
  }
  wall(0,foot,a,head)
  wall(b,foot,f.length,0.58)
  lights(fit.lowLights,b,f.length,0.58,head,true)
  wall(0,head,f.length,6.38)
  f.box(8.7,3.9,0,21.35,3.97,0.085,red)
  for (const [y,h,next] of [[6.38,10.12,11.81],[11.81,14.46,15.16],[15.16,17.68,low]]) {
    lights(fit.upperLights,0,f.length,y,h)
    wall(0,h,f.length,next)
  }
  wall(0,low,8,18.74)
  lights(fit.upperLights.slice(0,1),0,8,18.74,21.46)
  wall(0,21.46,8,high)
  portal(f,fit)
}

export function draw(batch,{ring,fit}) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  shell(f,ring,fit.heights)
  elevation(f,fit)
}
