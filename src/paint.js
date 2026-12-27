import * as THREE from 'three'
import { sunField, sunlight } from './sun.js'
import { lightField } from './light-field.js'
import { pavement } from './pavement.js'
import { parkFinish } from './park-finish.js'
import { skyColor } from './fog.js'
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
`

export function paint(imagery) {
  const lights = lightField(),
    sun = sunField()
  const uniforms = {
    ...lights.uniforms,
    ...sun.uniforms,
    ...imagery.uniforms,
    dusk: { value: 0 },
    night: { value: 0 },
    time: { value: 0 },
    highlight: { value: 0 },
    cutaway: { value: 0 },
    story: { value: 0 },
    parkMap: { value: null },
    trailMap: { value: null },
    hasTrails: { value: false },
    geometryView: { value: false },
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
    fragmentShader: air + skyColor + `void main(){gl_FragColor=vec4(skyColor(normalize(world)),1.);}`,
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
    varying vec3 facade;
    void main(){
      vec4 local=vec4(position,1.);
      #ifdef USE_INSTANCING
        local=instanceMatrix*local;
      #endif
      world=(modelMatrix*local).xyz; info=detail; selected=step(9.5,detail.z); info.z-=10.*selected; color=tint;
      // Decode the fitted layout before interpolation (see wallPlan).
      float bits=fract(info.z)*65536.;
      facade=vec3(floor(bits/4096.),mod(bits,2048.)/256.,step(2048.,mod(bits,4096.))*.5);
      // Subtract before rotation/projection. A combined city-scale matrix
      // loses the depth differences between nearby millimetre paint layers.
      vec3 eye=mat3(viewMatrix)*(world-cameraPosition);
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
    fragmentShader:
      air +
      samplePhoto +
      sunlight +
      `
    uniform float time, highlight, story, cutaway;
    varying float selected;
    uniform bool geometryView;
    uniform sampler2D parkMap, streetMap;
    #ifdef PARK_RELIEF
      uniform sampler2D trailMap;
      uniform bool hasTrails;
    #endif
    uniform vec2 streetOrigin;
    varying vec3 info,color,facade;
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
      #ifdef PARK_RELIEF
      const bool park=true;
      #else
      const bool park=false;
      #endif
      vec4 land=vec4(0.);
      #ifdef PARK_RELIEF
        land=textureGrad(parkMap,info.xy,parkDx,parkDy);
        if(land.a<.14)discard;
      #endif
      // Inspect the same meshes, including walkable bridges and stairs.
      // Flat faces come from screen derivatives, not decorative wall normals.
      if(geometryView){
        vec3 face=cross(dx,dy);
        vec3 n=face/max(length(face),1.e-10);
        float sun=dot(n,normalize(vec3(-.75,.85,.41)));
        vec3 stone=vec3(.88,.87,.82);
        if(info.z>4.5 && info.z<5.5)stone=vec3(.79,.80,.80);
        if(info.z>5.5 || info.z<-.5)stone=mix(vec3(.61,.65,.65),color,.27);
        if(park)stone=mix(vec3(.61,.71,.65),land.rgb,.42);
        if((park && land.b>land.r) || (info.z>2.5 && info.z<3.5))stone=vec3(.42,.69,.77);
        vec3 matte=stone*(.77+.24*sun+.08*n.y)+vec3(.0,.018,.047)*(1.-sun);
        if(cutaway>.5)matte*=vec3(.31,.42,.55);
        gl_FragColor=vec4(mix(matte,vec3(1.,.44,.11),selected*highlight*.58),1.);
        return;
      }
      vec3 col=color;
      float light=info.y;
      vec4 photo=vec4(0.);
      if(info.z< -6.5){
        // Local across/along coordinates for the timber deck.
        light=1.;
        if(d<40.){
          float px=abs(parkDx.x)+abs(parkDy.x);
          float seam=1.-smoothstep(.006,.017+px,min(info.x,1.-info.x));
          float grain=noise(info.xy*vec2(9.,.73))-.5;
          col*=1.+(.22*grain-.56*seam*.03/(.03+px))*(1.-smoothstep(.04,.24,px));
        }
      }else ${pavement}
      bool openWater=info.z>2.5&&info.z<3.5;
      bool parkWater=park&&land.b>land.r;
      if(info.z>2.5 && info.z<8.5 && !parkWater && (!openWater || night<1.))photo=photoAt(world.xz);
      if(info.z>8.5) col=color*(1.+.25*night);
      else if(openWater) col=mix(water(view/max(d,.001)),photo.rgb,photo.a*(1.-night)*.94);
      else {
        if(info.z>7.5){
          col*=.85+.19*noise(world.xz*.061)+.11*noise(world.xz*.54);
          col=mix(col,photo.rgb,photo.a*.25);
          // Illustrate joints in the plaza paving, not the lawns and planting beds.
          if(d<45. && world.y> -1.08 && distance(world.xz,vec2(1138.,-2430.))<142.){
            vec2 slab=mat2(.875,-.485,.485,.875)*world.xz/vec2(.62,.38);
            slab.x+=.5*mod(floor(slab.y),2.);
            vec2 joint=abs(fract(slab)-.5);
            float line=smoothstep(.47,.497,max(joint.x,joint.y));
            vec3 paver=vec3(.73,.655,.58)*(.94+.12*hash(floor(slab))-.24*line);
            col=mix(paver,col,smoothstep(8.,45.,d));
          }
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
            ${parkFinish}
          }
        } else if(info.z>2.5) col=mix(col,photo.rgb,photo.a);
        float glow=0.;
        if(info.z>.5 && info.z<2.5){
          bool glass=info.z>1.5;
          // Interpolate the light inside the same two-unit band on a wall.
          float finish=floor(light*.5);
          light-=2.*finish;
          float family=mod(finish,8.);
          bool deco=mod(floor(finish/8.),4.)==1.;
          // Palette colors are constant per wall but perspective interpolation
          // can straddle an integer hash boundary (e.g. 204/255 * 145).
          float style=hash(floor(color.rg*192.+.001));
          float role=floor(facade.x+.5);
          bool loft=role==4., row=role==5., lobby=role==7.;
          float floorHeight=role>0. ? facade.y : (selected>.5 && story>0. ? story : (glass?3.95:3.28));
          vec2 spacing=vec2(role>0.?1.:(glass?2.1:2.45+style*.94),floorHeight);
          vec2 grid=vec2(info.x+facade.z,world.y+.68)/spacing;
          if(family==0.){
            col=mix(col,glass ? vec3(.29,.405,.51) : vec3(.58,.51,.45),.43);
            if(!glass) col*=.85+.29*style;
            if(row) col*=vec3(.86,.66,.55);
            if(loft) col*=mix(vec3(.78,.54,.47),vec3(.97,.94,.9),style);
          }
          if(role==1.)col*=vec3(.76,.65,.59);
          // Beyond individual rooms, shade the shell with floor bands and
          // the average window coverage. Keep the tint and night signature.
          vec3 shellColor=col;
          float shellGlow=0.;
          if(d>350.){
            float coverage=role==1.?0.:(glass?.65:loft?.38:role==2.?.21:.30);
            if(d<3000. && coverage>0.){
              float aa=max(.001,facadeWidth.y*.56/floorHeight);
              float stripe=1.-smoothstep(.29-aa,.29+aa,abs(fract(grid.y)-.5));
              float fade=max(smoothstep(.24,.58,aa),smoothstep(2000.,3000.,d));
              coverage*=mix(stripe/.58,1.,fade);
              if(d<1500.){
                float w=max(.001,facadeWidth.x*.56/spacing.x);
                float pane=1.-smoothstep(.31-w,.31+w,abs(fract(grid.x)-.5));
                coverage*=mix(pane/.62,1.,max(smoothstep(.12,.45,w),smoothstep(1000.,1500.,d)));
              }
            }
            vec3 windowColor=glass?vec3(.33,.49,.61):vec3(.2,.24,.28);
            shellColor=mix(col,windowColor,min(.88,coverage*.85));
            shellColor*=.81+.19*smoothstep(0.,40.,world.y);
            shellGlow=(.18+.2*style)*min(1.,coverage);
          }
          if(d<450.){
            vec2 cell=fract(grid);
            vec2 delta=abs(cell-.5);
            vec2 aa=max(vec2(.001),facadeWidth*.56/spacing);
            vec2 extent=glass?vec2(.45,.29+style*.15):vec2(.255,.29);
            if(loft || family==3.)extent.x=.33;
            if(deco)extent.x=.286;
            if(role==2. && !glass)extent.x=.18;
            vec2 mask=1.-smoothstep(extent-aa,extent+aa,delta);
            mask=mix(mask,extent*2.,smoothstep(.25,.75,aa));
            float panes=role==1. || grid.y<0. || (role==2. && grid.y<1.) ? 0. : mask.x*mask.y;
            if(deco || family==3.){
              // Pale vertical piers with darker fluted reveals between bays.
              float rib=smoothstep(.33-aa.x,.39+aa.x,delta.x);
              vec3 accent=finish>=64.?vec3(.92,.865,.745):color;
              float flute=1.-smoothstep(.008,.024+aa.x,abs(delta.x-.409));
              col=mix(col,accent*(1.12-.32*flute),rib*(1.-smoothstep(.16,.55,aa.x)));
              if(deco)col*=1.-.32*(1.-rib)*step(.84,cell.y)*(1.-smoothstep(.09,.4,aa.y));
            }
            float lit=hash(floor(grid)+floor(color.rg*145.+.001));
            float footprint=max(aa.x,aa.y);
            float unresolved=smoothstep(.12,.55,footprint);
            // Fade individual rooms to their mean before they become subpixel.
            float threshold=.82-.2*style;
            glow=mix(step(threshold,lit),1.-threshold,unresolved)*panes;
            float band=1.-smoothstep(.02,.09+aa.y,abs(cell.y-.1));
            vec3 windowColor=glass?vec3(.20,.315,.407):vec3(.104,.137,.169);
            float blinds=mix(lit,.5,unresolved);
            windowColor+=.15*blinds + (glass?vec3(.075,.135,.172):vec3(.025))*smoothstep(12.,220.,world.y);
            if(d<135.){
              float shade=step(.58,lit)*smoothstep(.72-.5*(lit-.58),.74-.5*(lit-.58),cell.y);
              windowColor+=vec3(.21,.19,.152)*shade*(1.-smoothstep(60.,135.,d));
            }
            col=mix(col,windowColor,panes*.85);
            // Window reveals, sills and mullions are procedural, unlike the
            // planimetric roof and pavement textures. Fade subpixel trim.
            if(d<135.){
              float closeup=(1.-smoothstep(.06,.19,footprint))*(1.-smoothstep(100.,135.,d));
              float jamb=1.-smoothstep(.009,.024+aa.x,loft?abs(delta.x-.11):delta.x);
              float sash=1.-smoothstep(.012,.032+aa.y,abs(cell.y-.48));
              float reveal=1.-smoothstep(.017,.04+aa.x,abs(delta.x-extent.x));
              float sill=1.-smoothstep(.012,.034+aa.y,abs(cell.y-.197));
              if(!glass){
                if(role!=1. && (role!=2. || grid.y>=1.))
                  col+=closeup*((jamb*.14+sash*.18)*panes+(.13*sill-.085*reveal)*step(delta.x,extent.x+.045));
                col*=1.-.28*smoothstep(.54,.83,cell.y)*panes*closeup;
                if(d<90. && (family<=2. || family==5.)){
                  bool stone=family==2., boards=family==5.;
                  vec2 units=stone?vec2(3.,7.):(boards?vec2(0.,20.):vec2(11.,41.));
                  vec2 block=grid*units;
                  block.x+=mod(floor(block.y),2.)*.5;
                  vec2 seam=abs(fract(block)-.5);
                  float mortar=smoothstep(stone?.463:.43,.497,boards?seam.y:max(seam.x,seam.y));
                  float clear=1.-smoothstep(.11,.49,max(aa.x*units.x,aa.y*units.y));
                  float joint=stone?-.128:boards?-.17:.089;
                  col+=(.088*(hash(floor(block))-.5)+joint*mortar)*(1.-panes)*clear*(1.-smoothstep(60.,90.,d));
                }
              }
            }
            col+=.06*band*(1.-unresolved);
            col*=.81+.19*smoothstep(0.,40.,world.y);
            // Street-facing shop bays: recessed doors, transoms and lintels.
            // No invented business names. Fade before the details alias.
            if(role>=3. && grid.y<1. && d<110.){
              float u=row?info.x-.5:info.x;
              float bottom=row?.56:0.;
              float h=world.y+.68-bottom;
              float lintel=min(floorHeight*.88-bottom,3.15);
              float doorWidth=row?.24:.33;
              float door=step(abs(u),doorWidth);
              float bay=step(mix(.32,0.,door),h)*step(h,lintel);
              float transom=step(.033,abs(h-min(2.21,lintel*.79)));
              float stile=step(.018,abs(abs(u)-doorWidth))*step(.016,abs(fract(u*2.+.5)-.5));
              vec3 pane=mix(vec3(.075,.108,.14),vec3(.34,.46,.54),smoothstep(.4,2.8,h));
              pane+=vec3(.22,.135,.05)*step(2.3,h)*lit;
              // Lit display niches behind the glass, with cool reflections.
              float interior=hash(floor(grid)+vec2(41.,17.));
              float frameX=abs(cell.x-.5);
              float displayBay=step(frameX,.37)*step(.47,h)*step(h,1.98)*(1.-door);
              float warm=step(.39,interior)*displayBay;
              float lamp=step(frameX,.19)*step(abs(h-1.85),.032)*displayBay;
              vec3 accent=mix(vec3(.11,.27,.26),vec3(.64,.30,.12),lit);
              pane=mix(pane,accent,.67*warm);
              pane+=vec3(.64,.49,.26)*(lamp+.29*warm*smoothstep(.6,2.,h));
              pane+=.135*step(abs(h-.86),.038)*displayBay;
              pane+=.12*smoothstep(.78,.92,fract(grid.x*.88-h*.24))*(1.-door);
              pane*=1.-.45*step(h,.16);
              vec3 frame=mix(vec3(.095,.093,.09),pane,stile*transom);
              frame+=.5*door*step(abs(abs(u)-.065),.012)*step(abs(h-1.1),.25);
              vec3 ground=mix(color*.62,frame,bay);
              if(lobby){
                if(abs(u)>.38)ground=col;
                else ground=mix(color*.68,frame,door*bay);
              }else if(row){
                if(abs(u)>.32)ground=col;
                else {
                  vec3 wood=style>.55?vec3(.23,.073,.045):vec3(.06,.15,.135);
                  float panel=step(abs(abs(u)-.108),.076)*step(.1,h)*step(h,.77);
                  wood*=1.-.43*panel;
                  ground=mix(color*vec3(.55,.38,.3),mix(wood,frame,step(.86,h)),door*bay);
                }
              }else{
                float pier=step(.44,delta.x)*(1.-step(abs(u),.38));
                ground=mix(ground,color*(.68+.1*step(.45,h)),pier);
                ground+=.22*step(abs(h-.3),.03)*(1.-door);
                ground*=1.-.29*smoothstep(.49,.89,grid.y);
                if(h>lintel)ground=mix(vec3(.09,.15,.17),color*.63,step(.972,grid.y));
              }
              float retreat=smoothstep(68.,110.,d);
              col=mix(ground,col,retreat);
              if((!row && !lobby) || abs(u)<.32)glow=mix(bay*stile*transom*(.16+.24*lit+.26*warm+.27*lamp),glow,retreat);
            }
          }
          float fade=smoothstep(350.,450.,d);
          col=mix(col,shellColor,fade);
          glow=mix(glow,shellGlow,fade);
        }
        // Broad, broken shadow of the Jamaica Line. No shadow-map pass.
        if(world.y<6. && abs(world.x-6446.)<365. && d<220.){
          vec2 el=mat2(.8,-.6,.6,.8)*(world.xz-vec2(6445.79,2376.28));
          float span=1.-smoothstep(413.,420.,abs(el.x));
          float rail=1.-smoothstep(5.7,8.2,abs(el.y-.2));
          float gap=smoothstep(.1,.27,abs(fract(el.x)-.5))*(1.-smoothstep(10.,32.,d));
          light*=1.-span*rail*(.39-.12*gap)*(1.-night)*(1.-smoothstep(160.,220.,d));
        }
        if(sunStrength>0. && cutaway<.5 && d<245. && !parkWater){
          vec2 layers=shadowLayers(world);
          if(layers.y>0. && d<60.){
            // Project the leaf gaps along the same ray as the shadow map.
            vec2 uv=world.xz+world.y*sunRay;
            float holes=noise(uv*2.2)*.67+noise(uv*6.1)*.33;
            layers.x+=layers.y*(.43-1.31*smoothstep(.48,.69,holes))*(1.-smoothstep(22.,60.,d));
          }
          float shadow=layers.x*sunStrength*(1.-smoothstep(165.,245.,d));
          light*=1.-shadow*mix(.36,.43,dusk);
          col*=mix(vec3(1.),vec3(.87,.94,1.03),shadow);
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
        // One local diffuse lookup, after material detail and before selection.
        if(night+dusk>0. && cutaway<.5 && !parkWater && cameraPosition.y<125. && d<94.){
          vec4 spill=textureLod(streetMap,(world.xz-streetOrigin)/256.,0.);
          float h=world.y-spill.a*51.;
          float pool=(1.-smoothstep(1.4,7.6,h))*(1.-smoothstep(64.,94.,d));
          col+=spill.rgb*(.16+.75*shaded)*pool*(night+.22*dusk);
        }
      }
      col=mix(col,vec3(1.,.39,.08),.19*selected*highlight);
      if(cutaway>.5)col=vec3(.035,.083,.14)+vec3(.21,.32,.41)*dot(col,vec3(.25,.6,.15));
      gl_FragColor=vec4(col,1.);
    }`,
  })
  return { sky, material, uniforms, lights, sun }
}
