// Material 8 includes tracks and hard play areas as well as lawns. The park
// survey also filters between classes. Read the original palette, not the
// aerial photo, and leave blue-green sports surfaces and water alone.
export const grass = `
float lawnMask(vec3 ground){
  return smoothstep(.01,.07,min(ground.g-ground.r,ground.r-ground.b));
}

// Broad warm and cool swathes share the existing two ground noise samples.
// All widths are in metres, including the pixel footprint passed by paint.
vec3 lawnFinish(vec3 base, float swath, float patchy, float px){
  swath*=1.-smoothstep(2.5,7.,px);
  patchy*=1.-smoothstep(.3,.9,px);
  vec3 tint=vec3(.765,.925,.985)+vec3(.32,.18,-.03)*swath+vec3(.14,.09,.025)*patchy;
  if(px<.104){
    vec2 p=mat2(.8,-.6,.6,.8)*world.xz;
    float clump=noise(p*4.75)-.5;
    tint+=vec3(.17,.125,.06)*clump*(1.-smoothstep(.028,.104,px));
    if(px<.024){
      // Cross the finer growth with the clumps so neither suggests rows.
      vec2 fine=mat2(14.,-12.,12.,14.)*p+vec2(.81,-1.24)*clump;
      float nap=noise(fine)-.5;
      tint+=vec3(.20,.15,.07)*nap*(1.-smoothstep(.007,.024,px));
      // Paired strokes grow from a dark root to a pale tip. Scatter the
      // roots and vary the lean; clumps break up the rotated cell grid.
      vec2 tile=p*10.+vec2(.97,-.86)*clump;
      float seed=hash(floor(tile));
      vec2 q=fract(tile)-.5+.32*(fract(seed*vec2(17.,43.))-.5);
      float tilt=fract(seed*71.)*2.-1.;
      q=mat2(1.,tilt,-tilt,1.)*q;
      float h=clamp(q.y*2.+.5,0.,1.);
      float width=.079-.048*h;
      float spread=.25*fract(seed*29.);
      float edge=abs(abs(q.x+.07*h*h)-spread*h);
      float blades=(1.-smoothstep(.16,.26,abs(q.y)))*(1.-smoothstep(width*.35,width+px*4.,edge));
      float tips=blades*(h-.4)*(.51+clump*.44+nap*.26);
      tint+=vec3(1.1,.83,.35)*tips*(1.-smoothstep(.004,.02,px));
    }
  }
  return base*tint;
}
`
