import * as THREE from 'three'
import { air } from './paint.js'
import { sunlight } from './sun.js'
import { branches, nearbyTrunks, stemLimit } from './branches.js'

function bark(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
  attribute vec3 anchor;
  varying vec3 world, facing;
  varying vec2 grain;
  varying float tone;
  void main(){
    vec3 base=instanceMatrix[3].xyz;
    float d=distance(cameraPosition,base);
    float h=instanceMatrix[1].y;
    // Fold the forks back into their crotches as they go subpixel, before
    // tapering the distant stem away inside the cell selection radius.
    vec3 stem=mix(position,anchor,smoothstep(65.,100.,d));
    stem.xz*=1.-smoothstep(140.,${stemLimit}.,d);
    vec3 local=mat3(instanceMatrix)*stem;
    if(stem.y<-.1)local.y=-1.;
    // Lift forks on small trees without stretching roots or the leader tip.
    float lift=clamp(stem.y/.18,0.,1.)*clamp((.69-stem.y)/.51,0.,1.);
    local.y+=max(0.,2.3-.18*h)*lift;
    world=base+local;
    facing=mat3(instanceMatrix)*normal;
    tone=fract(dot(base.xz,vec2(.317,.107)));
    grain=vec2(uv.x*24.,uv.y*h*2.4)+tone*37.;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(world-cameraPosition),1.);
  }`,
    fragmentShader:
      air +
      sunlight +
      `
  uniform float cutaway;
  uniform sampler2D streetMap;
  uniform vec2 streetOrigin;
  varying vec3 facing;
  varying vec2 grain;
  varying float tone;
  void main(){
    vec3 sun=normalize(vec3(-sunRay.x,1.,-sunRay.y));
    float direct=max(dot(normalize(facing),sun),0.);
    float d=distance(cameraPosition,world);
    float relief=1.-smoothstep(.24,1.2,fwidth(grain.x));
    vec3 col=mix(vec3(.24,.204,.18),vec3(.415,.34,.252),tone);
    if(d<42.){
      // Broken vertical fissures, with a thin sunlit lip on one side.
      vec2 p=grain;
      p.x+=1.4*noise(p*.48)+.27*noise(p*1.65);
      float ridge=fract(p.x);
      float split=1.-smoothstep(.045,.19,abs(ridge-.25));
      float lip=1.-smoothstep(.02,.14,abs(ridge-.43));
      float fleck=noise(p*vec2(2.4,5.))-.5;
      float mark=(.26*lip-.49*split)*(.38+noise(p))+.28*fleck;
      col*=1.+relief*(1.-smoothstep(16.,42.,d))*mark;
    }
    if(sunStrength>0. && d<155.)direct*=1.-sunStrength*shade(world)*(1.-smoothstep(90.,155.,d));
    col*=.73+.71*direct;
    col=palette(col,col*vec3(1.16,.86,.7)+vec3(.04,.02,.055),col*vec3(.18,.23,.36)+vec3(.012,.017,.04));
    if(night+dusk>0. && d<94.){
      vec4 spill=textureLod(streetMap,(world.xz-streetOrigin)/256.,0.);
      float pool=(1.-smoothstep(1.4,7.6,world.y-spill.a*51.))*(1.-smoothstep(64.,94.,d));
      col+=.38*spill.rgb*pool*(night+.22*dusk);
    }
    if(cutaway>.5)col=vec3(.03,.07,.12)+vec3(.12,.23,.3)*col.g;
    gl_FragColor=vec4(col,1.);
  }`,
  })
}

// A crown is several offset clumps in 3D. Face them toward the active
// camera so top-down flights don't see edge-on cards. Pack the top and one
// side layer first; the park can draw that complete lower-density canopy by
// reducing the instance count, without a new buffer or draw call.
export function grove(trees, leaf, uniforms) {
  const { night, dusk, cutaway = { value: 0 }, sunRay } = uniforms
  const group = new THREE.Group()
  leaf.premultiplyAlpha = true
  const leaves = new THREE.ShaderMaterial({
    uniforms: { leaf: { value: leaf }, night, dusk, cutaway, sunRay },
    vertexShader: `
  uniform vec2 sunRay;
  varying vec3 world,tint,sun,up;
  varying vec2 tc,disc;
  void main(){
    vec3 center=instanceMatrix[3].xyz;
    world=center;
    vec2 span=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    vec2 local=span*position.xy;
    vec3 eye=mat3(viewMatrix)*(center-cameraPosition);
    gl_Position=projectionMatrix*vec4(eye+vec3(local,0.),1.);
    sun=mat3(viewMatrix)*normalize(vec3(-sunRay.x,1.,-sunRay.y));
    up=viewMatrix[1].xyz;
    tint=instanceColor;
    tc=uv;
    if(fract(center.x+center.z)>.5)tc.x=1.-tc.x;
    disc=2.*position.xy;
  }`,
    fragmentShader:
      air +
      `
  uniform sampler2D leaf;
  uniform float cutaway;
  varying vec3 tint,sun,up;
  varying vec2 tc,disc;
  void main(){
    vec4 sampleLeaf=texture2D(leaf,tc);
    if(sampleLeaf.a<.42)discard;
    // Round each lobe in view space; light stays fixed in the world even
    // when looking straight up into the canopy or down on the treetops.
    vec3 n=vec3(disc,sqrt(max(0.,1.-dot(disc,disc))));
    float direct=max(0.,dot(n,sun));
    float vein=sampleLeaf.r/sampleLeaf.a;
    float rim=(1.-n.z)*max(0.,-sun.z);
    float light=.29+vein*(.77+.26*dot(n,up)+.53*direct);
    vec3 col=tint*light+vec3(.16,.117,.017)*(direct*direct+.86*rim)*vein;
    col=palette(col,col*vec3(1.1,.84,.64)+vec3(.05,.015,.06),col*vec3(.12,.19,.29)+vec3(.012,.018,.048));
    if(cutaway>.5)col=vec3(.03,.07,.12)+vec3(.12,.23,.3)*col.g;
    gl_FragColor=vec4(col,1.);
  }`,
  })
  const palette = [0x668a39, 0x487641, 0x7d983f, 0x5c813d, 0x78964b, 0x537343, 0x95a94f, 0x41774a]
  const crown = new THREE.InstancedMesh(new THREE.PlaneGeometry(), leaves, trees.length * 4)
  const trunks = new THREE.InstancedMesh(branches.clone(), bark(uniforms), trees.length)
  const matrix = new THREE.Matrix4(),
    scale = new THREE.Vector3(),
    color = new THREE.Color(),
    shaded = new THREE.Color()
  for (let i = 0; i < trees.length; i++) {
    const { x, y, z, height: h } = trees[i]
    const phase = x * 17 + z * 11
    const variant = Math.floor(Math.abs(phase * 57))
    const r = Math.min(9.5, h * (0.345 + 0.06 * Math.sin(x + z)))
    const w = r / 0.345
    matrix.makeRotationY(-phase).scale(scale.set(w, h, w * (1 + 0.11 * Math.cos(phase))))
    trunks.setMatrixAt(i, matrix.setPosition(x, y, z))
    color.setHex(palette[variant % palette.length], THREE.LinearSRGBColorSpace)
    for (let j = 0; j < 4; j++) {
      const angle = phase + j * 2.094
      const top = j === 3,
        offset = top ? 0.12 * r : r * (0.54 + 0.14 * Math.sin(x + j))
      const span = r * (top ? 1.82 : 1.55 + 0.15 * Math.cos(angle))
      const cy = top ? 0.74 : 0.6 + 0.066 * Math.sin(z + j * 4)
      // Keep the bottom of a small street tree above the walking camera.
      const depth = h * (top ? 0.6 : 0.52 + 0.06 * Math.cos(z + j))
      const center = Math.max(h * cy, Math.min(2.65, h * 0.5) + depth / 2)
      matrix
        .makeScale(span, depth, 1)
        .setPosition(x + offset * Math.cos(angle), y + center, z + offset * Math.sin(angle))
      const layer = top ? 0 : 1 + ((j - (variant % 3) + 3) % 3)
      const instance = layer * trees.length + i
      crown.setMatrixAt(instance, matrix)
      crown.setColorAt(
        instance,
        shaded.copy(color).multiplyScalar(top ? 1.04 : 0.82 + 0.14 * Math.sin(angle)),
      )
    }
  }
  nearbyTrunks(trunks)
  group.add(trunks, crown)
  return group
}
