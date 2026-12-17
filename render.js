import { glow, random, sky } from './vista.js'
import { materials, clamp } from './game.js'
const tau = Math.PI * 2
const colors = [...materials.map((m) => m[2]), '#ff405b', '#4cf8ae']
const light = ['#fff1b3', '#e6ffff', '#ffe4ff', '#fffbc2', '#ffeade', '#eeffee']
const dark = ['#b44524', '#175dde', '#8332cb', '#dd7a1c']
const mint = '#4cffee',
  red = '#ff5261'
const ship = new Image()
ship.src = 'ship.svg'
export function renderer(canvas) {
  const c = canvas.getContext('2d', { alpha: false })
  const bg = document.createElement('canvas')
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const rand = random(879)
  const dust = Array.from({ length: 68 }, () => ({
    x: rand() * 400,
    y: rand() * 540,
    speed: 1 + rand() * 3,
  }))
  let parts = [],
    rings = [],
    flies = [],
    shake = 0
  function resize(sector) {
    const scale = Math.min(devicePixelRatio, 2.5)
    const w = (canvas.width = bg.width = Math.round(canvas.clientWidth * scale))
    const h = (canvas.height = bg.height = Math.round(canvas.clientHeight * scale))
    if (!w || !h) return
    const b = bg.getContext('2d')
    b.scale(w / 400, h / 540)
    sky(b, 400, 540, true, sector)
    c.setTransform(w / 400, 0, 0, h / 540, 0, 0)
  }
  function poly(p, fill, stroke, width = 1) {
    c.beginPath()
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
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
  function line(x, y, x1, y1, col, w = 1) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x1, y1)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
  function disc(x, y, r, col) {
    c.fillStyle = col
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  function circle(x, y, r, col, w = 1) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
  function label(x, y, text, size, color) {
    c.fillStyle = color
    c.font = '700 ' + size + 'px Barlow,sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y)
  }
  function crystal(x, y, k, size, angle) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(size, size)
    poly([0, -15, 7, -6, 6, 7, 0, 13, -6, 8, -7, -6], colors[k], light[k], 0.65)
    poly([0, -15, -7, -6, -2, -4, 5, -7], light[k])
    poly([-2, -4, 5, -7, 6, 7, 0, 13], dark[k])
    poly([5, -7, 7, -6, 6, 7, 0, 13], colors[k])
    poly([-6, 8, 0, 13, -2, -4], dark[k])
    line(-6, -6, -5, 4, light[k], 1.4)
    c.restore()
  }
  function rock(r, t) {
    const { x, y, k, seed } = r
    const col = colors[k]
    const rand = random(1 + Math.floor(seed * 10000))
    c.save()
    c.translate(x, y)
    glow(c, 0, 0, 34, col + '35')
    const points = []
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9 + seed,
        b = 22 + rand() * 6
      points.push(Math.cos(a) * b, Math.sin(a) * b * 0.92)
    }
    poly(points, '#20283f', '#020719', 3)
    const face = [
      '#333c57',
      '#252b49',
      '#181d36',
      '#222d4c',
      '#445878',
      '#687da2',
      '#455372',
      '#536482',
      '#303751',
    ]
    for (let i = 0; i < 9; i++) {
      const j = i * 2,
        a = points[j],
        b = points[j + 1],
        u = points[(j + 2) % 18],
        v = points[(j + 3) % 18]
      const l = Math.floor((((Math.atan2(b, a) + tau) % tau) * 9) / tau)
      poly([a, b, u, v, 3, -2], face[l], face[l])
      poly([a, b, u, v, u * 0.67, v * 0.67], b < 0 ? '#bddbff36' : '#0506214a')
    }
    poly(points, null, '#9fbfe960', 0.9)
    if (k < 4) {
      glow(c, -2, -5, 23, col + '96')
      crystal(-9, -3, k, 0.73, -0.82)
      crystal(9, -3, k, 0.8, 0.72)
      crystal(-1, -6, k, 1.02, 0.11 + (seed - 0.5) * 0.54)
      crystal(12, 10, k, 0.35, 1)
      crystal(-12, 9, k, 0.29, -0.6)
      if (k === 3) circle(0, 0, 26 + Math.sin(t * 4), col, 1.2)
      if (Math.sin(seed * 48 + t * 3) > 0.83) {
        line(-7, -15, 3, -15, 'white')
        line(-2, -20, -2, -10, 'white')
      }
    } else {
      disc(0, 0, 17, '#0c1124')
      circle(0, 0, 16, col, 2)
      glow(c, 0, 0, 25, col + 'a0')
      if (k === 4) {
        for (let i = 0; i < 6; i++) {
          c.rotate(tau / 6)
          poly([-4, -12, 4, -12, 0, -5], col)
        }
        disc(0, 0, 4, '#fff6e7')
      } else {
        line(-9, 0, 9, 0, col, 6)
        line(0, -9, 0, 9, col, 6)
      }
    }
    if (r.flash) poly(points, '#ffffff60')
    if (k < 4) {
      const w = r.hp < 10 ? 9 : r.hp < 100 ? 12 : 16
      poly(
        [-w, 6, -w + 3, 3, w - 3, 3, w, 6, w, 16, w - 3, 19, -w + 3, 19, -w, 16],
        '#06091ff5',
        col + 'ad',
      )
      label(0, 11, Math.ceil(r.hp), 14, '#fff')
    }
    c.restore()
  }
  function foe(f) {
    c.save()
    c.translate(f.x, f.y)
    const s = [1, 0.87, 1.24, 1.68][f.kind]
    c.scale(s, s)
    const col = ['#ff4c67', '#fc65fc', '#ff953e', '#ff4456'][f.kind]
    glow(c, 0, 0, 34, col + '68')
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      poly([0, -15, 13, -12, 23, -19, 20, 5, 11, 16, 12, 4, 0, 11], '#351833', col, 1.6)
      poly([12, -8, 21, -15, 16, 6], col)
      poly([1, -13, 11, -10, 8, 3, 0, 13], '#88547c')
      if (f.kind > 1) poly([21, -4, 28, -13, 26, 10, 22, 14], '#923f36', col)
      c.restore()
    }
    disc(0, 0, 8, '#141026')
    disc(0, 1, 5, f.flash ? 'white' : col)
    line(-4, 1, 4, 1, 'white', 2)
    if (f.fire < 0.38) glow(c, 0, 14, 16, '#fffbae')
    line(-16, -24, 16, -24, '#040817', 4)
    line(-16, -24, -16 + (32 * f.hp) / f.max, -24, col, 2.5)
    c.restore()
  }
  function gate(g) {
    for (const side of [-1, 1]) {
      const w = side === 1 ? g.x - g.width / 2 : 400 - g.x - g.width / 2
      c.save()
      c.translate(side === 1 ? 0 : 400, g.y)
      c.scale(side, 1)
      poly([-2, -14, w - 7, -14, w, -7, w, 8, w - 7, 15, -2, 15], '#231735', red, 1.4)
      for (let x = w - 15; x > 0; x -= 22)
        poly([x, -10, x + 7, 0, x, 10, x - 8, 10, x - 1, 0, x - 8, -10], '#c03a4c')
      line(0, -14, w - 6, -14, '#ffd5ad', 1.6)
      line(w, -8, w, 8, '#fff09d', 4)
      glow(c, w, 0, 29, '#ff343697')
      c.restore()
    }
    if (!g.checked) {
      glow(c, g.x, g.y, 34, '#3efbec80')
      circle(g.x, g.y, 18, mint, 1.6)
      crystal(g.x, g.y, 2, 0.77, 0.13)
      for (const d of [-1, 1])
        poly([g.x + 32 * d, g.y - 5, g.x + 25 * d, g.y, g.x + 32 * d, g.y + 5], null, mint, 2)
    }
  }
  function fx(type, p, k) {
    if (type === 'phase') {
      parts = []
      rings = []
      flies = []
      return
    }
    if (type === 'arc') {
      rings.push({ x: p.x, y: p.y, to: k, t: 0, col: mint })
      return
    }
    const col =
      type === 'loot'
        ? colors[k]
        : type === 'blast'
          ? '#ff904a'
          : type === 'hurt' || type === 'crash'
            ? red
            : mint
    if (type === 'loot') flies.push({ x: p.x, y: p.y, k, t: 0 })
    if (type === 'hurt' || type === 'crash') shake = 0.22
    if (!['blast', 'cut', 'hurt', 'crash', 'loot', 'pulse', 'repair'].includes(type)) return
    const n = type === 'cut' ? 3 : type === 'blast' ? 20 : 9
    if (n > 3) rings.push({ x: p.x, y: p.y, t: 0, col, pulse: type === 'pulse' })
    if (reduced.matches) return
    for (let i = 0; i < n && parts.length < 230; i++) {
      const a = Math.random() * tau,
        speed = 40 + Math.random() * 132
      parts.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        col,
        life: 0.16 + Math.random() * 0.26,
      })
    }
  }
  function effects(dt) {
    for (const a of rings) {
      a.t += dt
      c.globalAlpha = clamp(1 - a.t / (a.pulse ? 0.58 : 0.32), 0, 1)
      if (a.to) line(a.x, a.y, a.to.x, a.to.y, a.col, 3)
      else circle(a.x, a.y, a.t * (a.pulse ? 1050 : 120), a.col, a.pulse ? 5 : 2)
    }
    rings = rings.filter((a) => a.t < (a.pulse ? 0.58 : 0.32))
    for (const p of parts) {
      p.life -= dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      c.globalAlpha = clamp(p.life * 5, 0, 1)
      line(p.x, p.y, p.x - p.vx * 0.036, p.y - p.vy * 0.036, p.col, 2.2)
    }
    parts = parts.filter((p) => p.life > 0)
    c.globalAlpha = 1
    for (const f of flies) {
      f.t += dt * 1.6
      const t = f.t ** 2
      if (!reduced.matches)
        crystal(
          f.x + (265 - f.x) * t,
          f.y + (550 - f.y) * t - 30 * Math.sin(f.t * Math.PI),
          f.k,
          0.58,
          f.t * 5,
        )
    }
    flies = flies.filter((f) => f.t < 1)
  }
  function draw(g, dt, t) {
    if (!bg.width || !bg.height) return
    c.drawImage(bg, 0, 0, 400, 540)
    c.save()
    shake = Math.max(0, shake - dt)
    if (shake && !reduced.matches)
      c.translate(shake * 14 * Math.sin(t * 100), shake * 13 * Math.cos(t * 190))
    const fast = g.mode === 2
    if (!reduced.matches)
      for (const star of dust) {
        const x = star.x,
          y = (star.y + g.time * (fast ? 200 : 15) * star.speed) % 540
        line(x, y, x, y + (fast ? 8 * star.speed : 2), '#79d3ff60', 1)
      }
    for (let i = 0; i < 27; i++) {
      const w = i % 5 === 0 ? 9 : 4,
        y = (i * 20 + g.time * 36) % 540
      line(1, y, w, y, '#8ac8f66b')
      line(399, y, 400 - w, y, '#8ac8f66b')
    }
    const { x, y } = g
    if (!g.mode) {
      if (g.pulseTime > 0) {
        c.globalAlpha = g.pulseTime / 0.55
        c.fillStyle = '#3fffff3a'
        c.fillRect(g.pulseX - 82, 0, 164, y)
        for (const side of [-82, 82]) line(g.pulseX + side, 0, g.pulseX + side, y, mint, 2)
        c.globalAlpha = 1
      }
      const end = g.beam?.y ?? 0
      const firing = g.started && g.beam
      if (firing) {
        for (const [width, col] of [
          [15, '#32faff18'],
          [7, '#36fcf988'],
          [3, mint],
          [1.25, 'white'],
        ])
          line(x, y - 20, x, end, col, width)
        glow(c, x, end + 19, 45, '#53fffa')
      } else {
        c.setLineDash([4, 7])
        line(x, y - 28, x, end, '#94fffa80', 1.4)
        c.setLineDash([])
      }
      for (const r of g.rocks) rock(r, t)
      if (firing) disc(x, end + 21, 3, '#fff')
    } else if (!fast) {
      c.setLineDash([6, 12])
      line(x, y - 28, x, 0, '#98ffff48', 1.5)
      c.setLineDash([])
      for (const f of g.foes) if (f.hp) foe(f)
      for (const s of g.shots) {
        const col = s.hostile ? '#ff434e' : mint
        glow(c, s.x, s.y, 18, col + 'b0')
        if (s.hostile) {
          disc(s.x, s.y, 6, col)
          disc(s.x, s.y, 3.2, '#fff7b8')
        } else {
          line(s.x, s.y, s.x, s.y + 14, col, 5)
          line(s.x, s.y, s.x, s.y + 12, 'white', 2)
        }
      }
    } else {
      for (const a of g.gates) gate(a)
      const front = 529 - g.pressure * 94
      const gradient = c.createLinearGradient(0, front - 28, 0, front + 42)
      gradient.addColorStop(0, '#ff375000')
      gradient.addColorStop(0.55, '#ff3b3188')
      gradient.addColorStop(1, '#93102e')
      c.fillStyle = gradient
      c.fillRect(0, front - 28, 400, 570 - front)
      for (let n = 0; n < 3; n++) {
        c.beginPath()
        for (let i = 0; i <= 400; i += 5)
          c.lineTo(i, front + n * 8 + Math.sin(i * 0.14 + t * 8) * 3 + Math.sin(i * 0.77 + t * 14) * 4)
        c.strokeStyle = n ? '#ff456f' : '#ffbe83'
        c.lineWidth = 2
        c.stroke()
      }
    }
    effects(dt)
    c.translate(x, y)
    c.rotate(clamp((g.tx - x) * 0.003, -0.2, 0.2))
    glow(c, 0, 21, 44, '#1fbfff85')
    if ((g.invuln > 0 && g.started) || (fast && g.pulseTime > 0)) {
      disc(0, 1, 31, '#56eaff23')
      circle(0, 1, 31, mint, 1.35)
    }
    for (const i of [-1, 1]) {
      const dx = i * 10
      const h = 32 + Math.cos(34 * t) * 3 + (fast ? 23 : 0)
      poly([dx - 3, 13, dx, h, dx + 3, 13], '#22caffac')
      glow(c, dx, 17, 15, '#04faff')
    }
    if (ship.naturalWidth) c.drawImage(ship, -28, -28, 56, 67.2)
    c.restore()
  }
  return { draw, resize, fx }
}
