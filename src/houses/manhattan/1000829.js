import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xa07a61, stone = 0xbca88e, pale = 0xd9c8af, shade = 0x705a4d,
  dark = 0x292631, pane = 0x647e91, bronze = 0x493d39, relief = 0xa28967

// x along Beaver, second coordinate positive into the block.
function shell(batch, ring, f, fit) {
  const [[a,b],[c,d]] = ring
  const k = TILE / (4096 * Math.hypot(c-a,d-b))
  const plan = ring.map(([x,z]) => [
    k*((x-a)*(c-a)+(z-b)*(d-b)), k*((x-a)*(d-b)-(z-b)*(c-a)),
  ])
  const at = ([x,z],h) => [x,h,-z]
  function slab(outline, low, high, color, base = false) {
    for (const [i,p] of outline.entries()) {
      const q = outline[(i+1)%outline.length]
      if (base && i===2) {
        // The Wall Street return isn't in the photograph. Keep a generated elevation.
        const [x,z] = ring[2], [u,v] = ring[3], unit = TILE / 4096
        const wall = wallPlan(Math.hypot(u-x,v-z)*unit, high-0.68, 1, 12, 21, 1921)
        const vertex = (x,z,h,t) => batch.vertex(x*unit,h-0.68,z*unit,color,0.83,wall.code,t)
        const left = wall.left, right = left + wall.bays
        batch.quad(vertex(x,z,low,left),vertex(u,v,low,right),vertex(u,v,high,right),vertex(x,z,high,left))
      } else {
        f.face([at(p,low),at(q,low),at(q,high),at(p,high)],color,0,i<2?1:0.84)
      }
    }
    const idx=earcut(outline.flat())
    for (let i=0;i<idx.length;i+=3)
      f.face(idx.slice(i,i+3).map(j=>at(outline[j],high)),0x89817a,5)
  }
  slab(plan,-1.34,fit.cornice,brick,true)
  for (const {outline,low,high} of fit.setbacks) slab(outline,low,high,stone)
  for (const [x,z,u,v,h] of fit.plant) f.box(x,90.35,-v,u,h,-z,0x98918a,5)
}

function facade({face,box,length:w},groups,fit,corner) {
  const panel = (a,b,c,d,z,color,kind=0) =>
    face([[a,b,z],[c,b,z],[c,d,z],[a,d,z]],color,kind)
  const belt = (y,h,d,color) => box(-0.04,y,0,w+0.04,y+h,d,color)
  function light(x,y,width,height,depth=0) {
    const l=x-width/2, r=x+width/2, top=y+height
    panel(l-0.075,y-0.06,r+0.075,top+0.085,depth+0.022,dark)
    panel(l,y,r,top,depth+0.044,pane,9.375)
    // Recess the shaft sash behind a brick reveal, darker under the head.
    if (y > 15) {
      face([[l,top,0.05],[r,top,0.05],[r+0.1,top+0.08,0.19],[l-0.1,top+0.08,0.19]],shade)
      face([[r,y,0.05],[r,top,0.05],[r+0.1,top+0.08,0.19],[r+0.1,y,0.19]],stone)
      panel(l-0.1,top+0.08,r+0.1,top+0.27,0.19,brick)
      panel(l-0.1,y-0.19,r+0.1,y-0.1,0.14,brick)
    }
    panel(l,y+height*0.48,r,y+height*0.48+0.065,depth+0.063,dark)
    face([[l,y,depth+0.04],[l,top,depth+0.04],[l-0.086,top+0.08,depth+0.12],
      [l-0.086,y,depth+0.12]],shade)
    panel(l-0.12,y-0.12,r+0.12,y-0.04,depth+0.086,shade)
  }
  function medallion(x,y,r,z,color) {
    const p = (i,s) => [x+s*Math.cos(i*Math.PI/6),y+s*Math.sin(i*Math.PI/6),z]
    for (let i=0;i<12;i++)
      face([p(i,r),p(i+1,r),p(i+1,r*0.72),p(i,r*0.72)],color)
  }
  // Recesses in the stone frieze between lights, above the dark spandrels.
  function panelWork(x,width) {
    panel(x-width/2,11.38,x+width/2,14.17,0.135,shade)
    panel(x-width/2+0.09,11.48,x+width/2-0.09,14.08,0.156,bronze)
    for (const y of [12.03,12.79,13.55]) {
      medallion(x,y,Math.min(width*0.39,0.35),0.18,stone)
      panel(x-0.067,y-0.08,x+0.067,y+0.08,0.19,pale)
    }
  }
  panel(0,-1.34,w,14.95,0.092,stone)
  for (const [h,t,z,c] of [[4.17,0.22,0.32,shade],[10.3,0.23,0.23,pale],[10.53,0.14,0.28,shade],
    [10.67,0.31,0.34,stone],[14.29,0.27,0.24,shade],[14.56,0.29,0.45,pale],[14.85,0.16,0.51,stone],
    [63.58,0.34,0.31,shade],[63.92,0.24,0.4,pale],[72.81,0.45,0.35,stone],
    [73.26,0.3,0.56,shade],[73.56,0.51,0.72,pale]]) belt(h,t,z,c)
  const teeth = Math.round(w/0.36)
  for(let i=0;i<teeth;i++) {
    const x=i*w/teeth
    panel(x,14.27,x+0.17,14.54,0.32,pale)
    panel(x,72.79,x+0.2,73.25,0.42,pale)
  }
  for (const [x,paired] of groups) {
    const centers = paired ? [x-1.025,x+1.025] : [x]
    const mullions = paired ? [x-1.32,x,x+1.32] : [x]
    const r = paired ? 2.03 : 0.94
    // Continue visible pier axes through the cropped foot without an entrance claim.
    panel(x-r,0.12,x+r,10.24,0.12,dark)
    for (const cx of mullions) {
      const hw = paired?0.59:0.83
      panel(cx-hw,0.26,cx+hw,4.08,0.15,pane,9.375)
      light(cx,4.53,2*hw,1.73,0.13)
      panel(cx-hw,6.59,cx+hw,7.67,0.16,relief)
      panel(cx-hw+0.06,6.66,cx+hw-0.06,7.59,0.18,bronze)
      medallion(cx,7.13,0.39,0.21,relief)
      light(cx,7.96,2*hw,2.12,0.13)
    }
    for(const cx of centers) {
      light(cx,11.25,1.58,2.81,0.11)
      for (let j=0;j<4;j++) panel(cx-0.8,11.33+j*0.17,cx+0.8,11.38+j*0.17,0.21,dark)
      for(let i=0;i<14;i++) light(cx,fit.first+(corner ? 0 : 0.14)+i*fit.pitch,1.43,2.12)
      for(let i=0;i<3;i++) light(cx,64.54+i*2.78,1.58,2.15)
    }
  }
  for(let i=1;i<groups.length;i++) {
    const [a,left]=groups[i-1], [b,right]=groups[i]
    const x=(a+(left?2:0.94)+b-(right?2:0.94))/2
    panelWork(x,0.82)
    box(x-0.51,0,0.08,x+0.51,10.24,0.24,stone)
    box(x-0.61,10.08,0.19,x+0.61,10.32,0.31,pale)
    box(x-0.15,15.05,0,x+0.15,63.56,0.14,brick)
    box(x-0.57,64.17,0,x+0.57,72.79,0.17,stone)
  }
  for (const x of [0.14,w-0.14]) {
    box(x-0.08,15,0,x+0.08,63.58,0.14,shade)
    box(x-0.11,0,0.09,x+0.11,10.32,0.26,stone)
    box(x-0.14,64.17,0,x+0.14,72.8,0.21,pale)
  }
  // Swag at the transition to the pale crown, on both sides of the arris.
  function swag(x,t) {
    const p=(i,h)=>[x+t*i/12,63.59-0.64*Math.sin(i*Math.PI/12)+h,0.21]
    for(let i=0;i<12;i++) face([p(i,-0.14),p(i+1,-0.14),p(i+1,0.06),p(i,0.06)],shade)
  }
  if (corner) {
    swag(0.04,1.85)
    swag(w-1.89,1.85)
    panelWork(0.96,1.35)
    panelWork(w-0.96,1.35)
  } else {
    swag(w-2.33,2.28)
    // Shield and spread wings beside the last single light.
    const x=w-1.47
    panel(x-0.99,11.32,x+0.99,14.23,0.136,shade)
    for (const s of [-1,1]) for (let i=0;i<5;i++) {
      const y=13.22-i*0.22
      face([[x+s*0.24,y,0.21],[x+s*0.91,y+0.41,0.21],
        [x+s*0.91,y+0.55,0.21],[x+s*0.24,y+0.13,0.21]],stone)
    }
    face([[x-0.52,12.97,0.24],[x+0.52,12.97,0.24],[x,11.93,0.24]],pale)
    medallion(x,13.28,0.26,0.22,pale)
  }
}

export function draw(batch, {ring,fit}) {
  const front = rowFrame(batch,ring[0],ring[1],-0.68)
  shell(batch,ring,front,fit)
  facade(front,fit.beaver,fit,false)
  const chamfer = rowFrame(batch,ring[1],ring[2],-0.68)
  facade(chamfer,[[chamfer.length/2,true]],fit,true)
}
