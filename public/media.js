// Inspect container headers before choosing a decoder. Animated PNG/WebP need separate encoders.
export function inspect(buffer) {
  const b = new Uint8Array(buffer)
  const view = new DataView(buffer)
  const str = (i, n) => String.fromCharCode(...b.subarray(i, i + n))
  if (str(0, 3) === 'GIF') return { type: 'gif' }
  if (b[0] === 255 && b[1] === 216) return { type: 'jpeg' }
  const png = b[0] === 137 && str(1, 3) === 'PNG'
  const webp = str(0, 4) === 'RIFF' && str(8, 4) === 'WEBP'
  if (!png && !webp) throw Error('Выберите PNG, JPEG, WebP или GIF.')
  for (let p = png ? 8 : 12; p + 8 <= b.length;) {
    const tag = str(p + (png ? 4 : 0), 4)
    if (tag === 'acTL' || tag === 'ANIM') throw Error('Для анимации выберите GIF. Анимированные PNG и WebP не поддерживаются.')
    const length = view.getUint32(p + (png ? 0 : 4), webp)
    p += png ? 12 + length : 8 + length + (length % 2)
  }
  return { type: png ? 'png' : 'webp' }
}

// Keep original centiseconds, including short delays normalized by browser decoders.
export function gifTiming(buffer) {
  const b = new Uint8Array(buffer)
  const table = flags => flags & 128 ? 3 * (2 << (flags & 7)) : 0
  let p = 13 + table(b[10]), delay = 0, repeat = -1
  const delays = []
  function skipBlocks() {
    while (p < b.length && b[p]) p += 1 + b[p]
    p++
  }
  while (p < b.length) {
    const marker = b[p++]
    if (marker === 0x3b && delays.length) return { delays, repeat }
    if (marker === 0x2c) {
      p += 10 + table(b[p + 8])
      skipBlocks()
      delays.push(delay)
      delay = 0
    } else if (marker === 0x21) {
      const ext = b[p++]
      if (ext === 0xf9) delay = 10 * (b[p + 2] + 256 * b[p + 3])
      const app = ext === 255 && String.fromCharCode(...b.subarray(p + 1, p + 12))
      if (['NETSCAPE2.0', 'ANIMEXTS1.0'].includes(app) && b[p + 12] === 3 && b[p + 13] === 1) repeat = b[p + 14] + 256 * b[p + 15]
      skipBlocks()
    } else break
  }
  throw Error('Повреждённая или неполная GIF-анимация.')
}
