// For a still that is lit properly (lit.js), a material says what it is instead of what colour
// it ends up: its paint, how much of it mirrors, which way it faces, any light of its own and
// where it stands from the eye. Compiled in with PLATE. With DEPTH it only says where it is.
// kind: 0 window glass, 1 leaf, 2 water, 3 lacquer.
export const plate = `
#ifdef PLATE
layout(location=1) out highp vec4 plateTurn;
layout(location=2) out highp vec4 plateOwn;
layout(location=3) out highp vec4 platePlace;
void plate(vec3 paint,float mirror,vec3 turned,float kind,vec3 own,vec3 place){
  gl_FragColor=vec4(clamp(paint,0.,1.),clamp(mirror,0.,1.));
  plateTurn=vec4(turned,kind);
  plateOwn=vec4(own,1.);
  platePlace=vec4(place,length(place));
}
#endif
`

// What only a photograph asks of the city's walls and water. Uses noise and wallFrame.
export const relief = `
#ifdef PLATE
uniform vec3 toSun;
// Which way small wind waves tilt the water. Waves finer than a pixel are left out.
vec3 ripples(vec2 at,float px){
  vec2 p=mat2(.87,-.5,.5,.87)*(at+vec2(310.,140.)),tilt=vec2(0.);
  float size=9.,high=.05;
  for(int i=0;i<5;i++){
    vec2 u=p/vec2(size,size*.42)+float(i)*vec2(17.,5.);
    float h=noise(u),here=high*(1.-smoothstep(.2,.7,px/(size*.42)));
    tilt+=here*vec2(noise(u+vec2(.25,0.))-h,noise(u+vec2(0.,.25))-h)*4.;
    size*=.43;high*=.86;
  }
  tilt=mat2(.87,.5,-.5,.87)*tilt;
  return normalize(vec3(-tilt.x,1.,-tilt.y));
}
// No pane hangs quite true, and none is quite flat. Reflections break from one to the next.
vec3 askew(vec3 turned,vec2 grid,float fine){
  vec2 pane=floor(grid),along=normalize(vec2(turned.z,-turned.x)+1.e-6);
  vec2 warp=(vec2(hash(pane+17.),hash(pane+53.))-.5)*.022
    +(vec2(noise(grid*vec2(3.1,2.3)+7.),noise(grid*vec2(2.7,3.3)+31.))-.5)*.03*fine;
  return normalize(turned+vec3(along.x*warp.x,warp.y,along.y*warp.x));
}
// Glass stands a hand's depth into the wall. Follow the sightline in: it meets the pane a
// little further over, or the side of the opening first (returns 1). sunny: whether the sun
// still finds its way in past the head and the jamb.
float recess(vec3 ray,vec3 dx,vec3 dy,vec2 bayDx,vec2 bayDy,vec2 size,vec2 extent,inout vec2 cell,inout vec3 turned,inout float sunny){
  vec3 normal,way;float rate;
  wallFrame(ray,dx,dy,bayDx,bayDy,normal,rate,way);
  if(size.x<=0.)size.x=1./max(abs(rate),.05);
  vec2 open=extent*size,spot=(cell-.5)*size;
  if(abs(spot.x)>=open.x || abs(spot.y)>=open.y)return 0.;
  vec3 along=vec3(normal.z,0.,-normal.x)*sign(rate);
  vec2 sideSign=mix(vec2(-1.),vec2(1.),step(vec2(0.),way.xy));
  vec2 k=(sideSign*open-spot)/(sideSign*max(abs(way.xy),vec2(1.e-4)));
  float pane=.15/way.z,side=min(k.x,k.y),run=min(side,pane);
  spot+=way.xy*run;
  vec3 s=vec3(dot(toSun,along),toSun.y,dot(toSun,normal));
  if(s.z>0.){
    vec2 edge=abs(spot+s.xy*(way.z*run/s.z));
    sunny=step(edge.x,open.x)*step(edge.y,open.y);
  }
  cell=spot/size+.5;
  if(side>=pane)return 0.;
  turned=k.x<k.y?-sign(way.x)*along:vec3(0.,-sign(way.y),0.);
  return 1.;
}
// After rain. The same dips hold water as in wet.js; the road between is only damp.
// Returns how much of a puddle this is.
float puddle(vec2 at,float px,bool road,bool drain){
  float dip=noise(at*.27+3.)*.58+noise(at*.91)*.30+noise(at*3.1)*.12;
  float rim=drain?.43:road?.575:.615;
  return smoothstep(rim,rim+.018+.12*min(1.,px),dip);
}
// Dirt and wear on whatever is not glass, down to the grain of the stone.
float worn(vec3 at,vec3 turned,float px){
  vec2 p=mod(abs(turned.y)>.7?at.xz:vec2(dot(at.xz,vec2(turned.z,-turned.x)),at.y),256.);
  return .13*(noise(p*.7)-.5)+.10*(noise(p*4.3)-.5)*(1.-smoothstep(.05,.2,px))
    +.13*(noise(p*41.)-.5)*(1.-smoothstep(.006,.02,px));
}
#endif
`
