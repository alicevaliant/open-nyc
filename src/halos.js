import * as THREE from 'three'

// Light caught in damp air around a street lamp or a signal. One instanced draw of
// small soft discs, placed only when the street layout changes.
const most = 192
const lamp = [1, 0.76, 0.46],
  red = [1, 0.16, 0.12],
  green = [0.12, 1, 0.66],
  cab = [1, 0.86, 0.55]

export function halos(scene, uniforms) {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 2, 3, 0])
  const at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4),
    tint = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3)
  g.setAttribute('at', at)
  g.setAttribute('tint', tint)
  g.instanceCount = 0
  const { night, wet } = uniforms
  const material = new THREE.ShaderMaterial({
    uniforms: { night, wet },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 at;
      attribute vec3 tint;
      uniform float wet;
      varying vec2 disc;
      varying vec3 glow;
      void main(){
        vec3 eye=mat3(viewMatrix)*(at.xyz-cameraPosition);
        float d=length(eye);
        // In front of its own lamp head, never in front of a nearer wall.
        eye*=1.-min(.5,.5/max(d,1.));
        disc=position.xy;
        glow=tint*(1.-smoothstep(110.,170.,d))*smoothstep(1.5,6.,d);
        gl_Position=projectionMatrix*vec4(eye+vec3(position.xy*at.w*mix(.62,1.,wet),0.),1.);
      }`,
    fragmentShader: `
      uniform float night,wet;
      varying vec2 disc;
      varying vec3 glow;
      void main(){
        float r=length(disc);
        if(r>1.)discard;
        float soft=(1.-r)*(1.-r);
        gl_FragColor=vec4(glow*(soft*soft*.55+soft*.10)*night*mix(.45,1.,wet),1.);
      }`,
  })
  const object = new THREE.Mesh(g, material)
  object.frustumCulled = false
  object.renderOrder = 3
  object.visible = false
  scene.add(object)
  let shown
  return (street, on) => {
    object.visible = on && !!street.lamps?.length
    if (!object.visible || shown === street.lamps) return
    shown = street.lamps
    let n = 0
    function add(x, y, z, size, color) {
      if (n === most) return
      at.array.set([x, y, z, size], n * 4)
      tint.array.set(color, n * 3)
      n++
    }
    for (const { x, z } of street.lamps) add(x, 6.66, z, 3.3, lamp)
    for (const { type, x, y, z, rotation } of street.signals ?? []) {
      // The head hangs four metres out along the mast's local -Z (curbside.js).
      add(x - 4 * Math.sin(rotation), y + (type === 'red' ? 6.19 : 5.39), z - 4 * Math.cos(rotation), 1.25, type === 'red' ? red : green)
    }
    for (const { x, y, z } of street.cabs ?? []) add(x, y, z, 1.05, cab)
    g.instanceCount = n
    at.needsUpdate = tint.needsUpdate = true
  }
}
