import { exampleFile } from './example.js'
import { exceedsLimit } from './limits.js'
import { initAnalytics } from './analytics.js'
import { initLanguage, language, t, translatedMessage } from './i18n.js'
import { preset, layout, placement } from './geometry.js'
import { Playback } from './playback.js'
import { inspect, gifTiming } from './media.js'

const countEvent = initAnalytics()
const el = id => document.getElementById(id)
const surfaces = [el('surface'), el('preview'), el('full')]
const pose = { zoom: 1, x: 0, y: 0 }
let source, busy = false, autoHeight = true, results = [], drag
for (const key of ['left', 'right', 'gap']) el(key).value = preset[key]
el('height').value = 384

const frameCanvases = surfaces.map(surface => surface.querySelector('canvas'))
let player, history = [], cursor = -1
function snapshot() {
  const values = Object.fromEntries(['height', 'mode', 'colors'].map(key => [key, el(key).value]))
  return JSON.stringify({ values, pose, autoHeight })
}
function remember() {
  if (!source || busy || !valid()) return
  const state = snapshot()
  if (state !== history[cursor]) {
    history.splice(cursor + 1)
    history.push(state)
    if (history.length > 100) history.shift()
    cursor = history.length - 1
  }
  historyButtons()
}
function historyButtons() {
  el('undo').disabled = cursor <= 0 || busy
  el('redo').disabled = cursor >= history.length - 1 || busy
}
function restore(direction) {
  const state = history[cursor + direction]
  if (!state || busy || drag) return
  cursor += direction
  const saved = JSON.parse(state)
  Object.assign(pose, saved.pose)
  autoHeight = saved.autoHeight
  for (const [key, value] of Object.entries(saved.values)) el(key).value = value
  changed()
}
el('undo').onclick = () => restore(-1)
el('redo').onclick = () => restore(1)
document.addEventListener('keydown', event => {
  if (!source || busy || el('guide').hidden === false || el('viewer').open || !(event.ctrlKey || event.metaKey)) return
  if (event.target.matches('input[type=number]:focus')) return
  const key = event.key.toLowerCase()
  if (key !== 'z' && key !== 'y') return
  event.preventDefault()
  restore(key === 'y' || event.shiftKey ? 1 : -1)
})
function playbackLabels() {
  if (!player) return
  el('playPause').textContent = t(player.playing ? 'Пауза' : 'Воспроизвести')
  el('frameNumber').textContent = (player.index + 1) + ' / ' + player.timing.delays.length
}
el('playPause').onclick = () => {
  if (player.playing) player.pause()
  else {
    player.playing = true
    player.loops = 0
    player.show(player.index === player.timing.delays.length - 1 ? 0 : player.index)
  }
}
for (const [id, delta] of [['previous', -1], ['next', 1]]) el(id).onclick = () => {
  player.pause()
  player.show(player.index + delta)
}
el('guides').onchange = () => surfaces[0].classList.toggle('guides', el('guides').checked)
function box() {
  return layout(el('mode').value, el('height').valueAsNumber)
}
function valid() {
  return el('height').validity.valid && box().width * box().height <= 16000000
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
  el('sizeHelp').hidden = true
}
function name(tag) {
  return source.file.name.replace(/\.[^.]+$/, '') + '-' + tag + '.' + (source.type === 'gif' ? 'gif' : 'png')
}

function render() {
  el('sizeWarning').hidden = !source || !exceedsLimit(source.file.size)
  const split = el('mode').value === 'split'
  historyButtons()
  playbackLabels()
  el('sourceOptions').hidden = !source
  el('playback').hidden = !player
  el('zipOption').hidden = !split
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
  el('reveal').hidden = !split || preset.gap === 0
  for (const surface of surfaces) {
    surface.hidden = false
    const parent = surface.parentElement
    const s = surface.id === 'full' ? 1 : Math.min(parent.clientWidth * .88 / b.width, parent.clientHeight * .84 / b.height)
    surface.style.width = b.width * s + 'px'
    surface.style.height = b.height * s + 'px'
    const gap = surface.querySelector('.gap')
    gap.hidden = !split || preset.gap === 0
    gap.style.left = b.parts[0].width * s + 'px'
    gap.style.width = preset.gap * s + 'px'
    if (rect) {
      const visual = surface.querySelector(player ? 'canvas' : 'img')
      Object.assign(visual.style, { left: rect.x * s + 'px', top: rect.y * s + 'px', width: rect.width * s + 'px', height: rect.height * s + 'px' })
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
  for (const id of ['height', 'mode', 'colors', 'replace', 'choose', 'example', 'file', 'keepCrop', 'zip', 'previous', 'next', 'playPause']) el(id).disabled = busy
  render()
}
async function load(file, demo = false) {
  if (busy || (demo ? source : !file)) return
  lock(true)
  message('Чтение файла…')
  let url, decoder
  try {
    if (demo) file = await exampleFile()
    if (file.size > 128 * 1024 ** 2) throw Error('Выберите файл меньше 128 МиБ.')
    const buffer = await file.arrayBuffer()
    const { type } = inspect(buffer)
    if (type === 'gif' && !(await globalThis.ImageDecoder?.isTypeSupported('image/gif'))) throw Error('Для GIF нужен браузер с ImageDecoder, например Chrome или Edge.')
    url = URL.createObjectURL(file)
    const img = new Image()
    img.src = url
    await img.decode()
    if (img.naturalWidth * img.naturalHeight > 64000000) throw Error('Исходное изображение превышает 64 мегапикселя.')
    const keep = source && el('keepCrop').checked && valid()
    let timing
    if (type === 'gif') {
      timing = gifTiming(buffer)
      const scale = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight))
      decoder = new ImageDecoder({ data: buffer, type: 'image/gif', preferAnimation: true,
        desiredWidth: Math.max(1, Math.round(img.naturalWidth * scale)), desiredHeight: Math.max(1, Math.round(img.naturalHeight * scale)) })
      await decoder.completed
      await decoder.tracks.ready
      if (decoder.tracks.selectedTrack.frameCount !== timing.delays.length) throw Error('Не удалось восстановить все кадры GIF.')
    }
    player?.close()
    player = decoder && new Playback(decoder, timing, frameCanvases, playbackLabels, message)
    decoder = null
    if (source) URL.revokeObjectURL(source.url)
    source = { file, type, url, width: img.naturalWidth, height: img.naturalHeight }
    url = null
    for (const surface of surfaces) {
      const img = surface.querySelector('img')
      img.hidden = !!player
      if (player) img.removeAttribute('src')
      else img.src = source.url
      surface.querySelector('canvas').hidden = !player
    }
    player?.show(0)
    el('filename').textContent = file.name + ' · ' + source.width + ' × ' + source.height
    if (!keep) {
      Object.assign(pose, { zoom: 1, x: 0, y: 0 })
      autoHeight = true
      proportionalHeight()
    } else autoHeight = false
    history = [snapshot()]
    cursor = 0
    changed()
    countEvent(demo ? 'demo-loaded' : 'image-loaded')
    if (demo) el('surface').focus({ preventScroll: true })
    if (!keep && Math.round(box().width * source.height / source.width) > box().height) message('Высота ограничена для экспорта. Настройте масштаб или кадрирование.')
  } catch (e) { message(e.name === 'EncodingError' ? 'Браузер не смог прочитать изображение.' : e.message) }
  finally { decoder?.close(); if (url) URL.revokeObjectURL(url); lock(false); el('file').value = '' }
}
el('example').onclick = () => load(null, true)
el('choose').onclick = el('replace').onclick = () => el('file').click()
el('file').onchange = e => load(e.target.files[0])
window.ondragover = e => { e.preventDefault(); document.body.classList.add('drag') }
window.ondragleave = e => { if (!e.relatedTarget) document.body.classList.remove('drag') }
window.ondrop = e => { e.preventDefault(); document.body.classList.remove('drag'); load(e.dataTransfer.files[0]) }
for (const id of ['height', 'mode']) el(id).oninput = () => {
  if (id === 'height') autoHeight = false
  else proportionalHeight()
  changed()
  if (!valid()) message('Введите целые размеры в допустимых пределах. Площадь композиции — до 16 мегапикселей.')
}
for (const id of ['height', 'mode', 'zoom']) el(id).onchange = remember
el('colors').onchange = () => { changed(); remember() }
el('zoom').oninput = e => { pose.zoom = +e.target.value; changed() }
for (const k of ['x', 'y']) el(k).onchange = () => { pose[k] = Math.round(el(k).valueAsNumber || 0); changed(); remember() }
function center(fill) {
  const b = box(), sx = b.width / source.width, sy = b.height / source.height
  Object.assign(pose, { x: 0, y: 0, zoom: fill ? Math.max(sx, sy) / Math.min(sx, sy) : 1 })
  changed()
  remember()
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
canvas.onlostpointercapture = () => { drag = null; remember() }
canvas.onpointermove = e => {
  if (!drag || drag.id !== e.pointerId || busy) return
  const factor = box().width / canvas.getBoundingClientRect().width
  pose.x = Math.round(drag.x + (e.clientX - drag.px) * factor)
  pose.y = Math.round(drag.y + (e.clientY - drag.py) * factor)
  if (el('snap').checked) {
    if (Math.abs(pose.x) <= 6 * factor) pose.x = 0
    if (Math.abs(pose.y) <= 6 * factor) pose.y = 0
  }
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
  remember()
}

el('save').onclick = () => {
  if (busy || !source || !valid()) return
  clearResults()
  lock(true)
  message('Подготовка файлов…')
  const b = box()
  let worker
  const cancel = el('cancel')
  let finished = false
  function finish(msg, event = 'export-error') {
    if (finished) return
    finished = true
    countEvent(event)
    worker?.terminate()
    cancel.onclick = null
    const restoreFocus = document.activeElement === cancel
    cancel.hidden = true
    lock(false)
    message(msg)
    if (restoreFocus) el('save').focus()
  }
  cancel.hidden = false
  cancel.onclick = () => finish('Экспорт отменён.', 'export-cancel')
  cancel.focus({ preventScroll: true })
  try {
    worker = new Worker(new URL('./export.js', import.meta.url), { type: 'module' })
    worker.onmessageerror = worker.onerror = () => finish('Экспорт прерван. Попробуйте уменьшить высоту или открыть приложение в Chrome или Edge.')
    worker.onmessage = ({ data }) => {
      if (finished) return
      if (data.error) return finish(data.error)
      if (!data.blobs) return message('Экспорт · ' + data.progress + '%')
      const files = data.blobs.map((blob, i) => ({ blob, filename: name(b.parts[i].tag) }))
      if (data.archive) files.unshift({ blob: data.archive, filename: source.file.name.replace(/\.[^.]+$/, '') + '-showcase.zip' })
      files.forEach(({ blob, filename }, i) => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        results.push(a.href)
        a.download = filename
        a.dataset.bytes = blob.size
        if (blob !== data.archive) a.dataset.limit = exceedsLimit(blob.size) ? 'over' : 'ok'
        labelDownload(a)
        el('downloads').append(a)
        if (!data.archive || i === 0) a.click()
      })
      el('sizeHelp').hidden = !data.blobs.some(blob => exceedsLimit(blob.size))
      labelHelp()
      finish('Файлы готовы. Если браузер остановил загрузку, используйте ссылки под кнопкой сохранения.', 'export-success')
    }
    worker.postMessage({ file: source.file, type: source.type, box: b, rect: placement(b, source, pose), archiveNames: b.parts.length === 2 && el('zip').checked ? b.parts.map(p => name(p.tag)) : null, colors: +el('colors').value })
    countEvent('export-start')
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
  const size = Number(link.dataset.bytes).toLocaleString(language)
  link.textContent = t('Скачать ') + link.download + ' · ' + size + t(' байт')
  if (link.dataset.limit) {
    link.textContent += ' · ' + t(link.dataset.limit === 'over' ? 'Превышен лимит 5 МБ' : 'В пределах 5 МБ')
  }
}

function labelHelp() {
  const help = el('sizeHelp')
  if (!help.hidden) help.textContent = t(source.type === 'gif'
    ? 'Уменьшите палитру GIF или высоту и сохраните снова.'
    : 'Уменьшите высоту и сохраните снова.')
}

initLanguage(() => {
  render()
  message(currentMessage)
  labelHelp()
  el('copyStatus').textContent = t(el('copyStatus').dataset.message || '')
  for (const link of el('downloads').children) labelDownload(link)
})
