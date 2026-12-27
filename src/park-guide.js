import { parkPoint } from './relief.js'

// The plate is the survey transposed: from Central Park South to 110th
// Street horizontally, west to east vertically. Don't clip Columbus Circle.
const origin = parkPoint(0, 0)
function axis(end) {
  const dx = end.x - origin.x,
    dz = end.z - origin.z
  return ({ x, z }) => ((x - origin.x) * dx + (z - origin.z) * dz) / (dx * dx + dz * dz)
}
const along = axis(parkPoint(0, 4136)),
  across = axis(parkPoint(864, 0))

// Keep numbers out of the artwork. Split at the median across the park,
// then reserve a slot for every remaining button on the same edge. Even
// the four almost coincident Literary Walk statues keep separate targets.
export function guidePins(stops, width, height) {
  const pins = stops.map((stop) => ({ x: along(stop) * width, y: across(stop) * height }))
  const sorted = [...pins].sort((a, b) => a.y - b.y)
  const half = Math.ceil(pins.length / 2)
  function edge(row, top) {
    row.sort((a, b) => a.x - b.x)
    const gap = Math.min(40, Math.max(28, width / 18), width / Math.max(1, row.length - 1))
    let next = 0
    row.forEach((pin, i) => {
      const last = width - (row.length - i - 1) * gap
      pin.left = Math.min(last, Math.max(next, pin.x))
      pin.top = top
      pin.size = Math.min(32, gap - 2)
      next = pin.left + gap
    })
    // Average left and right sweeps to center crowded runs over their sites.
    next = width
    for (let i = row.length - 1; i >= 0; i--) {
      const left = Math.max(i * gap, Math.min(next, row[i].x))
      row[i].left = (row[i].left + left) / 2
      next = left - gap
    }
  }
  edge(sorted.slice(0, half), -23)
  edge(sorted.slice(half), height + 23)
  return pins
}

export function parkGuide(container, stops, choose) {
  container.classList.add('park-guide')
  container.innerHTML = `
    <div class="park-plate">
      <div class="park-illustration">
        <img src="./park-guide.png" width="1551" height="324"
          alt="Relief map of Central Park from 59th Street on the left to 110th Street on the right">
        <svg aria-hidden="true"></svg>
      </div>
      <div class="park-caption">
        <span aria-hidden="true">500 m</span><strong></strong><b aria-label="North">N</b>
      </div>
    </div>
    <div class="park-stops" role="group" aria-label="Central Park destinations"></div>`
  const map = container.querySelector('.park-illustration')
  const leaders = map.querySelector('svg')
  const list = container.querySelector('.park-stops')
  const caption = container.querySelector('strong')
  const title = `Central Park · ${stops.length} stops`
  caption.textContent = title
  const route = [...stops].sort((a, b) => along(a) - along(b))
  const controls = route.map((stop, i) => {
    const marker = document.createElement('button')
    const entry = document.createElement('button')
    const number = document.createElement('span')
    const mode = document.createElement('small')
    mode.textContent = stop.walk ? 'Walk' : 'Fly'
    const link = document.createElementNS(leaders.namespaceURI, 'g')
    link.innerHTML = '<line/><circle r="3"/>'
    leaders.append(link)
    marker.textContent = number.textContent = i + 1
    marker.title = stop.name
    marker.setAttribute('aria-label', `${i + 1}. ${stop.name} · ${mode.textContent}`)
    entry.append(number, stop.name, mode)
    map.append(marker)
    list.append(entry)

    function highlight(on) {
      for (const el of [marker, link, entry]) el.classList.toggle('current', on)
      caption.textContent = on ? stop.name : title
      if (on) leaders.append(link)
    }
    for (const el of [marker, entry]) {
      el.type = 'button'
      el.onpointerenter = el.onfocus = () => highlight(true)
      el.onpointerleave = el.onblur = () => highlight(false)
      el.onclick = () => choose(stop)
    }
    return { marker, link }
  })

  new ResizeObserver(
    ([
      {
        contentRect: { width, height },
      },
    ]) => {
      if (!width) return
      guidePins(route, width, height).forEach(({ x, y, left, top, size }, i) => {
        const { marker, link } = controls[i]
        marker.style.left = `${left}px`
        marker.style.top = `${top}px`
        marker.style.width = marker.style.height = `${size}px`
        const [line, dot] = link.children
        line.setAttribute('x1', left)
        line.setAttribute('y1', top)
        line.setAttribute('x2', x)
        line.setAttribute('y2', y)
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
      })
    },
  ).observe(map)
}
