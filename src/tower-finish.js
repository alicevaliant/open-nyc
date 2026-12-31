// Shared illustrated wall pass. Reflection is an analytic sky/canyon gradient,
// not a second view of the city. The final lighting pass supplies dusk and night.
export const towerFinish = `
// Only ordinary fitted glass above the storefront. Leave recorded finishes
// (packed into the high bits of the light channel) and plain panels alone.
float curtainDay(){
  float role=floor(facade.x+.5);
  if(info.y>=2. || role<2. || role==4. || role==5.)return 0.;
  return (1.-night)*smoothstep(facade.y,2.*facade.y,world.y+.68);
}

vec3 curtainSky(vec3 ray, vec3 face, float style){
  vec3 n=face/max(length(face),1.e-10);
  vec3 r=reflect(ray,n);
  float graze=1.-min(1.,abs(dot(n,ray)));
  float openSky=smoothstep(-.21,.23,r.y-.19+.39*smoothstep(4.,126.,world.y));
  // Let the reflection keep deepening above 50 degrees, up to the zenith.
  float h=clamp(r.y,0.,1.);
  float blue=mix(smoothstep(.0,.76,r.y),h*(1.6-.6*h),curtainDay());
  vec3 sky=mix(vec3(.79,.85,.91),vec3(.27,.55,.82),blue);
  vec3 tint=mix(vec3(.58,.84,.95),vec3(.99,.94,.83),style);
  vec3 glass=mix(vec3(.19,.31,.39),sky*tint,.14+.72*openSky);
  glass=mix(glass,sky,.60*graze*graze*graze);
  float glint=smoothstep(.91,.999,dot(r,normalize(vec3(-.86,1.,.51))));
  return glass+vec3(.38,.31,.19)*glint*glint*(1.-night);
}

// A strip that loses contrast, not width, as it falls below a pixel.
float strip(float offset, float radius, float aa){
  return clamp(.5+.5*(radius-abs(offset))/aa,0.,min(1.,radius/aa));
}

// Box filter across a repeating cell. Include the sliver from the adjacent
// pane when the pixel crosses the mullion. At half-width .5 the integral
// is exactly 2*extent everywhere, including very narrow side windows.
vec2 paneCoverage(vec2 delta, vec2 extent, vec2 aa, float distanceM){
  vec2 fade=max(smoothstep(.15,.49,aa),smoothstep(vec2(1000.,2000.),vec2(1500.,3000.),vec2(distanceM)));
  vec2 w=mix(min(aa,vec2(.5)),vec2(.5),fade);
  vec2 pane=clamp(extent+w-delta,vec2(0.),2.*min(extent,w));
  vec2 adjacent=max(extent+w+delta-1.,0.);
  return (pane+adjacent)/(2.*w);
}

// Read top-down from the roof, not from a guessed number of stories. The
// fitted tile walls run from -2m to roof; facade.w interpolates from 0 to 1.
// Only the fitted walls have this contract, not surveys or raised setbacks.
// Stone bases and belt courses: NYC CPC N 900730 HKM, LPC LP-0955, LP-1051.
void towerCourses(inout vec3 wall, inout vec2 extent, out bool rusticated,
                  float y, float pitch, float aa, float style, bool glass, bool stoneTrim, float d){
  rusticated=false;
  float roof=(world.y+2.)/max(.001,facade.w)-2.;
  if((roof+.68)/pitch<6.5)return; // Keep the attic and plinth distinct.
  float strength=1.-smoothstep(1550.,3000.,d);
  vec3 original=wall;
  float below=(roof-world.y)/pitch;
  float attic=1.+step(.54,style);
  float crown=1.-smoothstep(attic-aa,attic+aa,below);
  wall*=1.-crown*(glass?.24:.145);
  extent*=1.-strength*crown*(glass?.10:.19);
  // Shadow underneath the main cornice; the coping catches light above it.
  wall*=1.+.23*strip(below-.045,.045,aa)-.31*strip(below-attic-.12,.095,aa);
  if(glass){
    #ifndef PLATE
    // Shade the opaque backing, not the reflected sky or the mullion caps.
    wall*=1.-(.19+.13*style)*curtainDay();
    #endif
  }else{
    float belt=y-(2.+step(.35,style)+step(.84,style));
    vec3 trim=stoneTrim ? vec3(.91,.865,.77) : wall;
    if(stoneTrim){
      wall=mix(wall,trim,.74*(1.-smoothstep(-aa,aa,belt)));
      rusticated=belt<0.;
    }
    wall=mix(wall,trim*1.12,strip(min(abs(belt),abs(below-attic)),.065,aa));
    wall*=1.-.28*strip(belt+.125,.067,aa);
  }
  wall=mix(original,wall,strength);
}
`
