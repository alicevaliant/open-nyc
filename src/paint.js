import { tide } from './tide.js'
import { plate, relief } from './plate.js'
import { shopDepth } from './shop-depth.js'
import { farLights } from './far-lights.js'
import { wetness } from './wet.js'
import * as THREE from 'three'
import { sunField, sunlight } from './sun.js'
import { lightField } from './light-field.js'
import { pathFinish } from './path-finish.js'
import { pavement } from './pavement.js'
import { wallFinish } from './wall-finish.js'
import { roofFinish } from './roof-finish.js'
import { towerFinish } from './tower-finish.js'
import { grass } from './grass.js'
import { parkFinish } from './park-finish.js'
import { skyColor } from './fog.js'
import { samplePhoto } from './aerial.js'

export const air = `
uniform float dusk, night, wet;
varying vec3 world;
vec3 palette(vec3 day, vec3 evening, vec3 dark) {
  return mix(mix(day,evening,dusk),dark,night);
}
vec3 horizon() { return palette(vec3(.77,.84,.9),vec3(.99,.68,.49),mix(vec3(.135,.19,.3),vec3(.265,.225,.285),wet)); }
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
    wet: { value: 0 },
    mirrorMap: { value: null },
    mirrorSize: { value: new THREE.Vector2() },
    mirrorFrom: { value: new THREE.Vector2() },
    toSun: { value: new THREE.Vector3(0, 1, 0) },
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
    // Seen from inside, in either handedness: puddles look at it through a mirror.
    side: THREE.DoubleSide,
    vertexShader: `varying vec3 world;
    void main(){
      world=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_Position.z=gl_Position.w;
    }`,
    fragmentShader:
      air +
      plate +
      skyColor +
      `void main(){
      #ifdef PLATE
        plate(vec3(0.),0.,vec3(0.),0.,vec3(0.),vec3(0.));
        platePlace=vec4(normalize(world),0.); // no distance: nothing there
        return;
      #endif
      gl_FragColor=vec4(skyColor(normalize(world)),1.);
    }`,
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
    varying vec3 world, info, color, view;
    varying vec4 facade;
    void main(){
      vec4 local=vec4(position,1.);
      #ifdef USE_INSTANCING
        local=instanceMatrix*local;
      #endif
      world=(modelMatrix*local).xyz; info=detail; selected=step(9.5,detail.z); info.z-=10.*selected; color=tint;
      // Decode the fitted layout before interpolation (see wallPlan).
      float bits=fract(info.z)*65536.;
      facade=vec4(floor(bits/4096.),mod(bits,2048.)/256.,step(2048.,mod(bits,4096.))*.5,step(0.,position.y));
      // Subtract before rotation/projection. A combined city-scale matrix
      // loses the depth differences between nearby millimetre paint layers.
      view=world-cameraPosition;
      vec3 eye=mat3(viewMatrix)*view;
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
    fragmentShader:
      air +
      samplePhoto +
      sunlight +
      `
    uniform float time, highlight, story, cutaway;
    #ifdef WET
      uniform sampler2D mirrorMap;
      uniform vec2 mirrorSize,mirrorFrom;
    #endif
    varying float selected;
    uniform bool geometryView;
    uniform sampler2D parkMap, streetMap;
    #ifdef PARK_RELIEF
      uniform sampler2D trailMap;
      uniform bool hasTrails;
    #endif
    uniform vec2 streetOrigin;
    varying vec3 info,color,view;
    varying vec4 facade;
    ${plate}
    ${grass}
    ${towerFinish}
    ${roofFinish}
    ${wallFinish}
    ${shopDepth}
    ${farLights}
    ${tide}
    ${relief}
    void main(){
      float d=length(view);
      // Derivatives must execute across the entire fragment quad, before
      // branching on materials or discarding pixels at the park boundary.
      // Camera-relative coordinates keep close glass normals stable in outer boroughs.
      vec3 dx=dFdx(view),dy=dFdy(view);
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
      #ifdef DEPTH
        gl_FragColor=vec4(1.);
        return;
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
      float ledge=0.;
      #ifdef PLATE
        vec3 turned=cross(dx,dy);turned/=max(length(turned),1.e-10);
        vec3 own=vec3(0.);
        float mirror=0.,kind=0.,sunny=1.,reach=max(length(dx),length(dy));
      #endif
      vec4 photo=vec4(0.);
      ${pathFinish} else if(info.z< -6.5){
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
      if(info.z>2.5 && info.z<8.5 && !parkWater && !openWater)photo=photoAt(world.xz);
      // 9 is a lamp; 9.25 and 9.375 are lit and dark shop glass. Reflect
      // an illustrated row across the street, without another scene pass.
      if(info.z>9.125){
        bool lit=info.z<9.32;
        col=color*(lit?1.+night*.13:1.-night*.72);
        #ifdef PLATE
          mirror=1.;
          col=color*.42;
          if(lit)own=color*color*(night*.9+dusk*.3);
        #else
        if(d<54.){
          vec3 normal=cross(dx,dy);
          normal/=max(.0000000001,length(normal));
          vec3 dir=view/max(d,.001);
          float facing=abs(dot(dir,normal));
          vec3 reflected=acrossStreet(dir,normal,facing,-info.x);
          float fresnel=.16+.52*pow(1.-min(1.,facing),3.);
          col=mix(col,reflected,fresnel*(1.-smoothstep(22.,54.,d)));
        }
        #endif
      }else if(info.z>9.03){
        // Video walls (9.0625). Resolve the panel joints and the finer LED
        // lattice separately; at a distance only the emitted colour remains.
        vec2 footprint=abs(parkDx)+abs(parkDy);
        vec2 edge=.5-abs(fract(info.xy)-.5);
        vec2 joints=(1.-smoothstep(vec2(.004),.015+footprint,edge))
                   *(.016/(.016+footprint))*(1.-smoothstep(.15,.44,footprint));
        vec2 leds=cos(62.83185*info.xy)*(1.-smoothstep(.018,.05,footprint));
        // A row of modules shares a driver. The slight change in
        // luminance between rows is visible well beyond individual dots.
        float rows=cos(info.y*15.708)*(1.-smoothstep(.075,.2,footprint.y));
        float gain=1.04+.10*night-.52*max(joints.x,joints.y)-.11*leds.x-.17*leds.y-.075*rows;
        col=color*gain;
        #ifdef PLATE
          own=col*col*mix(.8,1.5,night);
          col=vec3(.12);
          mirror=.4;
        #endif
      }else if(abs(info.z-8.75)<.01){
        // Architectural uplights: neutral recess by day, coloured wash at night.
        #ifdef PLATE
          col=vec3(.74,.71,.65)*light;
          own=color*color*(1.14*night+.82*dusk);
        #else
        col=palette(vec3(.74,.71,.65)*light,color*.82,color*1.14);
        #endif
      }else if(info.z>8.5){
        col=color*(1.+.25*night);
        #ifdef PLATE
          own=color*color*(night+.5*dusk);
        #endif
      }
      #ifdef PLATE
      else if(openWater){
        col=vec3(.09,.20,.20);
        mirror=1.;
        kind=2.;
        turned=ripples(world.xz,reach);
      }
      #else
      else if(openWater) col=water(view/max(d,.001),dx,dy);
      #endif
      else {
        if(info.z>7.5 || park){
          float swath=noise(world.xz*(park?.071:.061))-.5;
          float patchy=noise(world.xz*.54)-.5;
          float grain=.13*swath+.055*patchy+.0025;
          if(parkWater){
            light=1.;
            #ifdef PLATE
              col=land.rgb*vec3(.34,.42,.36);
              mirror=1.;
              kind=2.;
              turned=ripples(world.xz*1.7,reach);
            #else
            col=mix(land.rgb,water(view/max(d,.001),dx,dy),.35)+grain*.34;
            #endif
          }else{
            vec2 span=abs(dx.xz)+abs(dy.xz);
            float px=max(span.x,span.y);
            vec3 base=park?land.rgb:color;
            float lawn=lawnMask(base);
            col=base*(1.+(park?grain:.19*swath+.11*patchy));
            if(lawn>0.)col=mix(col,lawnFinish(base,swath,patchy,px),lawn);
            if(park){
              vec3 normal=cross(dx,dy);
              vec3 n=normal/max(length(normal),1.e-10);
              light=clamp(.53+.63*dot(n,normalize(vec3(-.88,1.,.52))),.56,1.12);
              float exposure=dot(photo.rgb,vec3(.27,.57,.16));
              col+=land.rgb*(exposure-.44)*photo.a*.61;
              if(land.a>.8)col=mix(col,photo.rgb,photo.a*.42);
              ${parkFinish}
            }else col=mix(col,photo.rgb,photo.a*.25);
          }
        } else if(info.z>4.5 && info.z<5.5 && info.x>131071.5) {
          col=roofMembrane(floor(info.x+.5)-131072.,photo,dx.xz,dy.xz);
        } else if(info.z>2.5) {
          if(info.z>4.5 && info.z<5.5 && photo.a<.999){
            // Original finish on authored caps and survey meshes.
            vec2 sheet=world.xz/vec2(1.16,5.75);
            vec2 joint=abs(fract(sheet+.5)-.5);
            float seam=1.-smoothstep(.004,.024,min(joint.x,joint.y));
            float age=noise(world.xz*.52);
            col=vec3(.64,.63,.60)+.09*hash(floor(sheet))+.095*age-.082*seam*(1.-smoothstep(38.,100.,d));
          }
          col=mix(col,photo.rgb,photo.a);
        }
        float glow=0.,gleam=0.;
        vec3 shopGlow=vec3(0.),home=vec3(0.),afar=vec3(0.);
        float indoors=0.;
        vec3 lampTint=vec3(1.,.77,.47);
        // Opt-in brick on authored panels, not their trim or glazing.
        if(abs(info.z-.125)<.01 && d<210.){
          vec3 wall=wallSurface(col,vec2(info.x,world.y+.68),facadeWidth,1.,false);
          col=mix(wall,col,smoothstep(135.,210.,d));
        }
        if(info.z>.5 && info.z<2.5){
          float role=floor(facade.x+.5);
          bool glass=info.z>1.5 && role!=1.;
          // Interpolate the light inside the same two-unit band on a wall.
          float finish=floor(light*.5);
          light-=2.*finish;
          float family=mod(finish,8.);
          bool deco=mod(floor(finish/8.),4.)==1.;
          // Palette colors are constant per wall but perspective interpolation
          // can straddle an integer hash boundary (e.g. 204/255 * 145).
          bool loft=role==4., row=role==5., lobby=role==7.;
          float pitchSeed=loft || row ? 0. : floor(facade.y*256.+.5);
          float style=hash(floor(color.rg*192.+.001)+vec2(pitchSeed,0.));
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
          vec2 aa=max(vec2(.001),facadeWidth*.56/spacing);
          vec2 extent=glass?vec2(.465,.30+style*.12):vec2(.255,.29);
          if(loft || family==3.)extent.x=.33;
          if(deco)extent.x=.286;
          if(role==2. && !glass)extent.x=.18;
          bool rusticated=false;
          if(role>=2. && !loft && !row && d<3000.){
            bool stoneTrim=finish>=64. || (family==2. && color.g>.8);
            towerCourses(col,extent,rusticated,grid.y,floorHeight,aa.y,style,glass,stoneTrim,d);
          }
          // Filter the same pane area at every scale. Lose verticals first at
          // oblique angles; retain floor bands until they too are unresolved.
          vec2 cell=fract(grid),delta=abs(cell-.5);
          #ifdef PLATE
            float cheek=0.;
            if(role!=1. && !glass && grid.y>0. && !(role>=3. && grid.y<1.) && max(aa.x,aa.y)<.13){
              cheek=recess(view/max(d,.001),dx,dy,parkDx,parkDy,vec2(role>0.?0.:spacing.x,floorHeight),extent,cell,turned,sunny);
              delta=abs(cell-.5);
            }
          #endif
          vec2 mask=d<3000. ? paneCoverage(delta,extent,aa,d) : 2.*extent;
          // Exposed yard walls have windows down to the garden level.
          // The tile fitter still marks shared party walls blind (role 1).
          float panes=role==1. || grid.y<0. ? 0. : mask.x*mask.y;
          vec3 ray=view/max(d,.001);
          #ifdef PLATE
            // The still reflects the street itself, not a painted sky.
            panes*=1.-cheek;
            if(glass)col=mix(color,vec3(.25,.30,.33),.55)*(.55+.25*style);
            vec3 windowColor=vec3(.20,.20,.205);
            mirror=panes;
            if(mirror>0.)turned=askew(turned,grid,1.-smoothstep(.05,.4,max(aa.x,aa.y)));
          #else
          vec3 windowColor=vec3(.18,.21,.245)+.045*smoothstep(12.,180.,world.y);
          if(glass){
            windowColor=curtainSky(ray,cross(dx,dy),style);
            // Opaque spandrel glass is less reflective than the vision panels.
            col=mix(col,windowColor,.35)*(.73+.22*style);
          }else{
            windowColor+=vec3(.05,.09,.135)*smoothstep(-.08,.55,ray.y);
          }
          #endif
          if(glass)lampTint=mix(lampTint,vec3(.72,.84,1.),style);
          float occupancy=.18+.2*style;
          glow=occupancy*panes;
          float lit=.5;
          float footprint=max(aa.x,aa.y),rooms=0.;
          if(d<450.){
            if(role!=1. && (deco || family==3.)){
              // Pale vertical piers with darker fluted reveals between bays.
              float rib=smoothstep(.33-aa.x,.39+aa.x,delta.x);
              vec3 accent=finish>=64.?vec3(.92,.865,.745):color;
              float flute=strip(delta.x-.409,.016,aa.x);
              float relief=1.-smoothstep(320.,450.,d);
              col=mix(col,accent*(1.12-.32*flute),rib*(1.-smoothstep(.16,.55,aa.x))*relief);
              if(deco)col*=1.-.32*(1.-rib)*step(.84,cell.y)*(1.-smoothstep(.09,.4,aa.y))*relief;
            }
            lit=hash(floor(grid)+floor(color.rg*145.+.001)+vec2(pitchSeed,0.));
            rooms=(1.-smoothstep(.10,.45,footprint))*(1.-smoothstep(320.,450.,d));
            glow=mix(glow,step(1.-occupancy,lit)*panes,rooms);
            windowColor+=vec3(.19,.158,.125)*(lit-.5)*rooms;
            #ifdef LIT
            // Big enough on screen to see in, and somebody left a light on. Going by pixels
            // rather than metres lets the street zoom look further.
            float px=max(length(dx),length(dy));
            if(px<.12 && role!=1. && panes>0. && lit>=1.-occupancy){
              vec3 normal,way;float rate;
              wallFrame(ray,dx,dy,parkDx,parkDy,normal,rate,way);
              float metres=role>0.?1./max(abs(rate),.05):spacing.x;
              home=lampRoom(vec2((cell.x-.5)*metres,(cell.y-.5+extent.y)*floorHeight),vec2(extent.x*metres,extent.y*floorHeight),
                way,fract(lit*91.7+.37*floor(grid.x)),glass,px)*panes;
              indoors=rooms*(1.-smoothstep(.07,.12,px));
            }
            #endif
            if(d<135.){
              float shade=step(.58,lit)*smoothstep(.72-.5*(lit-.58),.74-.5*(lit-.58),cell.y);
              windowColor+=vec3(.21,.19,.152)*shade*rooms*(1.-smoothstep(60.,135.,d));
              #ifdef PLATE
                windowColor=mix(windowColor,vec3(.70,.67,.60),.75*shade*rooms*(1.-smoothstep(60.,135.,d)));
              #endif
            }
          }
          #ifdef LIT
          if(rooms<1. && role!=1. && grid.y>0.){
            glow*=rooms;
            afar=(1.-rooms)*farWindows(grid,aa,floor(color.rg*145.+.001)+vec2(pitchSeed,0.),occupancy,lampTint);
            // While the sun is still on a wall, nobody can tell a lamp is lit behind it.
            afar*=1.-dusk*smoothstep(.70,.94,light);
          }
          if(dusk>0. && panes>0. && role!=1.){
            vec3 facing=cross(dx,dy);facing.y=0.;
            gleam=panes*lowSun(ray,normalize(facing),grid,aa,floor(color.rg*145.+.001));
          }
          #endif
          if(!glass && d<210. && panes<1.){
            float scale=role==0.?1.:(row?2.45:2.85);
            vec2 uv=vec2(info.x*scale,world.y+.68);
            vec2 span=facadeWidth*vec2(scale,1.);
            vec3 wall=wallSurface(col,uv,span,family,rusticated);
            col=mix(col,wall,(1.-panes)*(1.-smoothstep(135.,210.,d)));
          }
          col=mix(col,windowColor,panes*(glass?.94:.85));
          // Window reveals, sills and mullions. Fade before the trim aliases.
          if(d<135.){
            float closeup=(1.-smoothstep(.06,.19,footprint))*(1.-smoothstep(100.,135.,d));
            if(glass){
              float cap=strip(delta.x-.469,.012,aa.x);
              float gasket=strip(delta.x-.446,.013,aa.x);
              float rail=strip(delta.y-extent.y,.016,aa.y);
              col+=closeup*(.15*cap-.18*gasket-.115*rail+.08*strip(cell.y-.033,.013,aa.y));
            }else{
              if(role!=1.){
                float jamb=strip(loft?delta.x-.11:delta.x,.017,aa.x);
                float sash=strip(cell.y-.48,.022,aa.y);
                float reveal=strip(delta.x-extent.x,.029,aa.x)*step(delta.y,extent.y+.025);
                float sill=strip(cell.y-.5+extent.y+.014,.023,aa.y)*step(delta.x,extent.x+.045);
                float head=strip(cell.y-.5-extent.y,.035,aa.y)*step(delta.x,extent.x+.025);
                home*=1.-.82*closeup*max(jamb,sash);
                #ifdef PLATE
                  mirror*=1.-closeup*max(jamb,sash);
                #endif
                col+=closeup*((jamb*.14+sash*.18)*panes+.16*sill-.105*reveal-.12*head);
                col*=1.-.28*smoothstep(.54,.83,cell.y)*panes*closeup;
              }
            }
          }
          if(role==2. && !glass && d<175.){
            float visible=(1.-smoothstep(108.,175.,d))*(1.-smoothstep(.07,.23,footprint));
            float lintel=strip(delta.y-.30,.031,aa.y)*(1.-smoothstep(.20,.24+aa.x,delta.x));
            float band=strip(cell.y-.04,.021,aa.y);
            float foundation=1.-smoothstep(.12,.17+aa.y,grid.y);
            float pipe=strip(delta.x-.445,.017,aa.x)*step(.81,style);
            col+=visible*(vec3(.21,.184,.155)*lintel+.085*band-.125*foundation-.17*pipe);
          }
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
            float retreat=smoothstep(68.,110.,d);
            vec3 pane=mix(vec3(.075,.108,.14),vec3(.34,.46,.54),smoothstep(.4,2.8,h));
            pane+=vec3(.22,.135,.05)*step(2.3,h)*lit;
            bool entry=door>.5,room=!row && (!lobby || entry);
            if(room && bay>0.){
              vec3 normal,way;float rate;
              wallFrame(ray,dx,dy,parkDx,parkDy,normal,rate,way);
              float metres=1./max(abs(rate),.05),facing=way.z;
              float low=entry?0.:.42;
              // A doorway straddles two bays. It is still one room.
              float seed=hash(vec2(entry?0.:floor(grid.x),floor(grid.y))+vec2(41.,17.)+floor(style*53.));
              vec3 inside=shopRoom(
                vec2((entry?u:cell.x-.5)*metres,h-low),
                vec2((entry?doorWidth:.45)*metres,lintel-low),
                entry?3.4:.95,
                way,
                seed,entry,max(length(dx),length(dy)));
              // Legible straight on. Along the street the far side takes over the
              // glass while the display stays where it is.
              #ifdef PLATE
              float fresnel=0.;
              vec3 mirrored=vec3(0.);
              #else
              float fresnel=.06+.78*pow(1.-facing,4.);
              // Head on the far side is too faint to make out. Don't work it out.
              vec3 mirrored=fresnel>.085?acrossStreet(ray,normal,facing,100.+info.x/(abs(rate)<.05?.35:rate)):palette(vec3(.52,.55,.56),vec3(.62,.47,.40),vec3(.20,.22,.27));
              #endif
              pane=mix(inside*.42,mirrored,fresnel);
              if(entry)pane=mix(pane,vec3(.45,.43,.39),step(h,.23));
              float open=entry||lobby?1.:step(.26,seed);
              // Its own lights are on by day too. After dark most burn warm, a few keep
              // their tubes, and some have gone home and left one lamp on.
              vec3 bulb=fract(seed*47.3)<.84?vec3(1.30,1.08,.76):vec3(1.02,1.12,1.12);
              shopGlow=inside*mix(mix(vec3(1.),bulb,.6),bulb*mix(.13,1.,open),max(night,.6*dusk))*(1.-fresnel);
              shopGlow+=mirrored*fresnel*night;
              shopGlow*=bay*stile*transom*(1.-retreat);
            }else pane*=1.-.45*step(h,.16);
            // An aluminium door frame against the dark window mullions says where to go in.
            vec3 frame=mix(entry && !row?vec3(.44,.45,.44):vec3(.095,.093,.09),pane,stile*transom);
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
              shopGlow*=1.-pier;
              ground+=.22*step(abs(h-.3),.03)*(1.-door);
              ground*=1.-.29*smoothstep(.49,.89,grid.y);
              if(h>lintel)ground=mix(vec3(.09,.15,.17),color*.63,step(.972,grid.y));
            }
            #ifdef PLATE
              float shown=bay*stile*transom;
              if(lobby)shown*=door;
              else if(row)shown*=door*step(.86,h);
              else shown*=1.-step(.44,delta.x)*(1.-step(abs(u),.38));
              if(!(lobby && abs(u)>.38) && !(row && abs(u)>.32))mirror=mix(shown,mirror,retreat);
            #endif
            col=mix(ground,col,retreat);
            // Beside a lobby or a rowhouse door the wall keeps its ordinary windows.
            if(!(lobby && abs(u)>.38) && !(row && abs(u)>.32)){indoors*=retreat;gleam*=retreat;afar*=retreat;}
            if(room)glow*=retreat;
            else if(row && abs(u)<.32)glow=mix(bay*stile*transom*(.16+.24*lit),glow,retreat);
          }
        }
        #ifdef PLATE
          // Store emission separately. The still pass supplies the incident light.
          own+=shopGlow*shopGlow*mix(.16,.62,max(night,.5*dusk));
          vec3 homes=mix(glow*lampTint,home,indoors)+afar;
          own+=homes*homes*(night*.55+dusk*.2);
          #ifdef USE_INSTANCING
            // Car glass, and lacquer on most of what stands in the street.
            if(distance(color,vec3(.337,.455,.541))<.02){mirror=1.;col=vec3(.16,.17,.175);}
            else{mirror=.7*step(.3,max(color.r,max(color.g,color.b)));kind=3.;}
            own+=color*color*light*smoothstep(1.19,1.34,light)*mix(.7,1.,night);
          #endif
          col*=1.+worn(world,turned,reach)*(1.-mirror);
          if(info.z<-1.5 && info.z>-3.5)col*=vec3(.87,.865,.855); // paving slabs, years on
        #else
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
          gleam*=1.-min(1.,1.35*shadow);
          col*=mix(vec3(1.),vec3(.87,.94,1.03),shadow);
        }
        vec3 shaded=col*light+vec3(.065,.085,.145)*max(0.,1.-light);
        // A rounded granite edge sees the open sky even when the street doesn't. Added, not
        // multiplied: it separates curb from gutter in shade and cannot blow out in sun.
        shaded+=ledge*vec3(.19,.215,.255);
        vec3 evening=mix(shaded*vec3(1.10,.80,.63)+vec3(.055,.026,.083),vec3(1.62,1.06,.44),gleam);
        vec3 dark=shaded*vec3(.16,.23,.34)+vec3(.014,.022,.05);
        // Soft floodlighting for sculpted landmarks and painted storefront signs.
        if(abs(info.z-.25)<.01)dark+=shaded*vec3(.63,.59,.47);
        if(info.z>3.5 && info.z<4.5){
          float lamps=1.;
          #ifdef LIT
          vec2 span=abs(dx.xz)+abs(dy.xz);
          lamps=lampPools(world.xz,max(span.x,span.y));
          #endif
          dark+=vec3(.31,.19,.07)*lamps;
        }
        #ifdef USE_INSTANCING
          // The lenses and street lamp diffusers keep their own light.
          dark=mix(dark,shaded,smoothstep(1.19,1.34,light));
        #endif
        col=palette(shaded,evening,dark)+(mix(glow*lampTint,home,indoors)+afar)*(night*.80+dusk*.24)+shopGlow*mix(mix(.56,.62,dusk),.92,night);
        // One local diffuse lookup, after material detail and before selection.
        if(night+dusk>0. && cutaway<.5 && !parkWater && cameraPosition.y<125. && d<94.){
          vec4 spill=textureLod(streetMap,(world.xz-streetOrigin)/256.,0.);
          float h=world.y-spill.a*51.;
          float pool=(1.-smoothstep(1.4,7.6,h))*(1.-smoothstep(64.,94.,d));
          col+=spill.rgb*(.16+.75*shaded)*pool*(night+.22*dusk);
        }
        #endif
      }
      #ifdef PLATE
        #ifdef SOAKED
        if(turned.y>.9 && world.y> -1.08 && world.y< -.6 && info.z<7.2 && mirror<.01){
          float pool=puddle(world.xz,reach,info.z< -3.5,info.z< -3.5 && info.z> -4.5);
          mirror=1.;
          kind=4.;
          col*=mix(.62,.40,pool);
          sunny=mix(.13+.05*noise(world.xz*23.),.004,pool); // there is no sun: this is how rough it is
        }
        #endif
        plate(col,mirror,turned,kind,own,view);
        plateOwn.a=sunny;
      #else
      // The spans and hulls cast into the same local sun map as the quays.
      if(openWater && sunStrength>0. && d<245. && cutaway<.5){
        col*=1.-.37*shade(world)*sunStrength*(1.-smoothstep(165.,245.,d));
      }
      col=mix(col,vec3(1.,.39,.08),.19*selected*highlight);
      if(cutaway>.5)col=vec3(.035,.083,.14)+vec3(.21,.32,.41)*dot(col,vec3(.25,.6,.15));
      ${wetness}
      gl_FragColor=vec4(col,1.);
      #endif
    }`,
  })
  return { sky, material, uniforms, lights, sun }
}
