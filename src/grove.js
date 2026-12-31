import * as THREE from 'three'
import { crowns, treeDistance } from './crown.js'
import { plate } from './plate.js'
import { air } from './paint.js'
import { sunlight } from './sun.js'
import { branches, nearbyTrunks, stemLimit } from './branches.js'

function bark(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader:
      treeDistance +
      `
  attribute vec3 anchor;
  varying vec3 world, facing;
  varying vec2 grain;
  varying float tone;
  void main(){
    vec3 base=instanceMatrix[3].xyz;
    float d=treeDistance(base);
    float h=instanceMatrix[1].y;
    // Fold the forks back into their crotches as they go subpixel, before
    // tapering the distant stem away inside the cell selection radius.
    vec3 stem=mix(position,anchor,smoothstep(65.,100.,d));
    stem.xz*=1.-smoothstep(140.,${stemLimit}.,d);
    // Bend the whole framework, including the folding anchors. No two
    // trunks in a row should lift exactly the same arm toward the light.
    tone=fract(dot(base.xz,vec2(.317,.107)));
    float bend=tone-.5;
    stem.y+=bend*(.49*stem.x-.31*stem.z);
    stem.xz+=vec2(.17,-.24)*bend*max(0.,stem.y-.04);
    vec3 local=mat3(instanceMatrix)*stem;
    if(stem.y<-.1)local.y=-1.;
    // Lift forks on small trees without stretching roots or the leader tip.
    float lift=clamp(stem.y/.18,0.,1.)*clamp((.69-stem.y)/.51,0.,1.);
    local.y+=max(0.,2.3-.18*h)*lift;
    world=base+local;
    facing=mat3(instanceMatrix)*normal;
    grain=vec2(uv.x*24.,uv.y*h*2.4)+tone*37.;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(world-cameraPosition),1.);
  }`,
    fragmentShader:
      air +
      plate +
      sunlight +
      `
  uniform float cutaway;
  uniform sampler2D streetMap;
  uniform vec2 streetOrigin;
  varying vec3 facing;
  varying vec2 grain;
  varying float tone;
  void main(){
    #ifdef DEPTH
      gl_FragColor=vec4(1.);
      return;
    #endif
    float d=distance(cameraPosition,world);
    float relief=1.-smoothstep(.24,1.2,fwidth(grain.x));
    vec3 col=mix(vec3(.274,.234,.20),vec3(.46,.398,.315),tone);
    if(d<42.){
      // Broken vertical fissures, with a thin sunlit lip on one side.
      vec2 p=grain;
      p.x+=1.4*noise(p*.48)+.27*noise(p*1.65);
      float ridge=fract(p.x);
      float split=1.-smoothstep(.045,.19,abs(ridge-.25));
      float lip=1.-smoothstep(.02,.14,abs(ridge-.43));
      float fleck=noise(p*vec2(2.4,5.))-.5;
      float mark=(.26*lip-.49*split)*(.38+noise(p))+.28*fleck;
      float mottling=smoothstep(.48,.63,noise(grain*vec2(.24,.36)));
      col*=1.+relief*(1.-smoothstep(16.,42.,d))*(mark+.23*tone*mottling);
    }
    #ifdef PLATE
      plate(col,0.,normalize(facing),0.,vec3(0.),world-cameraPosition);
      return;
    #endif
    vec3 sun=normalize(vec3(-sunRay.x,1.,-sunRay.y));
    float direct=max(dot(normalize(facing),sun),0.);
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

// Draw the needed prefix of the original layer order, without
// repacking or uploading anything on a turn. Test the full rotated card,
// not its tree or its top clump. Only use the side planes: this also works
// with the oblique near plane in the wet mirror and with cropped views.
const cardView = new THREE.Frustum(), clip = new THREE.Matrix4(), center = new THREE.Vector3()
function trimCards(mesh, camera) {
  clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const { planes } = cardView.setFromProjectionMatrix(clip)
  const m = mesh.instanceMatrix.array
  while (mesh.count) {
    const k = 16 * (mesh.count - 1)
    center.fromArray(m, k + 12)
    // The far shader scales the plane by at most one. Leave five cm for
    // float precision in the camera-relative vertex calculation.
    const radius = 0.5 * Math.sqrt(m[k] ** 2 + m[k + 5] ** 2) + 0.05
    if (planes[0].distanceToPoint(center) < -radius || planes[1].distanceToPoint(center) < -radius ||
        planes[2].distanceToPoint(center) < -radius || planes[3].distanceToPoint(center) < -radius)
      mesh.count--
    else break
  }
}

// A crown is several offset clumps in 3D. Face them toward the active
// camera so top-down flights don't see edge-on cards. Pack the top and one
// side layer first; the park can draw that complete lower-density canopy by
// reducing the instance count, without a new buffer or draw call.
export function grove(trees, leaf, uniforms) {
  const { night, dusk, wet = { value: 0 }, cutaway = { value: 0 }, sunRay, sunMap, sunOrigin, sunStrength } = uniforms
  const { treeDetail = { value: 1 }, treeView, streetMap, streetOrigin } = uniforms
  const group = new THREE.Group()
  leaf.premultiplyAlpha = true
  const leaves = new THREE.ShaderMaterial({
    uniforms: {
      leaf: { value: leaf }, night, dusk, wet, cutaway, sunRay, sunMap, sunOrigin, sunStrength,
      treeDetail, treeView, streetMap, streetOrigin,
    },
    vertexShader:
      sunlight +
      treeDistance +
      `
  #ifdef PLATE
  varying vec3 view;
  #endif
  varying vec3 tint,sun,up;
  varying vec2 disc,sprig,blade,seedOffset;
  varying float detail,shadeAmount;
  void main(){
    vec3 center=instanceMatrix[3].xyz;
    vec2 span=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    // The solid tree fades into the shared far crown, clump by clump.
    float range=treeDistance(center);
    vec2 local=span*position.xy*smoothstep(55.,88.,range);
    vec3 eye=mat3(viewMatrix)*(center-cameraPosition);
    gl_Position=projectionMatrix*vec4(eye+vec3(local,0.),1.);
    #ifdef PLATE
      view=(center-cameraPosition)+vec3(local,0.)*mat3(viewMatrix);
    #endif
    sun=mat3(viewMatrix)*normalize(vec3(-sunRay.x,1.,-sunRay.y));
    up=viewMatrix[1].xyz;
    tint=instanceColor;
    // Keep light in world space, rotating only the leaf pattern. A single
    // shared cutout can face different ways even on adjacent limbs.
    float angle=6.283*fract(dot(center.xz,vec2(.357,.281)));
    vec2 axis=vec2(cos(angle),sin(angle));
    mat2 turn=mat2(axis,vec2(-axis.y,axis.x));
    disc=2.*position.xy;
    sprig=turn*disc;
    blade=turn*local*5.;
    detail=1.-smoothstep(135.,315.,range);
    // Sample the shared street shadow at the four corners, not per leaf.
    seedOffset=fract(center.xz*.371)*29.;
    float d=length(eye);
    shadeAmount=0.;
    if(sunStrength>0. && d<155.)
      shadeAmount=sunStrength*shade(center+vec3(local,0.)*mat3(viewMatrix))*(1.-smoothstep(95.,155.,d));
  }`,
    fragmentShader:
      air +
      plate +
      `
  #ifdef PLATE
  varying vec3 view;
  #endif
  uniform sampler2D leaf;
  uniform float cutaway;
  varying vec3 tint,sun,up;
  varying vec2 disc,sprig,blade,seedOffset;
  varying float detail,shadeAmount;
  // A second scale of individual leaves at arm's length. Jitter the axis,
  // center and brightness, with one lighter side along the midrib.
  float leaflets(vec2 p){
    float seed=hash(floor(p));
    vec2 q=fract(p)-.5-.32*(vec2(seed,fract(seed*15.17))-.5);
    q.y+=q.x*(fract(seed*5.73)-.5)*1.24;
    float mask=1.-smoothstep(.064,.135,abs(q.y)+1.17*q.x*q.x);
    return mask*(.33*fract(seed*39.1)-.15+.12*smoothstep(-.01,.01,q.y));
  }
  void main(){
    // One field both scallops the outline and tips the little sunlit
    // hummocks inside it. Fade it before it becomes subpixel in flight.
    float tuft=0.;
    if(detail>0.)tuft=(noise(3.6*sprig+seedOffset)-.5)*detail;
    float r2=dot(disc,disc);
    vec2 tc=.5+sprig*(.515-.14*tuft*(1.-smoothstep(.7,1.,r2)));
    vec4 sampleLeaf=texture2D(leaf,tc);
    vec2 slope=vec2(dFdx(tuft),dFdy(tuft))/max(fwidth(disc),vec2(.00001));
    float pixel=fwidth(blade.x);
    if(sampleLeaf.a<.42 || r2>1.)discard;
    #ifdef DEPTH
      gl_FragColor=vec4(1.);
      return;
    #endif
    vec3 n=normalize(vec3(disc-.115*slope,sqrt(max(.08,1.-r2))));
    float vein=sampleLeaf.r/sampleLeaf.a;
    if(pixel<.31)vein+=leaflets(blade)*(1.-smoothstep(.09,.31,pixel));
    #ifdef PLATE
      plate(tint*(.38+.72*vein+.25*tuft),0.,n*mat3(viewMatrix),1.,vec3(0.),view);
      return;
    #endif
    float direct=max(0.,dot(n,sun))*(1.-shadeAmount);
    float rim=r2*max(0.,-sun.z)*(1.-shadeAmount);
    float light=.38+(.72+.22*dot(n,up)+.51*direct)*vein+.25*tuft-.12*shadeAmount;
    vec3 col=tint*light+vec3(.154,.118,.026)*(direct*direct+1.32*rim)*vein;
    col+=vec3(.015,.026,.044)*(1.-direct);
    col=palette(col,col*vec3(1.1,.84,.64)+vec3(.05,.015,.06),col*vec3(.12,.19,.29)+vec3(.012,.018,.048));
    if(cutaway>.5)col=vec3(.03,.07,.12)+vec3(.12,.23,.3)*col.g;
    gl_FragColor=vec4(col,1.);
  }`,
  })
  const palette = [0x62853f, 0x527844, 0x779045, 0x5d803e, 0x758e4c, 0x4d703d, 0x84984c, 0x447447]
  const crown = new THREE.InstancedMesh(new THREE.PlaneGeometry(), leaves, trees.length * 4)
  const trunks = new THREE.InstancedMesh(branches.clone(), bark(leaves.uniforms), trees.length)
  const foliage = crowns(trees.length, leaves.uniforms)
  const matrix = new THREE.Matrix4(),
    scale = new THREE.Vector3(),
    color = new THREE.Color(),
    shaded = new THREE.Color()
  for (let i = 0; i < trees.length; i++) {
    const { x, y, z, height: h, spread = 1 } = trees[i]
    const phase = x * 17 + z * 11
    const variant = Math.floor((1 + Math.sin(phase * 0.79)) * 65535)
    // Spreading trees lift their lower boughs; narrow leaders carry longer,
    // hanging sprays. Scale the supporting wood to the same habit.
    const habit = Math.sin(x + z)
    const r = Math.min(9.5, h * (0.345 + 0.078 * habit) * spread)
    const clearance = Math.min(2.5, h * 0.61)
    const w = r / 0.345
    matrix.makeRotationY(-phase).scale(scale.set(w, h, w * (1 + 0.11 * Math.cos(phase))))
    trunks.setMatrixAt(i, matrix.setPosition(x, y, z))
    color.setHex(palette[variant % palette.length], THREE.LinearSRGBColorSpace)
    foliage.setMatrixAt(i, matrix)
    foliage.setColorAt(i, color)
    for (let j = 0; j < 4; j++) {
      const top = j === 3
      const sway = Math.sin(phase + j * 4)
      const angle = phase + (top ? 1 : j * 2.094) + 0.27 * sway
      const offset = r * (top ? 0.2 : 0.64 + 0.14 * Math.sin(x + j))
      const span = r * (top ? 1.86 : 1.49 + 0.23 * Math.cos(angle))
      const reach = top ? 0.61 - 0.06 * habit : 0.535 - 0.045 * habit + 0.069 * Math.cos(z + j * 2.31)
      // Keep foliage out of the walking camera without making saplings taller.
      const depth = Math.min(h * reach, 1.035 * h - clearance)
      const cy = 0.465 + 0.082 * j + 0.044 * habit + 0.048 * sway
      const center = top ? 1.035 * h - depth / 2 : Math.max(h * cy, clearance + depth / 2)
      matrix
        .makeScale(span, depth, 1)
        .setPosition(x + offset * Math.cos(angle), y + center, z + offset * Math.sin(angle))
      const layer = top ? 0 : 1 + ((j - (variant % 3) + 3) % 3)
      const instance = layer * trees.length + i
      crown.setMatrixAt(instance, matrix)
      crown.setColorAt(
        instance,
        shaded.copy(color).multiplyScalar(top ? 1.02 : 0.77 + 0.055 * j + 0.08 * Math.sin(angle)),
      )
    }
  }
  if (trees.length) {
    // Park sectors and street tiles choose one, two or four complete layers.
    // Thin only this draw, not their distance budget or the full stand bounds.
    const layerSize = trees.length
    let requested
    crown.onBeforeRender = (_renderer, _scene, camera, _geometry, pass) => {
      requested = crown.count
      if (treeDetail.value < 1 && requested > layerSize) crown.count = requested / 2
      if (pass === leaves) trimCards(crown, camera)
    }
    crown.onAfterRender = () => {
      crown.count = requested
    }
    nearbyTrunks(trunks, foliage, treeDetail)
    // Like the bark, a moving subset must keep the full stand bounds.
    foliage.computeBoundingSphere()
    trunks.add(foliage)
  }
  group.add(trunks, crown)
  return group
}
