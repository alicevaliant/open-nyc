import * as T from 'three'
import { clamp } from './geo.js'
import { heading } from './rail.js'
import { magnify } from './zoom.js'
import { boxes } from './cutaway.js'
import { stationFinish } from './station-finish.js'
import { platformStock, stationSection } from './platform-section.js'

// Deliberately schematic skyline outside the section, not a second city map.
// Keep the background behind every platform object even at the ends of the walk.
export function sky(scene, uniforms) {
  const dome = new T.Mesh(
    new T.SphereGeometry(170, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { dusk: uniforms.dusk, night: uniforms.night },
      vertexShader: `varying vec3 ray;
      void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 ray;
      uniform float dusk, night;
      float hash(float v){return fract(sin(v*33.7)*413.7);}
      void main(){
        vec3 d=normalize(ray);
        float h=smoothstep(0.,.74,d.y);
        vec3 c=mix(vec3(.95,.94,.86),vec3(.33,.67,.87),h);
        c=mix(c,mix(vec3(1.,.65,.42),vec3(.31,.39,.64),h),dusk);
        c=mix(c,mix(vec3(.18,.26,.36),vec3(.018,.046,.09),h),night);
        float x=atan(d.z,d.x)/6.2831853+.5;
        for(int i=0;i<2;i++){
          float u=x*(i==0?74.:41.);
          float column=floor(u)+17.*float(i);
          float roof=hash(column)*.18-.067*float(i);
          float dx=abs(fract(u)-.5);
          float y=d.y-roof;
          float front=fract(u);
          float tank=abs(front-.69);
          bool tower=hash(column+6.)>.84;
          if(tower && y>0. && y<.065 && tank<.13){
            y*=1.4;
            if(y<.024 && abs(tank-.08)<.013)c=vec3(.14,.19,.24);
            if(y>=.024 && y<.075)c=vec3(.38,.30,.26)*(1.-.69*night)*(.8+1.6*tank);
            if(abs(y-.074)<.003 || (y>.074 && y<.091-.15*tank))c=vec3(.15,.21,.27);
          }
          if(dx<.47 && (y<0. || (dx<.17 && y<.017 && !tower))){
            vec3 paint=mix(vec3(.37,.51,.62),vec3(.6,.46,.38),hash(column+27.));
            if(i==0) paint=mix(paint,vec3(.8,.84,.86),.55);
            c=paint*(1.-.68*night-.24*dusk);
            c*=front<.23?.71:1.;
            vec2 cell=vec2(u*5.-.24,y*35.);
            if(y<-.014 && fract(cell.x)<.48 && fract(cell.y)<.57){
              c*=.66;
              if(hash(floor(cell.x)+floor(cell.y)*23.)>.69) c=mix(c,vec3(1.,.79,.44),max(dusk,night));
            }
            if(y>-.008)c*=.65;
            if(abs(y+.01)<.002)c*=1.22;
          }
        }
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  )
  dome.layers.set(2)
  scene.add(dome)
  return dome
}

// The x-ray camera only sees layer 0. The platform camera sees one local
// station, even where several schematic platforms occupy the same point.
export function platformView(scene, graph, uniforms) {
  const camera = new T.PerspectiveCamera(65, 1, 0.07, 200)
  camera.layers.set(2)
  const shell = new T.Group()
  scene.add(shell)
  const section = boxes(shell, 2400)
  const stock = platformStock(shell, graph)
  const finish = stationFinish(shell)
  const backdrop = sky(shell, uniforms)
  let station, u, v, yaw, pitch, offset
  function enter(stop) {
    station = stop
    stationSection(section, stop, finish)
    backdrop.rotation.y = -heading(stop)
    backdrop.visible = stop.structure !== 'Subway'
    offset = stop.islands === 2 ? 6.3 : 0
    reset()
  }
  function reset() {
    camera.zoom = 1
    u = offset ? -1.64 : 1.64
    v = 15.6
    yaw = offset ? 0.07 : -0.07
    pitch = 0.035
  }
  function move(forward, right, turn, tilt) {
    u = clamp(
      u + Math.sin(yaw) * forward + Math.cos(yaw) * right,
      offset ? -2.44 : 0.84,
      offset ? -0.84 : 2.44,
    )
    v = clamp(v - Math.cos(yaw) * forward + Math.sin(yaw) * right, -40, 40)
    yaw += turn
    pitch = clamp(pitch + tilt, -1.42, 1.42)
  }
  function draw(aspect, trains) {
    stock(station, trains)
    camera.aspect = aspect
    camera.fov = aspect < 1 ? 78 : 62
    camera.updateProjectionMatrix()
    camera.position.set(offset + u, 3.18, v)
    backdrop.position.copy(camera.position)
    camera.rotation.set(-pitch, -yaw, 0, 'YXZ')
    return camera
  }
  return {
    show: (visible) => {
      shell.visible = visible
    },
    enter,
    move,
    draw,
    reset,
    zoom: (scale) => magnify(camera, scale),
  }
}
