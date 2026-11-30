// The editor owns playback so the paused frame is the frame visible on screen.
export class Playback {
  constructor(decoder, timing, canvases, update, fail) {
    Object.assign(this, { decoder, timing, canvases, update, fail })
    this.index = 0
    this.playing = true
    this.generation = 0
    this.loops = 0
  }

  async show(index) {
    clearTimeout(this.timer)
    const generation = ++this.generation
    const count = this.timing.delays.length
    try {
      const { image } = await this.decoder.decode({ frameIndex: (index + count) % count })
      try {
        if (generation !== this.generation) return
        this.index = (index + count) % count
        for (const canvas of this.canvases) {
          if (canvas.width !== image.displayWidth) canvas.width = image.displayWidth
          if (canvas.height !== image.displayHeight) canvas.height = image.displayHeight
          const ctx = canvas.getContext('2d')
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(image, 0, 0)
        }
      } finally { image.close() }
      this.update()
      if (this.playing) this.timer = setTimeout(() => {
        if (this.index === count - 1 && this.timing.repeat !== 0 && ++this.loops > Math.max(0, this.timing.repeat)) {
          this.pause()
        } else this.show(this.index + 1)
      }, Math.max(20, this.timing.delays[this.index]))
    } catch (error) {
      if (generation === this.generation) { this.pause(); this.fail(error.message) }
    }
  }

  pause() {
    this.playing = false
    clearTimeout(this.timer)
    this.generation++
    this.update()
  }

  close() {
    clearTimeout(this.timer)
    this.generation++
    this.decoder.close()
    for (const canvas of this.canvases) canvas.width = canvas.height = 1
  }
}
