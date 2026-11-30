import test from 'node:test'
import assert from 'node:assert/strict'
import { layout, placement, preset } from '../public/geometry.js'
import { gifTiming } from '../public/media.js'
import { GIFEncoder } from '../public/vendor/gifenc.esm.js'

test('split skips the gutter in a shared coordinate system', () => {
  const box = layout('split', preset, 150)
  assert.equal(box.parts[1].x, preset.left + preset.gap)
  assert.equal(box.width, box.parts[1].x + preset.right)
  const rect = placement(box, { width: box.width, height: 150 }, { zoom: 2, x: 5, y: -3 })
  assert.equal(rect.x, 5 - box.width / 2)
  assert.equal(rect.y, -78)
})

test('preserves zero delay, local color tables and finite or absent loops', () => {
  for (const repeat of [-1, 0, 3]) {
    const encoder = GIFEncoder()
    for (const delay of [0, 10, 230]) {
      encoder.writeFrame(new Uint8Array([0]), 1, 1, { palette: [[0,0,0],[255,255,255]], delay, repeat })
    }
    encoder.finish()
    assert.deepEqual(gifTiming(encoder.bytes().buffer), { delays: [0,10,230], repeat })
  }
})

