// ZIP "store" is sufficient for already-compressed GIF and PNG assets.
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0)
  return value
})

export async function zipFiles(names, blobs) {
  const local = [], central = []
  let offset = 0, centralSize = 0
  for (const [i, blob] of blobs.entries()) {
    const name = new TextEncoder().encode(names[i])
    let crc = 0xffffffff
    for (const byte of new Uint8Array(await blob.arrayBuffer())) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8)
    const header = new DataView(new ArrayBuffer(30))
    header.setUint32(0, 0x04034b50, true)
    header.setUint16(4, 20, true)
    header.setUint16(6, 0x800, true)
    header.setUint16(12, 33, true) // 1980-01-01
    header.setUint32(14, ~crc, true)
    header.setUint32(18, blob.size, true)
    header.setUint32(22, blob.size, true)
    header.setUint16(26, name.length, true)
    local.push(header.buffer, name, blob)

    const entry = new DataView(new ArrayBuffer(46))
    entry.setUint32(0, 0x02014b50, true)
    entry.setUint16(4, 20, true)
    new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(header.buffer, 4))
    entry.setUint32(42, offset, true)
    central.push(entry.buffer, name)
    centralSize += 46 + name.length
    offset += 30 + name.length + blob.size
  }
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, blobs.length, true)
  end.setUint16(10, blobs.length, true)
  end.setUint32(12, centralSize, true)
  end.setUint32(16, offset, true)
  return new Blob([...local, ...central, end.buffer], { type: 'application/zip' })
}
