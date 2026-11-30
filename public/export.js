import { GIFEncoder, quantize, applyPalette } from './vendor/gifenc.esm.js'
import { zipFiles } from './zip.js'
import { gifTiming } from './media.js'

self.onmessage = async ({ data: { file, type, box, rect, colors, archiveNames } }) => {
  let decoder, bitmap
  try {
    const outputs = box.parts.map(part => {
      const canvas = new OffscreenCanvas(part.width, box.height)
      return { part, canvas, ctx: canvas.getContext('2d', { willReadFrequently: type === 'gif' }), encoder: type === 'gif' && GIFEncoder() }
    })
    let timing = { delays: [0] }
    if (type === 'gif') {
      const data = await file.arrayBuffer()
      timing = gifTiming(data)
      decoder = new ImageDecoder({ data, type: 'image/gif', preferAnimation: true })
      await decoder.tracks.ready
      await decoder.completed
      if (decoder.tracks.selectedTrack.frameCount !== timing.delays.length) throw Error('Не удалось восстановить все кадры GIF.')
    } else bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    for (let i = 0; i < timing.delays.length; i++) {
      const frame = decoder ? (await decoder.decode({ frameIndex: i })).image : bitmap
      try {
        for (const { part, ctx, canvas, encoder } of outputs) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(frame, rect.x - part.x, rect.y, rect.width, rect.height)
          if (encoder) {
            const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data
            const palette = quantize(rgba, colors - 1)
            const index = applyPalette(rgba, palette)
            // Reserve index zero for transparency, also used for frame disposal.
            palette.unshift([0, 0, 0])
            for (let j = 0; j < index.length; j++) index[j] = rgba[j * 4 + 3] < 128 ? 0 : index[j] + 1
            encoder.writeFrame(index, canvas.width, canvas.height, { palette, delay: timing.delays[i], repeat: timing.repeat, transparent: true, transparentIndex: 0, dispose: 2 })
          }
        }
      } finally { if (decoder) frame.close() }
      self.postMessage({ progress: Math.round(100 * (i + 1) / timing.delays.length) })
    }
    const blobs = []
    for (const { canvas, encoder } of outputs) {
      if (encoder) encoder.finish()
      blobs.push(encoder ? new Blob([encoder.bytesView()], { type: 'image/gif' }) : await canvas.convertToBlob({ type: 'image/png' }))
    }
    const archive = archiveNames ? await zipFiles(archiveNames, blobs) : null
    self.postMessage({ blobs, archive })
  } catch (error) {
    self.postMessage({ error: 'Ошибка экспорта. ' + error.message })
  } finally { decoder?.close(); bitmap?.close() }
}
