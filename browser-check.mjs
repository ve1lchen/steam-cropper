import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { GIFEncoder } from './public/vendor/gifenc.esm.js'
import { gifTiming } from './public/media.js'

const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('http://127.0.0.1:4173/#editor')
  await page.selectOption('#language', 'en')
  assert.equal(await page.locator('script[data-goatcounter]').count(), 0)
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 614
    canvas.height = 4096
    const ctx = canvas.getContext('2d')
    const pixels = ctx.createImageData(canvas.width, canvas.height)
    for (let i = 0; i < pixels.data.length; i += 65536) {
      crypto.getRandomValues(pixels.data.subarray(i, i + 65536))
    }
    ctx.putImageData(pixels, 0, 0)
    return canvas.toDataURL().split(',')[1]
  })
  async function load(name, mimeType, buffer) {
    await page.setInputFiles('#file', { name, mimeType, buffer })
    await page.waitForFunction(name => document.querySelector('#filename').textContent.includes(name), name)
  }
  async function cancel(afterProgress = false) {
    await page.evaluate(afterProgress => {
      const stop = () => document.querySelector('#cancel').click()
      if (afterProgress) {
        const observer = new MutationObserver(() => {
          if (document.querySelector('#status').textContent.includes('%')) {
            observer.disconnect()
            stop()
          }
        })
        observer.observe(document.querySelector('#status'), { childList: true })
      }
      document.querySelector('#save').click()
      if (!afterProgress) stop()
    }, afterProgress)
    await page.waitForSelector('#cancel', { state: 'hidden' })
    assert.equal(await page.textContent('#status'), 'Export canceled.')
    assert.equal(await page.isEnabled('#save'), true)
    assert.equal(await page.locator('#downloads a').count(), 0)
  }
  async function save() {
    const download = page.waitForEvent('download')
    await page.click('#save')
    return (await download).suggestedFilename()
  }
  await page.setViewportSize({ width: 360, height: 800 })
  await page.selectOption('#language', 'ru')
  const demo = page.getByRole('button', { name: 'Попробовать пример' })
  assert.ok(await demo.isVisible())
  assert.ok(await page.locator('#empty').evaluate(el => {
    const box = el.getBoundingClientRect()
    const stage = el.parentElement.getBoundingClientRect()
    return box.top >= stage.top && box.bottom <= stage.bottom && box.width <= stage.width
  }))
  await page.selectOption('#language', 'en')
  await page.getByRole('button', { name: 'Try an example' }).press('Enter')
  await page.waitForFunction(() => !document.querySelector('#save').disabled)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'surface')
  assert.equal(await save(), 'aurora-showcase.zip')
  assert.equal(await page.locator('#downloads a').count(), 3)
  await page.selectOption('#mode', 'featured')
  await cancel()
  assert.equal(await save(), 'aurora-featured.png')
  await page.selectOption('#mode', 'split')
  await page.setViewportSize({ width: 1280, height: 720 })
  await load('noise.png', 'image/png', Buffer.from(png, 'base64'))
  assert.equal(await page.isHidden('#example'), true)
  for (const height of ['0','8193','1','8192','4096']) {
    await page.fill('#height', height)
    assert.equal(await page.isEnabled('#save'), +height >= 1 && +height <= 8192)
  }
  await cancel(true)
  assert.equal(await save(), 'noise-showcase.zip')
  const links = page.locator('#downloads a')
  assert.deepEqual(await links.evaluateAll(items => items.map(a => a.dataset.limit || '-')), ['-', 'over', 'ok'])
  assert.match(await page.textContent('#sizeHelp'), /height/)
  await page.selectOption('#language', 'ru')
  assert.match(await links.nth(1).textContent(), /Превышен/)
  await page.selectOption('#language', 'en')
  await page.selectOption('#mode', 'featured')
  await page.fill('#height', '125')
  assert.equal(await save(), 'noise-featured.png')
  assert.equal(await page.isHidden('#sizeHelp'), true)
  const encoder = GIFEncoder()
  for (const delay of [10, 230]) {
    encoder.writeFrame(new Uint8Array([0,1]), 2, 1, { palette: [[255,0,0],[0,255,0]], delay, repeat: 3 })
  }
  encoder.finish()
  await load('loop.gif', 'image/gif', Buffer.from(encoder.bytes()))
  await cancel()
  assert.equal(await save(), 'loop-featured.gif')
  const bytes = await links.evaluate(async a => Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer())))
  assert.deepEqual(gifTiming(Uint8Array.from(bytes).buffer), { delays: [10,230], repeat: 3 })
  assert.deepEqual(errors, [])
  console.log('Chrome export checks passed')
} finally {
  await browser.close()
}
