// Layered vector sky, rendered once per resize.
export function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
export function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function sky(c, w, h, inside = false, sector = 1) {
  const rand = random(418 + sector * 129)
  const index = (sector - 1) % 10
  const tint = [
    '#309fe8',
    '#3187ff',
    '#ff6a30',
    '#7540e5',
    '#ffb52c',
    '#35e6fa',
    '#fb4298',
    '#29ddaf',
    '#ef452a',
    '#9e49f7',
  ][index]
  c.fillStyle = '#04091b'
  c.fillRect(0, 0, w, h)
  glow(c, 0.27 * w, 0.26 * h, 0.72 * h, index ? tint + '59' : '#173577b3')
  glow(c, 0.75 * w, 0.73 * h, 0.59 * h, '#51277577')
  for (let i = 0; i < 140; i++) {
    const t = rand()
    glow(
      c,
      t * w,
      h * (0.27 + t * 0.45 + rand() * 0.28),
      h * (0.05 + rand() * 0.19),
      i % 2 ? '#0f9ffe09' : '#7333eb0b',
    )
  }
  for (let i = 0; i < (w * h) / 320; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = rand() ** 4
    c.fillStyle = 'rgba(203,228,255,' + (0.2 + r * 0.55) + ')'
    c.fillRect(x, y, 0.6 + r, 0.6 + r)
    if (r > 0.98) {
      glow(c, x, y, 8, '#7fd8ff70')
      c.fillRect(x - 3, y, 7, 0.75)
      c.fillRect(x, y - 3, 0.75, 7)
    }
  }
  function planet(x, y, r, rot) {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    glow(c, 0, -r * 0.7, r * 1.1, tint + '75')
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    for (const [pos, col] of [
      [0, '#04091c'],
      [0.73, '#0c1639'],
      [0.93, '#253f8d'],
      [0.985, tint],
      [1, '#abffff'],
    ])
      g.addColorStop(pos, col)
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.clip()
    c.fillStyle = g
    c.fillRect(-r, -r, 2 * r, 2 * r)
    for (let i = 0; i < 210; i++) {
      const a = rand() * 5 - 4,
        b = rand() * 0.33 + 0.65
      c.beginPath()
      c.arc(0, 0, r * b, a, a + rand() * 0.22)
      c.lineWidth = r * rand() * 0.022
      c.strokeStyle = rand() > 0.5 ? '#1db7da11' : '#b4f2ff0a'
      c.stroke()
    }
    const shade = c.createLinearGradient(0, -r, 0, 0)
    shade.addColorStop(0, '#03062200')
    shade.addColorStop(0.65, '#040b21ef')
    shade.addColorStop(1, '#04091b')
    c.fillStyle = shade
    c.fillRect(-r, -r, 2 * r, 2 * r)
    c.restore()
  }
  if (inside) {
    if (index % 2 === 0) planet(469, 447 - index * 24, 186 + index * 8, -0.74)
    else {
      planet(-50, 265 + index * 14, 180 + index * 4, 0.73)
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.ellipse(-50, 265 + index * 14, 350 + i * 9, 42 + i * 2, -0.43, 0, Math.PI)
        c.strokeStyle = tint + '85'
        c.lineWidth = i === 0 ? 4 : 1
        c.stroke()
      }
    }
    c.fillStyle = '#040b2190'
    c.fillRect(0, 0, w, h)
  } else {
    planet(-0.06 * w, 1.2 * h, 0.74 * h, 0.47)
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.arc(-0.06 * w, 1.2 * h, h * (0.79 + i * 0.016), 0, Math.PI * 2)
      c.strokeStyle = '#8aefff26'
      c.stroke()
    }
    glow(c, w * 0.07, h * 0.47, h * 0.24, '#35cfff73')
    for (let i = 0; i < 16; i++) {
      c.save()
      c.translate(w * rand(), rand() * h)
      c.rotate(-0.64)
      const grad = c.createLinearGradient(-80, 0, 0, 0)
      grad.addColorStop(0, '#3994ff00')
      grad.addColorStop(1, '#94e3ffcc')
      c.fillStyle = grad
      c.fillRect(-80, 0, 80, 0.9)
      c.restore()
    }
  }
}
