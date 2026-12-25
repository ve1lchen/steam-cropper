import test from 'node:test'
import assert from 'node:assert/strict'
import { initAnalytics } from '../public/analytics.js'

test('production-only fixed counts, bounded queue and blocked requests', async t => {
  const calls = []
  let release
  const gate = new Promise(resolve => { release = resolve })
  const window = {}
  window.top = window
  const location = new URL('http://localhost:4173/steam-cropper/')
  const globals = { window, location, localStorage: { getItem: () => null }, fetch(url, options) {
    calls.push({ url: new URL(url), options })
    if (calls.length === 1) return gate
    if (calls.length === 2) throw Error('blocked')
    return Promise.reject(Error('offline'))
  } }
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key])
  }
  initAnalytics()('image-loaded')
  location.href = 'https://ve1lchen.github.io/other/'
  initAnalytics()('export-start')
  assert.equal(calls.length, 0)
  location.href = 'https://ve1lchen.github.io/steam-cropper/?private=1'
  const count = initAnalytics()
  count('private.png')
  for (let i = 0; i < 50; i++) count('export-start')
  assert.equal(calls.length, 1)
  release()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls.length, 33)
  for (const [i, { url, options }] of calls.entries()) {
    assert.equal(url.origin + url.pathname, 'https://ve1lchen.goatcounter.com/count')
    assert.deepEqual(Object.fromEntries(url.searchParams), i
      ? { p: 'export-start', t: 'export-start', ns: 'true', e: 'true' }
      : { p: '/steam-cropper/', t: 'Steam Cropper', ns: 'true' })
    assert.equal(options.credentials, 'omit')
    assert.equal(options.referrerPolicy, 'no-referrer')
  }
})
