export const preset = Object.freeze({ featured: 630, left: 506, right: 100, gap: 8 })
export function layout(mode, height) {
  const { left, right, gap } = preset
  const split = mode === 'split'
  const parts = split ? [{ tag: 'left', x: 0, width: left }, { tag: 'right', x: left + gap, width: right }] : [{ tag: 'featured', x: 0, width: preset.featured }]
  return { width: split ? left + gap + right : preset.featured, height, parts }
}
export function placement(box, source, pose) {
  const scale = Math.min(box.width / source.width, box.height / source.height) * pose.zoom
  const width = source.width * scale
  const height = source.height * scale
  return { width, height, x: (box.width - width) / 2 + pose.x, y: (box.height - height) / 2 + pose.y }
}
