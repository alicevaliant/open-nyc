import tasks from 'virtual:tasks'
import './icons.js'

const $ = (selector) => document.querySelector(selector)
const area = $('#area'),
  query = $('#query'),
  nav = $('#tasks'),
  canvas = $('canvas')
const repo = 'https://github.com/alicevaliant/open-nyc'
const areaName = (name) =>
  ({
    uws: 'Upper West Side',
    ues: 'Upper East Side',
    harlem: 'Harlem & Morningside Heights',
    village: 'Greenwich Village',
    broadway: 'Broadway, Brooklyn',
  })[name] ?? name
const initial = new URLSearchParams(location.hash.slice(1)).get('task')
let selected = tasks.find((t) => t.id === initial) ?? tasks.find((t) => !t.done) ?? tasks[0]
let active,
  matches,
  points,
  status = 'all',
  extent = 'area'
const buttons = new Map()
for (const name of new Set(tasks.map((t) => t.area))) area.add(new Option(areaName(name), name))
if (selected) area.value = selected.area

function text(tag, value) {
  const el = document.createElement(tag)
  el.textContent = value
  return el
}
function tabs(selector, update) {
  const buttons = document.querySelectorAll(selector + ' button')
  for (const button of buttons)
    button.onclick = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', b === button)
      update(button.value)
    }
}

tabs('.filters .tabs', (value) => {
  status = value
  filter()
})
tabs('.toolbar .tabs', (value) => {
  extent = value
  draw()
})
area.onchange = query.oninput = filter
$('#clear').onclick = () => {
  query.value = ''
  $('.filters button').click()
}

function filter() {
  const local = tasks.filter((t) => t.area === area.value)
  const shops = local.flatMap((t) => t.shops)
  const done = shops.filter((s) => s.reviewed).length
  $('progress').max = shops.length || 1
  $('progress').value = done
  $('#progress').textContent = `${areaName(area.value)}: ${done} of ${shops.length} reviewed`
  const term = query.value.trim().toLowerCase()
  const includes = (field) => String(field).toLowerCase().includes(term)
  const choose = (t) =>
    term ? t.shops.find(shopMatches) : status === 'done' ? t.shops.find((s) => s.reviewed) : undefined
  const shopMatches = (s) => [s.address, s.name, s.bin, s.id].some(includes)
  matches = local.filter(
    (t) =>
      (status === 'all' || (status === 'done' ? t.shops.some((s) => s.reviewed) : !t.done)) &&
      ([t.id, t.street, t.block].some(includes) || t.shops.some(shopMatches)),
  )
  $('#count').textContent = `${matches.length} matching ${matches.length === 1 ? 'task' : 'tasks'}`
  buttons.clear()
  nav.replaceChildren()
  for (const task of matches) {
    const button = document.createElement('button')
    const reviewed = task.shops.filter((s) => s.reviewed).length
    button.className = task.done ? 'done' : ''
    button.append(
      text('strong', task.street),
      text('small', `Block ${task.block} · ${reviewed}/${task.shops.length} reviewed`),
    )
    button.onclick = () => {
      select(task, choose(task))
      if (matchMedia('(max-width: 760px)').matches) $('#street').focus()
    }
    nav.append(button)
    buttons.set(task, button)
  }
  $('article').hidden = !matches.length
  $('#empty').hidden = !!matches.length
  if (matches.length) {
    const task = buttons.has(selected) ? selected : matches[0]
    select(task, choose(task))
  }
}

function select(task, shop = task.shops.find((s) => !s.reviewed) ?? task.shops[0]) {
  buttons.get(selected)?.removeAttribute('aria-current')
  selected = task
  active = shop
  const button = buttons.get(task)
  button.setAttribute('aria-current', 'true')
  if (
    button.offsetTop < nav.scrollTop ||
    button.offsetTop + button.offsetHeight > nav.scrollTop + nav.clientHeight
  )
    nav.scrollTop = button.offsetTop
  const id = task.id
  history.replaceState(null, '', '#task=' + encodeURIComponent(id))
  $('#street').textContent = task.street
  $('#block').textContent = `${areaName(task.area)} · Block ${task.block}`
  $('#status').textContent = task.done
    ? 'Reviewed'
    : task.shops.some((s) => s.reviewed)
      ? 'Partial'
      : 'Open'
  $('#status').className = task.done ? 'done' : ''
  $('#id').textContent = id
  $('#file').textContent = `blocks/${id}.json`
  $('#search').href = `${repo}/issues?q=${encodeURIComponent('"' + id + '" in:title,body')}`
  $('#claim').href = `${repo}/issues/new?title=${encodeURIComponent('Working on ' + id)}`
  $('#feedback').textContent = ''
  $('#start').parentElement.hidden = task.shops.some((s) => s.reviewed)
  for (const action of ['brief', 'start', 'check']) {
    const code = $('#' + action)
    code.textContent = `npm run blocks -- ${action} ${id}`
    code.nextElementSibling.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.textContent)
        $('#feedback').textContent = `Copied ${action} command.`
      } catch {
        $('#feedback').textContent = 'Clipboard unavailable. Select the command to copy it manually.'
      }
    }
  }
  const list = $('#shops')
  list.replaceChildren()
  for (const [i, s] of task.shops.entries()) {
    const row = document.createElement('div'),
      pick = document.createElement('button')
    pick.setAttribute('aria-pressed', s === active)
    pick.append(
      text('span', i + 1),
      text('strong', s.name),
      text(
        'small',
        [s.address, 'BIN ' + s.bin, s.reviewed ? 'Reviewed' : 'Open'].filter(Boolean).join(' · '),
      ),
    )
    pick.onclick = () => {
      list.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false')
      active = s
      pick.setAttribute('aria-pressed', 'true')
      $('.toolbar [value=block]').click()
    }
    row.append(pick)
    if (s.preview.startsWith('./#walk=')) {
      const link = text('a', 'Walk ↗')
      link.href = s.preview
      link.target = '_blank'
      link.rel = 'noopener'
      link.setAttribute('aria-label', `Walk to ${s.name}`)
      row.append(link)
    }
    list.append(row)
  }
  list.scrollTop = list.children[task.shops.indexOf(active)].offsetTop
  draw()
}

// Join shops only within a block face, ordered along its longer axis. These are
// guides between shop points, not road centerlines or estimated lot boundaries.
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h || !selected) return
  const ratio = Math.min(2, devicePixelRatio)
  canvas.width = w * ratio
  canvas.height = h * ratio
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  const close = extent === 'block'
  const visible = close ? [selected] : [...matches.filter((t) => t !== selected), selected]
  const shops = visible.flatMap((t) => t.shops)
  const xs = shops.map((s) => s.x),
    zs = shops.map((s) => s.z)
  const left = Math.min(...xs),
    top = Math.min(...zs)
  const dx = Math.max(...xs) - left,
    dz = Math.max(...zs) - top
  const scale = Math.min((w - 54) / Math.max(30, dx), (h - 50) / Math.max(30, dz))
  const px = (s) => w / 2 + (s.x - left - dx / 2) * scale
  const py = (s) => h / 2 + (s.z - top - dz / 2) * scale
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.font = 'bold 11px Inter, sans-serif'
  points = []
  for (const task of visible) {
    const current = task === selected
    const color = current ? '#ff7743' : task.done ? '#51dbad' : '#8bb8eb'
    const strip = task.shops.map((s, i) => ({ x: px(s), y: py(s), task, s, i }))
    const span = (key) => Math.max(...strip.map((p) => p[key])) - Math.min(...strip.map((p) => p[key]))
    const axis = span('x') > span('y') ? 'x' : 'y'
    strip.sort((a, b) => a[axis] - b[axis])
    ctx.beginPath()
    for (const p of strip) ctx.lineTo(p.x, p.y)
    ctx.lineWidth = current ? 5 : 2
    ctx.strokeStyle = color
    ctx.stroke()
    const numbered =
      close && strip.every((p, i) => !i || Math.hypot(p.x - strip[i - 1].x, p.y - strip[i - 1].y) > 20)
    for (const p of strip) {
      points.push(p)
      ctx.beginPath()
      ctx.arc(p.x, p.y, numbered ? 10 : current ? 6 : 3.5, 0, Math.PI * 2)
      ctx.fillStyle = p.s.reviewed ? '#51dbad' : color
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#15283e'
      ctx.stroke()
      if (numbered) {
        ctx.fillStyle = '#15283e'
        ctx.fillText(p.i + 1, p.x, p.y + 4)
      }
    }
  }
  ctx.strokeStyle = ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.arc(px(active), py(active), close ? 13 : 10, 0, Math.PI * 2)
  ctx.stroke()
  const label = active.name
  const boxWidth = Math.min(w - 16, ctx.measureText(label).width + 18)
  const x = Math.max(boxWidth / 2 + 6, Math.min(w - 6 - boxWidth / 2, px(active)))
  const y = py(active) + (py(active) > 48 ? -31 : 31)
  ctx.fillRect(x - boxWidth / 2, y - 11, boxWidth, 22)
  ctx.fillStyle = '#15283e'
  ctx.fillText(label, x, y + 4, boxWidth - 10)
  ctx.fillStyle = 'white'
  const meters = 10 ** Math.floor(Math.log10(80 / scale))
  const length = meters * scale
  ctx.fillRect(14, h - 8, length, 2)
  ctx.textAlign = 'left'
  ctx.fillText(`${meters} m`, 22 + length, h - 4)
}
function nearest(e) {
  let distance = 16,
    match
  for (const p of points) {
    const d = Math.hypot(e.offsetX - p.x, e.offsetY - p.y)
    if (d <= distance) {
      distance = d
      match = p
    }
  }
  return match
}
canvas.onpointermove = (e) => {
  const p = nearest(e)
  canvas.title = p ? `${p.task.street} · ${p.s.name}` : ''
  canvas.style.cursor = p ? 'pointer' : ''
}
canvas.onclick = (e) => {
  const p = nearest(e)
  if (p) select(p.task, p.s)
}
filter()
new ResizeObserver(draw).observe(canvas)
