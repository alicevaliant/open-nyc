// Behind an ordinary shop window. The wall is one flat quad, so follow the
// sightline through the glass to whichever side of a display-sized box it meets:
// back, side, floor or ceiling. One hit test, no loop, no texture, no geometry.
// What is on the shelves is illustration. It claims nothing about the shop.
export const shopDepth = `
// at: metres from the middle of the pane and above its sill. way: along, up, in.
vec3 shopRoom(vec2 at,vec2 box,float deep,vec3 way,float seed,bool entry,float px){
  vec3 reach=vec3((way.x>0.?box.x:-box.x)-at.x,(way.y>0.?box.y:0.)-at.y,deep);
  vec3 k=reach/(sign(way)*max(abs(way),vec3(1.e-3)));
  float near=min(k.z,min(k.x,k.y));
  vec3 p=vec3(at,0.)+way*near;
  float fine=1.-smoothstep(.045,.13,px);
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
    // Shelves of small things in a few related colours: the full height, or below a picture.
    float top=kind<.36?1.95:kind<.66?.98:0.;
    vec2 g=vec2(p.x/.27+seed*37.,p.y/.49);
    vec2 id=floor(g),f=fract(g);
    float r=hash(id+seed*91.),q=fract(r*7.13);
    float item=step(.2,r)*step(abs(f.x-.5),.24+.17*q)*step(.06,f.y)*step(f.y,.32+.40*fract(r*13.7));
    vec3 ware=mix(mix(vec3(.70,.31,.18),vec3(.18,.43,.41),step(.36,q)),mix(vec3(.86,.76,.53),vec3(.31,.36,.52),step(.82,q)),step(.62,q));
    vec3 rack=mix(wall*.55,ware*(.84+.34*f.y),item);
    rack=mix(rack,wall*1.25,step(f.y,.06));
    c=mix(c,mix(wall*.68,rack,fine),step(p.y,top));
    if(kind>=.36 && kind<.66){
      vec2 a=abs(vec2(p.x+.22*box.x,p.y-1.55));
      float art=step(max(a.x*.72,a.y),.31),edge=art-step(max(a.x*.72,a.y),.27);
      c=mix(c,mix(ware.bgr*.75+.12,vec3(.16,.14,.12),edge),art*fine);
    }else if(kind>=.66 && kind<.86){
      // A few large things on the deck, each under its own light.
      float n=floor(p.x/.78+.5);
      vec2 o=vec2(p.x-.78*n,p.y);
      float tall=.62+.62*hash(vec2(n,seed*61.));
      float body=step(abs(o.x),(.13+.07*sin(o.y*4.6+n))*(1.-.35*smoothstep(tall-.25,tall,o.y)))*step(o.y,tall);
      vec3 tint=mix(vec3(.64,.33,.24),vec3(.82,.78,.66),step(.5,hash(vec2(n+3.,seed*17.))));
      c=mix(c,tint*(.8+.35*o.y),body*fine);
      c*=.86+.40*exp(-5.*o.x*o.x)*fine;
    }else if(kind>=.86){
      // A linen blind drawn most of the way down.
      float hem=box.y*(.30+.25*fract(seed*23.));
      c=mix(c,vec3(.80,.75,.65)*(.93+.05*cos(p.x*31.)*fine),step(hem,p.y));
    }
    return c*fall;
  }
  if(k.x<=near)return wall*.60*fall;
  if(way.y>0.)return vec3(.23,.22,.21)+vec3(.95,.80,.52)*fine*step(abs(p.z-.36*deep),.07)*step(abs(p.x),box.x*.8);
  // Floor: tile inside a door, a painted deck in a window.
  float tile=entry?step(.5,fract(.5*(floor(p.x/.31)+floor(p.z/.31)))):0.;
  return mix(vec3(.55,.49,.42),vec3(.71,.67,.60),mix(.5,tile,fine))*(entry?.98:.74);
}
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
