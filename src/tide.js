// Shared opaque pass. The city is suggested by bands of light, not a second
// rendering of the skyline. Water and wind use the same metre grid across tiles.
export const tide = `
vec3 water(vec3 dir,vec3 dx,vec3 dy){
  float slant=clamp(-dir.y,0.,1.);
  vec2 plane=world.xz+vec2(310.,140.);
  vec2 uv=vec2(dot(plane,vec2(.87,.5)),dot(plane,vec2(-.5,.87)));
  float swell=noise(uv/vec2(210.,130.));
  #ifdef PARK_RELIEF
    // The park mixes its own lake survey colours with calmer water.
    vec3 deep=palette(vec3(.08,.51,.62),vec3(.26,.39,.56),vec3(.025,.095,.16));
    vec3 pale=palette(vec3(.53,.79,.88),vec3(.93,.68,.57),vec3(.11,.19,.32));
    float ripple=noise(uv/vec2(18.,3.)+time*vec2(.04,.35));
    float wave=noise(uv/vec2(8.,1.6)-time*vec2(.14,.28));
    float glitter=smoothstep(.76,.95,wave*.62+ripple*.38)*.36;
    vec3 col=mix(pale,deep,smoothstep(.04,.55,slant)*.78+.12);
    col+=(swell-.5)*.075+(ripple-.5)*.055+glitter*(1.-night*.85);
    return col;
  #else
    // The caller takes world derivatives before any material branches. Lose
    // short waves first as the eye gets higher or skims the horizon.
    float span=max(length(dx.xz),length(dy.xz));
    float chop=1.-smoothstep(1.,4.,span);
    float fine=1.-smoothstep(.21,.9,span);
    float roll=chop*(noise(uv/vec2(29.,5.)+time*vec2(.028,.19))-.5);
    float ripple=fine*(noise(uv.yx/vec2(4.,1.14)-time*vec2(.085,.34))-.5);
    float wave=roll+.82*ripple;
    float crest=smoothstep(.28,.58,wave);
    vec3 deep=palette(vec3(.05,.395,.51),vec3(.14,.27,.45),vec3(.012,.056,.113));
    vec3 pale=palette(vec3(.47,.72,.81),vec3(.95,.63,.49),vec3(.1,.18,.29));
    vec3 col=mix(pale,deep,.08+.83*smoothstep(.02,.53,slant));
    float current=(swell-.5)*(1.-smoothstep(32.,116.,span));
    col+=(current*.113+.132*wave)*(1.-.58*night);
    col+=vec3(.72,.96,1.)*crest*mix(.26,.046,night);

    float reflection=(1.-smoothstep(.15,.63,slant))*(1.-smoothstep(165.,520.,cameraPosition.y));
    if(reflection>0.){
      // Project by azimuth, not elevation, to stretch the lights down the
      // water. A virtual bank 900 m away gives them parallax in flight.
      vec2 bearing=dir.xz/max(length(dir.xz),.5);
      vec2 bank=cameraPosition.xz+900.*bearing;
      float towers=noise(bank/58.+wave*.53);
      float lights=noise(bank/16.+wave*.82);
      // Even when a pixel spans several waves, fracture their reflected
      // image in angle space. Keep the highlights wide across the water.
      vec2 uvLight=vec2((bank.x+bank.y)/15.+towers*2.1,354.*slant+.42*time+1.23*wave+1.6*lights);
      float broken=noise(uvLight)-.5;
      wave+=1.14*broken;
      crest=smoothstep(.25,.54,wave);
      float facets=smoothstep(-.23,.27,wave);
      col+=reflection*broken*mix(.089,.032,night);
      col*=1.-reflection*(.055+.28*towers)*(.97-.48*facets);
      if(night<1.){
        // Use the sun.js bearings even above the shadow-map altitude.
        vec2 sun=mix(vec2(-.86,.51),vec2(-.952,.306),dusk);
        float align=dot(sun,bearing);
        float halo=smoothstep(.87,.999,align);
        float path=smoothstep(.983,1.,align+.01*roll);
        vec3 gold=mix(vec3(1.,.94,.72),vec3(1.,.57,.23),dusk);
        col+=gold*reflection*(halo*(.046+.135*crest)+path*(.03+.12*facets+.37*crest));
      }else{
        vec3 lamp=mix(vec3(.23,.69,1.),vec3(1.,.59,.24),smoothstep(.32,.59,towers));
        float windows=smoothstep(.53,.86,lights);
        col+=lamp*reflection*windows*(.024+.24*facets+.44*crest);
      }
    }
    return col;
  #endif
}
`
