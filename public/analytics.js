// Use GoatCounter's /count endpoint directly. count.js adds screen and query data.
const events = new Set(['image-loaded', 'demo-loaded', 'export-start', 'export-success', 'export-cancel', 'export-error'])
const sitePath = '/steam-cropper/'

// Build q from constants only, never from the visitor's raw query string.
function landingCampaign(search) {
  const query = new URLSearchParams(search)
  const keys = ['utm_campaign', 'campaign', 'utm_source', 'ref', 'src', 'source']
  if (keys.reduce((n, key) => n + query.getAll(key).length, 0) !== 2) return
  if (query.get('utm_campaign') === 'steam_cropper_launch' && query.get('utm_source') === 'telegram') {
    return '?utm_campaign=steam_cropper_launch&utm_source=telegram'
  }
  if (query.get('ref') !== 'steam_guide') return
  if (query.get('campaign') === 'steam_cropper_launch') return '?campaign=steam_cropper_launch&ref=steam_guide'
  if (query.get('campaign') === 'promotion') return '?campaign=promotion&ref=steam_guide'
}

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
      if (path === sitePath) {
        const campaign = landingCampaign(location.search)
        if (campaign) params.set('q', campaign)
      } else params.set('e', 'true')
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
