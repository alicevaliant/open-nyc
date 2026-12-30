// Illustrated wall materials. The horizontal coordinate follows each fitted
// bay (nominal width), or the measured frontage in an authored row frame.
// Course heights are in metres, independent of storey height and camera zoom.
export const wallFinish = `
vec3 wallSurface(vec3 base, vec2 uv, vec2 span, float family, bool rusticated){
  float px=max(span.x,span.y);
  if(px>=.65 || family==6.)return base;
  bool stone=family==2. || rusticated;
  bool wood=family==5. && !stone;
  bool brick=family<=1. && !stone;
  // Large patches of fade and fine vertical staining survive the loss of
  // individual joints. Don't bind them to a repeating window cell.
  float patina=noise(uv*vec2(.66,.43))-.5;
  float stain=noise(uv*vec2(2.15,.35)+4.)-.5;
  float weather=.14*patina+.105*stain*(1.-smoothstep(.14,.35,px));
  vec3 surface=base*(1.+weather*(family==3.?.45:1.));
  if(px<.058){
    vec2 grain=wood?vec2(2.,19.):vec2(15.,19.);
    surface+=.087*(noise(uv*grain)-.5)*(1.-smoothstep(.016,.058,px));
  }
  if(stone || wood || brick){
    vec2 size=stone?vec2(1.12,.445):(wood?vec2(4.,.16):vec2(.225,.081));
    vec2 block=uv/size;
    if(!wood)block.x+=.5*mod(floor(block.y),2.);
    vec2 aa=max(vec2(.001),.55*span/size);
    float clear=1.-smoothstep(.19,.52,wood?aa.y:max(aa.x,aa.y));
    if(clear>0.){
      vec2 edge=fract(block+.5)-.5;
      float unit=hash(floor(block)*(wood?vec2(0.,1.):vec2(1.)))-.5;
      // Soften colour steps where the footprint straddles two blocks.
      vec2 inset=smoothstep(vec2(0.),aa,abs(edge));
      float face=inset.y*(wood?1.:inset.x);
      float bed=strip(edge.y,stone?.019:(wood?.06:.069),aa.y);
      float head=wood?0.:strip(edge.x,stone?.008:.026,aa.x);
      float lip=strip(edge.y-(stone?.033:(wood?.1:.102)),stone?.018:.045,aa.y);
      float relief=brick?.115:(wood?-.235:(rusticated?-.31:-.205));
      vec3 variation=brick?vec3(.158,.126,.096):vec3(wood?.077:.103);
      surface+=clear*(face*unit*variation+max(bed,head)*relief+lip*(brick?-.092:.113));
    }
  }
  return mix(surface,base,smoothstep(.32,.65,px));
}
`
