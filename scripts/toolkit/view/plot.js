// A depth buffer keeps overlapping reveals, rails and glazing in order when rotated.
function plot(canvas, mesh, yaw, rise) {
  const { position: p, index, tint } = mesh
  if (!canvas.clientWidth || !canvas.clientHeight || !index.length) return
  const ratio = Math.min(2.5, Math.sqrt(3200000 / (canvas.clientWidth * canvas.clientHeight)))
  const w = (canvas.width = Math.round(canvas.clientWidth * ratio))
  const h = (canvas.height = Math.round(canvas.clientHeight * ratio))
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(w, h),
    rgba = image.data
  const depth = new Float32Array(w * h).fill(-Infinity)
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw),
    up = Math.sin(rise),
    flat = Math.cos(rise)
  const v = new Float64Array(p.length)
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity
  for (let i = 0; i < p.length; i += 3) {
    const z = sin * p[i] + cos * p[i + 2]
    const x = (v[i] = cos * p[i] - sin * p[i + 2])
    const y = (v[i + 1] = up * z - flat * p[i + 1])
    v[i + 2] = flat * z + up * p[i + 1]
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  const scale = 0.88 * Math.min(w / (right - left), h / (bottom - top))
  if (!Number.isFinite(scale)) return
  for (let i = 0; i < v.length; i += 3) {
    v[i] = w / 2 + (v[i] - (left + right) / 2) * scale
    v[i + 1] = h / 2 + (v[i + 1] - (top + bottom) / 2) * scale
    v[i + 2] *= scale
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    const x0 = v[a],
      y0 = v[a + 1],
      z0 = v[a + 2]
    const bx = v[b] - x0,
      by = v[b + 1] - y0,
      bz = v[b + 2] - z0
    const cx = v[c] - x0,
      cy = v[c + 1] - y0,
      cz = v[c + 2] - z0
    const nx = by * cz - cy * bz,
      ny = bz * cx - bx * cz,
      nz = bx * cy - by * cx
    if (Math.abs(nz) < 1e-7) continue
    const key = (Math.sign(nz) * (-0.42 * nx - 0.64 * ny + 0.65 * nz)) / Math.hypot(nx, ny, nz)
    const light = 0.64 + 0.44 * Math.max(0, key)
    const red = tint[a] * light,
      green = tint[a + 1] * light,
      blue = tint[a + 2] * light
    const x1 = Math.ceil(Math.min(x0, v[b], v[c])),
      x2 = Math.max(x0, v[b], v[c])
    const y1 = Math.ceil(Math.min(y0, v[b + 1], v[c + 1])),
      y2 = Math.max(y0, v[b + 1], v[c + 1])
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const u = ((x - x0) * cy - (y - y0) * cx) / nz
        const t = ((y - y0) * bx - (x - x0) * by) / nz
        if (u < -1e-7 || t < -1e-7 || u + t > 1.0000001) continue
        const z = z0 + u * bz + t * cz,
          k = y * w + x
        if (z < depth[k] - 1e-5) continue
        depth[k] = z
        rgba[4 * k] = red
        rgba[4 * k + 1] = green
        rgba[4 * k + 2] = blue
        rgba[4 * k + 3] = 255
      }
    }
  }
  ctx.putImageData(image, 0, 0)
  return scale / ratio
}

function angle(part) {
  return [0.47, /plan|roof/i.test(part.name) ? 0.89 : 0.33]
}
