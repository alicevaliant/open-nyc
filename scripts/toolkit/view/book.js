const $ = (s) => document.querySelector(s)
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const words = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .match(/[a-z0-9]+/g) || []
function singular(s) {
  if (s.length < 4) return s
  if (/ies$/.test(s)) return s.slice(0, -3) + 'y'
  if (/(ch|sh|ss|x|z)es$/.test(s)) return s.slice(0, -2)
  return s.replace(/([^s])s$/, '$1')
}
function prepare(list, kind) {
  return list.map((p, i) => {
    const keys = [
      p.name,
      p.title,
      p.family,
      p.helper,
      ...p.terms,
      ...p.examples.flatMap((e) => [e.bin, e.helper]),
    ]
    const tokens = words(keys.join(' ')).map(singular)
    for (const key of keys) if (key) tokens.push(String(key).toLowerCase())
    return {
      ...p,
      kind,
      tokens,
      id: `${kind}/${encodeURIComponent(p.name)}`,
      number: String(i + 1).padStart(2, '0'),
    }
  })
}
const parts = prepare(window.shelf.parts, 'part'),
  gaps = prepare(window.shelf.gaps, 'gap')
const plates = [...parts]
gaps.forEach((gap, i) => plates.splice(3 + 4 * i, 0, gap))
const dialog = $('dialog'),
  sheet = $('#sheet'),
  search = $('input')
let tab = 'all',
  results,
  current,
  repaint
const miniature = new ResizeObserver((entries) => {
  for (const { target: c } of entries) {
    const part = parts.find((p) => p.id === c.dataset.plot)
    plot(c, part.mesh, ...angle(part))
  }
})
function observe(root) {
  root.querySelectorAll('[data-plot]').forEach((c) => miniature.observe(c))
}
function label(p) {
  return p.kind === 'gap' ? `Gap ${p.number}` : `Fig. ${p.number}  /  ${esc(p.family)}`
}
function card(p) {
  const gap = p.kind === 'gap'
  return `<button data-id="${p.id}" class="card ${p.kind}">
    <span class="small">${label(p)} <span class="arrow" aria-hidden="true">↗</span></span>
    ${
      gap
        ? `<strong>${esc(p.title)}</strong><span class="ask">${esc(p.question)}</span><span class="invite">Investigate →</span>`
        : `<canvas aria-hidden="true" data-plot="${p.id}"></canvas><strong>${esc(p.title)}</strong><code>${esc(p.name)}()</code>`
    }
  </button>`
}
// Do not build hundreds of source rows on every keystroke or on first paint.
const leads = $('#leads')
function showLeads(query) {
  const found = window.shelf.leads.filter(({ helper }) => {
    const keys = words(helper).map(singular)
    return query.every((q) => keys.some((t) => t.startsWith(q)))
  })
  leads.hidden = tab === 'part' || !found.length
  leads.querySelector('summary').textContent =
    `Unreviewed leads · ${found.length} repeated ${found.length === 1 ? 'name' : 'names'}`
  leads.ontoggle = () => {
    leads.querySelector('div').innerHTML = leads.open
      ? found
          .map(
            ({ helper, count, sources }) =>
              `<details><summary><code>${esc(helper)}()</code> · ${count}</summary>${sources.map((s) => `<code class="path">${esc(s)}</code>`).join('')}</details>`,
          )
          .join('')
      : ''
  }
  leads.open = !results.length && !leads.hidden
  leads.ontoggle()
}
function render() {
  const query = words(search.value).map(singular)
  const matches = plates.filter((p) => query.every((q) => p.tokens.some((t) => t.startsWith(q))))
  for (const b of document.querySelectorAll('[data-tab]')) {
    const kind = b.dataset.tab
    b.setAttribute('aria-pressed', kind === tab)
    b.querySelector('span').textContent =
      kind === 'all' ? matches.length : matches.filter((p) => p.kind === kind).length
  }
  results = matches.filter((p) => tab === 'all' || p.kind === tab)
  $('#hint').textContent =
    tab === 'gap'
      ? 'Local functions raise questions. Similar names don’t mean two buildings need the same geometry.'
      : ''
  $('#status').textContent = `${results.length} matching plates`
  miniature.disconnect()
  $('#plates').innerHTML =
    results.map(card).join('') ||
    `<div class="empty"><h2>${matches.length ? 'Matches in another section' : 'No plate matches yet'}</h2>
    <p>${matches.length ? 'Switch to All to see the other plates.' : 'Try a shorter observation, or keep an unmatched detail in the building’s drawing.'}</p><button id="clear" data-reset="${matches.length === 0}">${matches.length ? 'Show all matches' : 'Reset index'}</button></div>`
  if (!matches.length && query.length > 1) {
    const retries = [...new Set(words(search.value))]
      .filter((word) => plates.some((p) => p.tokens.includes(singular(word))))
      .slice(0, 5)
    if (retries.length) {
      $('.empty p').innerHTML = `Try these details separately:<br>${retries
        .map((word) => `<button data-retry="${esc(word)}">${esc(word)}</button>`)
        .join(' ')}`
    }
  }
  showLeads(query)
  observe($('#plates'))
}
function examples(p) {
  const count = `${p.count} ${p.count === 1 ? 'study' : 'studies'}`
  return `<h3>${p.kind === 'part' ? `Imported by ${count}` : `Local <code>${esc(p.helper || p.examples[0]?.helper || 'helper')}()</code> in ${count}`}</h3>
    <p class="note">${p.examples.length ? `Showing ${p.examples.length} ${p.examples.length === 1 ? 'example' : 'examples'}. ` : ''}Counts describe use, not accuracy.</p>
    ${p.examples
      .map(
        (
          e,
        ) => `<details><summary>BIN ${esc(e.bin)} ${e.helper ? ` · <code>${esc(e.helper)}()</code>` : ''}</summary>
    ${[e.source, e.survey, e.test].map((path) => `<code class="path">${esc(path)}</code>`).join('')}</details>`,
      )
      .join('')}`
}
function snippet(title, value) {
  return `<section class="snippet"><div class="row"><h3>${title}</h3><button data-copy>Copy</button></div><pre tabindex="0">${esc(value)}</pre></section>`
}
function partSheet(p) {
  const useImport = `import { ${p.name} } from '../../${p.module.replace(/^src\//, '')}'`
  const code = `${p.imports || useImport}\n\n${p.code}`
  const linked = gaps.filter((g) => g.related.includes(p.name))
  return `<section class="view">
    <div class="drawing"><canvas id="object" tabindex="0" aria-label="${esc(p.title)}. Drag or use arrow keys to turn."></canvas></div>
    <div class="row legend"><span id="scale" title="Scale of the worked example, not survey dimensions"></span><span>Drag or use arrow keys to turn</span></div>
    <div class="controls"><button id="front">Front</button>${p.family === 'Footprints' ? '<button id="plan">Plan</button>' : ''}<button id="reset">Reset</button><button id="expand">Enlarge ↗</button></div>
  </section><article>
    <h2 id="heading">${esc(p.title)}</h2><code class="fn">${esc(p.module)} · ${esc(p.name)}()</code>
    <p>${esc(p.use)}</p><p class="limit"><b>Limits</b> ${esc(p.limit)}</p>
    ${snippet('House import', useImport)}
    <p class="note">In the example, <code>f</code> is a row frame in metres. X runs along the wall, Y rises from grade, +Z points out.</p>
    ${snippet(`Example · ${p.mesh.index.length / 3} triangles`, code)}
    ${snippet('From the repository root', `npm run toolkit -- ${p.name}`)}
    ${examples(p)}
    ${linked.length ? `<h3>Open gaps</h3>${linked.map((g) => `<button data-id="${g.id}" class="link">${esc(g.title)} →</button>`).join('')}` : ''}
  </article>`
}
function gapSheet(g) {
  const related = g.related.map((name) => parts.find((p) => p.name === name)).filter(Boolean)
  return `<section class="brief"><span class="small">Design question</span><h2 id="heading">${esc(g.title)}</h2><p>${esc(g.question)}</p>
    <h3>Try a local sketch</h3><p class="note">Open the drawings and tests below. Check the photographs cited in each survey. Mark what changes between buildings. If a construction repeats, test a shared version against both meshes and street views.</p></section>
    <article>${related.length ? `<h3>Compare these parts</h3><p class="note">Check where each part stops. A nearby idea isn’t a substitute.</p><div class="related">${related.map(card).join('')}</div>` : ''}
    ${snippet('From the repository root', `npm run toolkit -- ${g.name}`)}
    ${examples(g)}</article>`
}
function wireView(p) {
  const c = $('#object')
  let [yaw, rise] = angle(p),
    drag = null,
    frame
  function draw() {
    if (!c.isConnected) return
    const unit = plot(c, p.mesh, yaw, rise)
    const bar = $('#scale')
    bar.hidden = !unit
    if (!unit) return
    const n = Math.pow(10, Math.floor(Math.log10(95 / unit)))
    const size = [5, 2, 1].find((a) => a * n * unit <= 96) * n
    bar.style.width = size * unit + 'px'
    bar.textContent = +size.toPrecision(2) + ' m'
  }
  function turn(x, y) {
    yaw -= x
    rise = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rise + y))
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  repaint = new ResizeObserver(draw)
  repaint.observe(c)
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId)
    drag = e
  }
  c.onlostpointercapture = () => (drag = null)
  c.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return
    turn((e.clientX - drag.clientX) * 0.012, (e.clientY - drag.clientY) * 0.009)
    drag = e
  }
  c.onkeydown = (e) => {
    const dir = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowDown: [0, 0.12], ArrowUp: [0, -0.12] }[
      e.key
    ]
    if (dir) {
      e.preventDefault()
      turn(...dir)
    }
  }
  $('#reset').onclick = () => {
    ;[yaw, rise] = angle(p)
    draw()
  }
  $('#front').onclick = () => {
    yaw = rise = 0
    draw()
  }
  if ($('#plan'))
    $('#plan').onclick = () => {
      yaw = 0
      rise = Math.PI / 2
      draw()
    }
  $('#expand').onclick = (e) => {
    e.currentTarget.textContent = dialog.classList.toggle('large') ? 'Reduce ↙' : 'Enlarge ↗'
    sheet.scrollTop = 0
  }
}
function route() {
  repaint?.disconnect()
  sheet.querySelectorAll('[data-plot]').forEach((c) => miniature.unobserve(c))
  // Questions graduate to parts under the same name. Keep old bookmarks useful.
  const id = location.hash.slice(1)
  current = plates.find((p) => p.id === id) || parts.find((p) => p.id === id.replace(/^gap\//, 'part/'))
  if (!current) {
    dialog.close()
    return
  }
  dialog.classList.remove('large')
  $('#folio').innerHTML = label(current)
  const part = current.kind === 'part'
  sheet.innerHTML = part ? partSheet(current) : gapSheet(current)
  if (!dialog.open) dialog.showModal()
  for (const id of ['#prev', '#next']) $(id).disabled = sequence().length < 2
  sheet.scrollTop = 0
  if (part) wireView(current)
  observe(sheet)
}
function sequence() {
  return results.includes(current) ? results : plates
}
function move(step) {
  const list = sequence()
  location.hash = list[(list.indexOf(current) + step + list.length) % list.length].id
}
async function copy(b) {
  const pre = b.parentNode.nextElementSibling
  try {
    await navigator.clipboard.writeText(pre.textContent)
    b.textContent = 'Copied'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(pre)
    const sel = window.getSelection()
    sel.removeAllRanges()
    sel.addRange(range)
    b.textContent = 'Selected · copy manually'
    try {
      if (document.execCommand?.('copy')) b.textContent = 'Copied'
    } catch {}
  }
  setTimeout(() => (b.textContent = 'Copy'), 2100)
}
$('#coverage').textContent = `${window.shelf.studies.toLocaleString('en-US')} studies indexed`
$('#next').onclick = () => move(1)
$('#prev').onclick = () => move(-1)
dialog.oncancel = (e) => {
  e.preventDefault()
  location.hash = 'index'
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.retry) {
    search.value = b.dataset.retry
    tab = 'all'
    render()
    search.focus()
  } else if (b.dataset.tab || b.id === 'clear') {
    if (b.dataset.reset === 'true') search.value = ''
    tab = b.dataset.tab || 'all'
    render()
  } else if (b.dataset.id) location.hash = b.dataset.id
  else if (b.id === 'close') location.hash = 'index'
  else if (b.hasAttribute('data-copy')) copy(b)
})
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !dialog.open && e.target !== search && !e.metaKey && !e.ctrlKey) {
    e.preventDefault()
    search.focus()
  }
})
search.oninput = render
window.addEventListener('hashchange', route)
render()
route()
