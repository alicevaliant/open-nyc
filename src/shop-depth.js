// Behind an ordinary shop window. The wall is one flat quad, so follow the
// sightline through the glass to whichever side of a display-sized box it meets:
// back, side, floor or ceiling. One hit test, no loop, no texture, no geometry.
// What is on the shelves is illustration. It claims nothing about the shop.
export const shopDepth = `
// at: metres from the middle of the pane and above its sill. way: along, up, in.
vec3 shopRoom(vec2 at,vec2 box,float deep,vec3 way,float seed,bool entry,float px){
  // The bay extends below the deck and into the piers, outside the room.
  vec3 deck=vec3(.55,.49,.42);
  if(at.y<0. || abs(at.x)>box.x)return deck*.74;
  // wallFrame bounds way.z. A parallel side cannot beat the back wall.
  float back=deep/way.z;
  vec2 reach=vec2(way.x>0.?box.x:-box.x,way.y>0.?box.y:0.)-at;
  vec3 k=vec3(way.x==0.?back:reach.x/way.x,way.y==0.?back:reach.y/way.y,back);
  float near=min(k.z,min(k.x,k.y));
  vec3 p=vec3(at,0.)+way*near;
  float fine=1.-smoothstep(.045,.13,px),aa=max(.5*px,.0001);
  vec3 wall=mix(vec3(.62,.55,.45),vec3(.40,.50,.51),step(.45,fract(seed*7.31)));
  // Light comes down from the head of the window and thins toward the back.
  float fall=(.62+.55*p.y/box.y)*(1.-.30*p.z/deep);
  if(k.z<=near){
    if(entry){
      // A counter, a lit wall behind it, something framed.
      float counter=step(p.y,1.04)*step(abs(p.x),box.x*.72);
      float picture=step(abs(p.x-.15*box.x),.34)*step(abs(p.y-1.72),.26);
      vec3 c=mix(wall*1.12,vec3(.36,.25,.17),counter);
      return mix(c,vec3(.24,.33,.36),picture*fine)*(fall+.18);
    }
    float kind=fract(seed*5.17);
    vec3 c=wall*.80;
    if(kind<.66){
      // Shelves of small things in a few related colours: the full height, or below a picture.
      float top=kind<.36?1.95:.98;
      vec2 g=vec2(p.x/.27+seed*37.,p.y/.49);
      vec2 id=floor(g),f=fract(g);
      float r=hash(id+seed*91.),q=fract(r*7.13);
      vec3 ware=mix(mix(vec3(.70,.31,.18),vec3(.18,.43,.41),step(.36,q)),mix(vec3(.86,.76,.53),vec3(.31,.36,.52),step(.82,q)),step(.62,q));
      if(p.y<top){
        // Filter across the row boundary: the 29 mm lip may be narrower than a pixel.
        // Looking along the street stretches the footprint across the pane, not up it.
        vec2 w=aa*vec2(1.,length(way.yz))/vec2(.27,.49);
        float rail=min(floor(g.y+.47),kind<.36?3.:1.)+.03;
        float lip=strip(g.y-rail,.03,w.y);
        float halfH=.13+.20*fract(r*13.7);
        float item=step(.2,r)*strip(f.x-.5,.24+.17*q,w.x)*strip(f.y-.06-halfH,halfH,w.y);
        vec3 rack=mix(wall*.55,ware*(.84+.34*f.y),item)+wall*.70*lip;
        c=mix(wall*.68,rack,fine);
      }else if(kind>=.36){
        vec2 a=abs(vec2(p.x+.22*box.x,p.y-1.55));
        float m=max(a.x*.72,a.y),art=step(m,.31),edge=art-step(m,.27);
        // One picture, not one per shelf cell.
        vec3 ink=mix(vec3(.62,.38,.27),vec3(.27,.42,.47),step(.5,fract(seed*83.)));
        ink=mix(ink,vec3(.86,.79,.64),step(.0,sin(p.x*7.+p.y*4.+seed*30.)));
        c=mix(c,mix(ink,vec3(.16,.14,.12),edge),art*fine);
      }
    }else if(kind<.86){
      // A few large things on the deck, each under its own light.
      float n=floor(p.x/.78+.5);
      vec2 o=vec2(p.x-.78*n,p.y);
      float tall=.62+.62*hash(vec2(n,seed*61.));
      float radius=(.13+.07*sin(o.y*4.6+n))*(1.-.35*smoothstep(tall-.25,tall,o.y));
      float body=strip(o.x,radius,aa)*clamp(.5+.5*(tall-o.y)/aa,0.,1.);
      vec3 tint=mix(vec3(.64,.33,.24),vec3(.82,.78,.66),step(.5,hash(vec2(n+3.,seed*17.))));
      c=mix(c,tint*(.8+.35*o.y),body*fine);
      // Keep the mean light across a .78 m pool when individual spots blur.
      c*=mix(1.178,.86+.40*exp(-5.*o.x*o.x),fine);
    }else{
      // A linen blind drawn most of the way down.
      float hem=box.y*(.30+.25*fract(seed*23.));
      c=mix(c,vec3(.80,.75,.65)*(.93+.05*cos(p.x*31.)*fine),step(hem,p.y));
    }
    return c*fall;
  }
  if(k.x<=near)return wall*.60*fall;
  if(way.y>0.)return vec3(.23,.22,.21)+vec3(.95,.80,.52)*fine*strip(p.z-.36*deep,.07,aa)*strip(p.x,box.x*.8,aa);
  // Floor: tile inside a door, a painted deck in a window.
  if(!entry)return deck*.74;
  float tile=step(.5,fract(.5*(floor(p.x/.31)+floor(p.z/.31))));
  return mix(deck,vec3(.71,.67,.60),mix(.5,tile,fine))*.98;
}
// Which way a wall runs, and how the sightline goes into it: along, up, in.
void wallFrame(vec3 ray,vec3 dx,vec3 dy,vec2 bayDx,vec2 bayDy,out vec3 normal,out float rate,out vec3 way){
  normal=cross(dx,dy);normal/=max(length(normal),1.e-10);
  vec2 along=vec2(normal.z,-normal.x);
  // Bays per metre of wall, from the footprint the panes already use.
  float mx=dot(dx.xz,along),my=dot(dy.xz,along);
  rate=(bayDx.x*mx+bayDy.x*my)/max(mx*mx+my*my,1.e-9);
  way=vec3(dot(ray.xz,along)*sign(rate),ray.y,clamp(abs(dot(ray,normal)),.06,1.));
}
#ifdef LIT
// Somebody is home. A lit window upstairs after dark, from the pavement: mostly
// ceiling, a lamp, the top of a far wall, whatever hangs at the glass.
// at: metres from the middle of the sash and above its sill. half_: its size.
vec3 lampRoom(vec2 at,vec2 half_,vec3 way,float seed,bool office,float px){
  float fine=1.-smoothstep(.03,.11,px);
  vec3 box=office?vec3(3.2,2.7,6.5):vec3(1.9,2.05,3.3);
  float floor_=office?-.75:-.9;
  vec3 reach=vec3((way.x>0.?box.x:-box.x)-at.x,(way.y>0.?box.y:floor_)-at.y,box.z);
  vec3 k=reach/(sign(way)*max(abs(way),vec3(1.e-3)));
  float near=min(k.z,min(k.x,k.y));
  vec3 p=vec3(at,0.)+way*near;
  float pick=fract(seed*7.77);
  vec3 bulb=office?mix(vec3(.82,.92,1.),vec3(1.,.95,.86),step(.55,pick))
    :pick<.62?vec3(1.,.76,.46):pick<.93?vec3(1.,.89,.70):vec3(.56,.70,1.);
  vec3 lampAt=vec3((fract(seed*3.1)-.5)*box.x,box.y-.35,box.z*.5);
  float spread=1./(1.+.55*dot(p-lampAt,p-lampAt));
  vec3 paint_=mix(vec3(.95,.90,.82),mix(vec3(.80,.62,.50),vec3(.62,.74,.70),step(.5,fract(seed*5.3))),.55*step(.5,fract(seed*11.9)));
  vec3 c=bulb*paint_*(.20+.66*spread);
  if(k.y<=near && way.y>0.){
    // A picture rail of shadow where the ceiling meets the wall, and a ring under the lamp.
    c=bulb*(.30+.58*spread)*(1.-.45*fine*smoothstep(.16,.0,min(box.x-abs(p.x),box.z-p.z)));
    if(office){
      vec2 t=abs(fract(vec2(p.x/1.8,p.z/2.4)+.5)-.5)*vec2(1.8,2.4);
      c=mix(c*.72,vec3(1.16),step(t.x,.13)*step(t.y,.62)*fine);
    }
  }else if(k.z<=near && !office){
    // A bookcase, or a picture, on the far wall.
    float r=fract(seed*19.7);
    if(r<.38){
      vec2 g=vec2((p.x+.4)/.075,(p.y+.9)/.36);
      float in_=step(abs(p.x+.4),.62)*step(p.y,1.35);
      vec3 book=mix(vec3(.50,.20,.14),mix(vec3(.18,.33,.36),vec3(.80,.70,.48),step(.6,hash(floor(g)+3.))),step(.4,hash(floor(g))));
      c=mix(c,mix(vec3(.24,.16,.10),book*(.4+.8*spread),step(.10,fract(g.y))*step(fract(g.y),.55+.4*hash(floor(g)+9.))),in_*fine);
    }else if(r<.72){
      vec2 a=abs(vec2(p.x-.35,p.y-.85))-vec2(.42,.30);
      float o=step(max(a.x,a.y),0.);
      c=mix(c,mix(vec3(.16,.13,.11),mix(vec3(.75,.44,.30),vec3(.30,.46,.52),step(.5,fract(p.x*1.3+p.y*.8))),step(max(a.x,a.y),-.05)),o*fine);
    }
  }
  if(!office){
    // The lamp itself, hanging clear of the ceiling: a lit shade on a cord.
    float s=lampAt.z/way.z;
    vec2 o=at+way.xy*s-lampAt.xy;
    if(s<near+.4){
      float w=.21+.10*smoothstep(.12,-.12,o.y);
      c=mix(c,bulb*mix(1.25,.95,smoothstep(-.12,.12,o.y)),step(abs(o.x),w)*step(abs(o.y),.13));
      c=mix(c,vec3(.07,.06,.06),fine*step(abs(o.x),.012)*step(.13,o.y));
    }
    float dress=fract(seed*43.7),x=abs(at.x)/half_.x,y=at.y/(2.*half_.y);
    if(dress<.50){
      // Curtains, gathered to the sides, lit from behind.
      float fold=.82+.18*cos(at.x*58.+seed*40.);
      vec3 cloth=bulb*mix(vec3(.86,.70,.52),vec3(.70,.42,.36),step(.7,fract(seed*71.)))*mix(.8,fold,fine);
      c=mix(c,cloth*.62,smoothstep(0.,.05,x-(.58+.22*y*y+.16*fract(seed*29.))));
    }else if(dress<.68){
      // A paper shade, part way down.
      float hem=.28+.5*fract(seed*13.1);
      c=mix(c,bulb*vec3(.95,.85,.68)*.70,smoothstep(0.,.02,y-hem));
      c*=1.-.5*fine*step(abs(y-hem),.012);
    }
    // Now and then someone is on the sill.
    if(fract(seed*137.)>.975 && dress>.68){
      vec2 q=(at-vec2(half_.x*.38,0.))/.92;
      float cat=length((q-vec2(0.,.12))/vec2(.115,.155))-1.;
      cat=min(cat,length((q-vec2(.012,.315))/vec2(.082,.072))-1.);
      vec2 e=vec2(abs(q.x-.012)-.048,q.y-.36);
      cat=min(cat,max(abs(e.x)*2.1+e.y-.062,-e.y)*14.);
      cat=min(cat,length((q-vec2(-.15,.035))/vec2(.11,.028))-1.);
      c=mix(c,vec3(.035,.03,.04),1.-smoothstep(-.02,.10,cat));
    }
  }
  return c;
}
#endif
// The row across the street, in any pane that can see it. Shared with modeled shop glass.
vec3 acrossStreet(vec3 dir,vec3 normal,float facing,float anchor){
  vec3 bounce=reflect(dir,normal)*(12./max(.28,facing));
  // A small normal error times a kilometre-scale coordinate makes
  // reflections shimmer. Row panes supply a local horizontal anchor.
  vec2 tangent=vec2(normal.z,-normal.x);
  float across=anchor>0.?anchor+dot(bounce.xz,tangent):dot(world.xz+bounce.xz,tangent);
  float up=world.y+bounce.y;
  vec2 grid=vec2(across,up)/vec2(2.4,3.25);
  vec2 pane=abs(fract(grid)-.5);
  float windowMask=1.-smoothstep(.21,.245,max(pane.x,.82*pane.y));
  vec3 brick=vec3(.64,.44,.34);
  vec3 reflected=mix(brick,vec3(.24,.44,.57),windowMask);
  reflected=mix(reflected,vec3(.69,.84,.94),smoothstep(9.,12.,up));
  return palette(reflected,reflected*vec3(1.34,.86,.63),vec3(.13,.19,.29)+vec3(.73,.46,.18)*windowMask*step(.69,hash(floor(grid))));
}
`
