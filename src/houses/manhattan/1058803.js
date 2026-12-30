import { rowFrame } from '../../row-frame.js'

// West 132nd Street. Metres from the left corner; positive z faces the street.
export function draw(batch, spec) {
  const [a, b] = spec.ring
  const { box, face, length: width } = rowFrame(batch, a, b, -0.68)
  const { axis, doors, rose } = spec.fit
  const brick = 0x9c4838, brown = 0x723c34, roof = 0x5e514d, copper = 0x4b9993
  const cream = 0xe9d5af, stone = 0xcab692, dark = 0x756357, recess = 0x362a28
  const lead = 0x212b33, brass = 0xb29051, pale = 0xe8dcc2
  function panel(l, y, r, h, z, c, kind = 0) {
    face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], c, kind)
  }
  function band(l, y, r, h, z, t, c) {
    face([[l,y,z], [r,h,z], [r,h+t,z], [l,y+t,z]], c)
  }
  function ring(x,y,z,r,R,c,n=16,kind=0) {
    const at = (i,s) => [x+s*Math.cos(2*Math.PI*i/n), y+s*Math.sin(2*Math.PI*i/n), z]
    for (let i=0;i<n;i++) {
      const arc = [at(i,r),at(i,R),at(i+1,R)]
      if (r) arc.push(at(i+1,r))
      face(arc,c,kind)
    }
  }
  // Raised border with repeating lozenges.
  function braid(l,r,y,h,z) {
    panel(l,y,r,h,z,dark)
    panel(l,y,r,y+0.065,z+0.01,cream)
    panel(l,h-0.065,r,h,z+0.01,cream)
    const count = Math.round((r-l)/(h-y)), step = (r-l)/count
    for (let i=0;i<count;i++) {
      const x=l+(i+0.5)*step
      for (const sign of [-1,1]) {
        const v = sign>0 ? h-0.11 : y+0.045, mid=(y+h)/2-0.03
        band(x-step/2,mid,x,v,z+0.02,0.06,cream)
        band(x,v,x+step/2,mid,z+0.02,0.06,cream)
      }
    }
  }

  // A pitched nave flanked by two shallow roofs, one continuing around the L return.
  const wall = (p,q,c=brick,base=-1.32) => face([[p[0],base,p[2]],[q[0],base,q[2]],q,p],c)
  const strip = (p,q,r,s) => {
    wall(p,q)
    face([p,q,r,s],roof,5)
    wall(r,s,brown)
  }
  const ridge = (x,d) => 22.96 - 0.573*Math.abs(x-axis) - 0.0014*(d-15)
  const back = x => 29.534+0.01973*x
  for (const [l,r] of [[6,axis],[axis,16.3]])
    strip([l,ridge(l,0),0],[r,ridge(r,0),0],[r,ridge(r,back(r)),-back(r)],[l,ridge(l,back(l)),-back(l)])
  for (const x of [6,16.3])
    wall([x,ridge(x,0),0],[x,ridge(x,back(x)),-back(x)],brown,11.8)
  const left = (x,d) => [x,12.31+0.055*x+0.003*(d-15),-d]
  const right = (x,d) => [x,13.58-0.059*x-0.0113*(d-15),-d]
  const wing = (x,d) => [x,12.18-0.029*x+0.02*(d-15),-d]
  const corner = left(-0.295,17.01), end = wing(-7.593,17.028), tip = wing(-7.843,29.379)
  const seam = left(-0.295,back(-0.295))
  wall(left(0,0),corner,brown)
  wall(left(0,0),left(6,0))
  face([left(0,0),left(6,0),left(6,17.01),corner],roof,5)
  face([corner,left(6,17.01),left(6,back(6)),seam],roof,5)
  face([end,corner,seam,tip],roof,5)
  wall(corner,end)
  wall(end,tip,brown)
  wall(tip,seam,brown)
  wall(seam,left(6,back(6)),brown)
  strip(right(16.3,0),right(width,0),right(22.529,29.978),right(16.3,back(16.3)))
  wall(right(width,0),right(22.529,29.978),brown)

  // Raking front parapets and their folded copper caps.
  function coping(points,z,depth,y0) {
    for (let i=1;i<points.length;i++) {
      const [l,y]=points[i-1], [r,h]=points[i]
      const edge = (x,k,t) => [x,k,t]
      face([[l,y0,z],[r,y0,z],[r,h,z],[l,y,z]],brick)
      face([[l,y0,depth],[r,y0,depth],[r,h,depth],[l,y,depth]],brown)
      face([edge(l,y,z),edge(r,h,z),edge(r,h,depth),edge(l,y,depth)],copper)
      for (const [v,t,c] of [[-1.18,0.14,cream],[-0.93,0.53,dark],[-0.49,0.15,pale],[-0.34,0.34,copper]])
        band(l,y+v,r,h+v,z+0.055,t,c)
      const n=Math.round((r-l)/0.32)
      for (let j=0;j<n;j++) {
        const x=l+(j+0.5)*(r-l)/n, k=y+(h-y)*(x-l)/(r-l)
        panel(x-0.076,k-0.79,x+0.076,k-0.54,z+0.075,stone)
      }
    }
    for (const [x,h] of [points[0],points.at(-1)])
      face([[x,y0,depth],[x,y0,z],[x,h,z],[x,h,depth]],brown)
  }
  coping([[0,14.08],[1.8,14.08],[5.27,16.17]],0.23,-0.44,11.98)
  coping([[17.03,16.17],[20.62,14.08],[width,14.08]],0.23,-0.44,11.98)
  coping([[5.2,23.16],[7.4,23.16],[axis,25.56],[14.84,23.16],[17.04,23.16]],0.45,-0.42,19.08)

  // Arch spandrels: use two circular arcs meeting at a point.
  function lancet(x,y,z,rise,r,t,c) {
    const run=(rise*rise-r*r)/(2*r), sweep=Math.atan2(rise,run)
    for (const s of [-1,1]) {
      const point=(i,w)=>[x+s*((r+run+w)*Math.cos(sweep*i/8)-run),y+(r+run+w)*Math.sin(sweep*i/8),z]
      for(let i=0;i<8;i++) {
        const arc=[point(i,0),point(i+1,0)]
        if (t) arc.push(point(i+1,t),point(i,t))
        else arc.push([x,y,z])
        face(arc,c)
      }
    }
  }
  function arcade(l,r,y,h,n,z) {
    panel(l,y,r,h,z,brown)
    const span=(r-l)/n, spring=h-span*0.79
    for(let i=0;i<n;i++) {
      const x=l+span*(i+0.5)
      panel(x-span*0.4,y,x+span*0.4,spring,z+0.02,recess)
      panel(x-span*0.31,y,x+span*0.31,spring,z+0.04,dark)
      lancet(x,spring,z+0.05,span*0.63,span*0.4,0,recess)
      lancet(x,spring,z+0.07,span*0.63,span*0.4,0.086,stone)
      const post=l+i*span
      panel(post-0.05,y,post+0.05,spring,z+0.07,stone)
      panel(post-0.095,spring-0.105,post+0.095,spring,z+0.08,pale)
    }
  }

  // Red masonry piers with alternating bands of moulded pale stone.
  for (const [l,r,h,z] of [[0,1.99,12.83,0.32],[5.2,7.4,21.92,0.59],
                           [14.84,17.04,21.92,0.59],[20.35,width,12.83,0.32]]) {
    box(l,-0.4,-0.36,r,h,z,brick)
    box(l,-0.3,z,r,0.86,z+0.12,stone)
    for (let y=0.86;y<h;y+=0.874) {
      box(l,y,z-0.09,r,y+0.19,z+0.04,cream)
      panel(l,y+0.05,r,y+0.135,z+0.055,dark)
    }
    for (const y of [1.16,5.28,8.09,12.22,13.15])
      if (y+0.72<h) braid(l,r,y,y+0.7,z+0.07)
    box(l-0.05,5.89,z,r+0.05,6.08,z+0.12,stone)
    box(l-0.04,9.02,z,r+0.04,9.26,z+0.17,pale)
  }
  for (const [l,r] of [[1.99,5.2],[17.04,20.35]]) {
    const x=(l+r)/2
    braid(l,r,5.21,5.94,0.235)
    arcade(l,r,6.02,8.39,5,0.125)
    box(l,8.48,0,r,8.79,0.35,dark)
    box(l,8.81,0,r,9.17,0.39,pale)
    panel(l,9.29,r,12.72,0.32,dark)
    panel(l+0.13,9.44,r-0.13,12.58,0.34,stone)
    panel(l+0.27,9.64,r-0.27,12.42,0.36,brown)
    panel(x-0.54,10.07,x+0.54,11.99,0.38,cream)
    panel(x-0.43,10.18,x+0.43,11.88,0.4,recess)
    // Abstract the tiny reliefs rather than identifying the figures.
    ring(x,11.4,0.42,0,0.22,cream)
    face([[x-0.34,10.3,0.42],[x+0.34,10.3,0.42],[x+0.16,11.14,0.42],[x-0.11,11.14,0.42]],stone)
  }
  arcade(7.4,14.84,10.58,12.96,10,0.43)
  braid(7.4,14.84,12.96,13.43,0.54)

  const [cx,cy,r] = rose
  // Recess the glass behind the upper frame. Join the circular reveal to a square.
  const circle = (i, radius, z) => [cx+radius*Math.cos(i*Math.PI/20),cy+radius*Math.sin(i*Math.PI/20),z]
  const square = i => circle(i,3.13/Math.max(Math.abs(Math.sin(i*Math.PI/20)),Math.abs(Math.cos(i*Math.PI/20))),0.55)
  for (let i=0;i<40;i++) {
    face([circle(i,r,0.05),circle(i+1,r,0.05),circle(i+1,r,0.66),circle(i,r,0.66)],recess)
    face([circle(i,r,0.55),square(i),square(i+1),circle(i+1,r,0.55)],brown)
  }
  for (const [half,z,c] of [[3.53,0.50,cream],[3.37,0.515,dark],[3.22,0.53,stone]]) {
    panel(cx-half,cy-half,cx+half,cy-3.11,z,c)
    panel(cx-half,cy+3.11,cx+half,cy+half,z,c)
    panel(cx-half,cy-3.11,cx-3.11,cy+3.11,z,c)
    panel(cx+3.11,cy-3.11,cx+half,cy+3.11,z,c)
  }
  for(const x of [cx-2.63,cx+2.63]) for(const y of [cy-2.64,cy+2.64]) {
    ring(x,y,0.59,0,0.34,stone)
    ring(x,y,0.61,0,0.225,recess)
  }
  ring(cx,cy,0.05,0,r,0x77a6bd,40,9.375)
  for(const [inner,outer,z,c] of [[r,2.15,0.66,lead],[2.15,2.29,0.69,pale],
    [2.29,2.4,0.71,dark],[2.4,2.74,0.74,cream],[2.74,2.82,0.75,dark],[2.82,2.94,0.76,stone]])
    ring(cx,cy,z,inner,outer,c,40)
  for(const s of [-0.91,0,0.91]) {
    const t=Math.sqrt(r*r-s*s)
    panel(cx+s-0.031,cy-t,cx+s+0.031,cy+t,0.081,lead)
    panel(cx-t,cy+s-0.031,cx+t,cy+s+0.031,0.081,lead)
  }
  panel(cx-0.12,cy-1.24,cx+0.12,cy+1.24,0.101,lead)
  panel(cx-1.06,cy-0.115,cx+1.06,cy+0.115,0.101,lead)
  ring(cx,cy,0.117,0.36,0.48,lead)
  face([[cx-3.34,20.44,0.54],[cx+3.34,20.44,0.54],[cx,22.63,0.54]],pale)
  ring(cx,21.52,0.57,0,0.76,brass)
  ring(cx,21.52,0.59,0,0.61,lead)
  ring(cx,21.52,0.61,0.21,0.32,stone)

  // The deeper central porch carries a pointed arch above a square lintel.
  box(7.4,-0.45,0,14.84,10.53,0.39,brown)
  coping([[6.94,9.92],[8.1,9.92],[axis,12.04],[14.18,9.92],[15.32,9.92]],1.84,0.58,6.02)
  for(const [l,h] of [[6.94,8.44],[13.8,15.32]]) {
    box(l,-0.33,0.4,h,6.15,1.81,brick)
    for(let y=0.8;y<5.7;y+=0.86) box(l,y,1.1,h,y+0.21,1.89,stone)
    box(l-0.04,0,0.7,h+0.04,0.81,1.98,cream)
    braid(l,h,5.06,5.75,1.93)
    box(l-0.1,5.75,0.86,h+0.1,6.1,2.03,dark)
    braid(l,h,7.86,8.58,1.93)
    for (const y of [6.38,7.16]) {
      panel(l,y,h,y+0.18,1.926,pale)
      panel(l,y+0.06,h,y+0.114,1.939,dark)
    }
  }
  lancet(axis,5.81,1.93,4.61,2.81,0,recess)
  for (const [radius,rise,z,c] of [[2.77,4.56,2.01,stone],[2.55,4.29,2.04,dark],
    [2.37,4.04,2.05,cream],[2.13,3.79,2.06,brown],[1.87,3.39,2.07,stone]]) {
    lancet(axis,5.81,z,rise,radius,0.135,c)
    for(const s of [-1,1]) {
      const x=axis+s*(radius+0.067)
      box(x-0.089,0.57,0.18,x+0.089,5.86,z,c)
      box(x-0.15,5.54,z-0.05,x+0.15,5.92,z+0.075,stone)
    }
  }
  lancet(axis,5.81,1.95,3.26,1.8,0,dark)
  // A compact, stylised relief group under the arch.
  for(const i of [-1,0,1]) {
    const x=axis+0.87*i,y=i ? 7.1 : 7.94
    ring(x,y,1.98,0,0.34,cream)
    ring(x,y,2,0,0.27,stone)
    ring(x,y-0.02,2.02,0,0.19,pale)
    face([[x-0.55,5.91,1.99],[x+0.55,5.91,1.99],[x+0.2,y-0.28,1.99],[x-0.18,y-0.28,1.99]],stone)
  }
  box(axis-1.88,5.18,0.62,axis+1.88,5.81,2,cream)
  for (const x of doors) {
    const z=x===axis ? 0.84 : 0.14
    const transom=x===axis ? 3.33 : x>axis ? 3.46 : 3.58
    box(x-1.48,0,0.02,x+1.48,5.18,z-0.035,recess)
    for(const s of [-1,1]) {
      const a=x+s*1.25
      box(a-0.18,0,z-0.1,a+0.18,4.96,z+0.26,stone)
      panel(a-0.064,0.26,a+0.064,4.81,z+0.28,cream)
      const q=x+s*0.505
      panel(q-0.487,0.31,q+0.487,transom-0.085,z,0x432b23)
      for (const y of [0.5,1.92]) {
        panel(q-0.371,y,q+0.371,y+1.24,z+0.02,0x674338)
        panel(q-0.311,y+0.065,q+0.311,y+1.18,z+0.047,0x322527)
      }
      box(x+s*0.21-0.028,1.37,z,x+s*0.21+0.028,1.79,z+0.12,brass)
      panel(q-0.462,transom,q+0.462,4.48,z,0x8d9b9d,9.375)
      if (x===axis) {
        for (let i=-1;i<=1;i++) {
          const cx=q+0.21*i
          panel(cx-0.025,transom,cx+0.025,4.48,z+0.024,lead)
          panel(q-0.46,3.9+i*0.27,q+0.46,3.94+i*0.27,z+0.028,lead)
        }
      }
    }
    box(x-1.41,4.59,z-0.05,x+1.41,5.08,z+0.29,cream)
    panel(x-1.19,4.71,x+1.19,4.91,z+0.32,dark)
    ring(x,4.83,z+0.34,0,0.23,stone)
    for (let i=0;i<2;i++) box(x-1.43,-0.16,z,x+1.43,0.34-i*0.17,2.19+i*0.33,stone)
  }
  // Leave the openings clear between the low fence sections.
  for(const [l,h] of [[0,2.03],[5.26,9.37],[12.87,16.99],[20.27,width]]) {
    box(l,-0.12,2.29,h,0.25,2.49,stone)
    for(const y of [0.42,1.23,1.38]) box(l,y,2.38,h,y+0.051,2.44,lead)
    for(let x=l+0.06;x<h;x+=0.171) box(x-0.019,0.25,2.36,x+0.019,1.49,2.42,lead)
  }
}
