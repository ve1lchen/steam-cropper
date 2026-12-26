import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

// Serve only local modules under a simulated production origin. No outbound requests.
const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  const base = 'https://ve1lchen.github.io/steam-cropper/'
  const counts = []
  const hits = []
  const unexpected = []
  await page.route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin + url.pathname === 'https://ve1lchen.goatcounter.com/count') {
      hits.push([...url.searchParams])
      counts.push(url.searchParams.get('p'))
      if (req.headers().referer || req.headers().cookie) unexpected.push(req.url())
      return route.fulfill({ body: '' })
    }
    if (req.url().startsWith(base)) {
      const file = url.pathname.slice(new URL(base).pathname.length) || 'index.html'
      if (/^(?:vendor\/)?[\w.-]+\.(html|js|css|png)$/.test(file)) return route.fulfill({ path: 'public/' + file })
    }
    if (!url.pathname.endsWith('favicon.ico')) unexpected.push(req.url())
    return route.abort()
  })
  const telegram = '?utm_campaign=steam_cropper_launch&utm_source=telegram'
  const guide = '?campaign=steam_cropper_launch&ref=steam_guide'
  const legacy = '?campaign=promotion&ref=steam_guide'
  for (const [search, expected] of [
    ['', null], ['?private=secret', null], ['?campaign=unknown&ref=steam_guide', null],
    [guide + '&ref=other', null], [telegram + '&source=other', null],
    [guide, guide], [legacy, legacy], [telegram, telegram],
    ['?ref=steam_guide&private=secret&campaign=promotion', legacy],
    [telegram + '&private=secret#editor', telegram],
  ]) {
    const visit = page.waitForResponse(r => r.url().startsWith('https://ve1lchen.goatcounter.com/count?'))
    await page.goto(base + search)
    await visit
    const fields = { p: '/steam-cropper/', t: 'Steam Cropper', ns: 'true' }
    if (expected) fields.q = expected
    assert.deepEqual(hits.splice(0), [Object.entries(fields)])
    assert.deepEqual(counts.splice(0), ['/steam-cropper/'])
  }
  await page.selectOption('#language', 'en')
  await page.setInputFiles('#file', { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from([137,80,78,71]) })
  await page.waitForFunction(() => !document.querySelector('#file').disabled)
  assert.equal(await page.isEnabled('#save'), false)
  await page.click('#example')
  await page.waitForFunction(() => !document.querySelector('#save').disabled)
  await page.setInputFiles('#file', { name: 'valid.png', mimeType: 'image/png', buffer: await readFile('public/showcase.png') })
  await page.waitForFunction(() => !document.querySelector('#save').disabled)
  await page.evaluate(() => {
    const RealWorker = window.Worker
    const save = () => document.querySelector('#save').click()
    let worker
    window.Worker = class {
      constructor() { worker = this }
      postMessage() {}
      terminate() {}
    }
    save()
    const canceled = worker
    document.querySelector('#cancel').click()
    save()
    canceled.onmessage({ data: { blobs: [] } })
    canceled.onerror()
    worker.onmessage({ data: { error: 'private error' } })
    worker.onerror()
    worker.onmessage({ data: { blobs: [] } })
    window.Worker = class { constructor() { throw Error('blocked') } }
    save()
    window.Worker = RealWorker
  })
  const completed = page.waitForResponse(response => response.url().includes('p=export-success'))
  await Promise.all([page.waitForEvent('download'), page.click('#save')])
  await page.waitForFunction(() => !document.querySelector("#save").disabled)
  await completed
  assert.deepEqual(counts, ['demo-loaded', 'image-loaded', 'export-start', 'export-cancel',
    'export-start', 'export-error', 'export-error', 'export-start', 'export-success'])
  assert.deepEqual(hits, counts.map(path => Object.entries({ p: path, t: path, ns: 'true', e: 'true' })))
  assert.deepEqual(unexpected, [])
  console.log('Mocked GoatCounter checks passed')
} finally {
  await browser.close()
}
