import * as THREE from 'three'
import { pixelBudget } from './budget.js'

// A picture for keeping, up to 4K. It is drawn several times over with the grid nudged a
// fraction of a pixel each time, and averaged. Every drawing is cut into pieces no bigger
// than an ordinary frame and each piece waits for the last (budget.js), so a large picture
// is a lot of small jobs and never one large one.
export const stillPixels = 3840 * 2160

export function stillSize(width, height, dpr, limit = 4096, most = stillPixels) {
  const ratio = Math.min(
    Math.max(2, dpr),
    Math.sqrt(most / Math.max(1, width * height)),
    limit / Math.max(width, height),
  )
  return { width: Math.max(1, Math.floor(width * ratio)), height: Math.max(1, Math.floor(height * ratio)) }
}

// Rectangles covering the picture, measured from the top left.
export function pieces(width, height, most = pixelBudget) {
  let across = 1,
    down = 1
  const w = () => Math.ceil(width / across),
    h = () => Math.ceil(height / down)
  while (w() * h() > most || w() > 2048 || h() > 2048) {
    if (w() >= h()) across++
    else down++
  }
  const list = []
  for (let y = 0; y < height; y += h())
    for (let x = 0; x < width; x += w())
      list.push({ x, y, width: Math.min(w(), width - x), height: Math.min(h(), height - y) })
  return list
}

// The same picture cut to whatever size the card is happy with just now (pace.js), none larger than
// the plate it is drawn on. Street first: it is the slowest, and better met while pieces are small.
export function* patches(width, height, plate, room) {
  for (let left = height; left > 0; ) {
    let h = Math.min(left, plate.height, Math.max(32, Math.ceil(Math.sqrt(room()))))
    if (left - h < 16 && left <= plate.height) h = left
    const y = left - h
    for (let x = 0; x < width; ) {
      const w = Math.min(width - x, plate.width, Math.max(32, Math.floor(room() / h)))
      yield { x, y, width: w, height: h }
      x += w
    }
    left = y
  }
}

// Where in the pixel to look this time. The first is dead centre.
export function nudge(i) {
  const halton = (n, base) => {
    let f = 1,
      r = 0
    for (; n > 0; n = Math.floor(n / base)) r += (f /= base) * (n % base)
    return r
  }
  return i ? [halton(i, 2) - 0.5, halton(i, 3) - 0.5] : [0, 0]
}

// One triangle over the whole target.
export function sheet(fragmentShader, uniforms, options = {}) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 at;void main(){at=.5+.5*position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 at;' + fragmentShader,
    depthTest: false,
    depthWrite: false,
    ...options,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  const scene = new THREE.Scene().add(mesh)
  const camera = new THREE.Camera()
  return {
    material,
    draw: (renderer) => renderer.render(scene, camera),
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
export const adding = {
  transparent: true,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
}

export function still(renderer, scene) {
  // Sums are kept in light, not in screen values, or a bright sign's edge comes out ragged.
  const piece = { value: null },
    sum = { value: null }
  const add = sheet(
    `uniform sampler2D piece;
    void main(){
      vec3 c=texture2D(piece,at).rgb;
      gl_FragColor=vec4(mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)),1.);
    }`,
    { piece },
    adding,
  )
  const print = sheet(
    `uniform sampler2D sum;
    void main(){
      vec4 s=texture2D(sum,at);
      vec3 c=s.rgb/max(s.a,1.);
      gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.);
    }`,
    { sum },
  )
  let paper, plate, size, lens, area
  const supported = () =>
    renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')

  function begin(next) {
    cancel()
    const plan = pieces(next.width, next.height)
    if (paper?.width !== next.width || paper?.height !== next.height) {
      discardTargets()
      paper = new THREE.WebGLRenderTarget(next.width, next.height, {
        type: THREE.HalfFloatType,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: false,
      })
      plate = new THREE.WebGLRenderTarget(plan[0].width, plan[0].height, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      })
      // See reflections.js: painted signs must come out as they do on the screen.
      plate.isXRRenderTarget = true
      plate.texture.colorSpace = THREE.SRGBColorSpace
    }
    paper.viewport.set(0, 0, next.width, next.height)
    const alpha = renderer.getClearAlpha()
    try {
      renderer.setRenderTarget(paper)
      renderer.setClearAlpha(0)
      renderer.clear()
    } finally {
      renderer.setClearAlpha(alpha)
      renderer.setRenderTarget(null)
    }
    size = next
    return plan[0]
  }
  // Draw one piece of the picture and add it to the pile.
  function expose(camera, { x, y, width, height }, dx, dy) {
    if (!size) return
    // View offsets also change the camera's aspect. Never crop the live view or its pick rays.
    lens ??= camera.clone(false)
    lens.setViewOffset(size.width, size.height, x + dx, y + dy, width, height)
    const auto = renderer.autoClear
    try {
      plate.viewport.set(0, 0, width, height)
      renderer.setRenderTarget(plate)
      renderer.render(scene, lens)
      piece.value = plate.texture
      paper.viewport.set(x, size.height - y - height, plate.width, plate.height)
      paper.scissor.set(x, size.height - y - height, width, height)
      paper.scissorTest = true
      renderer.setRenderTarget(paper)
      renderer.autoClear = false
      add.draw(renderer)
      area += width * height
    } finally {
      renderer.autoClear = auto
      paper.scissorTest = false
      renderer.setRenderTarget(null)
    }
  }
  // Onto the canvas. Its pixels last only until the browser shows them: copy at once.
  function show() {
    if (!size || !area || area % (size.width * size.height)) return false
    const { domElement } = renderer
    if (domElement.width !== size.width || domElement.height !== size.height)
      renderer.setSize(size.width, size.height, false)
    sum.value = paper.texture
    renderer.setRenderTarget(null)
    print.draw(renderer)
    return true
  }
  function cancel() {
    size = lens = undefined
    area = 0
  }
  function discardTargets() {
    piece.value = sum.value = null
    paper?.dispose()
    plate?.dispose()
    paper = plate = undefined
  }
  function release() {
    cancel()
    discardTargets()
    add.dispose()
    print.dispose()
  }
  return { supported, begin, expose, show, cancel, release }
}
