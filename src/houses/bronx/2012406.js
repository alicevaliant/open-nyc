import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { TILE } from '../../geo.js'

const brick = 0xa06344, stone = 0xd4cbb5, edge = 0xb0a48c, pale = 0xe8ddbf
const dark = 0x38302a, bronze = 0x756248, roof = 0x696865, glass = 0x394040

function rose({ box, face }) {
  const cx = 12.73, cy = 10.07
  function at(i, r, z) {
    const a = i * Math.PI / 24
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]
  }
  for (let i = 0; i < 48; i++) {
    function band(inner, outer, z, depth, color) {
      face([at(i, inner, z), at(i, outer, depth), at(i+1, outer, depth), at(i+1, inner, z)], color)
    }
    face([at(i, 1.86, -3.53), at(i+1, 1.86, -3.53), [cx, cy, -3.53]], glass, 9.375)
    band(1.83, 1.86, -3.52, -3.34, bronze)
    band(1.86, 2.37, -3.34, -3.34, i % 2 ? stone : 0xd9cfb9)
    band(2.37, 2.46, -3.34, -3.27, pale)
    band(2.46, 2.53, -3.27, -3.56, edge)
    for (const r of [.46, 1.3, 1.74]) band(r, r+.035, -3.48, -3.48, bronze)
    if (i % 3 === 0) face([at(i-.07,.41,-3.46), at(i-.07,1.85,-3.46), at(i+.07,1.85,-3.46), at(i+.07,.41,-3.46)], bronze)
  }
  box(cx-.045, cy-1.84, -3.53, cx+.045, cy+1.84, -3.42, bronze)
  box(cx-1.84, cy-.045, -3.53, cx+1.84, cy+.045, -3.4, bronze)
  box(cx-.12, 14.5, -3.56, cx+.12, 15.43, -3.38, pale)
  box(cx-.45, 15.04, -3.56, cx+.45, 15.23, -3.36, pale)
}

function belfry(f, w) {
  const { box } = f, l = 17.39, r = w, d = 3.68
  box(l, -.54, -d, r, 17.19, 0, stone)
  for (const y of [6.17, 11, 15.16]) {
    panel(f, 18.9, y-.58, 19.52, y+.58, .018, edge)
    panel(f, 18.96, y-.52, 19.46, y+.52, .036, glass, 9.375)
    box(18.9, y-.61, 0, 19.52, y-.55, .09, edge)
  }
  // Pale shaft has a narrow darker strip uniting the slit windows.
  panel(f, 18.81, 3.78, 19.61, 17.15, .008, 0xc8c0ad)
  box(l-.025, 17.14, -d-.025, r+.025, 17.3, .025, edge)
  for (const x of [l+.04, r-.43]) for (const z of [-d+.04, -.43])
    box(x, 17.28, z, x+.39, 21.2, z+.39, pale)
  box(l+.42, 17.28, -d+.42, r-.42, 21.18, -.42, dark)
  for (const side of [0, 1]) {
    const x = side ? l+.2 : r-.32, z = side ? -d+.2 : -.32
    for (let i = 0; i < 13; i++) {
      const y = 17.38 + i*.276
      box(l+.39, y, z, r-.39, y+.117, z+.12, bronze)
      box(x, y, -d+.39, x+.12, y+.117, -.39, bronze)
    }
    for (const i of [1, 2]) {
      const a = l+.4+i*(r-l-.8)/3, b = -.4-i*(d-.8)/3
      box(a-.035, 17.3, z-.03, a+.035, 21.02, z+.15, edge)
      box(x-.03, 17.3, b-.035, x+.15, 21.02, b+.035, edge)
    }
  }
  box(l+.03, 20.98, -d+.03, r-.03, 21.25, -.03, pale)
  box(l, 21.25, -d, r, 21.35, 0, bronze)
  const cross = 0x536357
  box(19.03, 21.32, -1.93, 19.27, 25.22, -1.75, cross)
  box(18.34, 24.36, -1.96, 19.96, 24.56, -1.72, cross)
}

export function draw(batch, spec) {
  const [a,b] = spec.ring, frame = rowFrame(batch, a, b, -.68)
  const { face, box, length: w } = frame
  const u = (b[0]-a[0]) * TILE / (4096*w), v = (b[1]-a[1]) * TILE / (4096*w)
  const plan = spec.ring.map(([x,z]) => [((x-a[0])*u+(z-a[1])*v)*TILE/4096, ((z-a[1])*u-(x-a[0])*v)*TILE/4096])
  // Portico is open at the street plane. Start the main low roof behind its slab.
  const base = [[-.06,-3.57], ...plan.slice(2)]
  const rim = roofCap(frame, base, 4.78, roof)
  rim.forEach(([x,y,z], i) => {
    const [X,Y,Z] = rim[(i+1)%rim.length]
    face([[x,-.55,z], [X,-.55,Z], [X,Y,Z], [x,y,z]], brick)
  })
  box(3.7, 4.76, -47.04, 16.08, 7.26, -40.8, brick)
  box(3.67, 7.24, -47.06, 16.11, 7.33, -40.79, roof)
  for (const [a,b] of [[3.2,6.25],[22.5,19.45]]) {
    const p = z => [[a,4.78,z], [b,5.98,z], [b,4.76,z]]
    face(p(-3.57), brick)
    face(p(-36.5), brick)
    face([...p(-3.57).slice(0,2), ...p(-36.5).slice(0,2).reverse()], roof, 5)
  }
  // Clerestory, then the narrower, high ridge above both lean-tos.
  box(6.25, 4.7, -40.8, 19.45, 13.14, -3.55, brick)
  const gable = z => [[6.25,13.14,z],[12.9,15.91,z],[19.45,13.14,z]]
  for (const z of [-3.55,-40.8]) face(gable(z),brick)
  for (let i = 0; i < 2; i++) {
    const end = z => gable(z).slice(i,i+2)
    face([...end(-3.55), ...end(-40.8).reverse()], roof, 5)
    const [p,q] = end(-3.55)
    face([p,q,[q[0],q[1]+.33,-3.55],[p[0],p[1]+.33,-3.55]], brick)
  }
  const side = { face: (pts, ...attrs) => face(pts.map(([d,y,t]) => [6.25-t,y,-d]), ...attrs) }
  for (const d of [5.65,10.05,15.65,20.9,26.92,33.27]) {
    panel(side,d-1.03,5.98,d+1.03,11.75,.012,edge)
    panel(side,d-.98,6,d+.98,11.6,.02,stone)
    dividedLight(side,d-.7,6.23,d+.7,11.38,.04,glass,{
      trim: bronze, bars: [{ columns: 2, z:.06, half:.05 },{ rows: 5, z:.08, half:.04 }],
    })
  }
  rose(frame)
  box(-.06, -.55, -3.62, .8, 3.68, 0, brick)
  box(-.09, 3.34, -3.6, 17.4, 3.66, .04, stone)
  box(-.14, 3.65, -3.61, 17.42, 3.73, .11, pale)
  box(-.09, 3.56, -.02, 17.41, 3.6, .082, edge)
  box(.75, -.55, -3.6, 17.42, 3.36, -2.96, dark)
  for (const [l,r,next] of [[.8,3.14,4.27],[4.27,6.85,7.66],[7.66,10.34,11.16],[11.16,13.71,14.78],[14.78,17.39]]) {
    if (next) box(r, -.55, -.79, next, 3.34, 0, stone)
    const x = (l+r)/2
    for (const a of [x-.95,x+.03]) {
      box(a, .04, -2.98, a+.92, 2.98, -2.88, 0x713921)
      panel(frame,a+.1,.32,a+.82,2.75,-2.85,0x90472b)
    }
  }
  // Block in only the silhouette of the relief group above the porch.
  box(11.47,3.72,-1.32,13.94,4.68,-.52,stone)
  box(11.32,4.66,-1.38,14.09,4.89,-.45,pale)
  for (const [x,h,b] of [[11.81,6,.17],[12.7,7,.35],[13.62,6.13,.16]]) {
    const tier = (y,r) => [[x-r,y,-1.18], [x+r,y,-1.18], [x+r,y,-.67], [x-r,y,-.67]]
    const tiers = [tier(4.88,b*.92), tier(h-1.7*b,b*1.19), tier(h-b,b*.47)]
    for (let j = 0; j < 2; j++) {
      const low = tiers[j], high = tiers[j+1]
      for (let i = 0; i < 4; i++) {
        const next = (i+1)%4
        face([low[i], low[next], high[next], high[i]], stone, 0, [.82,1,.91,.68][i])
      }
    }
    face(tiers[2], stone)
    box(x-b*.49,h-b,-1.05,x+b*.49,h,-.78,pale)
  }
  belfry(frame,w)
}
