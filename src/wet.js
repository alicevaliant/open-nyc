// Pavement after rain: darker, holding the city twice. Standing water in the dips
// is a clean mirror. The damp road between spreads the same light into long upright
// streaks, because every grain of asphalt is tilted a little toward or away from you.
// Everything here is still, so an idle view stays idle. Compiled in only while it
// is wet: a dry street runs the shader it always did.
export const wetness = `
#ifdef WET
if(mirrorSize.x>0. && d<190. && world.y> -1.08 && world.y< -.6 && info.z<7.2){
  vec3 face=cross(dx,dy);
  float reach=smoothstep(.9,.97,abs(face.y)/max(length(face),1.e-10))*(1.-smoothstep(120.,190.,d));
  if(reach>0.){
    vec2 span=abs(dx.xz)+abs(dy.xz);
    float px=max(span.x,span.y);
    // Broad shallow dips: most in the gutter, some on the road, few on flagstones.
    float dip=noise(world.xz*.27+3.)*.58+noise(world.xz*.91)*.30+noise(world.xz*3.1)*.12;
    bool road=info.z< -3.5,drain=road && info.z> -4.5;
    float rim=drain?.43:road?.575:.615;
    float pool=smoothstep(rim,rim+.018+.12*min(1.,px),dip);
    float shallow=smoothstep(rim-.13,rim+.02,dip);
    // Low sightlines carry the lights; looking down you see the street.
    float down=clamp(-view.y/max(d,.001),0.,1.);
    float graze=(1.-down)*(1.-down)*(1.-down);
    float grain=noise(world.xz*vec2(19.,21.))*.6+noise(world.xz*53.)*.4-.5;
    float fine=1.-smoothstep(.02,.10,px);
    // Tiled stills and live frames share a single full-view mirror.
    vec2 at=(gl_FragCoord.xy+mirrorFrom)*mirrorSize;
    // Two taps soften steps at reduced mirror resolution.
    vec2 sway=at+vec2(.0016,.0035)*(noise(world.xz*2.3)-.5)*fine;
    vec3 sharp=.5*(textureLod(mirrorMap,sway+vec2(.5,1.)*mirrorSize,0.).rgb+textureLod(mirrorMap,sway-vec2(.5,1.)*mirrorSize,0.).rgb);
    vec3 streak=vec3(0.);
    float total=0.;
    float spread=.062-.030*shallow;
    for(int i=0;i<7;i++){
      float t=(float(i)+.5+1.5*grain*fine)/3.5-1.;
      float w=exp(-2.4*t*t);
      streak+=w*textureLod(mirrorMap,at+vec2(.010*grain*fine*down*4.,t*spread),2.3).rgb;
      total+=w;
    }
    streak/=total;
    // The screen clips a lit sign long before the eye does. Give that light back.
    streak+=streak*streak*.85;
    sharp+=sharp*sharp*.30;
    float damp=(.20+.62*graze)*(.72+.56*grain*fine+.32*shallow);
    float still=.30+.66*graze;
    vec3 ground=col*mix(.52-.12*shallow,.24,pool);
    vec3 wetted=ground*(1.-mix(damp,still,pool)*.8)+mix(streak*damp,sharp*still,pool);
    col=mix(col,wetted,reach);
  }
}
#endif
`
