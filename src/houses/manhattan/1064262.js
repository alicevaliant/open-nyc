import { rowFrame } from '../../row-frame.js'

const stone = 0xc5aa81, light = 0xe0c89c, shade = 0x866b4c, joint = 0x665447
const rough = 0x917455, slate = 0x675e58, pane = 0x324448, iron = 0x342f2a

// Fort Washington Avenue. The step at the front of the footprint includes
// the stair. Put the carved screen back at the line of the laser peaks.
export function draw(batch, spec) {
  const { face, box } = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const center = 7.42
  const plate = (l, y, r, h, z, color, kind) =>
    face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
  const strip = (a, b, c, d, z, color) => face([a,b,c,d].map(p => [...p,z]), color)
  const line = (a,b,w,z,color) => {
    const [x,y] = a, [u,v] = b, k = w / Math.hypot(u-x,v-y) / 2
    const dx = (v-y)*k, dy = (x-u)*k
    strip([x+dx,y+dy],[u+dx,v+dy],[u-dx,v-dy],[x-dx,y-dy],z,color)
  }
  function roundel(x,y,r,z,color) {
    const p = i => [x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z]
    for (let i=0;i<12;i++) face([[x,y,z],p(i),p(i+1)],color)
  }

  // The eastern buffer begins at grid x=12224 and includes the rear
  // structures. Let these roof planes die into it rather than doubling them.
  const end = x => -32.28 - x*8/31
  function roof(l,r,y,h,front) {
    const a = [l,y,front], b = [r,h,front], c = [r,h,end(r)], d = [l,y,end(l)]
    face([a,b,c,d],slate,0,y<h ? .85 : 1.04)
    for (const [p,q] of [[a,b],[b,c],[c,d],[d,a]])
      face([[p[0],-1.32,p[2]],[q[0],-1.32,q[2]],q,p],rough,0,p===a ? 1 : .83)
  }
  roof(-1.72,.18,7.12,8.31,-4.72)
  roof(.18,2.46,8.31,9.74,-2.9)
  roof(2.46,center,13.32,17.57,-2.93)
  roof(center,12.4,17.57,13.32,-2.93)
  roof(12.4,16.6,9.61,7.1,-2.9)
  roof(16.58,20.27,4.85,4.85,-27.7)
  // Gable screen and rake mouldings.
  plate(2.46,-.15,12.4,14.7,-2.91,stone)
  for (const sign of [-1,1]) {
    const x = center + sign*4.96
    face([[x,14.69,-2.91],[center,19,-2.91],[center,14.69,-2.91]],stone)
    for (const [drop,w,color] of [[0,.12,shade],[.18,.17,light],[1.03,.12,shade],[1.18,.12,light]])
      line([center,19-drop],[x,14.69-drop],w,-2.82,color)
    for (let j=0;j<6;j++) {
      const dx = .66 + j*.63, h = 18.34 - dx*.867, u = center+sign*dx
      roundel(u,h,.27,-2.795,shade)
      roundel(u,h,.2,-2.78,joint)
      for (const s of [-1,1]) for (const t of [-1,1])
        roundel(u+.114*s,h+.114*t,.062,-2.76,light)
      plate(u-.16,11.2,u+.16,h-1,-2.87,0xb39a74)
      for (const s of [-1,1]) line([u,h-.85],[u+.19*s,h-1.05],.075,-2.85,shade)
    }
    const edge = sign<0 ? .18 : 16.54, top = sign<0 ? 9.55 : 9.58
    line([x,top],[edge,sign<0 ? 8.18 : 7.1],.16,-2.77,light)
  }

  // Pointed head with concentric archivolts, generated as two circular arcs.
  function arch(x,y,r,spring,h,z,color,kind=0,bands=[shade,light,stone]) {
    const offset = (h*h-r*r)/(2*r)
    const angle = Math.atan2(h,offset)
    plate(x-r,y,x+r,spring,z,color,kind)
    for (const sign of [-1,1]) {
      const point = (i,w) => {
        const a = angle*i/10
        return [x+sign*((r+offset)*Math.cos(a)-offset)*(1+w/r), spring+(r+offset)*Math.sin(a)*(1+w/h)]
      }
      for (let i=0;i<10;i++) face([[x,spring,z],[...point(i,0),z],[...point(i+1,0),z]],color,kind)
      for (const [j,tint] of bands.entries()) {
        const a = .084*j, b = a+.084, d = z+.025+j*.043
        const l = x+sign*(r+a), u = x+sign*(r+b)
        box(Math.min(l,u),y,z-.04,Math.max(l,u),spring,d,tint)
        for (let i=0;i<10;i++) {
          strip(point(i,a),point(i,b),point(i+1,b),point(i+1,a),d,tint)
          const p=point(i,a), q=point(i+1,a)
          face([[...p,d],[...q,d],[...q,z],[...p,z]],shade)
        }
      }
    }
  }
  for (const [x,r] of [[.92,.727],[13.91,.84]]) {
    arch(x,2.14,r,4.85,1.12,-2.83,pane,9.375)
    box(x-1.08,1.87,-2.97,x+1.08,2.14,-2.6,stone)
    plate(x-.035,2.14,x+.035,5.94,-2.755,shade)
    for (let i=1;i<=3;i++) plate(x-r,2.1+i*.84,x+r,2.13+i*.84,-2.735,light)
  }
  // Broken ashlar courses at the side buttresses and pale base.
  for (const [x,z] of [[-1.19,-4.72],[16.02,-2.9]]) {
    box(x-.54,-1.32,z-.22,x+.54,7.39,z+.34,rough)
    for (let j=0;j<22;j++) {
      const h=j*.331, width=j%2 ? .32 : .52
      plate(x-width,h,x+width,h+.311,z+.368,[stone,0xaa8864,0xb49572,0x89725d][j%4])
    }
    for (const h of [1.1,4.74,7.29]) box(x-.62,h,z-.32,x+.62,h+.14,z+.51,light)
    face([[x-.51,7.4,z+.35],[x+.51,7.4,z+.35],[x,8.3,z+.14]],stone)
  }
  box(12.69,-1.32,-3,15.51,1.11,-2.67,stone)
  arch(center,6.54,2.39,10.46,2.91,-2.79,pane,9.375,[light,shade,joint,light,shade,stone,light])
  for (let i=-3;i<=3;i++) {
    const x=center+i*.597
    box(x-.044,6.54,-2.84,x+.044,10.49,-2.65,stone)
  }
  for (let i=1;i<=4;i++) plate(5.04,6.52+i*.975,9.8,6.55+i*.975,-2.68,0xa5a185)
  for (const x of [6.22,8.62]) arch(x,10.48,1.104,10.53,1.41,-2.71,0x435860,9.375,[stone])
  roundel(center,12.1,.96,-2.62,stone)
  roundel(center,12.1,.873,-2.6,pane)
  for (const [dx,dy] of [[0,.5],[-.43,-.24],[.43,-.24]]) {
    roundel(center+dx,12.1+dy,.37,-2.58,stone)
    roundel(center+dx,12.1+dy,.316,-2.55,0x506067)
  }
  box(3.45,5.69,-3,11.43,6.5,-2.51,shade)
  for(const y of [5.65,6.43]) box(3.4,y,-2.9,11.47,y+.12,-2.38,light)
  for(let i=0;i<=24;i++) {
    const x=3.51+i*.326
    box(x-.056,5.76,-2.55,x+.056,6.45,-2.41,stone)
    roundel(x,6.32,.097,-2.39,light)
  }
  // Paired entrances inside a common hood. Do not carry the window glass
  // down to grade. Shallow side niches flank the inner stone portal.
  for(const x of [4.04,10.8]) arch(x,.96,.31,4.19,.48,-2.76,shade,0,[light,stone])
  arch(center,.94,1.86,3.19,2.33,-2.74,joint,0,[shade,light,stone,shade,light,stone,light])
  for (const x of [6.72,8.12]) {
    arch(x,.94,.593,3.17,.78,-2.695,0x957950,0,[stone])
    plate(x-.54,.94,x+.54,3,-2.637,0x231e1b)
  }
  box(7.32,.94,-2.78,7.52,3.84,-2.49,stone)
  for (let i=-8;i<=8;i++) {
    const a = i*Math.atan2(2.33,.532)/8
    const x = center+Math.sign(i)*(2.39*Math.cos(Math.abs(a)-1.346)-.532)
    roundel(x,3.19+2.39*Math.sin(1.346-Math.abs(a)),.105,-2.565,light)
  }
  face([[6.31,5.86,-2.29],[8.53,5.86,-2.29],[center,7.87,-2.29]],stone)
  for(const s of [-1,1]) {
    line([center,7.96],[center+s*2.52,3.21],.18,-2.26,shade)
    line([center,7.96],[center+s*2.52,3.21],.105,-2.23,light)
  }
  for(const [x,y] of [[7.42,6.97],[7.06,6.36],[7.78,6.36]]) {
    roundel(x,y,.334,-2.215,shade)
    roundel(x,y,.28,-2.19,light)
  }
  // Pier spines, pinnacles and cross.
  for(const x of [2.65,12.17]) {
    box(x-.72,-1.32,-3.82,x+.72,19.12,-2.35,stone)
    box(x-.76,-1.32,-2.44,x+.76,9.37,-1.55,0xad8d64)
    for(let i=0;i<5;i++) {
      const u=x-.64+i*.319
      box(u-.093,9.36,-2.38,u+.093,19.33,-2.17,light)
    }
    for(const y of [1.12,1.32,2.02,9.25,19.11]) box(x-.81,y,-3.88,x+.81,y+.145,y>10?-2.1:-1.42,light)
    arch(x,2.2,.39,8.92,.88,-1.49,shade,0,[stone,light])
    for(const sign of [-1,1]) line([x,11],[x+sign*.755,9.3],.122,-1.29,light)
    const p = (j,t,r) => [x+Math.cos(j*Math.PI/4)*r,19.23+t*4.16,-2.95+Math.sin(j*Math.PI/4)*r]
    for(let j=0;j<8;j++) {
      face([p(j,0,.91),p(j+1,0,.91),p(j,1,0)],j%2===0 ? stone:light)
      for(let i=1;i<9;i++) {
        const [u,y,z]=p(j,i/9,.91*(1-i/9))
        box(u-.09,y,z-.09,u+.09,y+.12,z+.09,stone)
      }
    }
  }
  for(const x of [3.85,center,10.99]) {
    const h = x===center ? 17 : 13.25
    arch(x,h-2.61,.26,h-.45,.53,-2.72,shade,0,[stone,light])
    box(x-.48,h-2.78,-2.86,x+.48,h-2.56,-2.43,light)
  }
  box(7.14,18.49,-3.29,7.7,19.65,-2.68,stone)
  box(7.34,19.55,-3.05,7.5,21.31,-2.84,light)
  box(6.95,20.51,-3.05,7.89,20.66,-2.84,light)
  box(3.39,-1.32,-2.96,11.5,.96,-1.6,shade)
  for(let i=0;i<5;i++) box(3.54,-1.32,-1.6+.31*i,11.35,.80-.16*i,-1.29+.31*i,0x8b7968)
  for(const x of [3.64,7.42,11.22]) {
    for(let i=0;i<=2;i++) box(x-.042,.8-.32*i,-1.53+.61*i,x+.042,1.7-.32*i,-1.45+.61*i,iron)
    face([[x,1.65,-1.52],[x,1,-.23],[x,1.08,-.23],[x,1.73,-1.52]],iron)
  }
}
