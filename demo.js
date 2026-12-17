import { vessel, polygon } from './fleet.js'
import { builds } from './builds.js'

// A short, input-free demonstration in the build picker.
export function demo(canvas, time) {
  const c = canvas.getContext('2d'),
    build = canvas.dataset.id,
    col = builds[build].color
  const t = time % 4
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 320, 111)
  const draw = (x, ghost = false) => {
    c.save()
    c.translate(x, 81)
    c.globalAlpha = ghost ? 0.57 : 1
    c.scale(0.68, 0.68)
    vessel(c, { build, model: 0, equipment: [], mode: 0 }, time)
    c.restore()
  }
  const beam = (x, y, w) => {
    c.fillStyle = col + '44'
    c.fillRect(x - 4 * w, 15, w * 8, y - 15)
    c.fillStyle = col
    c.fillRect(x - w, 15, w * 2, y - 15)
    c.fillStyle = '#ffffff'
    c.fillRect(x - 0.6, 15, 1.2, y - 15)
  }
  for (let x = 32; x < 320; x += 32) {
    const y = 13 + Math.sin(x + time * 3) * 3
    polygon(
      c,
      [x - 9, y, x - 4, y - 9, x + 6, y - 7, x + 9, y + 4, x, y + 10, x - 8, y + 6],
      '#28507a',
      '#62a6be',
    )
    polygon(c, [x - 5, y - 2, x + 1, y - 6, x + 4, y + 1, x - 2, y + 5], col)
  }
  const shift = Math.sin((Math.PI / 2) * t)
  if (build === 'echo') {
    const x = 160 + 104 * shift
    if (Math.abs(shift) > 0.18) {
      beam(320 - x, 76, 1)
      draw(320 - x, true)
    }
    beam(x, 76, 1)
    draw(x)
  } else {
    const leg = t % 2
    const move = Math.min(1, leg * 1.7)
    const x = 160 + (t < 2 ? 1 : -1) * (move * 192 - 96)
    if (build === 'lancer') {
      if (leg > 0.69 && leg < 1.18) beam(x, 82, 5)
      c.fillStyle = col
      c.fillRect(64, 51, 192 * (leg < 0.7 ? move : 0), 2)
    } else {
      const anchor = t < 2 === leg < 1.45 ? 64 : 256
      beam(anchor, 47, 1.3)
      polygon(
        c,
        [anchor - 11, 44, anchor, 36, anchor + 11, 44, anchor + 9, 54, anchor - 9, 54],
        '#13263c',
        col,
        2,
      )
      c.fillStyle = col
      c.fillRect(anchor - 4, 42, 8, 6)
    }
    beam(x, 70, 1)
    draw(x)
  }
}
