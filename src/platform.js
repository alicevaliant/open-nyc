import * as T from 'three'
import { heading } from './rail.js'
import { clamp } from './geo.js'

// The section is open from above. Only the platform camera sees the enclosing
// roof and tiled tunnel walls. Its movement stays on the clear side of the posts.
export function platformView(scene) {
  const camera = new T.PerspectiveCamera(65, 1, 0.07, 180)
  camera.layers.set(1)
  camera.layers.enable(2)
  const shell = new T.Group()
  scene.add(shell)
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 160
  const texture = new T.CanvasTexture(sheet)
  const ctx = sheet.getContext('2d')
  const sign = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide })
  const board = new T.PlaneGeometry(4.8, 0.75)
  const brick = new T.ShaderMaterial({
    vertexShader: `varying vec2 xy;
    void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 xy;
    void main(){
      vec2 st=xy*vec2(146./.32,5./.16);
      st.x+=.5*mod(floor(st.y),2.);
      vec2 seams=smoothstep(vec2(.43),vec2(.49),abs(fract(st)-.5));
      vec3 c=abs(xy.y-.092)<.07?vec3(.12,.32,.33):vec3(.71,.70,.63);
      float lamp=.72+.21*cos((xy.x*146.+4.)*.7854);
      gl_FragColor=vec4(c*(1.-.32*max(seams.x,seams.y))*lamp*smoothstep(-.55,-.1,xy.y),1.);
    }`,
    side: T.DoubleSide,
  })
  function add(mesh, x, y, z, turn = 0) {
    mesh.layers.set(2)
    mesh.position.set(x, y, z)
    mesh.rotation.y = turn
    shell.add(mesh)
    return mesh
  }
  const wall = new T.PlaneGeometry()
  const ceiling = new T.MeshBasicMaterial({ color: 0x111c25 })
  const unit = new T.BoxGeometry()
  const girder = new T.MeshBasicMaterial({ color: 0x385061 })
  const tubes = new T.InstancedMesh(unit, new T.MeshBasicMaterial({ color: 0xfff4d8 }), 72)
  add(tubes, 0, 0, 0)
  const ribs = new T.InstancedMesh(unit, girder, 60)
  add(ribs, 0, 0, 0)
  const roof = add(new T.Mesh(unit, ceiling), 0, 5.55, 0)
  const sides = []
  for (const side of [-1, 1]) {
    const face = (-side * Math.PI) / 2
    const tiles = add(new T.Mesh(wall, brick), 0, 2.5, 0, face)
    tiles.scale.set(146, 5, 1)
    sides.push({
      side,
      tiles,
      signs: [-56, -32, -8, 8, 32, 56].map((z) => add(new T.Mesh(board, sign), 0, 3, z, face)),
    })
  }
  const hanging = [-8, 8, 32].map((z) => add(new T.Mesh(board, sign), 0, 4.15, z))
  let u, v, yaw, pitch, offset
  function enter(stop) {
    shell.position.set(stop.x, stop.y, stop.z)
    shell.rotation.y = heading(stop)
    const width = stop.islands === 2 ? 12.7 : 6.4
    roof.scale.set(width * 2, 0.7, 150)
    for (const { side, tiles, signs } of sides) {
      tiles.position.x = side * width
      for (const s of signs) s.position.x = side * (width - 0.04)
    }
    ctx.fillStyle = '#071015'
    ctx.fillRect(0, 0, 1024, 160)
    ctx.fillStyle = '#ffbb57'
    ctx.fillRect(0, 0, 1024, 8)
    ctx.fillStyle = 'white'
    ctx.font = 'bold 83px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(stop.name, 512, 113, 956)
    texture.needsUpdate = true
    const matrix = new T.Matrix4()
    let count = 0
    function beam(x, y, z, w, h, d) {
      ribs.setMatrixAt(count++, matrix.makeScale(w, h, d).setPosition(x, y, z))
    }
    for (let i = -68; i <= 68; i += 8) beam(0, 4.99, i, width * 2, 0.38, 0.32)
    for (const side of [-1, 1]) {
      for (const d of [0.5, 1, 1.5]) beam(side * (width - d), 4.69, 0, 0.15, 0.15, 144)
      for (let i = -68; i <= 68; i += 8) beam(side * (width - 0.13), 2.41, i, 0.28, 4.82, 0.31)
    }
    let lights = 0
    for (const island of stop.islands === 2 ? [-6.3, 6.3] : [0]) {
      for (const side of [-1, 1])
        for (let z = -68; z <= 68; z += 8) {
          tubes.setMatrixAt(
            lights++,
            matrix.makeScale(0.28, 0.11, 5.6).setPosition(island + side * 1.68, 4.54, z),
          )
        }
    }
    tubes.count = lights
    tubes.instanceMatrix.needsUpdate = true
    tubes.boundingSphere = null
    ribs.count = count
    ribs.instanceMatrix.needsUpdate = true
    ribs.boundingSphere = null
    offset = stop.islands === 2 ? 6.3 : 0
    for (const label of hanging) {
      label.position.x = offset + (offset ? -1.42 : 1.42)
      label.scale.setScalar(0.56)
    }
    u = offset ? -1.64 : 1.64
    v = 14
    yaw = offset ? -0.19 : 0.19
    pitch = 0.035
    shell.visible = stop.structure === 'Subway'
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
  function draw(aspect) {
    camera.aspect = aspect
    camera.fov = aspect < 1 ? 78 : 62
    camera.updateProjectionMatrix()
    const a = shell.rotation.y
    camera.position
      .set(offset + u, 3.18, v)
      .applyAxisAngle(new T.Vector3(0, 1, 0), a)
      .add(shell.position)
    camera.rotation.set(-pitch, a - yaw, 0, 'YXZ')
    return camera
  }
  return { enter, move, draw }
}
