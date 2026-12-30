// Generic flat roofs, not a survey of materials. Aged asphalt, silver coatings
// and lighter membranes. With orthophotos use the real colour, not a random one.
export const roofFinish = `
vec3 roofMembrane(float code, vec4 photo, vec2 dx, vec2 dy){
  float seed=floor(code/512.);
  float value=(seed+.5)/256.;
  vec3 base=mix(vec3(.35,.37,.405),vec3(.595,.59,.558),smoothstep(.04,.59,value));
  base=mix(base,vec3(.79,.785,.758),smoothstep(.6,.98,value));
  vec3 surface=mix(base,photo.rgb,photo.a);
  vec2 span=abs(dx)+abs(dy);
  float px=max(span.x,span.y);
  if(px>=2.5)return surface;

  float wash=noise(world.xz*.16)-.5;
  float wear=.079*wash*(1.-smoothstep(.21,2.5,px));
  if(px<.65)wear+=.066*(noise(world.xz*1.12)-.5)*(1.-smoothstep(.2,.65,px));
  if(px<.11)wear+=.078*(noise(world.xz*6.4)-.5)*(1.-smoothstep(.04,.11,px));

  // The same feature can be cut differently on either side of a tile.
  // In the 64-unit overlap keep only the world-anchored wash.
  vec2 edge=abs(fract(world.xz/tileSize+.5)-.5)*4096.;
  float intact=smoothstep(65.,96.,min(edge.x,edge.y));
  if(intact>0. && px<1.3){
    float angle=mod(code,512.)*(3.14159265/512.);
    vec2 run=vec2(cos(angle),sin(angle));
    mat2 frame=mat2(-run.y,run.x,run.x,run.y);
    vec2 uv=frame*world.xz+seed;
    vec2 aa=max(vec2(.001),.55*(abs(frame*dx)+abs(frame*dy)));
    float width=mix(1.03,1.96,value);
    float row=floor(uv.x/width);
    float offset=hash(vec2(row,seed));
    float across=mod(uv.x,width);
    float lengthwise=uv.y+offset*14.;
    float along=mod(lengthwise,14.);
    float side=across-width*step(.5*width,across);
    float end=min(along,14.-along);
    float fade=intact*(1.-smoothstep(.55,1.3,px))*(1.-smoothstep(.13,.38,aa.x/width));
    // Thin dark lap, a pale turned edge, and staggered end joints. Attenuate
    // row-to-row changes at the boundary rather than step between tones.
    float joint=max(strip(side,.036,aa.x),.58*strip(end,.033,aa.y));
    float lip=strip(side-.072,.022,aa.x);
    float roll=(offset-.5)*smoothstep(0.,.07+aa.x,abs(side));
    wear+=fade*(.031*roll-.127*joint+.089*lip);
    // A short replacement piece set back from the lap, not a repeating motif.
    if(px<.48 && photo.a<1.){
      float repair=hash(vec2(row,floor(lengthwise/14.)));
      float insertMask=strip(across-.5*width,.36*width,aa.x)*strip(along-5.,.52+offset,aa.y);
      wear+=fade*insertMask*smoothstep(.87,.93,repair)*(.086-.18*value)
        *(1.-smoothstep(.17,.48,px))*(1.-photo.a);
    }
  }
  return surface+wear*(1.-.52*photo.a);
}
`
