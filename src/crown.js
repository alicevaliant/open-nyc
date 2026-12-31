import * as THREE from 'three'
import { air } from './paint.js'
import { sunlight } from './sun.js'
import { plate } from './plate.js'

// Each bough has a solid, irregular center and leaf sprays pointing out in
// space, not toward the eye. Rotations follow the same three forks as the
// wood in branches.js. Work in fractions of the tree's height.
function foliage() {
  const positions = [],
    normals = [],
    uv = [],
    index = []
  const unit = new THREE.IcosahedronGeometry(1).attributes.position
  const normal = new THREE.Vector3(),
    center = new THREE.Vector3(),
    across = new THREE.Vector3(),
    along = new THREE.Vector3()
  let seed = 371
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  function cluster(x, y, z, r) {
    center.set(x, y, z)
    const vertices = new Map()
    for (let i = 0; i < unit.count; i++) {
      normal.fromBufferAttribute(unit, i)
      const key = normal.toArray().join(',')
      if (!vertices.has(key)) {
        vertices.set(key, positions.length / 3)
        const radius = r * (0.77 + 0.24 * random())
        normals.push(...normal.toArray())
        uv.push(-1, -1)
        positions.push(...normal.multiplyScalar(radius).add(center).toArray())
      }
      index.push(vertices.get(key))
    }
    // A spiral of tufts around the branch tip, with torn translucent-looking
    // edges from the same alpha test as the far stand. No sorted blending.
    for (let i = 0; i < 14; i++) {
      const h = (i + 0.5) / 7 - 1,
        angle = i * 2.4 + random() * 0.45,
        k = Math.sqrt(1 - h * h)
      normal.set(k * Math.cos(angle), h, k * Math.sin(angle))
      across.set(-normal.z, 0, normal.x).normalize()
      along.crossVectors(normal, across)
      const span = r * (0.46 + 0.24 * random()),
        first = positions.length / 3
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const point = center
          .clone()
          .addScaledVector(normal, r * (0.86 + 0.15 * b + 0.12 * random()))
          .addScaledVector(across, a * span)
          .addScaledVector(along, b * span)
        positions.push(...point.toArray())
        normals.push(...normal.toArray())
        uv.push(0.5 + 0.5 * a, 0.5 + 0.5 * b)
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094,
      h = 0.46 + i * 0.073
    cluster(Math.cos(a) * 0.246, h, Math.sin(a) * 0.246, 0.149)
    cluster(Math.cos(a - 0.42) * 0.201, h + 0.108, Math.sin(a - 0.42) * 0.201, 0.159)
    cluster(Math.cos(a + 0.54) * 0.19, h + 0.138, Math.sin(a + 0.54) * 0.19, 0.172)
  }
  cluster(0.01, 0.49, 0, 0.176)
  cluster(-0.052, 0.733, 0.022, 0.211)
  cluster(0.087, 0.854, 0.047, 0.158)
  const geometry = new THREE.BufferGeometry()
  for (const [key, data, n] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
  ])
    geometry.setAttribute(key, new THREE.Float32BufferAttribute(data, n))
  geometry.setIndex(index)
  return geometry
}
const template = foliage()
// Detail budgets the *area* that gets solid trees. Match the radius used by
// nearbyTrunks, even while a shadow map views this stand from a distant light.
export const treeDistance = `
uniform float treeDetail;
uniform vec3 treeView;
float treeDistance(vec3 at){
  #ifdef DEPTH
    return distance(treeView,at)*inversesqrt(treeDetail);
  #else
    return distance(cameraPosition,at)*inversesqrt(treeDetail);
  #endif
}
`
export const crownLimit = 108
// Leave half a metre of slack for shader distance rounding.
export const crownRangeSquared = (detail) => (crownLimit * Math.sqrt(detail) + 0.5) ** 2
export function crowns(count, uniforms) {
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader:
      sunlight +
      treeDistance +
      `
 #ifdef PLATE
 varying vec3 facing;
 #endif
 varying vec3 world, tint, local;
 varying vec2 sheet;
 varying float light, sunlit;
 void main(){
  vec3 root=instanceMatrix[3].xyz;
  float h=instanceMatrix[1].y;
  float seed=fract(dot(root.xz,vec2(.317,.107)));
  vec3 p=position;
  p.y+=(seed-.5)*(.49*p.x-.31*p.z);
  p.xz+=vec2(.17,-.24)*(seed-.5)*max(0.,p.y-.04);
  // Compress the skirt above eye level for short street trees.
  p.y=max(p.y,mix(min(.63,2.48/h),1.04,clamp((p.y-.225)/.83,0.,1.)));
  float size=1.-smoothstep(74.,${crownLimit}.,treeDistance(root));
  p=mix(vec3(0.,.65,0.),p,size);
  local=mat3(instanceMatrix)*p;
  world=root+local;
  vec3 n=normalize(mat3(instanceMatrix)*normal);
  #ifdef PLATE
    facing=n;
    light=1.;
    sunlit=0.;
  #else
    vec3 sun=normalize(vec3(-sunRay.x,1.,-sunRay.y));
    float occluded=sunStrength>0.?sunStrength*shade(world):0.;
    sunlit=max(dot(n,sun),0.)*(1.-occluded);
    light=.46+.42*p.y+.14*n.y+.38*sunlit-.23*occluded;
  #endif
  tint=instanceColor;
  sheet=uv;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(world-cameraPosition),1.);
 }`,
    fragmentShader:
      air +
      plate +
      `
 #ifdef PLATE
 varying vec3 facing;
 #endif
 uniform sampler2D leaf;
 uniform float cutaway;
 varying vec3 tint, local;
 varying vec2 sheet;
 varying float light, sunlit;
 void main(){
   vec4 sampleLeaf=texture2D(leaf,sheet);
   vec2 patchPos=local.xz+vec2(.61,-.83)*local.y;
   float pixel=fwidth(patchPos.x)+fwidth(patchPos.y);
   if(sheet.x>=0. && sampleLeaf.a<.42)discard;
   #ifdef DEPTH
     gl_FragColor=vec4(1.);
     return;
   #endif
   float grain=noise(patchPos*4.3)-.5;
   float veins=noise((local.xy+vec2(-.76,.85)*local.z)*17.)-.5;
   float value=light+.28*grain+.38*veins*(1.-smoothstep(.03,.16,pixel));
   if(sheet.x>=0.)value*=.73+.49*sampleLeaf.r/sampleLeaf.a;
   else value*=.84;
   #ifdef PLATE
     plate(tint*value,0.,normalize(facing),1.,vec3(0.),world-cameraPosition);
     return;
   #endif
   vec3 col=tint*value+vec3(.105,.074,.008)*sunlit*sunlit+vec3(.008,.012,.026);
   col=palette(col,col*vec3(1.14,.84,.6)+vec3(.05,.015,.06),col*vec3(.12,.19,.29)+vec3(.012,.018,.048));
   if(cutaway>.5)col=vec3(.03,.07,.12)+vec3(.12,.23,.3)*col.g;
   gl_FragColor=vec4(col,1.);
 }`,
  })
  const mesh = new THREE.InstancedMesh(template.clone(), material, count)
  // Standalone draws without the scene's preparation hook can still trim
  // trailing collapsed crowns here. The buffers are already on the GPU.
  let packed
  mesh.onBeforeRender = (_renderer, _scene, camera, _geometry, pass) => {
    packed = mesh.count
    if (pass !== material) return // Keep the full pack for plate and depth passes.
    const eye = camera.matrixWorld.elements // Also the reflected cameraPosition.
    const roots = mesh.instanceMatrix.array
    const limit2 = crownRangeSquared(uniforms.treeDetail.value)
    while (mesh.count) {
      const i = mesh.count * 16 - 4
      const dx = roots[i] - eye[12],
        dy = roots[i + 1] - eye[13],
        dz = roots[i + 2] - eye[14]
      if (dx * dx + dy * dy + dz * dz <= limit2) break
      mesh.count--
    }
  }
  mesh.onAfterRender = () => {
    mesh.count = packed
  }
  return mesh
}
