import { DataTexture, NearestFilter, Vector2 } from 'three'

// In light space a ray keeps (x + .86*y, z - .51*y) constant.
// This agrees with the street-wall sun in tiles.js. Keep a fixed texel grid
// as the eye moves; compare depths before filtering, never blend roof heights.
export const size = 512,
  step = 0.625
const span = size * step
export function sunField() {
  const depths = new Uint16Array(size * size),
    bytes = new Uint8Array(size * size * 4)
  const map = new DataTexture(bytes, size, size)
  map.magFilter = map.minFilter = NearestFilter
  const origin = new Vector2(),
    strength = { value: 0 }
  const ray = new Vector2(0.86, -0.51)
  const uniforms = {
    sunRay: { value: ray },
    sunMap: { value: map },
    sunOrigin: { value: origin },
    sunStrength: strength,
  }
  let previous = null,
    evening = false
  function write(i, y, opacity) {
    const h = Math.round((y + 32) * 64)
    if (h <= depths[i]) return
    depths[i] = h
    bytes[i * 4] = h >> 8
    bytes[i * 4 + 1] = h & 255
    bytes[i * 4 + 2] = opacity
  }
  function triangle(p, a, b, c) {
    const h = p[a + 1],
      j = p[b + 1],
      k = p[c + 1]
    if (h < 0.5 && j < 0.5 && k < 0.5) return
    const ax = (p[a] + ray.x * h - origin.x) / step - 0.5,
      bx = (p[b] + ray.x * j - origin.x) / step - 0.5,
      cx = (p[c] + ray.x * k - origin.x) / step - 0.5
    const l = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      r = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx)))
    if (l > r) return
    const az = (p[a + 2] + ray.y * h - origin.y) / step - 0.5,
      bz = (p[b + 2] + ray.y * j - origin.y) / step - 0.5,
      cz = (p[c + 2] + ray.y * k - origin.y) / step - 0.5
    const t = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
      bottom = Math.min(size - 1, Math.floor(Math.max(az, bz, cz)))
    if (t > bottom) return
    const u = bx - ax,
      v = bz - az,
      w = cx - ax,
      q = cz - az,
      det = u * q - w * v
    if (Math.abs(det) < 1e-6) return
    const de = q / det,
      df = -v / det,
      dh = j - h,
      dk = k - h
    for (let z = t; z <= bottom; z++) {
      let e = ((l - ax) * q - (z - az) * w) / det,
        f = ((z - az) * u - (l - ax) * v) / det
      // Skip only when an outside edge can never come back in. Keep the
      // original per-texel additions up to that point for exact depth rounding.
      if (e + f > 1.000001 && de >= 0 && df >= 0) continue
      for (let x = l; x <= r; x++, e += de, f += df) {
        if (e < -1e-6) {
          if (de <= 0) break
        } else if (f < -1e-6) {
          if (df <= 0) break
        } else if (e + f <= 1.000001) write(z * size + x, h + e * dh + f * dk, 255)
      }
    }
  }
  function cast(object) {
    const g = object.geometry,
      p = g?.attributes.position.array,
      idx = g?.index.array,
      b = g?.userData.buildings
    // Read the CPU index, never the camera-compacted one. Off-camera
    // buildings still cast on the visible street. Skip tile ground and paint.
    function draw(start, end) {
      for (let i = start; i < end; i += 3) triangle(p, 3 * idx[i], 3 * idx[i + 1], 3 * idx[i + 2])
    }
    if (object.userData.tileLayer) {
      for (let i = 0; i < b.length; i += 5) {
        const x = b[i] - origin.x,
          z = b[i + 1] - origin.y
        if (x > span + 160 || x < -1000 || z < -160 || z > span + 480) continue
        draw(b[i + 2], b[i + 3])
      }
    } else if (g) draw(0, idx.length)
    const trees = object.userData.crowns
    if (trees)
      for (let i = 0; i < trees.length; i += 4) {
        const height = trees[i + 3],
          y = trees[i + 1] + 0.74 * height
        const x = (trees[i] + ray.x * y - origin.x) / step - 0.5,
          z = (trees[i + 2] + ray.y * y - origin.y) / step - 0.5,
          r = (0.32 * height) / step
        if (x < -r || x >= size + r || z < -r || z >= size + r) continue
        for (let v = Math.max(0, Math.ceil(z - r)); v <= Math.min(z + r, size - 1); v++)
          for (let u = Math.max(0, Math.ceil(x - r)); u <= Math.min(x + r, size - 1); u++) {
            const d = ((u - x) ** 2 + (v - z) ** 2) / (r * r)
            if (d < 1) write(u + v * size, y, Math.round(178 - 85 * d))
          }
      }
  }
  // Survey masks and terrain lifts can change the CPU mesh without moving the eye.
  function unchanged(object, i) {
    const last = previous[i]
    return (
      last.object === object &&
      last.index === object.geometry?.index &&
      last.position === object.geometry?.attributes.position &&
      last.indexVersion === last.index?.version &&
      last.positionVersion === last.position?.version
    )
  }
  function update(p, objects, enabled, sunset = false) {
    strength.value = enabled ? Math.min(1, Math.max(0, (175 - p.y) / 70)) : 0
    if (!strength.value) {
      // Don't pin evicted tiles through the last daylight view.
      previous = null
      return false
    }
    const x = 40 * Math.round(p.x / 40) - span / 2,
      z = 40 * Math.round(p.z / 40) - span / 2
    if (
      previous &&
      evening === sunset &&
      origin.x === x &&
      origin.y === z &&
      previous.length === objects.length &&
      objects.every(unchanged)
    )
      return false
    previous = objects.map((object) => {
      const index = object.geometry?.index,
        position = object.geometry?.attributes.position
      return { object, index, position, indexVersion: index?.version, positionVersion: position?.version }
    })
    evening = sunset
    if (sunset) ray.set(1.68, -0.54)
    else ray.set(0.86, -0.51)
    origin.set(x, z)
    depths.fill(0)
    bytes.fill(0)
    for (const o of objects) cast(o)
    map.needsUpdate = true
    return true
  }
  return { uniforms, update }
}
export const sunlight = `
uniform sampler2D sunMap;
uniform vec2 sunOrigin,sunRay;
uniform float sunStrength;
vec2 caster(ivec2 cell,float y){
 vec3 depth=texelFetch(sunMap,cell,0).rgb;
 // Only crowns use partial opacity. Split before interpolation so
 // building edges stay solid even when adjacent to foliage.
 float weight=smoothstep(.52,1.6,dot(depth.rg,vec2(65280.,255.))/64.-32.-y)*depth.b;
 return vec2(weight,weight*(1.-step(.99,depth.b)));
}
vec2 shadowLayers(vec3 p){
 vec2 uv=(p.xz+p.y*sunRay-sunOrigin)/${step}-.5;
 vec2 a=abs(uv-vec2(${size / 2 - 0.5}));
 float edge=1.-smoothstep(188.,251.,max(a.x,a.y));
 if(edge<=0.)return vec2(0.);
 ivec2 i=ivec2(floor(uv));vec2 f=fract(uv);
 vec2 l=mix(caster(i,p.y),caster(i+ivec2(1,0),p.y),f.x);
 vec2 r=mix(caster(i+ivec2(0,1),p.y),caster(i+ivec2(1,1),p.y),f.x);
 return edge*mix(l,r,f.y);
}
float shade(vec3 p){return shadowLayers(p).x;}
`
