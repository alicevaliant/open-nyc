import * as T from 'three'
import { clamp } from './geo.js'
import { plate } from './plate.js'
import { signalName } from './wayfinding.js'

const suffix = {
  Avenue: 'Av',
  Boulevard: 'Blvd',
  Court: 'Ct',
  Drive: 'Dr',
  Highway: 'Hwy',
  Lane: 'Ln',
  Parkway: 'Pkwy',
  Place: 'Pl',
  Road: 'Rd',
  Square: 'Sq',
  Street: 'St',
  Terrace: 'Ter',
}

export function bladeText(name) {
  return name
    .replace(/^(North|South|East|West)(?= \d)/, (s) => s[0])
    .replace(/\b(\d+)(st|nd|rd|th)\b/gi, '$1')
    .replace(/ (\w+)$/, (s, word) => (Object.hasOwn(suffix, word) ? ` ${suffix[word]}` : s))
}

// An 80 px face and a gutter on all sides for mipmaps. Keep long names intact.
function enamel(ctx, text, x, y) {
  ctx.font = 'bold 64px Arial, sans-serif'
  const width = Math.ceil(clamp(ctx.measureText(text).width * 0.9 + 48, 212, 496))
  ctx.fillStyle = '#047348'
  ctx.fillRect(x, y, width, 80)
  ctx.strokeStyle = ctx.fillStyle = '#f8fff6'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 3
  ctx.strokeRect(x + 5, y + 5, width - 10, 70)
  ctx.textAlign = 'center'
  const middle = x + width / 2
  const split = text.length > 19 && text.lastIndexOf(' ', Math.ceil(text.length / 2) + 3)
  if (split > 4 && split < text.length - 3) {
    ctx.font = 'bold 34px Arial, sans-serif'
    ctx.fillText(text.slice(0, split), middle, y + 36, width - 48)
    ctx.fillText(text.slice(split + 1), middle, y + 67, width - 48)
  } else ctx.fillText(text, middle, y + 60, width - 48)
  ctx.fillStyle = '#b8c9c2'
  for (const u of [x + 14, x + width - 18]) ctx.fillRect(u, y + 38, 4, 4)
  return { x, y, width }
}

function panels(signs, canvas) {
  const position = [],
    uv = [],
    index = []
  function quad(a, b, c, d, { x = 1, y = 1, width = 0 } = {}) {
    const i = position.length / 3
    position.push(...a, ...b, ...c, ...d)
    const l = x / canvas.width,
      r = (x + width) / canvas.width
    const t = 1 - y / canvas.height,
      bottom = width ? t - 80 / canvas.height : t
    uv.push(l, bottom, r, bottom, r, t, l, t)
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  for (const { pole, face } of signs) {
    const { x, y, z, rotation } = pole
    const c = Math.cos(rotation),
      s = Math.sin(rotation)
    const end = 0.05 + face.width * 0.006
    function corner(u, v, w) {
      return [x + c * u + s * w, y + 3.83 + v, z - s * u + c * w]
    }
    // Reverse the geometry, not the lettering, on the road side. The narrow
    // aluminum edges sample the unpainted margin instead of stretching text.
    for (const side of [1, -1]) {
      const a = side > 0 ? 0.05 : end,
        b = side > 0 ? end : 0.05
      const d = side * 0.018,
        h = 0.24
      const bl = corner(a, -h, d),
        br = corner(b, -h, d)
      const tl = corner(a, h, d),
        tr = corner(b, h, d)
      quad(bl, br, tr, tl, face)
      quad(br, corner(b, -h, -d), corner(b, h, -d), tr)
      const v = side * h
      quad(corner(0.05, v, d), corner(end, v, d), corner(end, v, -d), corner(0.05, v, -d))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
}

// One draw for the layout. Reuse the program and the city's lighting uniforms;
// only the small local texture and geometry depend on the visible neighborhood.
export function streetBlades(root, uniforms) {
  const atlas = { value: null }
  const material = new T.ShaderMaterial({
    // A puddle sees these in a mirror, which turns every face around.
    side: T.DoubleSide,
    uniforms: {
      atlas,
      dusk: uniforms?.dusk ?? { value: 0 },
      night: uniforms?.night ?? { value: 0 },
    },
    vertexShader: `varying vec2 st;
    varying vec3 view;
    void main(){
      st=uv;
      view=position-cameraPosition;
      vec3 eye=mat3(viewMatrix)*view;
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
    fragmentShader: `uniform sampler2D atlas;
    uniform float dusk,night;
    varying vec2 st;
    varying vec3 view;
    ${plate}
    void main(){
      #ifdef DEPTH
        gl_FragColor=vec4(1.);
        return;
      #endif
      vec3 col=texture2D(atlas,st).rgb;
      #ifdef PLATE
        plate(col,.5,normalize(cross(dFdx(view),dFdy(view))),3.,vec3(0.),view);
        return;
      #endif
      vec3 evening=col*vec3(1.,.90,.78);
      vec3 dark=col*vec3(.60,.72,.77)+vec3(.015,.025,.05);
      gl_FragColor=vec4(mix(mix(col,evening,dusk),dark,night),1.);
    }`,
  })
  let batch
  return function refresh(poles, tiles) {
    if (batch) {
      root.remove(batch)
      batch.geometry.dispose()
      atlas.value.dispose()
      batch = atlas.value = null
    }
    if (!tiles.length || !poles.length || typeof document === 'undefined') return
    const faces = new Map(),
      signs = []
    for (const pole of poles) {
      const text = bladeText(signalName(tiles, pole))
      if (!text) continue
      if (!faces.has(text)) {
        if (faces.size === 32) continue // poles arrive nearest first
        faces.set(text, {})
      }
      signs.push({ pole, face: faces.get(text) })
    }
    if (!signs.length) return
    const canvas = document.createElement('canvas')
    const cols = Math.ceil(faces.size / 8)
    canvas.width = cols * 512
    canvas.height = Math.ceil(faces.size / cols) * 96
    const ctx = canvas.getContext?.('2d')
    if (!ctx) return
    ctx.fillStyle = '#b5c1be'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    let i = 0
    for (const [text, face] of faces) {
      Object.assign(face, enamel(ctx, text, 8 + (i % cols) * 512, 8 + Math.floor(i / cols) * 96))
      i++
    }
    atlas.value = new T.CanvasTexture(canvas)
    atlas.value.anisotropy = 4
    batch = new T.Mesh(panels(signs, canvas), material)
    root.add(batch)
  }
}
