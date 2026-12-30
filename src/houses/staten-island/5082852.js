import { rowFrame } from '../../row-frame.js'

// Seguine Mansion. Local x increases eastward along the portico; -z runs inland.
const white = 0xf5f1e7, lap = 0xe2e0da, stone = 0xbab6ae, shadow = 0x8c8b88,
  dark = 0x302e2b, glass = 0x35474e, gilt = 0xb29352, slate = 0x4a494b

function wall({ box, face }) {
  const z = -2.78
  const rect = (a, b, c, d, q, color, kind = 0) =>
    face([[a,b,z+q],[c,b,z+q],[c,d,z+q],[a,d,z+q]],color,kind)
  const rail = (a,b,c,d,t,color) => box(a,b,z-.01,c,d,z+t,color)
  function boards(l, r, b, h) {
    if (h <= b) return
    rect(l,b,r,h,0,lap)
    for(let y = Math.ceil(b/.14)*.14; y<h-.02; y+=.14)
      rect(l,y,r,y+.012,.009,0xc5c3bb)
  }
  // The jambs return into the wall plane, not across an applied pane.
  for (const upper of [false,true]) {
    const base = upper ? 4.03 : .8, top = upper ? 7 : 3.95
    let start=0
    for (const x of [1.69,3.86,7.03,10.1,12.25]) {
      const door = x===7.03, w = door ? 1.04 : .43
      const l=x-w, r=x+w, b=base+(door?0:.38), h=upper?6.62:3.38
      boards(start,l,base,top)
      boards(l,r,base,b)
      boards(l,r,h,top)
      start=r
      for(const a of [l-.065,r]) box(a,b,z-.16,a+.065,h,z+.04,white)
      box(l-.09,h,z-.16,r+.09,h+.075,z+.09,white)
      box(l-.09,b-.057,z-.16,r+.09,b,z+.105,white)
      rect(l,b,r,h,-.15,glass,9.375)
      if (!door) {
        for (const a of [l-.515,r+.08]) {
          rail(a,b,a+.435,h,.078,dark)
          for(let j=b+.06;j<h-.06;j+=.072) rect(a+.04,j,a+.395,j+.018,.09,0x484640)
          rect(a,b+.96,a+.435,b+1.02,.098,0x252423)
        }
        for(const a of [l+w*2/3,r-w*2/3]) rect(a-.014,b,a+.014,h,-.121,white)
        for(let i=1;i<4;i++) {
          const y=b+i*(h-b)/4, t=i===2?.033:.014
          rect(l,y-t,r,y+t,-.11,white)
        }
        continue
      }
      // Transom with three lights; fluted impression on the outer pilasters.
      for(const a of [l-.33,r+.08]) {
        rail(a,b,a+.25,h+.22,.18,white)
        rect(a+.052,b+.19,a+.198,h+.04,.193,0xd4d0c5)
        rail(a-.05,h+.1,a+.3,h+.25,.24,white)
      }
      rail(l-.41,h+.25,r+.41,h+.36,.28,white)
      for (const a of [x-.62,x+.54]) {
        box(a,b,z-.16,a+.08,h,z+.034,white)
        const u=a<x?l:a+.08, v=a<x?a:r
        rect(u,b,v,b+.58,-.09,white)
        for(let i=1;i<=3;i++) rect(u,b+.58+i*.39,v,b+.61+i*.39,-.08,gilt)
      }
      box(l,h-.35,z-.16,r,h-.27,z+.042,white)
      box(x-.54,b,z-.15,x+.54,h-.35,z-.085,upper?dark:white)
      for(let i=0;i<3;i++) {
        const y=b+.13+i*.68
        rect(x-.45,y,x+.45,y+.575,-.074,upper?0x4d423a:0xd7bf89)
        rect(x-.397,y+.055,x+.397,y+.52,-.06,upper?dark:lap)
      }
      box(x-.47,b+.88,z-.08,x-.42,b+1.05,z+.031,dark)
      box(x-.062,b+1.35,z-.08,x+.062,b+1.49,z+.018,gilt)
    }
    boards(start,13.94,base,top)
  }
}

// Narrow alternating diagonals on the upper gallery and relieved post faces.
function gallery({ face, box }) {
  box(0,-.54,-2.78,13.94,.8,.05,stone)
  box(-.02,.695,-2.79,13.96,.8,.14,white)
  for(let j=0;j<5;j++) {
    const z=1.64-j*.306, y=.16*(j+1)
    box(5.58,-.49,.12,8.4,y,z,0x908984)
    box(5.55,y-.047,z-.3,8.43,y+.008,z+.025,0xc8bfb0)
  }
  box(0,3.79,-2.8,13.94,4.03,-.21,0x939fa3)
  box(0,3.85,-.23,13.94,4.045,-.095,white)
  for(const y of [4.11,4.99]) box(.28,y,-.26,13.66,y+.062,-.15,white)
  const axes=[.29,2.89,5.54,8.4,11.05,13.65]
  for(let i=0;i<axes.length;i++) {
    const x=axes[i]
    box(x-.31,.86,-.59,x+.31,6.97,.045,white)
    box(x-.202,1.1,.043,x+.202,6.65,.054,0xdfddd8)
    for(const a of [x-.23,x+.197]) box(a,1.09,.047,a+.033,6.69,.085,white)
    for(const [y,h,r] of [[.8,1,.395],[1,1.08,.36],[6.66,6.73,.345],[6.73,6.9,.394],[6.9,6.98,.47]])
      box(x-r,y,-.27-r,x+r,h,r-.27,white)
    if(i===0) continue
    const a=axes[i-1]+.3, span=x-.3-a, n=2*Math.round(span/.2)
    for(let j=0;j<n;j++) {
      const u=a+j*span/n, v=u+span/n, b=j%2?5.01:4.16, h=j%2?4.16:5.01
      face([[u-.016,b,-.18],[u+.016,b,-.18],[v+.016,h,-.18],[v-.016,h,-.18]],white)
    }
  }
  for(const y of [3.79,6.98]) {
    box(6.98,y-.48,-1.53,7.02,y,-1.48,dark)
    box(6.87,y-.76,-1.62,7.13,y-.48,-1.37,0xb69a6c,9.25)
    for(const h of [y-.81,y-.5]) box(6.83,h,-1.65,7.17,h+.072,-1.34,dark)
    for(const a of [6.86,7.11]) box(a,y-.77,-1.36,a+.034,y-.49,-1.33,dark)
  }
}

function pediment({face,box}) {
  box(0,6.98,-15.55,13.94,8.32,.04,lap)
  for(const [y,h,w,c] of [[6.98,7.07,.15,white],[7.07,7.16,.23,white],[7.16,7.22,.13,stone],
    [7.78,7.91,.23,white],[7.91,8.04,.35,white],[8.04,8.15,.36,shadow],[8.15,8.24,.4,white]])
    box(-w,y,-15.55-w,13.94+w,h,w,c)
  const peak=11.31, ridge=6.96
  for(const s of [-1,1]) {
    const p=(t,d,off=0)=>[ridge+s*t,peak-.417*t-off,-d]
    const w=7.35
    face([p(0,-.41),p(w,-.41),p(w,15.94),p(0,15.94)],slate,5)
    face([p(w,-.41),p(w,-.41,.084),p(w,15.94,.084),p(w,15.94)],dark,5)
    for(const d of [-.07,15.55])
      face([p(0,d),p(w,d),[ridge,peak-.417*w,-d]],lap)
    for(const [u,v,z,c] of [[0,.06,.41,slate],[.06,.27,.4,white],[.27,.32,.35,stone],[.32,.41,.32,white]]) {
      const end=(8.24-peak+v)/-.417
      face([p(0,-z,u),p(end,-z,u),p(end,-z,v),p(0,-z,v)],c)
      face([p(0,-z,v),p(end,-z,v),p(end,-.07,v),p(0,-.07,v)],shadow)
    }
  }
  // Segmental fanlight. All spokes start at the small white hub on the chord.
  const hub=[ridge,8.65,.108]
  const arc=(i,r,z)=>[ridge+1.36*r*Math.sin(i*Math.PI/20),8.65+.83*r*Math.cos(i*Math.PI/20),z]
  for(let i=-10;i<10;i++) {
    face([hub,arc(i,1,.108),arc(i+1,1,.108)],glass,9.375)
    for(const [r,t] of [[.56,.59],[1,1.075]])
      face([arc(i,r,.138),arc(i,t,.138),arc(i+1,t,.138),arc(i+1,r,.138)],white)
    face([[ridge,8.65,.17],arc(i,.16,.17),arc(i+1,.16,.17)],white)
    if(i%2===0) face([arc(i-.33,.12,.153),arc(i-.065,1,.153),arc(i+.065,1,.153),arc(i+.33,.12,.153)],white)
  }
  box(5.47,8.57,.04,8.45,8.66,.205,white)
  for(const x of [.59,13.4]) for(const d of [6.35,12.54]) {
    const h=x<1?11.57:12.3
    box(x-.31,8.42,-d-.59,x+.31,h,-d+.59,0x905846)
    for(let y=8.96;y<h-.2;y+=.115) box(x-.316,y,-d-.596,x+.316,y+.011,-d+.596,0xb7856b)
    box(x-.37,h-.2,-d-.66,x+.37,h-.052,-d+.66,0x734434)
    box(x-.34,h-.052,-d-.63,x+.34,h,-d+.63,stone)
  }
}

function wing({face,box}) {
  box(-3.84,-.54,-13.25,.01,3.84,-9.15,lap)
  for(const d of [9.15,13.25]) {
    face([[-3.9,3.84,-d],[.1,3.84,-d],[.1,4.9,-11.38],[-3.9,4.9,-11.38]],slate,5)
    face([[-3.84,3.84,-d],[-3.84,3.84,-11.38],[-3.84,4.9,-11.38]],lap)
  }
  box(-3.84,-.54,-15.55,.01,2.86,-13.25,lap)
  face([[-3.84,3.25,-13.25],[0,3.25,-13.25],[0,2.86,-15.55],[-3.84,2.86,-15.55]],slate,5)
  face([[-3.84,3.25,-13.25],[-3.84,2.86,-13.25],[-3.84,2.86,-15.55]],lap)
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-1.78)
  // Slightly square the side walls to keep the gable centered over the portico.
  f.box(0,-.54,-15.55,13.94,.8,-2.78,stone)
  f.box(0,.8,-15.55,13.94,6.98,-3.02,lap)
  for(const x of [0,13.88]) f.box(x,.8,-3.03,x+.06,6.98,-2.77,white)
  wall(f)
  gallery(f)
  pediment(f)
  wing(f)
}
