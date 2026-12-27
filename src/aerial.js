import * as THREE from 'three'
import { ORIGIN, TILE, clamp, rad } from './geo.js'

// OTI's published Web Mercator cache uses ArcGIS level / row / column order.
const root =
  'https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer/tile'
const size = 256,
  capacity = 48,
  side = 32
export function imageURL({ level, x, y }) {
  const k = 2 ** (level - 14)
  return `${root}/${level}/${y + ORIGIN[1] * k}/${x + ORIGIN[0] * k}`
}

// Project samples of the screen onto the ground. Distant pixels need much
// lower zooms than the roofs under the camera. Request a coarse fallback
// first, including during rapid pans, then refine at about one texel/pixel.
export function coverage(p, fov, aspect, height) {
  const v = Math.tan((fov * rad) / 2),
    pitch = p.pitch
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch)
  const dx = Math.sin(p.yaw),
    dz = Math.cos(p.yaw)
  const list = new Map()
  function add(level, east, south, priority) {
    const scale = 2 ** (level - 14) / TILE
    const x = Math.floor(east * scale),
      y = Math.floor(south * scale)
    const key = `${level}:${x}:${y}`
    if (!list.has(key) || list.get(key).priority > priority)
      list.set(key, { x, y, level, key, priority })
  }
  for (let i = 0; i <= 16; i++)
    for (let j = 0; j <= 12; j++) {
      const a = i / 8 - 1,
        b = j / 6 - 1
      const down = sin + cos * b * v
      if (down <= 0) continue
      const dist = p.y / down
      const forward = dist * (cos - sin * b * v),
        right = dist * a * v * aspect
      if (Math.hypot(forward, right) > 5250) continue
      const east = p.x + dx * forward + dz * right,
        south = p.z - dz * forward + dx * right
      const weight = a * a + b * b
      const pixel = (dist * v * 2) / height
      const level = clamp(Math.round(14 + Math.log2(TILE / (size * pixel))), 14, 20)
      add(14, east, south, weight + 0.01)
      add(level, east, south, weight + 1.1)
      if (level > 16) add(level - 2, east, south, weight + 1.8)
    }
  return Array.from(list.values())
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 36)
}

export function aerial(invalidate, localOnly = false) {
  // GPU page table: one RGBA entry per potential tile. Checking full tile
  // coordinates prevents stale images wrapping into another neighborhood.
  // Private mode binds one blank texel per sampler, with no canvas or loader.
  const depth = localOnly ? 1 : capacity
  const imageSize = localOnly ? 1 : size
  const tableWidth = localOnly ? 1 : side,
    tableHeight = localOnly ? 1 : side * 7
  const pixels = new Uint8Array(imageSize * imageSize * 4 * depth)
  const atlas = new THREE.DataArrayTexture(pixels, imageSize, imageSize, depth)
  atlas.minFilter = atlas.magFilter = THREE.LinearFilter
  atlas.needsUpdate = true
  const table = new Float32Array(tableWidth * tableHeight * 4)
  const pages = new THREE.DataTexture(table, tableWidth, tableHeight, THREE.RGBAFormat, THREE.FloatType)
  pages.needsUpdate = true
  const photoLevels = { value: 0 }
  const uniforms = {
    atlas: { value: atlas },
    pages: { value: pages },
    tileSize: { value: TILE },
    photoLevels,
  }
  if (localOnly) return { update: () => ({ loading: false, failed: false }), uniforms }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const loaded = new Map(),
    inflight = new Map(),
    errors = new Map()
  const resident = new Uint8Array(7)
  let wanted = [],
    previous = '',
    timer
  function slot(t) {
    return ((t.x & 31) + side * ((t.y & 31) + (t.level - 14) * side)) * 4
  }
  function insert(t, bitmap) {
    let layer = loaded.size
    if (layer === capacity) {
      const [key, old] = loaded.entries().next().value
      layer = old.layer
      const oldEntry = slot(old) + 2
      if (table[oldEntry] === layer + 1) table[oldEntry] = 0
      const level = old.level - 14
      if (--resident[level] === 0) photoLevels.value &= ~(1 << level)
      loaded.delete(key)
    }
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(bitmap, 0, 0)
    pixels.set(ctx.getImageData(0, 0, size, size).data, layer * size * size * 4)
    atlas.addLayerUpdate(layer)
    atlas.needsUpdate = true
    table.set([t.x, t.y, layer + 1, 1], slot(t))
    pages.needsUpdate = true
    loaded.set(t.key, { ...t, layer })
    const level = t.level - 14
    if (++resident[level] === 1) photoLevels.value |= 1 << level
  }
  async function load(t) {
    const controller = new AbortController()
    inflight.set(t.key, controller)
    const timeout = setTimeout(() => controller.abort('timeout'), 10000)
    try {
      const response = await fetch(imageURL(t), { signal: controller.signal })
      if (!response.ok) throw Error(`Aerial tile ${response.status}`)
      const bitmap = await createImageBitmap(await response.blob())
      try {
        if (!controller.signal.aborted) insert(t, bitmap)
      } finally {
        bitmap.close()
      }
    } catch {
      if (controller.signal.reason !== 'moved') errors.set(t.key, performance.now() + 30000)
    } finally {
      clearTimeout(timeout)
      inflight.delete(t.key)
      pump()
      if (!timer)
        timer = setTimeout(() => {
          timer = null
          invalidate()
        }, 95)
    }
  }
  function pump() {
    for (const t of wanted) {
      if (inflight.size >= 3) break
      if (!loaded.has(t.key) && !inflight.has(t.key) && !errors.has(t.key)) load(t)
    }
  }
  function update(p, camera, moving, traveling) {
    const signature = [
      p.x,
      p.z,
      p.y,
      p.yaw,
      p.pitch,
      camera.fov,
      camera.aspect,
      innerHeight,
      moving,
      traveling,
    ].join('/')
    const now = performance.now()
    for (const [key, until] of errors)
      if (now > until) {
        errors.delete(key)
        previous = ''
      }
    if (previous !== signature) {
      previous = signature
      wanted = coverage(p, camera.fov, camera.aspect, Math.min(innerHeight, 1000) * (moving ? 0.55 : 1))
      if (traveling) wanted = wanted.filter((t) => t.level === 14).slice(0, 4)
      const keep = new Set(wanted.map((t) => t.key))
      for (const [key, controller] of inflight) if (!keep.has(key)) controller.abort('moved')
      for (const t of wanted) {
        const hit = loaded.get(t.key)
        if (hit) {
          loaded.delete(t.key)
          loaded.set(t.key, hit)
        }
      }
      pump()
    }
    return { loading: !!inflight.size, failed: wanted.some((t) => errors.has(t.key)) }
  }
  return { update, uniforms }
}

export const samplePhoto = `
uniform highp sampler2DArray atlas;
uniform sampler2D pages;
uniform float tileSize;
uniform int photoLevels;
vec4 photoAt(vec2 meters){
  if(photoLevels==0)return vec4(0.);
  vec2 pixel=meters*64./tileSize;
  for(int level=6;level>=0;level--){
    if((photoLevels & (1<<level))!=0){
      ivec2 tile=ivec2(floor(pixel));
      ivec2 address=(tile & ivec2(31))+ivec2(0,level*32);
      vec3 entry=texelFetch(pages,address,0).xyz;
      if(entry.z>0. && all(equal(ivec2(entry.xy),tile))){
        vec4 sampleColor=textureLod(atlas,vec3(fract(pixel),entry.z-1.),0.);
        if(sampleColor.a>.01)return sampleColor;
      }
    }
    pixel*=.5;
  }
  return vec4(0.);
}`
