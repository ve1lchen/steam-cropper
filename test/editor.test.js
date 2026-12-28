import test from 'node:test'
import assert from 'node:assert/strict'
import { layout, placement, preset } from '../public/geometry.js'
import { gifTiming, inspect } from '../public/media.js'
import { GIFEncoder } from '../public/vendor/gifenc.esm.js'
import { exceedsLimit } from '../public/limits.js'
import { zipFiles } from '../public/zip.js'

test('split skips the gutter in a shared coordinate system', () => {
  const box = layout('split', 150)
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


test('featured fits a square at both height extremes', () => {
  for (const height of [1, 8192]) {
    const box = layout('featured', height)
    assert.deepEqual(box.parts, [{ tag: 'featured', x: 0, width: 630 }])
    const side = Math.min(height, 630)
    assert.deepEqual(placement(box, { width: 1, height: 1 }, { zoom: 1, x: 0, y: 0 }),
      { width: side, height: side, x: (630 - side) / 2, y: (height - side) / 2 })
  }
})

test('artwork limit is inclusive and binary (5 MiB)', () => {
  assert.deepEqual([4_999_999, 5_000_000, 5_000_668, 5_242_879, 5_242_880, 5_242_881].map(exceedsLimit), [false, false, false, false, false, true])
})

test('container signatures and animation errors', () => {
  const header = bytes => inspect(Uint8Array.from(Buffer.from(bytes, 'latin1')).buffer)
  const png = '\x89PNG\r\n\x1a\n'
  const webp = 'RIFF0000WEBP'
  for (const [bytes, type] of [[png,'png'],[webp,'webp'],['GIF89a','gif'],['\xff\xd8','jpeg']]) {
    assert.equal(header(bytes).type, type)
  }
  assert.throws(() => header(''), /JPEG/)
  assert.throws(() => header(png + '\0\0\0\0acTL'), /GIF/)
  assert.throws(() => header(webp + 'VP8X\x01\0\0\0abANIM0000'), /GIF/)
  assert.throws(() => gifTiming(new ArrayBuffer(13)), /GIF/)
})

test('stored ZIP has UTF-8 names, CRC32 and correct directory offsets', async () => {
  const names = ['лево.png', 'right.png']
  const zip = await zipFiles(names, [new Blob(['123456789']), new Blob(['b'])])
  const data = Buffer.from(await zip.arrayBuffer())
  const end = data.length - 22
  assert.equal(data.readUInt32LE(end), 0x06054b50)
  assert.equal(data.readUInt16LE(end + 10), 2)
  assert.equal(data.readUInt32LE(14), 0xcbf43926)
  let entry = data.readUInt32LE(end + 16)
  for (const name of names) {
    assert.equal(data.readUInt32LE(entry), 0x02014b50)
    const offset = data.readUInt32LE(entry + 42)
    assert.equal(data.readUInt32LE(offset), 0x04034b50)
    assert.equal(data.readUInt16LE(offset + 6), 0x800)
    const length = data.readUInt16LE(entry + 28)
    assert.equal(data.toString('utf8', offset + 30, offset + 30 + length), name)
    entry += 46 + length
  }
  assert.equal(entry, end)
})
