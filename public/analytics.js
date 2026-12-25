// Use GoatCounter's /count endpoint directly. count.js adds screen and query data.
const events = new Set(['image-loaded', 'demo-loaded', 'export-start', 'export-success', 'export-cancel', 'export-error'])
const sitePath = '/steam-cropper/'

export function initAnalytics() {
  if (location.origin !== 'https://ve1lchen.github.io' || !location.pathname.startsWith(sitePath)) return () => {}
  try {
    if (window !== window.top || localStorage.getItem('skipgc') === 't') return () => {}
  } catch { return () => {} }

  const pending = []
  let sending = false
  async function drain() {
    sending = true
    while (pending.length) {
      const path = pending.shift()
      const params = new URLSearchParams({ p: path, t: path === sitePath ? 'Steam Cropper' : path, ns: 'true' })
      if (path !== sitePath) params.set('e', 'true')
      try {
        await fetch('https://ve1lchen.goatcounter.com/count?' + params, {
          mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer',
          cache: 'no-store', keepalive: true,
        })
      } catch { /* A blocked counter must never interrupt editing. */ }
    }
    sending = false
  }
  pending.push(sitePath)
  drain()
  return event => {
    if (!events.has(event) || pending.length >= 32) return
    pending.push(event)
    if (!sending) drain()
  }
}
