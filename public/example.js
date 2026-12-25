// Two times the split canvas width, so fine lines survive the default crop.
export async function exampleFile() {
  const canvas = document.createElement('canvas')
  canvas.width = 1228
  canvas.height = 880
  const ctx = canvas.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 880)
  sky.addColorStop(0, '#101836')
  sky.addColorStop(0.65, '#754889')
  sky.addColorStop(1, '#ff9b78')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1228, 880)
  ctx.fillStyle = '#ffedcc'
  for (let i = 1; i <= 140; i++) {
    ctx.beginPath()
    ctx.arc(i * 571 % 1228, i * i * 13 % 510, 0.6 + i % 3 * 0.6, 0, 2 * Math.PI)
    ctx.fill()
  }
  const orb = ctx.createLinearGradient(0, 120, 0, 540)
  orb.addColorStop(0, '#ffefb0')
  orb.addColorStop(1, '#ff647f')
  ctx.fillStyle = orb
  ctx.beginPath()
  ctx.arc(788, 330, 210, 0, 2 * Math.PI)
  ctx.fill()

  // Each ribbon crosses the omitted strip at a different angle.
  const colors = ['#ee7492', '#953e80', '#473975', '#245889', '#187c91', '#103957', '#10223e']
  colors.forEach((color, i) => {
    const y = 395 + i * 64
    const ribbon = new Path2D()
    ribbon.moveTo(0, y)
    ribbon.bezierCurveTo(380, y - 410 + 96 * i, 760, y + 425 - 92 * i, 1228, y - 140)
    ribbon.lineTo(1228, 900)
    ribbon.lineTo(0, 900)
    ribbon.closePath()
    ctx.fillStyle = color
    ctx.fill(ribbon)
    ctx.strokeStyle = i % 2 ? '#ffbe92' : '#9ef4ed'
    ctx.lineWidth = 4
    ctx.stroke(ribbon)
    ctx.save()
    ctx.globalAlpha = 0.35
    ctx.lineWidth = 1.5
    for (let j = 0; j < 5; j++) {
      ctx.translate(0, 9)
      ctx.stroke(ribbon)
    }
    ctx.restore()
  })
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Не удалось создать пример.')
  return new File([blob], 'aurora.png', { type: 'image/png' })
}
