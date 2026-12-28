import * as T from 'three'
import { routeColor, routeInk, routesFor } from './metro-routes.js'

// Illustrated enamel and tile designs, not a survey of historic station finishes.
// Stamp one canvas per finish on entry, not per sign or on train updates.
function board(group, w, h, limit) {
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 200
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const signs = new T.InstancedMesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: texture }),
    limit,
  )
  signs.layers.set(2)
  group.add(signs)
  const matrix = new T.Matrix4()
  return {
    paint() {
      signs.count = 0
      signs.boundingSphere = null
      signs.instanceMatrix.needsUpdate = true
      texture.needsUpdate = true
      return sheet.getContext('2d')
    },
    put(x, y, z, rotation) {
      signs.setMatrixAt(signs.count++, matrix.makeRotationY(rotation).setPosition(x, y, z))
    },
  }
}

function enamel(ctx, name, routes) {
  ctx.fillStyle = '#0a1014'
  ctx.fillRect(0, 0, 1024, 200)
  ctx.fillStyle = '#f6f6ec'
  ctx.fillRect(0, 10, 1024, 6)
  ctx.textAlign = 'left'
  ctx.font = 'bold 81px Inter, sans-serif'
  const start = 1000 - routes.length * 94
  ctx.fillText(name, 25, 133, start - 40)
  ctx.textAlign = 'center'
  ctx.font = 'bold 62px Inter, sans-serif'
  routes.forEach((route, i) => {
    const x = start + 46 + i * 94
    ctx.fillStyle = routeColor(route)
    ctx.beginPath()
    ctx.arc(x, 106, 44, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = routeInk(route)
    ctx.fillText(route, x, 128)
  })
}

function tablet(ctx, name, glaze) {
  for (const [d, paint] of [
    [0, '#182d37'],
    [6, '#e9bd72'],
    [11, glaze],
    [22, '#ffe4ae'],
    [26, '#16313d'],
  ]) {
    ctx.fillStyle = paint
    ctx.fillRect(d, d, 1024 - d * 2, 200 - d * 2)
  }
  ctx.fillStyle = '#fff1cd'
  ctx.textAlign = 'center'
  ctx.font = 'bold 88px Georgia, serif'
  ctx.fillText(name.toUpperCase(), 512, 131, 850)
  for (const x of [57, 967]) {
    ctx.save()
    ctx.translate(x, 100)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = '#e9bd72'
    ctx.fillRect(-16, -16, 32, 32)
    ctx.restore()
  }
  ctx.fillStyle = '#050e1838'
  for (let x = 0; x < 1024; x += 8) ctx.fillRect(x, 0, 1, 200)
  for (let y = 0; y < 200; y += 8) ctx.fillRect(0, y, 1024, 1)
}

export function stationFinish(group) {
  const black = board(group, 3.22, 0.63, 22)
  const names = board(group, 5.32, 1.04, 12)
  const tile = new T.ShaderMaterial({
    uniforms: { glaze: { value: new T.Color() } },
    vertexShader: `varying vec2 xy;
      void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 xy;
      uniform vec3 glaze;
      void main(){
        float y=xy.y+2.6;
        vec2 st=xy*vec2(3.125,6.25);
        vec2 px=fwidth(st);
        st.x+=.5*mod(floor(st.y),2.);
        vec2 seams=smoothstep(vec2(.455),vec2(.5),abs(fract(st)-.5))*(1.-smoothstep(.12,.85,px));
        float grain=fract(sin(dot(floor(st),vec2(7.32,58.63)))*779.2);
        vec3 c=mix(vec3(.84,.84,.78),vec3(1.,.97,.87),grain);
        float band=abs(y-3.08);
        if(band<.32 || abs(y-4.28)<.12 || y<1.47) c=glaze;
        if(abs(band-.40)<.036 || abs(y-4.08)<.035) c=vec3(.89,.62,.28);
        if(abs(band-.51)<.04 || y<1.2) c=vec3(.15,.22,.26);
        float pool=.84+.15*cos(xy.x*.7854);
        float bounce=.15+.85*smoothstep(.6,2.65,y)-.32*smoothstep(3.7,5.2,y);
        gl_FragColor=vec4(c*(1.-.27*max(seams.x,seams.y))*pool*bounce,1.);
      }`,
  })
  const walls = [-1, 1].map((side) => {
    const wall = new T.Mesh(new T.PlaneGeometry(148, 5.2), tile)
    wall.layers.set(2)
    wall.rotation.y = (-side * Math.PI) / 2
    group.add(wall)
    return { wall, side }
  })
  return (stop, width, islands, box, through) => {
    const routes = routesFor(stop.routes)
    const glaze = routeColor(routes[0])
    const underground = stop.structure === 'Subway'
    tile.uniforms.glaze.value.setStyle(glaze, T.LinearSRGBColorSpace).multiplyScalar(0.66)
    enamel(black.paint(), stop.name, routes)
    tablet(names.paint(), stop.name, glaze)
    for (const { wall, side } of walls) {
      wall.visible = underground
      if (!underground) continue
      wall.position.set(side * width, 2.6, 0)
      for (const z of [-56, -32, -8, 8, 32, 56])
        names.put(side * (width - 0.04), 3.08, z, wall.rotation.y)
    }
    for (const island of islands) {
      if (through) {
        // Face the window between the columns, below the hanging boards.
        for (const z of [-24, 0, 24]) {
          black.put(island - 0.33, 3.12, z, -Math.PI / 2)
          box(island - 0.26, z, 3.12, 0.12, 3.28, 0.67, 0x151e26)
          for (const edge of [-1, 1]) box(island - 0.22, z + 1.39 * edge, 3, 0.065, 0.065, 3, 0x364754)
        }
      }
      const x = island + (island > 0 ? -0.84 : 0.84)
      for (const z of [-32, -8, 8, 32]) {
        for (const side of [-1, 1]) {
          black.put(x, 4.04, z + side * 0.062, side === 1 ? 0 : Math.PI)
          box(x + 1.23 * side, z, 4.65, 0.041, 0.041, 0.65, 0x222d32)
        }
        box(x, z, 4.04, 3.24, 0.12, 0.65, 0x151e26)
      }
    }
  }
}
