// Only the number of completed exports is buffered while count.js loads.
export function initAnalytics() {
  const sitePath = '/steam-cropper/'
  if (location.origin !== 'https://ve1lchen.github.io' || !location.pathname.startsWith(sitePath)) return () => {}

  const script = document.createElement('script')
  script.async = true
  script.referrerPolicy = 'no-referrer'
  script.dataset.goatcounter = 'https://ve1lchen.goatcounter.com/count'
  script.dataset.goatcounterSettings = JSON.stringify({
    path: sitePath, title: 'Steam Cropper', referrer: '', no_events: true,
  })
  script.src = 'https://gc.zgo.at/count.js'

  let loading = true
  let pending = 0
  function countExport() {
    if (loading) {
      pending++
      return
    }
    try {
      window.goatcounter?.count?.({
        path: 'export-success', title: 'export-success', event: true, no_session: true, referrer: '',
      })
    } catch { /* Analytics is optional. */ }
  }
  script.onload = () => {
    loading = false
    for (let i = 0; i < pending; i++) countExport()
    pending = 0
  }
  script.onerror = () => { loading = false; pending = 0 }
  try { document.head.append(script) } catch { script.onerror() }
  return countExport
}
