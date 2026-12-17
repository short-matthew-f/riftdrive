import { builds } from './builds.js'
import { glow } from './vista.js'

const image = (path) => {
  const i = new Image()
  i.src = path
  return i
}
const classic = image('ship.svg')
export const carrier = image('carrier.svg')
export const paints = [
  '#5efffa',
  '#ff994a',
  '#ed8aff',
  '#92ff7d',
  '#ffd65a',
  '#ff539d',
  '#aab6ff',
  '#ff583a',
  '#18ffe7',
  '#fff4ae',
]
export function polygon(c, points, fill, stroke, width = 1) {
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
export function drone(c, x, y, col = '#73fff5', s = 1) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  glow(c, 0, 0, 15, col + '92')
  polygon(c, [-11, 6, -10, -6, -4, -1, 0, -6, 4, -1, 10, -6, 11, 6, 4, 3, 0, 6, -4, 3], '#334469', col)
  polygon(c, [0, -3, 3, 0, 0, 3, -3, 0], col)
  c.restore()
}
const wings = [
  [4, -9, 18, 0, 25, 17, 7, 10],
  [6, -11, 14, -15, 20, -13, 23, 13, 13, 19, 8, 12],
  [3, -15, 8, -7, 16, -18, 15, 12, 6, 21],
  [4, -13, 19, -14, 24, -6, 24, 14, 18, 19, 6, 14],
  [5, -10, 15, -13, 24, -6, 18, 11, 7, 17],
  [5, -6, 22, -23, 20, 3, 30, 12, 12, 8, 6, 18],
  [3, -16, 11, -2, 24, 11, 9, 6, 4, 20],
  [3, -13, 14, -21, 10, -9, 23, 0, 20, 12, 7, 17],
]
export function vessel(c, g, t) {
  const model = g.model
  const col = g.paint ? paints[g.paint] : (builds[g.build]?.color ?? '#56ecff')
  const dark = '#0a122d'
  for (const d of [-1, 1]) {
    const h = 31 + Math.cos(34 * t) * 3 + (g.mode === 2 ? 10 : 0) + (g.boostTime ? 21 : 0)
    if (g.paint >= 7) {
      const second = ['#ffd65a', '#dd59ff', '#68f6ff'][g.paint - 7]
      polygon(c, [d * 17, -5, d * 32, -16, d * 28, 2, d * 21, 16], second + '55', second, 1.2)
      polygon(c, [d * 11, 10, d * 14, h + 8, d * 7, 11], second)
      if (g.paint === 9) {
        polygon(c, [d * 24, 2, d * 35, -5, d * 28, 21], col + '99', col)
        glow(c, d * 25, 4, 13, '#ffbc4099')
      }
    }
    polygon(c, [d * 10 - 3, 12, d * 10, h, d * 10 + 3, 12], col)
    glow(c, d * 10, 17, 15, col)
  }
  if (model === 0 && !g.build && classic.naturalWidth) c.drawImage(classic, -28, -28, 56, 67.2)
  else {
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      polygon(c, wings[model], '#6076a6', dark, 1.6)
      polygon(c, [6, -5, model === 2 ? 14 : 20, 0, 11, 13, 5, 9], col)
      polygon(c, [8, -3, 11, -10, 13, -4, 14, 13, 10, 16, 7, 10], '#d3edff', dark)
      polygon(c, [8, 2, 13, -1, 14, 5, 9, 8], col)
      if (model === 5) {
        c.fillStyle = col
        c.fillRect(17, -17, 2, 17)
      }
      if (model === 3 || model === 4) polygon(c, [16, -6, 20, -5, 21, 8, 15, 10], dark, col, 1.5)
      if (model === 7) {
        c.strokeStyle = col
        c.lineWidth = 1.6
        c.beginPath()
        c.arc(0, 0, 22, -1.1, 0.9)
        c.stroke()
      }
      c.restore()
    }
    polygon(c, [0, -25, 8, -5, 6, 13, 0, 18, -6, 13, -8, -5], '#d3ebff', dark, 1.5)
    polygon(c, [0, -23, 7, -4, 6, 13, 0, 16], '#6786aa')
    polygon(c, [0, -16, 5, 1, 0, 7, -5, 1], col, dark, 2)
    polygon(c, [0, -12, 0, 0, -3, 1], '#ffffff')
    polygon(c, [-4, 8, 0, 11, 4, 8, 0, 14], col)
    if (model === 1)
      for (let j = 0; j < 5; j++)
        polygon(
          c,
          [
            -j * 1.9,
            -32 + j * 4,
            j * 1.9,
            -34 + j * 4,
            j * 1.9 + 2,
            -30 + j * 4,
            -j * 1.9 - 2,
            -28 + j * 4,
          ],
          (Math.floor(t * 12) + j) % 2 ? col : '#ffe3a1',
          dark,
          0.7,
        )
  }
  if (g.build)
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      const edge = builds[g.build].color
      if (g.build === 'echo') {
        polygon(c, [11, -3, 27, -20, 23, 2, 31, 18, 16, 10], '#492b80', edge, 1.4)
        polygon(c, [16, 0, 24, -12, 20, 4, 25, 12], '#ecd8ff')
        polygon(c, [29, -6, 33, 0, 30, 5, 27, 0], edge)
      } else if (g.build === 'lancer') {
        polygon(c, [9, -9, 14, -32, 17, -5, 24, 19, 11, 11], '#a54c25', edge)
        polygon(c, [11, 0, 14, -26, 15, 0], '#fff2ca')
        polygon(c, [5, 4, 21, 20, 12, 16], edge)
      } else {
        polygon(c, [11, -13, 23, -14, 28, -7, 27, 10, 19, 16, 10, 8], '#175262', edge)
        polygon(c, [13, -10, 22, -10, 25, -4, 22, 7, 13, 6], '#c2e9ee', dark)
        polygon(c, [14, -3, 22, -3, 20, 4, 15, 4], dark)
        c.fillStyle = edge
        c.fillRect(16, -1, 4, 2)
        c.fillRect(17, -21, 3, 10)
      }
      c.restore()
    }
  if (g.paint || g.equipment.length) {
    glow(c, 0, 2, 17, col + '9a')
    c.strokeStyle = col
    c.lineWidth = 2
    for (const d of [-1, 1]) {
      c.beginPath()
      c.moveTo(d * 7, 4)
      c.lineTo(d * 13, 1)
      c.stroke()
    }
  }
  for (const [i, id] of g.equipment.entries()) {
    const x = i === 2 ? 0 : i === 0 ? -17 : 17
    const color = ['#ffcf53', '#75f4ff', '#ff6753', '#99aaff', '#80ff96', '#cd8eff', '#fff586', '#b5ffd6'][
      id
    ]
    glow(c, x, 8, 10, color)
    polygon(c, [x - 4, 8, x, 2, x + 4, 8, x, 13], color, dark)
  }
}
