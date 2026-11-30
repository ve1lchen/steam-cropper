import { initLanguage, language, t, translatedMessage } from './i18n.js'
import { preset, layout, placement } from './geometry.js'
import { inspect } from './media.js'

const el = id => document.getElementById(id)
const surfaces = [el('surface'), el('preview'), el('full')]
const geom = ['left', 'right', 'gap', 'height']
const pose = { zoom: 1, x: 0, y: 0 }
let source, busy = false, autoHeight = true, results = [], drag
for (const key of ['left', 'right', 'gap']) el(key).value = preset[key]
el('height').value = 384

function box() {
  const values = Object.fromEntries(geom.map(key => [key, el(key).valueAsNumber]))
  return layout(el('mode').value, values, values.height)
}
function relevant() { return el('mode').value === 'split' ? geom : ['height'] }
function valid() {
  return relevant().every(key => el(key).validity.valid) && box().width * box().height <= 16000000
}
let currentMessage = ''
function message(text) {
  currentMessage = text
  el('status').textContent = translatedMessage(text)
}
function clearResults() {
  for (const url of results) URL.revokeObjectURL(url)
  results = []
  el('downloads').replaceChildren()
}
function name(tag) {
  return source.file.name.replace(/\.[^.]+$/, '') + '-' + tag + '.' + (source.type === 'gif' ? 'gif' : 'png')
}
function render() {
  const split = el('mode').value === 'split'
  el('split').hidden = el('gapLabel').hidden = !split
  el('palette').hidden = source?.type !== 'gif'
  el('empty').hidden = !!source
  el('replace').hidden = !source
  el('transform').disabled = busy || !source || !valid()
  el('save').disabled = busy || !source || !valid()
  el('actual').disabled = el('save').disabled
  el('files').replaceChildren()
  if (!valid()) {
    el('dims').textContent = t('Проверьте размеры')
    for (const item of surfaces) item.hidden = true
    return
  }
  const b = box()
  const rect = source && placement(b, source, pose)
  el('dims').textContent = b.width + ' × ' + b.height + ' px'
  el('fullDims').textContent = el('dims').textContent
  el('reveal').hidden = !split || +el('gap').value === 0
  for (const surface of surfaces) {
    surface.hidden = false
    const parent = surface.parentElement
    const s = surface.id === 'full' ? 1 : Math.min(parent.clientWidth * .88 / b.width, parent.clientHeight * .84 / b.height)
    surface.style.width = b.width * s + 'px'
    surface.style.height = b.height * s + 'px'
    const gap = surface.querySelector('.gap')
    gap.hidden = !split || +el('gap').value === 0
    gap.style.left = b.parts[0].width * s + 'px'
    gap.style.width = +el('gap').value * s + 'px'
    if (rect) {
      const img = surface.querySelector('img')
      Object.assign(img.style, { left: rect.x * s + 'px', top: rect.y * s + 'px', width: rect.width * s + 'px', height: rect.height * s + 'px' })
    }
  }
  el('zoom').max = Math.max(5, pose.zoom)
  el('zoom').value = pose.zoom
  el('percent').textContent = Math.round(pose.zoom * 100) + '%'
  el('x').value = pose.x
  el('y').value = pose.y
  for (const p of b.parts) {
    const row = document.createElement('div')
    row.textContent = (source ? name(p.tag) : t(({ left: 'Левая часть', right: 'Правая часть', featured: 'Иллюстрация' })[p.tag])) + ' · ' + p.width + ' × ' + b.height
    el('files').append(row)
  }
}
function changed() { clearResults(); message(''); render() }
function proportionalHeight() {
  if (source && autoHeight && Number.isFinite(box().width)) {
    const w = box().width
    el('height').value = Math.max(1, Math.min(8192, Math.floor(16000000 / w), Math.round(w * source.height / source.width)))
  }
}
function lock(value) {
  busy = value
  for (const id of [...geom, 'mode', 'colors', 'replace', 'choose', 'file']) el(id).disabled = busy
  render()
}
async function load(file) {
  if (!file || busy) return
  lock(true)
  message('Чтение файла…')
  let url
  try {
    if (file.size > 128 * 1024 ** 2) throw Error('Выберите файл меньше 128 МиБ.')
    const { type } = inspect(await file.arrayBuffer())
    if (type === 'gif' && !(await globalThis.ImageDecoder?.isTypeSupported('image/gif'))) throw Error('Для GIF нужен браузер с ImageDecoder, например Chrome или Edge.')
    url = URL.createObjectURL(file)
    const img = new Image()
    img.src = url
    await img.decode()
    if (img.naturalWidth * img.naturalHeight > 64000000) throw Error('Исходное изображение превышает 64 мегапикселя.')
    if (source) URL.revokeObjectURL(source.url)
    source = { file, type, url, width: img.naturalWidth, height: img.naturalHeight }
    url = null
    for (const surface of surfaces) surface.querySelector('img').src = source.url
    el('filename').textContent = file.name + ' · ' + source.width + ' × ' + source.height
    Object.assign(pose, { zoom: 1, x: 0, y: 0 })
    autoHeight = true
    proportionalHeight()
    changed()
    if (Math.round(box().width * source.height / source.width) > box().height) message('Высота ограничена для экспорта. Настройте масштаб или кадрирование.')
  } catch (e) { message(e.name === 'EncodingError' ? 'Браузер не смог прочитать изображение.' : e.message) }
  finally { if (url) URL.revokeObjectURL(url); lock(false); el('file').value = '' }
}
el('choose').onclick = el('replace').onclick = () => el('file').click()
el('file').onchange = e => load(e.target.files[0])
window.ondragover = e => { e.preventDefault(); document.body.classList.add('drag') }
window.ondragleave = e => { if (!e.relatedTarget) document.body.classList.remove('drag') }
window.ondrop = e => { e.preventDefault(); document.body.classList.remove('drag'); load(e.dataTransfer.files[0]) }
for (const id of [...geom, 'mode']) el(id).oninput = () => {
  if (id === 'height') autoHeight = false
  else proportionalHeight()
  changed()
  if (!valid()) message('Введите целые размеры в допустимых пределах. Площадь композиции — до 16 мегапикселей.')
}
el('colors').onchange = changed
el('zoom').oninput = e => { pose.zoom = +e.target.value; changed() }
for (const k of ['x', 'y']) el(k).onchange = () => { pose[k] = Math.round(el(k).valueAsNumber || 0); changed() }
function center(fill) {
  const b = box(), sx = b.width / source.width, sy = b.height / source.height
  Object.assign(pose, { x: 0, y: 0, zoom: fill ? Math.max(sx, sy) / Math.min(sx, sy) : 1 })
  changed()
}
el('fit').onclick = () => center(false)
el('fill').onclick = () => center(true)
el('reset').onclick = () => { autoHeight = true; proportionalHeight(); center(false) }
const canvas = surfaces[0]
canvas.onpointerdown = e => {
  if (busy || !source || !valid()) return
  canvas.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: pose.x, y: pose.y }
}
canvas.onlostpointercapture = () => { drag = null }
canvas.onpointermove = e => {
  if (!drag || drag.id !== e.pointerId || busy) return
  const factor = box().width / canvas.getBoundingClientRect().width
  pose.x = Math.round(drag.x + (e.clientX - drag.px) * factor)
  pose.y = Math.round(drag.y + (e.clientY - drag.py) * factor)
  changed()
}
canvas.onkeydown = e => {
  const move = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[e.key]
  if (!move || !source || busy || !valid()) return
  e.preventDefault()
  const step = e.shiftKey ? 10 : 1
  pose.x += move[0] * step
  pose.y += move[1] * step
  changed()
}

el('save').onclick = () => {
  if (busy || !source || !valid()) return
  clearResults()
  lock(true)
  message('Подготовка файлов…')
  const b = box()
  let worker
  function finish(msg) { worker?.terminate(); lock(false); message(msg) }
  try {
    worker = new Worker(new URL('./export.js', import.meta.url), { type: 'module' })
    worker.onerror = () => finish('Экспорт прерван. Попробуйте уменьшить высоту или открыть приложение в Chrome или Edge.')
    worker.onmessage = ({ data }) => {
      if (data.error) return finish(data.error)
      if (!data.blobs) return message('Экспорт · ' + data.progress + '%')
      data.blobs.forEach((blob, i) => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        results.push(a.href)
        a.download = name(b.parts[i].tag)
        a.dataset.bytes = blob.size
        labelDownload(a)
        el('downloads').append(a)
        a.click()
      })
      finish('Файлы готовы. Если браузер остановил загрузку, используйте ссылки под кнопкой сохранения.')
    }
    worker.postMessage({ file: source.file, type: source.type, box: b, rect: placement(b, source, pose), colors: +el('colors').value })
  } catch (e) { finish('Не удалось запустить экспорт. ' + e.message) }
}
new ResizeObserver(render).observe(el('stage'))
new ResizeObserver(render).observe(el('preview').parentElement)
render()
const viewer = el('viewer')
const reveal = el('reveal')
function showStrip(visible) {
  viewer.classList.toggle('show-strip', visible)
}
el('actual').onclick = () => viewer.showModal()
el('dismiss').onclick = () => viewer.close()
viewer.onclose = () => showStrip(false)
reveal.onpointerdown = event => {
  if (event.button !== 0) return
  reveal.setPointerCapture(event.pointerId)
  showStrip(true)
}
reveal.onpointerup = reveal.onlostpointercapture = reveal.onpointercancel = reveal.onblur = () => showStrip(false)
for (const type of ['keydown', 'keyup']) {
  reveal.addEventListener(type, event => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    showStrip(type === 'keydown')
  })
}
window.addEventListener('blur', () => showStrip(false))
function selectSection() {
  const guide = location.hash === '#guide'
  el('guide').hidden = !guide
  el('editor').hidden = guide
  for (const link of document.querySelectorAll('.tabs a')) {
    if (link.hash === (guide ? '#guide' : '#editor')) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('hashchange', selectSection)
selectSection()
el('copyTitle').onclick = async () => {
  const field = el('blankTitle')
  try {
    await navigator.clipboard.writeText(field.value)
    el('copyStatus').dataset.message = 'Символ скопирован.'
  } catch {
    field.focus()
    field.select()
    el('copyStatus').dataset.message = 'Символ выделен. Выберите «Копировать» в контекстном меню или нажмите Ctrl+C.'
  }
  el('copyStatus').textContent = t(el('copyStatus').dataset.message)
}

function labelDownload(link) {
  const size = (Number(link.dataset.bytes) / 1024).toLocaleString(language, { maximumFractionDigits: 1 })
  link.textContent = t('Скачать ') + link.download + ' · ' + size + t(' КиБ')
}

initLanguage(() => {
  render()
  message(currentMessage)
  el('copyStatus').textContent = t(el('copyStatus').dataset.message || '')
  for (const link of el('downloads').children) labelDownload(link)
})
