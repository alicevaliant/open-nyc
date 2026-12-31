// Three resets these counters at each render, including the reflected view.
// Only count ordinary city frames. Stills and idle time have no frame rate.
export function frameReadout(panel, toggle, invalidate) {
  let previous,
    since,
    intervals = 0
  function reset() {
    previous = since = undefined
    intervals = 0
  }
  toggle.onchange = () => {
    reset()
    panel.hidden = !toggle.checked
    panel.textContent = ''
    if (toggle.checked) invalidate()
  }
  return {
    toggle: () => toggle.click(),
    begin({ calls, triangles }, mirror) {
      if (!toggle.checked) return
      const reflectedCalls = mirror ? calls : 0
      const reflectedTriangles = mirror ? triangles : 0
      return (now, render, canvas) => {
        if (!toggle.checked) return
        const gap = now - previous
        previous = now
        let rate = ''
        if (!(gap > 0 && gap < 500)) {
          since = now
          intervals = 0
        } else {
          intervals++
          if (now - since < 300) return
          const ms = (now - since) / intervals
          rate = ` · ${(1000 / ms).toFixed(1)} fps · ${ms.toFixed(1)} ms`
          intervals = 0
          since = now
        }
        const total = reflectedTriangles + render.triangles
        panel.textContent = `${canvas.width}×${canvas.height}${rate}\n${total.toLocaleString('en-US')} triangles · ${reflectedCalls + render.calls} calls`
      }
    },
  }
}
