// The city from the river after dark. Compiled in with the lit rooms (LIT), never by day.
// Past a few hundred metres a window is smaller than a pixel. Gather windows into
// handfuls about two pixels wide: a far tower still glitters, and its lights belong to
// the building, so they hold still while you move.
export const farLights = `
#ifdef LIT
vec3 handful(vec2 grid,vec2 size,vec2 key,float occupancy,vec3 tint){
  vec2 at=grid/size,id=floor(at),off=abs(at-id-.5);
  float h=hash(id+key),bright=fract(h*91.7);
  float spot=(1.-smoothstep(.20,.5,off.x))*(1.-smoothstep(.20,.5,off.y));
  return step(1.-occupancy,h)*spot*(.45+1.35*bright*bright)*mix(tint,vec3(1.,.94,.84),.7*fract(h*37.3));
}
// Old sashes never hang quite true. As the sun goes down a few panes on a west wall
// throw it back while their neighbours stay dark. Same handfuls, so it reaches the skyline.
float lowSun(vec3 ray,vec3 normal,vec2 grid,vec2 aa,vec2 key){
  vec2 id=floor(grid/exp2(floor(log2(max(vec2(1.),4.2*aa)))))+key;
  vec2 sun=normalize(-sunRay),along=vec2(normal.z,-normal.x);
  vec3 r=reflect(ray,normalize(normal+vec3(along.x,0.,along.y)*.34*(hash(id+5.)-.5)));
  float facing=dot(r.xz,sun)/max(length(r.xz),.001);
  float height=r.y+.30*(hash(id+13.)-.5);
  return smoothstep(.972,.998,facing)*smoothstep(-.30,-.02,height)*(1.-smoothstep(.45,.72,height));
}
// aa: pixel footprint in windows. Whole octaves per axis, so a slanted wall keeps round lights.
vec3 farWindows(vec2 grid,vec2 aa,vec2 key,float occupancy,vec3 tint){
  vec2 level=log2(max(vec2(1.),4.2*aa));
  float top=max(level.x,level.y),whole=floor(top);
  vec2 size=exp2(max(vec2(0.),whole-floor(top-level+.5)));
  return mix(handful(grid,size,key,occupancy,tint),
             handful(grid,2.*size,key+19.,occupancy,tint),smoothstep(.25,.75,top-whole));
}
// Lamps every thirty paces, not one long painted stripe.
float lampPools(vec2 at,float px){
  vec2 cell=at/27.,id=floor(cell);
  vec2 off=cell-id-.5-.42*(vec2(hash(id),hash(id+7.))-.5);
  return mix(.62+1.25*exp(-12.*dot(off,off)),1.,smoothstep(4.,14.,px));
}
#endif
`
