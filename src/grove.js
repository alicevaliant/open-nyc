import * as THREE from 'three'
import { air } from './paint.js'

// A crown is several offset clumps in 3D. Face them toward the active
// camera so top-down flights don't see edge-on cards. Pack the top and one
// side layer first; the park can draw that complete lower-density canopy by
// reducing the instance count, without a new buffer or draw call.
export function grove(trees, leaf, { night, dusk, cutaway }) {
  const group = new THREE.Group()
  leaf.premultiplyAlpha = true
  const leaves = new THREE.ShaderMaterial({
    uniforms: { leaf: { value: leaf }, night, dusk, cutaway: cutaway ?? { value: 0 } },
    vertexShader: `
  varying vec3 world,tint;
  varying vec2 tc;
  void main(){
    vec4 center=instanceMatrix[3];
    vec2 span=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    vec2 local=span*position.xy;
    world=center.xyz+vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*local.x
                    +vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*local.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    tint=instanceColor;
    tc=uv;
  }`,
    fragmentShader:
      air +
      `
  uniform sampler2D leaf;
  uniform float cutaway;
  varying vec3 tint;
  varying vec2 tc;
  void main(){
    vec4 sampleLeaf=texture2D(leaf,tc);
    if(sampleLeaf.a<.42)discard;
    float shade=.31+sampleLeaf.r/sampleLeaf.a*(.54+tc.y*.63);
    vec3 col=tint*shade;
    col=palette(col,col*vec3(1.1,.84,.64)+vec3(.05,.015,.06),col*vec3(.12,.19,.29)+vec3(.012,.018,.048));
    if(cutaway>.5)col=vec3(.03,.07,.12)+vec3(.12,.23,.3)*col.g;
    gl_FragColor=vec4(col,1.);
  }`,
  })
  const palette = [0x668a39, 0x487641, 0x7d983f, 0x5c813d, 0x78964b, 0x537343, 0x95a94f, 0x41774a]
  const crown = new THREE.InstancedMesh(new THREE.PlaneGeometry(), leaves, trees.length * 4)
  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.52, 1, 1, 5, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x4c4031 }),
    trees.length,
  )
  const matrix = new THREE.Matrix4(),
    color = new THREE.Color(),
    shaded = new THREE.Color()
  for (let i = 0; i < trees.length; i++) {
    const { x, y, z, height: h } = trees[i]
    const r = Math.min(9.5, h * (0.345 + 0.06 * Math.sin(x + z)))
    const w = Math.min(0.52, h * 0.018)
    trunks.setMatrixAt(i, matrix.makeScale(w, h * 0.55 + 1, w).setPosition(x, y + h * 0.275 - 0.5, z))
    color.setHex(palette[i % palette.length], THREE.LinearSRGBColorSpace)
    for (let j = 0; j < 4; j++) {
      const angle = x * 17 + j * 2.094
      const top = j === 3,
        offset = top ? 0.12 * r : r * (0.47 + 0.14 * Math.sin(x + j))
      const span = r * (top ? 1.74 : 1.61)
      const cy = top ? 0.74 : 0.52 + 0.064 * Math.sin(z + j * 4)
      // Keep the bottom of a small street tree above the walking camera.
      const depth = h * (top ? 0.63 : 0.59)
      const center = Math.max(h * cy, Math.min(2.65, h * 0.39) + depth / 2)
      matrix
        .makeScale(span, depth, 1)
        .setPosition(x + offset * Math.cos(angle), y + center, z + offset * Math.sin(angle))
      const layer = top ? 0 : 1 + ((j - (i % 3) + 3) % 3)
      const instance = layer * trees.length + i
      crown.setMatrixAt(instance, matrix)
      crown.setColorAt(
        instance,
        shaded.copy(color).multiplyScalar(top ? 1.04 : 0.78 + 0.14 * Math.sin(angle)),
      )
    }
  }
  group.add(trunks, crown)
  return group
}
