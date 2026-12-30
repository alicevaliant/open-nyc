import { Vector3 } from 'three'
import { places } from '../geo.js'

const $ = (selector) => document.querySelector(selector)

export function placeLabels(visit) {
  const markers = places
    .filter((l) => l.height)
    .map((l) => {
      const btn = document.createElement('button')
      btn.className = 'marker'
      btn.textContent = l.name
      btn.onclick = () => visit(l)
      btn.hidden = true
      $('#markers').append(btn)
      const pos = new Vector3(l.x, l.height, l.z)
      if (l.name === 'Brooklyn Bridge') pos.set(470, 83, 744)
      return { btn, l, pos }
    })

  return function showLabels(camera, p, selected, focus, locked) {
    const pin = $('#pin')
    pin.hidden = true
    if (focus?.highlight) {
      const v = new Vector3(
        focus.x,
        (focus.tip || focus.height || 10) + (focus.base || 0),
        focus.z,
      ).project(camera)
      pin.hidden = Math.abs(v.z) > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1
      pin.style.left = `${(v.x + 1) * 50}%`
      pin.style.top = `${(1 - v.y) * 50}%`
    }
    if ($('#markers').hidden) return
    const shown = []
    const label = $('#park-label')
    label.hidden = true
    if (selected.id && !locked) {
      const ndc = new Vector3(selected.x, 4, selected.z).project(camera)
      if (Math.abs(ndc.z) < 1 && Math.abs(ndc.x) < 0.72 && Math.abs(ndc.y) < 0.55) {
        label.disabled = !selected.entranceWalk
        label.textContent =
          selected.name + ' · ' + selected.id + (selected.entranceWalk ? '  ·  Walk →' : '')
        label.style.left = `${50 * (1 + ndc.x)}%`
        label.style.top = `${50 * (1 - ndc.y)}%`
        label.hidden = false
        shown.push({ x: ((1 + ndc.x) * innerWidth) / 2, y: ((1 - ndc.y) * innerHeight) / 2, width: 114 })
      }
    }
    for (const { btn, l, pos } of markers) {
      btn.hidden = true
      if (
        (selected.slug === 'columbus' && Math.hypot(p.x - selected.x, p.z - selected.z) < 40) ||
        (l.slug && (l === selected || l.landing === selected)) ||
        (selected.entranceWalk && l.walk === selected.entranceWalk) ||
        locked ||
        shown.length >= 4 ||
        pos.distanceTo(camera.position) > 3650
      )
        continue
      const ndc = pos.clone().project(camera)
      const x = ((1 + ndc.x) * innerWidth) / 2,
        y = ((1 - ndc.y) * innerHeight) / 2
      const width = 10 + l.name.length * (innerWidth <= 745 ? 3.1 : 3.45)
      if (Math.abs(ndc.z) > 1 || x < 10 || x > innerWidth - 10 || y < 100 || y > innerHeight - 96) continue
      const short = y < 145
      if (y < 121 && (x < 400 + width || x > innerWidth - 250 - width)) continue
      const shift = Math.min(innerWidth - width - 4, Math.max(width + 4, x)) - x
      btn.style.setProperty('--shift', shift + 'px')
      btn.classList.toggle('short', short)
      if (y > innerHeight - 188 && (x < 190 + width || x > innerWidth - 84 - width)) continue
      if (shown.some((a) => Math.abs(x - a.x) < width + a.width && Math.abs(y - a.y) < 76)) continue
      shown.push({ x, y, width })
      btn.style.left = x + shift + 'px'
      btn.style.top = y + 'px'
      btn.hidden = false
    }
  }
}
