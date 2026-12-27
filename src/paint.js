import * as THREE from 'three'
import { mist, coverageMask } from './fog.js'
import { samplePhoto } from './aerial.js'

export const air = `
uniform float dusk, night;
varying vec3 world;
vec3 palette(vec3 day, vec3 evening, vec3 dark) {
  return mix(mix(day,evening,dusk),dark,night);
}
vec3 horizon() { return palette(vec3(.77,.84,.9),vec3(.99,.68,.49),vec3(.135,.19,.3)); }
float hash(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
${mist}
`

export function paint(imagery) {
  const coverage = coverageMask()
  const uniforms = {
    ...imagery.uniforms,
    dusk: { value: 0 },
    night: { value: 0 },
    time: { value: 0 },
    highlight: { value: 0 },
    story: { value: 0 },
    parkMap: { value: null },
    coverageMap: { value: coverage.map },
  }
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms,
    depthWrite: false,
    side: THREE.BackSide,
    vertexShader: `varying vec3 world;
    void main(){
      world=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_Position.z=gl_Position.w;
    }`,
    fragmentShader: air + `void main(){gl_FragColor=vec4(skyColor(normalize(world)),1.);}`,
  })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 16), skyMaterial)
  // Same opaque pass, but reject fragments already covered by city depth.
  sky.renderOrder = 1
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: `
    attribute vec3 detail, tint;
    varying float selected;
    varying vec3 world, info, color;
    void main(){
      vec4 local=vec4(position,1.);
      #ifdef USE_INSTANCING
        local=instanceMatrix*local;
      #endif
      world=(modelMatrix*local).xyz; info=detail; selected=step(9.,detail.z); info.z-=10.*selected; color=tint;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:
      air +
      samplePhoto +
      `
    uniform float time, highlight, story;
    varying float selected;
    uniform sampler2D parkMap;
    varying vec3 info,color;
    vec3 water(vec3 dir){
      float slant=clamp(-dir.y,0.,1.);
      vec3 deep=palette(vec3(.08,.51,.62),vec3(.26,.39,.56),vec3(.025,.095,.16));
      vec3 pale=palette(vec3(.53,.79,.88),vec3(.93,.68,.57),vec3(.11,.19,.32));
      vec2 plane=world.xz+vec2(310.,140.);
      vec2 uv=vec2(dot(plane,vec2(.87,.5)),dot(plane,vec2(-.5,.87)));
      float swell=noise(uv/vec2(210.,130.));
      float ripple=noise(uv/vec2(18.,3.)+time*vec2(.04,.35));
      float wave=noise(uv/vec2(8.,1.6)-time*vec2(.14,.28));
      float glitter=smoothstep(.76,.95,wave*.62+ripple*.38)*.36;
      vec3 col=mix(pale,deep,smoothstep(.04,.55,slant)*.78+.12);
      col+=(swell-.5)*.075+(ripple-.5)*.055+glitter*(1.-night*.85);
      return col;
    }
    void main(){
      vec3 view=world-cameraPosition;
      float d=length(view);
      // Derivatives must execute across the entire fragment quad, before
      // branching on materials or discarding pixels at the park boundary.
      vec3 dx=dFdx(world),dy=dFdy(world);
      vec2 facadeWidth=fwidth(vec2(info.x,world.y));
      vec2 parkDx=dFdx(info.xy),parkDy=dFdy(info.xy);
      bool park=info.z>6.5&&info.z<=7.5;
      vec4 land=vec4(0.);
      if(park){
        land=textureGrad(parkMap,info.xy,parkDx,parkDy);
        if(land.a<.14)discard;
      }
      if(d>=fullFogDistance){
        gl_FragColor=vec4(skyColor(normalize(view)),1.);
        return;
      }
      vec3 col=color;
      float light=info.y;
      vec4 photo=vec4(0.);
      if(info.z<-.5){
        // Vary the pavement at walking scale instead of magnifying the
        // orthophoto (including its frozen cars) onto the carriageway.
        float grain=(noise(world.xz*21.)-.5)*.19+(noise(world.xz*.78)-.5)*.095;
        col*=1.+grain;
        if(info.z< -1.5){
          vec2 slab=info.xy/1.65;
          vec2 edge=abs(fract(slab+.5)-.5);
          float joint=1.-smoothstep(.004,.014,min(edge.x,edge.y));
          col*=.96+.08*hash(floor(slab))-.29*joint*(1.-smoothstep(12.,36.,d));
          light=1.;
        }
      }
      bool openWater=info.z>2.5&&info.z<3.5;
      bool parkWater=park&&land.b>land.r;
      if(info.z>2.5 && !parkWater && (!openWater || night<1.))photo=photoAt(world.xz);
      if(openWater) col=mix(water(view/max(d,.001)),photo.rgb,photo.a*(1.-night)*.94);
      else {
        if(info.z>7.5){
          col*=.85+.19*noise(world.xz*.061)+.11*noise(world.xz*.54);
          col=mix(col,photo.rgb,photo.a*.25);
        }else if(park){
          float grain=noise(world.xz*.071)*.13+noise(world.xz*.54)*.055-.09;
          if(parkWater){
            light=1.;
            col=mix(land.rgb,water(view/max(d,.001)),.35)+grain*.34;
          }else{
            vec3 normal=cross(dx,dy);
            vec3 n=normal/max(length(normal),1.e-10);
            light=clamp(.53+.63*dot(n,normalize(vec3(-.88,1.,.52))),.56,1.12);
            float exposure=dot(photo.rgb,vec3(.27,.57,.16));
            col=land.rgb*(1.+grain+(exposure-.44)*photo.a*.61);
            if(land.a>.8)col=mix(col,photo.rgb,photo.a*.42);
          }
        } else if(info.z>2.5) col=mix(col,photo.rgb,photo.a);
        float glow=0.;
        if(info.z>.5 && info.z<2.5){
          bool glass=info.z>1.5;
          float style=hash(floor(color.rg*192.));
          float floorHeight=selected>.5 && story>0. ? story : (glass?3.95:3.28);
          vec2 spacing=vec2(glass?2.1:2.45+style*.94,floorHeight);
          vec2 grid=vec2(info.x,world.y)/spacing;
          col=mix(col,glass ? vec3(.29,.405,.51) : vec3(.58,.51,.45),.43);
          if(!glass) col*=.85+.29*style;
          vec2 cell=fract(grid);
          vec2 delta=abs(cell-.5);
          vec2 aa=max(vec2(.012),facadeWidth*.56/spacing);
          vec2 extent=glass?vec2(.45,.29+style*.15):vec2(.255,.29);
          vec2 mask=1.-smoothstep(extent-aa,extent+aa,delta);
          mask=mix(mask,extent*2.,smoothstep(.25,.75,aa));
          float panes=mask.x*mask.y;
          float lit=hash(floor(grid)+floor(color.rg*145.));
          float footprint=max(aa.x,aa.y);
          float unresolved=smoothstep(.12,.55,footprint);
          // Fade individual rooms to their mean before they become subpixel.
          float threshold=.82-.2*style;
          glow=mix(step(threshold,lit),1.-threshold,unresolved)*panes;
          float band=1.-smoothstep(.02,.09+aa.y,abs(cell.y-.1));
          vec3 windowColor=glass?vec3(.20,.315,.407):vec3(.104,.137,.169);
          float blinds=mix(lit,.5,unresolved);
          windowColor+=.15*blinds + (glass?vec3(.075,.135,.172):vec3(.025))*smoothstep(12.,220.,world.y);
          col=mix(col,windowColor,panes*.85);
          // Window reveals, sills and mullions are procedural, unlike the
          // planimetric roof and pavement textures. Fade subpixel trim.
          float closeup=1.-smoothstep(.06,.19,footprint);
          float jamb=1.-smoothstep(.012,.034+aa.x,abs(cell.x-.5));
          float sash=1.-smoothstep(.012,.032+aa.y,abs(cell.y-.48));
          float reveal=1.-smoothstep(.017,.04+aa.x,abs(delta.x-extent.x));
          float sill=1.-smoothstep(.012,.034+aa.y,abs(cell.y-.197));
          if(!glass){
            col+=closeup*((jamb*.14+sash*.18)*panes+(.13*sill-.085*reveal)*step(delta.x,.31));
            col*=1.-.28*smoothstep(.54,.83,cell.y)*panes*closeup;
            vec2 brick=grid*vec2(11.,41.);
            brick.x+=mod(floor(brick.y),2.)*.5;
            col+=.055*(hash(floor(brick))-.5)*(1.-panes)*(1.-smoothstep(.015,.045,aa.y));
          }
          col+=.06*band*(1.-unresolved);
          col*=.81+.19*smoothstep(0.,40.,world.y);
          // Street-facing shop bays: recessed doors, transoms and lintels.
          // No invented business names. Fade before the details alias.
          if(world.y<3.15 && d<110.){
            float u=fract(info.x/8.4)*8.4, h=world.y+.68;
            float door=step(abs(u-1.37),.82);
            float stile=step(.05,abs(mod(u,1.4)-.7));
            float bay=step(.4,u)*step(u,8.)*step(.37*(1.-door),h)*step(h,2.92);
            float transom=step(.046,abs(h-2.27));
            vec3 pane=mix(vec3(.11,.145,.18),vec3(.32,.43,.5),smoothstep(.5,2.95,h));
            pane+=vec3(.26,.16,.08)*step(2.3,h)*lit;
            vec3 frame=mix(vec3(.11,.11,.12),pane,stile*transom);
            frame+=.36*door*step(abs(u-1.94),.045)*step(abs(h-1.1),.25);
            vec3 ground=mix(color*.69,frame,bay);
            if(h>2.94&&h<3.58){
              vec3 trim=style>.68?vec3(.52,.18,.105):style>.32?vec3(.07,.26,.24):vec3(.16,.18,.205);
              ground=mix(ground,trim,step(.26,u)*step(u,8.14));
              ground+=.22*step(3.5,h);
            }
            float retreat=smoothstep(68.,110.,d);
            col=mix(ground,col,retreat);
            glow=mix(bay*stile*transom*(.28+.36*lit),glow,retreat);
          }
        }
        vec3 shaded=col*light+vec3(.065,.085,.145)*max(0.,1.-light);
        vec3 evening=shaded*vec3(1.10,.80,.63)+vec3(.055,.026,.083);
        vec3 dark=shaded*vec3(.16,.23,.34)+vec3(.014,.022,.05);
        if(info.z>3.5 && info.z<4.5) dark+=vec3(.31,.19,.07);
        #ifdef USE_INSTANCING
          // The lenses and street lamp diffusers keep their own light.
          dark=mix(dark,shaded,smoothstep(1.19,1.34,light));
        #endif
        col=palette(shaded,evening,dark)+glow*vec3(1.,.77,.47)*(night*.80+dusk*.24);
      }
      col=mix(col,vec3(1.,.39,.08),.19*selected*highlight);
      gl_FragColor=vec4(mist(col,d),1.);
    }`,
  })
  return { sky, material, uniforms, coverage }
}
