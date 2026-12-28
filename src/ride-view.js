import * as T from 'three'
import { clamp } from './geo.js'
import { magnify } from './zoom.js'
import { boxes } from './cutaway.js'
import { sky } from './platform.js'
import { stationSection } from './platform-section.js'
import { stationFinish } from './station-finish.js'
import { rideCar } from './ride-car.js'

// The illustrated station sections are straight. Extend this same axis through
// the carriage, preserving the mapped run length between platform centers.
function stopView(root) {
  const group = new T.Group()
  root.add(group)
  const batch = boxes(group, 2400),
    finish = stationFinish(group)
  return (stop, distance) => {
    group.position.set(stop.islands === 2 ? -1.85 : 4.45, 0, -distance)
    stationSection(batch, stop, finish, true)
  }
}

// Two long surfaces per side instead of materializing kilometres of detail.
// Close concrete walls stop at the station mouth. Buildings sit further back,
// so the windows drift behind the posts of the elevated structure.
function scenery(root, uniforms) {
  const material = new T.ShaderMaterial({
    uniforms: { night: uniforms.night, dusk: uniforms.dusk },
    vertexShader: `varying vec3 pos;
      void main(){pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader: `varying vec3 pos;
      uniform float night, dusk;
      float hash(float v){return fract(sin(v*21.13)*873.21);}
      void main(){
        float s=-pos.z+(pos.x<0.?53.:0.);
        float y=pos.y;
        vec3 c;
        if(abs(pos.x)<5.){
          float bay=floor(s/6.);
          float rib=mod(s,6.);
          float x=mod(s,39.)-19.;
          float halo=1./(1.+.14*x*x+1.7*abs(y-3.24));
          float brick=hash(floor(y*4.)*47.+floor(s*1.8));
          c=vec3(.043,.061,.078)*(.64+.55*hash(bay)+.21*brick);
          c+=vec3(.19,.25,.28)*halo;
          if(rib<.38)c*=.4;
          if(rib<.04)c+=.046;
          if(y<2.3 && y>1.5 && fract(y*4.6+.14*sin(s))<.53)c*=.21;
          if(abs(x)<.16 && abs(y-3.24)<.38)c=vec3(.44,.49,.49);
          if(abs(x)<.075 && abs(y-3.24)<.32)c=vec3(.79,.83,.74);
          if(abs(y-3.55+.09*sin(s*.6))<.035)c*=.38;
          if(y>2.26 && y<2.42 && mod(s,3.)<.21)c=vec3(.10,.12,.13);
          // Ghosts of the light strip and stanchions on dark glass, fixed
          // to the passenger rather than travelling with the tunnel wall.
          vec3 look=normalize(pos-cameraPosition);
          vec2 glass=look.zy/max(.05,abs(look.x));
          float strip=abs(glass.y-.235);
          float pole=abs(abs(glass.x)-.245);
          c+=vec3(.06,.068,.068)*((1.-smoothstep(.009,.018,strip))+
            .5*(1.-smoothstep(.004,.009,pole)));
          if(mod(s,79.)<.82 && abs(y-2.65)<.63){
            c=vec3(.12,.15,.15);
            if(mod(s,79.)<.28 && abs(y-2.88)<.09)c=vec3(.95,.47,.12);
          }
        }else{
          float b=floor(s/14.);
          float u=mod(s,14.);
          float top=3.+floor(hash(b)*5.)*2.9;
          if(y>top || u<1.4 || hash(b+90.)<.19)discard;
          c=mix(vec3(.42,.23,.18),vec3(.66,.59,.48),hash(b+63.));
          c*=1.-.68*night-.28*dusk;
          if(u<3.)c*=.72;
          float level=(top-y)/2.9;
          vec2 pane=fract(vec2((u-1.8)/2.4,level));
          if(pane.x>.18&&pane.x<.81&&pane.y>.24&&pane.y<.83){
            c=vec3(.15,.22,.26)*(1.-.7*night);
            if(hash(floor(s/2.4)+61.*floor(level))>.58)c=mix(c,vec3(.96,.77,.44),max(dusk,night));
            if(abs(pane.y-.55)<.02||abs(pane.x-.5)<.03)c*=.48;
          }
          if(top-y<.42 || fract(level)<.042)c*=.52;
          if(hash(b)>.5 && u>5. && u<10. && level>.84){
            float rail=fract(level);
            if(rail>.94||rail<.028||abs(rail-.65)<.018||
              (rail>.65 && fract(u*4.)<.19)||abs(fract((u-5.)/5.)-rail)<.049)c*=.36;
          }
        }
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const walls = []
  for (const side of [-1, 1]) {
    for (const width of [3.3, 20]) {
      const face = new T.Mesh(new T.PlaneGeometry(1, 1), material)
      face.layers.set(2)
      face.rotation.y = (-side * Math.PI) / 2
      face.position.x = side * width
      root.add(face)
      walls.push(face)
    }
  }
  const structure = boxes(root, 32)
  return ({ length, from, to }) => {
    const start = from.structure === 'Subway',
      end = to.structure === 'Subway'
    const a = start ? 74 : length / 2,
      b = end ? length - 74 : length / 2
    for (const face of walls) {
      const tunnel = Math.abs(face.position.x) < 5
      face.visible = !tunnel || b > a
      face.position.z = tunnel ? -(a + b) / 2 : -length / 2
      face.scale.set(tunnel ? b - a : length + 360, 40, 1)
    }
    structure.reset()
    const box = structure.frame({ x: 0, y: 0, z: 0, dx: 0, dz: 1 })
    if (b > a) box(0, -(a + b) / 2, 5.2, 6.7, b - a, 0.25, 0x080c12)
    box(0, -length / 2, -0.1, 8, length - 148, 0.2, 0x151b22)
    for (const side of [-1, 1]) {
      box(side * 3.76, -length / 2, 0.68, 0.15, length - 148, 1.38, 0x284353)
      box(side * 3.76, -length / 2, 1.4, 0.23, length - 148, 0.08, 0x778998)
    }
    structure.commit()
  }
}

export function rideView(scene, uniforms) {
  const root = new T.Group(),
    car = new T.Group()
  scene.add(root)
  root.add(car)
  const camera = new T.PerspectiveCamera(64, 1, 0.035, 200)
  camera.layers.set(2)
  const start = stopView(root),
    end = stopView(root),
    line = scenery(root, uniforms)
  const cabin = rideCar(car),
    backdrop = sky(root, uniforms)
  let yaw, pitch
  function reset() {
    camera.zoom = 1
    yaw = Math.PI / 2
    pitch = -0.065
  }
  function enter(trip) {
    root.visible = true
    start(trip.from, 0)
    end(trip.to, trip.length)
    line(trip)
    cabin(trip.route, trip.from, trip.to)
    reset()
  }
  function move(_forward, _right, turn, tilt) {
    yaw += turn / camera.zoom
    pitch = clamp(pitch + tilt / camera.zoom, -1.42, 1.42)
  }
  function draw(aspect, { distance, lift, roll }) {
    car.position.set(0, lift, -distance)
    car.rotation.z = roll
    camera.position.set(-0.94, 2.69 + lift * 0.7, -distance)
    camera.rotation.set(-pitch, -yaw, roll * 0.63, 'YXZ')
    camera.aspect = aspect
    camera.fov = aspect < 1 ? 82 : 63
    camera.updateProjectionMatrix()
    backdrop.position.copy(camera.position)
    return camera
  }
  return {
    enter,
    move,
    reset,
    draw,
    hide: () => {
      root.visible = false
    },
    zoom: (scale) => magnify(camera, scale),
  }
}
