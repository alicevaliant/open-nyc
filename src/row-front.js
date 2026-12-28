// Shared Sylvan Terrace joinery. The profile fixes openings on the wall;
// moulding depths, the simplified ironwork and night lighting are illustrative.
const walnut = 0x492e2a,
  edge = 0x734d3f,
  sash = 0x843832,
  teal = 0x1b4945

function panel(f, l, y, r, top, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind)
}

function basement(f, p) {
  const { w } = f,
    base = p.base * f.h,
    course = base / 24,
    mortar = 0xdba783
  panel(f, 0, 0, w, base, 0.012, 0xa75a40)
  for (let i = 1; i < 24; i++) {
    const y = i * course
    panel(f, 0, y - 0.005, w, y + 0.005, 0.02, mortar)
    // Pick out only occasional staggered joints in the running bond.
    const x = 0.22 * ((i * 7) % 23 + 1) + (i % 2) * 0.11
    panel(f, x - 0.005, y + 0.005, x + 0.005, y + course - 0.005, 0.02, mortar)
  }
  const y = 0.1,
    top = base - 0.17,
    mid = (top + y) / 2,
    span = p.windowWidth * w
  for (const center of p.windows) {
    const l = center * w - span / 2,
      r = l + span
    panel(f, l, y, r, top, 0.03, sash)
    panel(f, l + 0.055, y + 0.05, r - 0.055, top - 0.05, 0.04, 0x374045, 9.375)
    panel(f, l - 0.06, top, r + 0.06, top + 0.09, 0.06, 0x896657)
    for (let j = 1; j < 9; j++) {
      const x = l + (span * j) / 9
      panel(f, x - 0.014, y, x + 0.014, top, 0.05, 0x191b1a)
      f.face(
        [[x, mid - 0.11, 0.06], [x + 0.057, mid, 0.06], [x, mid + 0.11, 0.06], [x - 0.057, mid, 0.06]],
        0x292624,
      )
    }
  }
}

function shutter(f, l, r, y, top, fields) {
  f.box(l, y, 0.022, r, top, 0.117, teal)
  // Two louver fields upstairs, three on the parlor floor. Group the slats
  // to keep the narrow shadows legible from across the street.
  const pitch = (top - y - 0.09) / fields,
    count = fields === 3 ? 5 : 7,
    step = (pitch - 0.075) / count,
    x = (l + r) / 2
  for (let i = 0; i < fields; i++) {
    for (let j = 0; j < count; j++) {
      const bottom = y + 0.09 + pitch * i + step * j
      panel(f, l + 0.045, bottom, r - 0.045, bottom + 0.68 * step, 0.125, 0x0a2324)
    }
  }
  panel(f, x - 0.012, y + 0.065, x + 0.012, top - 0.065, 0.134, 0x36605b)
}

function windowBay(f, p, center, upper, index) {
  const { w, h, box } = f,
    x = center * w,
    y = (upper ? p.topSill : p.sill) * h,
    top = (upper ? p.topHead : p.head) * h,
    mid = (y + top) / 2,
    span = p.windowWidth * w,
    l = x - span / 2,
    r = x + span / 2
  panel(f, l - 0.044, y, r + 0.044, top, 0.079, walnut)
  panel(f, l, y, r, top, 0.087, sash)
  const lit = (f.number + index * 3 + (upper ? 2 : 0)) % 7 < 2,
    kind = lit ? 9.25 : 9.375
  panel(f, l + 0.055, y + 0.066, r - 0.055, mid - 0.026, 0.095, lit ? 0x93765b : 0x46565c, kind)
  panel(f, l + 0.055, mid + 0.026, r - 0.055, top - 0.056, 0.095, lit ? 0xb69e79 : 0x81959d, kind)
  const leaf = Math.min(span, w * 0.15) - span / 2
  panel(f, l - leaf, y - 0.069, r + leaf, y + 0.025, 0.018, 0xb39270)
  shutter(f, l - leaf, l, y + 0.025, top, upper ? 2 : 3)
  shutter(f, r, r + leaf, y + 0.025, top, upper ? 2 : 3)

  // Flared drip cap, projecting sill with two feet and a central pendant.
  box(l - 0.082, top, 0.015, r + 0.082, top + 0.14, 0.15, walnut)
  const a = [l - 0.082, top + 0.14, 0.15],
    b = [r + 0.082, top + 0.14, 0.15],
    c = [r + 0.21, top + 0.231, 0.24],
    d = [l - 0.21, top + 0.231, 0.24]
  const back = ([u, v]) => [u, v, 0.015]
  f.face([a, b, c, d], 0x392423)
  f.face([back(a), a, d, back(d)], walnut)
  f.face([b, back(b), back(c), c], walnut)
  box(l - 0.21, top + 0.231, 0.01, r + 0.21, top + 0.275, 0.24, edge)
  box(l - 0.105, y - 0.083, 0.012, r + 0.105, y, 0.203, walnut)
  for (const u of [l, r]) {
    panel(f, u - 0.064, y - 0.204, u + 0.064, y - 0.083, 0.106, walnut)
    panel(f, u - 0.075, y - 0.153, u + 0.075, y - 0.119, 0.123, edge)
  }
  f.face([[x - 0.064, y - 0.083, 0.115], [x, y - 0.195, 0.082], [x + 0.064, y - 0.083, 0.115]], edge)
}

function cornice(f) {
  const { w, h, box } = f,
    step = (w - 0.29) / 6
  panel(f, 0, h * 0.868, w, h * 0.916, 0.004, 0xb09270)
  panel(f, 0, h * 0.916, w, h * 0.98, 0.04, walnut)
  box(0, h * 0.91, 0.012, w, h * 0.92, 0.123, walnut)
  box(0, h * 0.978, 0.011, w, h - 0.053, 0.53, walnut)
  box(0, h - 0.053, 0.01, w, h, 0.57, 0x644536)
  panel(f, 0, h - 0.155, w, h - 0.118, 0.538, edge)
  for (let i = 0; i < 6; i++) {
    const l = 0.145 + step * i,
      r = l + step
    panel(f, l + 0.094, h * 0.921, r - 0.094, h * 0.976, 0.05, 0x2a1c1a)
    panel(f, l + 0.143, h * 0.927, r - 0.143, h * 0.97, 0.062, 0xb4966c)
  }
  // Sweep a concave bracket profile from the pendant foot to the soffit.
  const path = [[0.04, 0.894], [0.152, 0.91], [0.18, 0.943], [0.29, 0.959], [0.47, 0.964], [0.485, 0.978]]
  for (let i = 0; i <= 6; i++) {
    const x = 0.145 + step * i,
      side = (u) => path.map(([z, y]) => [u, y * h, z]),
      a = side(x - 0.071),
      b = side(x + 0.071)
    for (let j = 1; j < path.length; j++) {
      f.face([a[j - 1], b[j - 1], b[j], a[j]], j === path.length - 1 ? edge : walnut, 0, 0.78)
      f.face([[x - 0.071, h * 0.978, 0.04], a[j - 1], a[j]], walnut)
      f.face([[x + 0.071, h * 0.978, 0.04], b[j], b[j - 1]], walnut)
    }
  }
}

export function rowFront(f, p) {
  const { w, h } = f,
    base = p.base * h
  basement(f, p)
  panel(f, 0, base - 0.065, w, base, 0.045, 0x693e30)
  f.box(0, base, 0.01, w, base + 0.17, 0.067, 0xf4dfb6)
  // About 56 exposed clapboard laps between water table and frieze.
  for (let i = 1; i <= 56; i++) {
    const y = base + 0.17 + ((h * 0.91 - base - 0.17) * i) / 57
    panel(f, 0, y - 0.015, w, y, 0.008, 0x927358)
  }
  for (const x of [0, w - 0.052]) panel(f, x, base, x + 0.052, h, 0.028, 0xffedc8)
  p.windows.forEach((x, i) => windowBay(f, p, x, false, i))
  p.upper.forEach((x, i) => windowBay(f, p, x, true, i))
  cornice(f)
}
