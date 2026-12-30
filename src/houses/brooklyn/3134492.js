import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { bars } from '../../kit/bars.js'

// Metres right from the west corner of the 67th Street façade; +z faces the street.
const brick = 0xac6c4b, shade = 0x85513b, tin = 0x716963, lead = 0x646563

function roof({ face }) {
  const deck = ([x,z]) => [x,9.02 + 0.015*x,z]
  const hall = [[0.02,-3.9],[13.05,-3.9],[12.955,-21.63],[0.093,-21.91]]
  face(hall.map(deck), tin, 5)
  for (let i = 1; i < 4; i++) {
    const a = hall[i], b = hall[(i + 1) % 4]
    const low = ([x,z]) => [x,-1.4,z]
    face([low(a),low(b),deck(b),deck(a)], brick, -1, 0.85)
    const lip = p => [p[0],deck(p)[1]+0.29,p[1]]
    face([deck(a),deck(b),lip(b),lip(a)], shade)
  }
  // The drum sits well behind the gable. The laser profile is close to a cone.
  const crown = [6.62,12.76,-12.79]
  for (let i = 0; i < 24; i++) {
    const edge = (n,h) => [6.62+3.34*Math.cos(n*Math.PI/12),h,-12.79+3.34*Math.sin(n*Math.PI/12)]
    face([edge(i,9),edge(i+1,9),edge(i+1,11.12),edge(i,11.12)], tin, -1, 0.86 + 0.1*Math.sin(i*Math.PI/12))
    face([edge(i,11.12),edge(i+1,11.12),crown], lead, 5, 0.91 + 0.09*Math.sin(i*Math.PI/12))
  }
  const peak = [6.74,8.37,-21.76]
  const rear = [[3.35,-21.76],[3.38,-25.06],[9.81,-24.92],[9.42,-21.66]]
  for (let i = 0; i < 3; i++) {
    const [x,z] = rear[i], [u,v] = rear[i+1]
    const a = [x,6.61,z], b = [u,6.61,v]
    face([[x,-1.4,z],[u,-1.4,v],b,a], brick, -1, 0.85)
    face([a,b,peak], tin, 5)
  }
  const gable = [[0,9.78],[2.85,9.78],[6.56,12.89],[10.27,9.78],[13.22,9.78]]
  for (let i = 0; i < 4; i++) {
    const [l,y] = gable[i], [r,h] = gable[i+1]
    face([[l,y,0],[r,h,0],[r,h,-3.94],[l,y,-3.94]], lead, 5)
    face([[l,8.92,-3.94],[r,8.92,-3.94],[r,h,-3.94],[l,y,-3.94]], brick, -1)
  }
}

const sandstone = 0xd6c4a7, pale = 0xe4d2b5, gray = 0x9c8c76
const iron = 0x282831, glass = 0x384655, copper = 0xbc8740

// Fanlights and radial brick courses share the same spring point.
function arc(f, x, y, r, R, z, color, n = 16, joint = false) {
  if (r === 0) {
    archHead(f,{x,spring:y,radius:R,segments:n},({fan}) => fan(z,color))
    return
  }
  const { face } = f
  const point = (i,radius) => [x+radius*Math.cos(i*Math.PI/n),y+radius*Math.sin(i*Math.PI/n),z]
  for (let i = 0; i < n; i++) {
    const a = point(i,R), b = point(i+1,R)
    face([point(i,r),a,b,point(i+1,r)],joint && i%2 ? shade : color)
  }
}

function arched(f,x,base,spring,r,z) {
  const { box } = f
  panel(f,x-r,base,x+r,spring,z,glass,9.375)
  arc(f,x,spring,0,r,z,glass)
  arc(f,x,spring,r,r+0.065,z+0.05,iron)
  arc(f,x,spring,r+0.065,r+0.205,z+0.04,0xc48862,19,true)
  for (const u of [x-r-0.045,x+r+0.015]) box(u,base,z-0.024,u+0.03,spring,z+0.055,iron)
  panel(f,x-0.016,base,x+0.016,spring+r,z+0.025,iron)
  const mid = (base+spring)*0.5
  panel(f,x-r,mid-0.016,x+r,mid+0.016,z+0.025,iron)
  box(x-r-0.06,base-0.09,z-0.05,x+r+0.06,base,z+0.10,sandstone)
}

function lights(f, x) {
  const { box } = f
  arched(f,x,1.96,3.54,0.267,0.045)
  for (const u of [x-0.54,x+0.32]) box(u,3.41,0,u+0.22,3.57,0.066,sandstone)
  for (let j = 0; j < 4; j++) {
    const u = (x<6 ? 2.22 : 10.87)+(j-1.5)*(x<6 ? 0.61 : 0.689)
    arched(f,u,7.31,8.255,0.223,0.05)
    if (j > 0) {
      box(u-0.388,7.29,0.02,u-0.272,8.22,0.156,sandstone)
      box(u-0.418,8.18,0.01,u-0.242,8.25,0.161,pale)
    }
  }
  box(x-1.32,7.13,0,x+1.32,7.22,0.16,0xd1a171)
  box(x-1.33,8.95,0,x+1.33,9.59,0.064,gray)
  box(x-1.29,9,0.05,x+1.29,9.54,0.083,sandstone)
}

function parapet(f) {
  const { box, face } = f
  box(0,-1.4,-3.94,13.22,9.765,0,brick,-1)
  box(0,9.765,-0.28,13.22,10.24,0,brick,-1)
  box(-0.02,10.24,-0.31,13.24,10.32,0.045,gray)
  for (const [x,h] of [[0,10.48],[3.61,11.06],[8.93,11.06],[12.56,10.48]]) {
    box(x,9.85,-0.51,x+0.66,h-0.09,0.073,brick,-1)
    box(x-0.06,h-0.09,-0.57,x+0.72,h,0.146,gray)
  }
  // Stepped brick shoulders and twin round-headed tablets.
  for (const [x,u] of [[4.08,5.99],[9.06,7.13]]) {
    const rim = (dy,z) => [[x,10.98+dy,z],[u,12.34+dy,z]]
    face([[x,10.30,0],[u,10.30,0],...rim(0,0).reverse()],brick,-1)
    face([[x,10.30,-0.28],[u,10.30,-0.28],...rim(0,-0.28).reverse()],brick,-1)
    face([...rim(0,0.055),...rim(0.09,0.055).reverse()],gray)
    face([...rim(0.09,0.055),...rim(0.09,-0.33).reverse()],sandstone)
    for (let i = 0; i < 4; i++) {
      const p = x + (u-x)*i/4, q = x + (u-x)*(i+1)/4
      box(Math.min(p,q),10.72+i*0.34,0,Math.max(p,q),10.94+i*0.34,0.064,0xc2845f)
    }
  }
  box(5.99,10.29,-0.47,7.13,12.89,0.03,brick,-1)
  box(5.92,12.89,-0.52,7.2,13.03,0.10,gray)
  for (const x of [6.29,6.83]) {
    box(x-0.268,13.03,-0.32,x+0.268,14.02,0.042,gray)
    for (const z of [0.042,-0.32]) arc(f,x,14.02,0,0.268,z,gray)
    for (let j=0;j<10;j++) {
      const p = i => [x+0.268*Math.cos(i*Math.PI/10),14.02+0.268*Math.sin(i*Math.PI/10)]
      face([[...p(j),-0.32],[...p(j+1),-0.32],[...p(j+1),0.042],[...p(j),0.042]],sandstone)
    }
  }
  // Mortar beds and variegated headers on the broad, sunlit brick fields.
  for (let i=0;i<110;i++) {
    const h = 0.88+i*0.084
    panel(f,0,h,13.22,h+0.008,0.012,0xbc825d)
    for (let j=0;j<9;j++) {
      const x = 0.12+((i*17+j*13+((i*j*7)%11))%53)*0.243
      panel(f,x,h+0.012,x+0.188,h+0.078,0.019,(i+j)%3 ? 0x9d6045 : 0xb87951)
    }
  }
  box(0,-1.41,0,13.22,0.61,0.076,gray)
}

function portal(f) {
  const { box, face } = f
  const x = 6.56
  for (const [r,R,z,color] of [[1.10,1.24,0.12,shade],[1.24,1.49,0.16,0xc5885c],
    [1.49,1.64,0.21,brick],[1.64,1.94,0.26,0xd09468],[1.94,2.11,0.30,0xb77950]]) {
    arc(f,x,7.42,r,R,z,color,Math.round(R*32),R-r>0.2)
    for (const s of [-1,1]) {
      const a = x + s*r, b = x + s*R
      box(Math.min(a,b),0.82,0.022,Math.max(a,b),7.42,z,color,-1)
    }
    for (let i=0;i<32;i++) {
      const p = (k,d) => [x+r*Math.cos(k*Math.PI/32),7.42+r*Math.sin(k*Math.PI/32),d]
      const q = (k,d) => [x+R*Math.cos(k*Math.PI/32),7.42+R*Math.sin(k*Math.PI/32),d]
      face([p(i,z),p(i+1,z),p(i+1,0),p(i,0)],shade)
      if (R>2) face([q(i,z),q(i+1,z),q(i+1,0),q(i,0)],brick)
    }
  }
  arc(f,x,7.42,0,1.10,0.063,glass,24)
  for (const u of [x-0.58,x+0.58]) panel(f,u-0.025,7.42,u+0.025,8.35,0.096,iron)
  panel(f,x-0.03,7.44,x+0.03,8.36,0.104,iron)
  panel(f,x-0.2,7.53,x+0.2,7.58,0.109,iron)
  for (let i=1;i<4;i++) {
    const d = i*0.094
    panel(f,x-d,8.07-d,x+d,8.11-d,0.119,iron)
    for (const u of [x-d,x+d]) panel(f,u-0.016,8.07-d,u+0.016,8.34,0.119,iron)
  }
  box(x-1.08,0.84,0.02,x+1.08,4.87,0.109,iron)
  for (const s of [-1,1]) {
    const u = x+s*0.427
    box(u-0.414,0.85,0.09,u+0.414,3.24,0.15,0xb48655,-1)
    face([[u,2.21,0.16],[u+0.155,2.52,0.16],[u,2.83,0.16],[u-0.155,2.52,0.16]],iron)
    for (const v of [-1,1]) {
      face([[u,2.52+v*0.14,0.17],[u-0.12,2.52-v*0.07,0.17],[u+0.12,2.52-v*0.07,0.17]],pale)
    }
    box(x+s*0.09-0.026,1.45,0.15,x+s*0.09+0.026,1.91,0.216,iron)
    panel(f,u-0.38,3.65,u+0.38,4.66,0.126,glass,9.375)
    panel(f,u-0.032,3.65,u+0.032,4.66,0.135,0x97703e)
    const p = x+s*1.09
    box(p-0.237,0.84,0.06,p+0.237,4.85,0.35,sandstone)
    box(p-0.275,0.84,0.08,p+0.275,1.23,0.40,gray)
    const lamp = x+s*1.39
    box(lamp-0.125,3.48,0.31,lamp+0.125,4.02,0.59,iron)
    box(lamp-0.078,3.57,0.59,lamp+0.078,3.93,0.6,0xe6cca6,9)
    box(lamp-0.165,4,0.27,lamp+0.165,4.075,0.64,iron)
    const plaque = x+s*0.545
    box(plaque-0.52,5.98,0.07,plaque+0.52,7.36,0.24,gray)
    box(plaque-0.45,6.16,0.21,plaque+0.45,7.19,0.28,sandstone)
    bars(f,{x:plaque,first:-4,count:9,pitch:0.09},[[0.025,7.13,7.22,0.28,0.31,copper]])
  }
  box(x-1.31,4.78,0.035,x+1.31,5.69,0.34,sandstone)
  bars(f,{x,first:-6,count:13,pitch:0.198},[
    [0.06,5.21,5.72,0.31,0.43,pale],
    [0.06,5.48,5.72,0.43,0.55,pale],
  ])
  box(x-1.44,5.69,0.03,x+1.44,5.92,0.68,gray)
  box(x-1.13,5.92,0.05,x+1.13,6.08,0.34,sandstone)
  box(x-1.14,7.25,0.05,x+1.14,7.42,0.31,pale)
  // The two empty staffs and their dark stays project away from the wall.
  for (const u of [4.05,8.99]) {
    const staff = (y,z,Y,Z,r,color) => {
      face([[u-r,y,z],[u+r,y,z],[u+r,Y,Z],[u-r,Y,Z]],color)
      face([[u,y-r,z],[u,y+r,z],[u,Y+r,Z],[u,Y-r,Z]],color)
    }
    box(u-0.085,3.16,0,u+0.085,3.37,0.16,iron)
    staff(3.26,0.1,5.53,3.23,0.044,copper)
    staff(5.36,0.06,4.17,1.35,0.013,iron)
    box(u-0.059,5.47,3.17,u+0.059,5.59,3.28,pale)
  }
  for (const u of [4.78,8.34]) {
    for (let j=0;j<3;j++) {
      box(u-0.02,0.73-j*0.32,1.82+j*0.75,u+0.02,1.79-j*0.35,1.86+j*0.75,iron)
    }
    face([[u-0.036,1.8,1.8],[u+0.036,1.8,1.8],[u+0.036,1.09,3.36],[u-0.036,1.09,3.36]],iron)
    face([[u,1.8,1.8],[u,1.74,1.8],[u,1.03,3.36],[u,1.09,3.36]],iron)
  }
  // Stair run below the landing is partly hidden by the fence.
  for (let i=0;i<6;i++) box(4.73,-1.41,1.81+i*0.28,8.4,0.85-i*0.14,2.09+i*0.28,sandstone)
  box(4.73,-1.41,0,8.4,0.85,1.81,sandstone)
  for (const u of [4.57,8.56]) {
    box(u-0.16,-1.42,0.1,u+0.16,1.51,2.11,gray)
    box(u-0.19,1.51,0.1,u+0.19,1.62,2.17,pale)
    for (let i=0;i<5;i++) box(u-0.16,-1.42,2.11+i*0.28,u+0.16,1.39-i*0.18,2.39+i*0.28,gray)
  }
}

export function draw(batch, {ring}) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  roof(f)
  parapet(f)
  lights(f,2.27)
  lights(f,10.86)
  portal(f)
  const side = rowFrame(batch,ring[1],ring[2],-0.68)
  side.box(0.28,0.8,-0.12,1.62,3.64,0.065,0x683e35)
  side.box(0.22,3.62,-0.11,1.69,3.77,0.15,sandstone)
  arched(side,2.59,1.93,3.54,0.27,0.085)
  const nave = rowFrame(batch,ring[3],ring[4],-0.68)
  for (const x of [2.33,6.01]) {
    arched(nave,x,3.05,5.87,0.81,0.04)
    panel(nave,x-0.59,1.31,x+0.59,2.67,0.04,glass,9.375)
    nave.box(x+1.69,-1.4,0,x+2.02,8.82,0.23,brick,-1)
  }
}
