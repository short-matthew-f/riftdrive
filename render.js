import { builds, merged, perk } from './builds.js'
import { glow, random, sky } from './vista.js'
import { clamp } from './campaign.js'
import { carrier, drone, vessel } from './fleet.js'
import { routes } from './exp/content.js'
const connected = (a, b) => a.k === 1 && b.k === 1
const tau = Math.PI * 2
const colors = [
  '#ff914a',
  '#45dbff',
  '#c288ff',
  '#ffe36f',
  '#ff405b',
  '#4cf8ae',
  '#d888ff',
  '#ffca65',
  '#ffed74',
  '#fbefe0',
  '#a8b4cd',
  '#ff7042',
  '#79efff',
]
const light = ['#fff1b3', '#e6ffff', '#ffe4ff', '#fffbc2', '#ffeade', '#eeffee']
const dark = ['#b44524', '#175dde', '#8332cb', '#dd7a1c']
const mint = '#4cffee',
  red = '#ff5261'

export function renderer(canvas) {
  const screen = canvas.getContext('2d', { alpha: false })
  let c = screen
  // Draw each vector rock variant once. Damage, numbers and glints stay live.
  const tiles = document.createElement('canvas')
  const size = 144,
    variants = 6
  tiles.width = size * variants
  tiles.height = size * colors.length
  const atlas = tiles.getContext('2d')
  const corners = []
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
    shake = 0,
    recoil = 0,
    trail = []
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
  function drawTile(k, seed) {
    const col = colors[k]
    const rand = random(1 + Math.floor(seed * 10000))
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
    } else {
      module(0, 0, k, 16)
    }
    return points
  }
  function rock(r, t) {
    const { x, y, k, seed } = r
    const col = colors[k]
    const v = Math.floor(seed * variants)
    const id = k * variants + v
    const u = v * size,
      w = k * size
    if (!corners[id]) {
      atlas.save()
      atlas.translate(u + size / 2, w + size / 2)
      atlas.scale(2, 2)
      try {
        c = atlas
        corners[id] = drawTile(k, (v + 0.5) / variants)
      } finally {
        c = screen
        atlas.restore()
      }
    }
    c.save()
    c.translate(x, y)
    c.drawImage(tiles, u, w, size, size, -36, -36, 72, 72)
    if (k < 4) {
      if (k === 3) circle(0, 0, 26 + Math.sin(t * 4), col, 1.2)
      if (Math.sin(seed * 48 + t * 3) > 0.83) {
        line(-7, -15, 3, -15, 'white')
        line(-2, -20, -2, -10, 'white')
      }
    } else if (r.hp < r.max) {
      box(-15, 16, 30, 4, '#081028')
      box(-15, 16, (30 * r.hp) / r.max, 4, col)
    }
    if (k === 11 && y > 223) circle(0, 0, 31 + Math.sin(t * 9) * 4, red, 2)
    if (r.flash) poly(corners[id], '#ffffff60')
    if (k < 4 && r.max) {
      const w = r.hp < 10 ? 9 : r.hp < 100 ? 12 : 16
      poly([-w, 6, -w + 3, 3, w - 3, 3, w, 6, w, 16, w - 3, 19, -w + 3, 19, -w, 16], '#06091ff5', col + 'ad')
      label(0, 11, Math.ceil(r.hp), 14, '#fff')
    }
    c.restore()
  }
  function foe(f) {
    c.save()
    c.translate(f.x, f.y)
    const s = [1, 0.89, 1.1, 1, 1.23, 0.66, 0.98, 1, 0.92, 1][f.kind]
    c.scale(s, s)
    const col = [
      '#ff4c67',
      '#fc65fc',
      '#ff953e',
      '#ff4456',
      '#79b8ff',
      '#ffad79',
      '#6dffb4',
      '#ffda5c',
      '#aa77fd',
      '#ff6942',
    ][f.kind]
    glow(c, 0, 0, 34, col + '68')
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      const wing = [
        [13, -12, 23, -19, 20, 5, 11, 16],
        [7, -7, 19, -23, 12, 8, 4, 22],
        [14, -14, 22, -8, 23, 11, 11, 16],
        [7, -16, 16, -11, 13, 5, 6, 11],
        [19, -16, 27, -6, 23, 11, 14, 13],
        [13, -8, 25, 8, 10, 6, 5, 19],
        [9, -14, 24, -1, 20, 12, 6, 12],
        [7, -12, 23, -6, 18, 12, 12, 21],
        [10, -2, 20, -14, 23, 9, 13, 23],
        [20, -18, 22, -4, 19, 16, 5, 13],
      ][f.kind]
      poly([0, -15, ...wing, 12, 4, 0, 11], '#351833', col, 1.6)
      poly([9, -5, wing[2] - 2, wing[3] + 3, wing[4] - 4, wing[5]], col)
      line(4, -12, 8, -19, col, 2)
      glow(c, 8, -16, 10, col + '85')
      poly([1, -13, 11, -10, 8, 3, 0, 13], '#88547c')
      if ([2, 4, 8].includes(f.kind)) poly([21, -4, 28, -13, 26, 10, 22, 14], '#923f36', col)
      c.restore()
    }
    if (f.ace) {
      poly([-11, -37, -5, -32, 0, -40, 5, -32, 11, -37, 8, -28, -8, -28], '#ffca56', '#fff6ae')
      targetMark(0, 0, 26, '#ffbc49')
    }
    if (f.kind === 3) line(0, 8, 0, 24, col, 4)
    if (f.kind === 4) circle(0, 0, 25, col, 2)
    if (f.kind === 6) module(0, 0, 5, 10)
    else if (f.kind === 9) module(0, 0, 4, 11)
    else if (f.kind === 7) crystal(0, 0, 3, 0.85, 0)
    else {
      disc(0, 0, 8, '#141026')
      disc(0, 1, 5, f.flash ? 'white' : col)
      line(-4, 1, 4, 1, 'white', 2)
    }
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
  function beam(x, y, end, col = mint) {
    for (const [w, a] of [
      [12, '24'],
      [5, '94'],
      [2, 'ff'],
    ])
      line(x, y, end.x, end.y, col + a, w)
    line(x, y, end.x, end.y, '#fffbe2', 1)
    glow(c, end.x, end.y, 30, col + 'ae')
  }
  function box(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function module(x, y, k, r) {
    const color = colors[k]
    glow(c, x, y, r * 1.65, color + '87')
    disc(x, y, r, '#0d172f')
    circle(x, y, r, color, 2)
    c.save()
    c.translate(x, y)
    c.scale(r / 18, r / 18)
    if (k === 4) {
      for (let i = 0; i < 6; i++) {
        c.rotate(tau / 6)
        poly([-4, -13, 4, -13, 0, -5], color)
      }
      disc(0, 0, 4, '#fff6e7')
    } else if (k === 5) {
      line(-9, 0, 9, 0, color, 6)
      line(0, -9, 0, 9, color, 6)
    } else if (k === 6) {
      for (let i = 0; i < 5; i++) {
        crystal(0, -8, 2, 0.46, 0)
        c.rotate(tau / 5)
      }
      disc(0, 0, 5, '#fff')
    } else if (k === 7) {
      for (let i = -1; i <= 1; i++) {
        line(i * 7 - 3, -8, i * 7 + 3, 8, color, 4)
      }
      line(-11, -10, 11, -10, '#fff', 2)
      line(-11, 10, 11, 10, '#fff', 2)
    } else if (k === 8) {
      circle(-4, -4, 5, color, 3)
      line(0, 0, 9, 9, color, 3)
      line(4, 6, 8, 2, color, 3)
    } else if (k === 9) {
      c.beginPath()
      for (let i = 0; i < 135; i++) c.lineTo(Math.cos(i / 10) * i * 0.086, Math.sin(i / 10) * i * 0.086)
      c.strokeStyle = color
      c.lineWidth = 2.5
      c.stroke()
    } else if (k === 10) {
      for (let i = -1; i <= 1; i++) line(-9, i * 6, 9, i * 6, color, 3)
    } else if (k === 11) {
      poly([0, -14, 13, 10, -13, 10], color)
      line(0, -6, 0, 2, '#271534', 3)
      disc(0, 6, 1.5, '#271534')
    } else {
      for (let i = 0; i < 6; i++) {
        box(-3, -13, 6, 6, color)
        c.rotate(tau / 6)
      }
      circle(0, 0, 7, color, 4)
    }
    c.restore()
  }
  function formation(g, t) {
    const cells = new Map()
    for (const r of g.rocks) {
      if (r.col == null) continue
      const col = cells.get(r.col) || []
      col.push(r)
      cells.set(r.col, col)
      const neighbors = [col.at(-2), cells.get(r.col - 1)?.at(-1)]
      for (const a of neighbors) {
        if (!a || a.slab !== r.slab || Math.hypot(a.x - r.x, a.y - r.y) > 67) continue
        line(a.x, a.y, r.x, r.y, '#0c142c', 38)
        line(a.x, a.y, r.x, r.y, '#26304b', 31)
        line(a.x, a.y - 6, r.x, r.y - 6, '#394468', 7)
        if (connected(r, a)) line(a.x, a.y, r.x, r.y, colors[r.k], 5)
      }
    }
    for (const r of g.rocks) {
      if (g.dark && Math.abs(g.x - r.x) > 82 && r.y < 290) {
        disc(r.x, r.y, 23, '#111931')
        circle(r.x, r.y, 23, '#657699')
        label(r.x, r.y, '?', 21, '#b0c8de')
      } else {
        rock(r, t)
        if (r.k === 7) label(r.x, r.y + 4, r.dir > 0 ? '›' : '‹', 32, '#fff')
        if (r.k === 5) circle(r.x, r.y, 24 + 2 * Math.sin(t * 4), '#72ffa6', 2)
        if (r.k === 6) {
          circle(r.x, r.y, 15, '#be94ff', 2)
          disc(r.x, r.y, 12, '#08061a')
          circle(r.x, r.y, 31, '#bd81ff75', 1)
        }
        if (r.k === 12) targetMark(r.x, r.y, 24, '#ffda72')
      }
    }
    if (g.mark) {
      const { x, left, charge } = g.mark
      box(x - 26, 0, 52, g.y, '#ffd44916')
      for (const dx of [-26, 26]) line(x + dx, 0, x + dx, g.y, '#ffdc6561', 1)
      const y = 92
      glow(c, x, y, 48, '#ffd75572')
      disc(x, y, 24, '#1c1731')
      circle(x, y, 23, '#826941', 3)
      c.beginPath()
      c.arc(x, y, 23, -Math.PI / 2, -Math.PI / 2 + tau * (charge ? charge / 0.58 : left / 4.5))
      c.strokeStyle = charge ? mint : '#ffcc49'
      c.lineWidth = 4
      c.stroke()
      for (const dy of [-6, 2])
        poly([x - 10, y + dy - 2, x, y + dy + 5, x + 10, y + dy - 2], null, charge ? mint : '#ffe47d', 3)
      targetMark(x, y, 28, '#ffdf88')
    }
    if (g.beam && g.started) {
      const { x, y } = g.beam
      targetMark(x, y, 26, mint)
      glow(c, x, y + 21, 17, '#53fff3c9')
      line(x - 7, y + 21, x + 7, y + 21, 'white', 1.5)
    }
    if (g.hot) {
      box(47, 512, 306, 9, '#0f1b36')
      box(48, 513, g.heat * 304, 7, g.heat > 0.72 ? red : '#ffa755')
      label(200, 499, g.jam ? 'COOLING' : 'HEAT', 15, '#fff5ce')
    }
  }
  function targetMark(x, y, r, col) {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        line(x + i * r, y + j * r, x + i * (r - 12), y + j * r, col, 2)
        line(x + i * r, y + j * r, x + i * r, y + j * (r - 12), col, 2)
      }
  }
  function flagship(g, t) {
    const core = g.parts[2],
      col = '#' + routes[g.zone][4],
      x = core.x,
      y = core.y - 16
    glow(c, x, y, 205, col + '64')
    for (const p of g.parts) {
      if (!p.side || !p.hp) continue
      const side = p.side
      c.save()
      c.translate(x, y)
      c.scale(side, 1)
      const horn = [14, 56, 10, 72, 34, 78, 69, 8, 32, 52][g.zone]
      poly([0, -50, 49, -35, 92, -51, 155, -horn, 137, 29, 83, 43, 31, 27, 0, 62], '#152844', col, 2)
      poly([31, -19, 112, -35, 132, -10, 94, 32, 38, 18], '#355071', col)
      if (g.zone === 1 || g.zone === 7) {
        for (let i = 0; i < 3; i++) circle(68, -20, 8 + i * 9, col, 2)
      }
      if (g.zone === 5 || g.zone === 8)
        for (let i = 0; i < 4; i++) crystal(49 + i * 20, -35, g.zone === 5 ? 1 : 3, 1.35, 0.58)
      if (g.zone === 2 || g.zone === 4 || g.zone === 6) {
        for (let i = 0; i < 4; i++) box(40 + i * 11, 6, 6, 29, col)
      }
      if (g.zone === 3 || g.zone === 7 || g.zone === 9) circle(109, 0, 53 + Math.sin(t * 2) * 3, col)
      c.restore()
    }
    if (g.zone === 4 && carrier.naturalWidth && g.parts[0].hp && g.parts[1].hp)
      c.drawImage(carrier, x - 151, y - 60, 302, 124)
    for (const p of g.parts) {
      if (!p.hp) continue
      const locked = !p.side && !g.bossStage
      const hue = locked ? '#92a2cf' : p.side ? col : mint
      const r = p.side ? 31 : 44
      disc(p.x, p.y, r, p.flash ? '#ffffff' : '#09122a')
      circle(p.x, p.y, r, hue, 3)
      c.save()
      c.translate(p.x, p.y)
      c.rotate(t * (p.side || 0.5))
      c.setLineDash([7, 5])
      circle(0, 0, r - 6, hue, 3)
      c.restore()
      if (locked) label(p.x, p.y, 'LOCK', 19, hue)
      else if (p.side) module(p.x, p.y, 4, 17)
      else crystal(p.x, p.y, g.zone % 4, 2.0, 0.15)
      box(p.x - r, p.y + r + 8, r * 2, 5, '#0f1835')
      box(p.x - r, p.y + r + 8, (r * 2 * p.hp) / p.max, 5, hue)
      if (!locked) targetMark(p.x, p.y, r + 4, hue)
    }
    if (g.zone === 7 || g.zone === 9) {
      for (let i = 0; i < 4; i++) circle(200, 532, 38 + ((t * 57 + i * 31) % 124), col + '5a', 2)
    }
    if (g.sight != null) warning(g.sight, g.sweep)
    if (g.beam) beam(g.x, g.y - 28, g.beam)
  }
  function warning(x, time) {
    box(x - 19, 0, 38, 540, '#ff36542a')
    line(x, 0, x, 540, red, 1.5)
    circle(x, 388, 10 + time * 21, red, 2)
  }
  function battle(g, t) {
    if (g.mode === 3) flagship(g, t)
    if (g.protect && g.ally.hp) {
      const a = g.ally
      drone(c, a.x, a.y, '#75ffc1', 2)
      label(a.x, a.y + 28, 'ALLY ' + a.hp + '/7', 14, mint)
    }
    for (const p of g.pickups) {
      if (!p.type) {
        module(p.x, p.y, 5, 15)
        continue
      }
      const hue = { plasma: '#ff9f43', shield: '#89afff', pulse: mint }[p.type]
      glow(c, p.x, p.y, 34, hue + '8c')
      disc(p.x, p.y, 16, '#0c1634')
      circle(p.x, p.y, 16, hue, 2)
      const { x, y } = p
      if (p.type === 'pulse')
        poly([x + 4, y - 11, x - 7, y + 1, x, y + 1, x - 3, y + 11, x + 8, y - 2, x + 1, y - 2], hue)
      else if (p.type === 'plasma')
        for (const d of [-4, 3]) poly([x - 8, y + d + 4, x, y + d - 2, x + 8, y + d + 4], null, hue, 3)
      else poly([x, y - 9, x - 9, y - 6, x - 7, y + 4, x, y + 10, x + 7, y + 4, x + 9, y - 6], null, hue, 3)
    }
    for (const l of g.lasers) {
      box(l.x - 17, 0, 34, 540, '#ff3b5f65')
      line(l.x, 0, l.x, 540, '#ff744f', 10)
      line(l.x, 0, l.x, 540, '#fff', 3)
    }
    for (const f of g.foes)
      if (f.hp) {
        if (f.lock != null) warning(f.lock, f.fire)
        foe(f)
        if (f.shield) circle(f.x, f.y, 28, mint, 2)
        if (f.stolen) crystal(f.x, f.y + 23, f.stolen - 1, 0.65, 0)
      }
    for (const s of g.shots) {
      const col = s.hostile ? '#ff434e' : s.color || mint
      glow(c, s.x, s.y, 16, col + 'b0')
      if (s.kind === 'mine' || s.kind === 'bomb') module(s.x, s.y, s.kind === 'mine' ? 4 : 11, 12)
      else if (s.hostile) {
        disc(s.x, s.y, 6, col)
        disc(s.x, s.y, 3.2, s.kind === 'hook' ? '#ab47fe' : '#fff7b8')
      } else {
        line(s.x, s.y, s.x, s.y + 14, col, 5)
        line(s.x, s.y, s.x, s.y + 12, 'white', 2)
      }
    }
  }
  function runArt(g, t) {
    if (g.key === 'gravity') {
      glow(c, 200, 560, 178, '#b861ff')
      for (let i = 0; i < 6; i++) circle(200, 557, 49 + i * 12 + Math.sin(t * 5) * 4, '#da87ff96', 2)
      disc(200, 557, 68, '#08031b')
    }
    for (const a of g.gates) {
      const { x, y } = a
      if (a.kind === 'door') gate(a)
      if (a.kind === 'ring' && !a.checked) {
        glow(c, x, y, 39, '#36eaff84')
        circle(x, y, 25, mint, 2)
        crystal(x, y, 2, 0.85, 0.1)
      }
      if (a.kind === 'car') drone(c, x, y, red, 2.6)
      if (a.kind === 'well') {
        glow(c, x, y, 48, '#cb37ff99')
        disc(x, y, 25, '#050218')
        circle(x, y, 26, '#fe4bba', 2)
      }
      if (a.kind === 'rock') rock({ x, y, k: 11, seed: 0.55 }, t)
      if (a.kind === 'wall') {
        box(0, y - 21, 400, 42, '#603748')
        for (let i = 0; i < 10; i++)
          poly([i * 40, y - 20, (i + 1) * 40, y - 20, i * 40 + 27, y + 21], '#b05f51', '#ff9a66')
        box(x - a.width / 2, y - 22, a.width, 44, '#070f22')
        if (a.breakX != null) {
          if (a.hp > 0) module(a.breakX, y, 7, 14)
          else box(a.breakX - 32, y - 22, 64, 44, '#0d2033')
        }
      }
      if (a.kind === 'rotor') {
        c.save()
        c.translate(x, y)
        c.rotate(a.angle)
        for (let i = 0; i < 4; i++) {
          poly([0, -5, 66, -8, 84, 2, 0, 6], '#773852', '#ff7847', 2)
          line(15, -2, 67, -3, '#ffbf6d', 3)
          c.rotate(Math.PI / 2)
        }
        disc(0, 0, 13, '#fe8f39')
        disc(0, 0, 7, '#1a1137')
        c.restore()
      }
    }
    if (g.beam) beam(g.x, g.y - 29, g.beam)
    if (g.key === 'solar' && (g.lock != null || g.flash)) {
      const x = g.cover
      box(0, 0, 400, 540, g.flash ? '#ff873184' : '#f476302f')
      box(x - 51, 320, 102, 220, '#0b516b')
      for (const dx of [-51, 51]) line(x + dx, 320, x + dx, 540, mint, 2)
      rock({ x, y: 315, k: 1, hp: 1, seed: 0.48 }, t)
      label(x, 365, 'SHELTER', 16, mint)
    }
    if (g.hunted) {
      c.save()
      c.translate(g.x, 542)
      c.rotate(Math.PI)
      if (carrier.naturalWidth) c.drawImage(carrier, -101, -46, 202, 92)
      c.restore()
      if (g.lock != null) {
        warning(g.lock, Math.min(0.9, g.threat))
        label(
          clamp(g.lock, 28, 372),
          345,
          g.threat > 0.69 ? 'TRACK' : 'DODGE',
          16,
          g.threat > 0.69 ? '#ff874d' : '#fff',
        )
      }
      if (g.flash) line(g.aimX, 0, g.aimX, 540, red, 24)
    }
    const front = 531 - g.pressure * 92
    if (g.key === 'devourer') {
      const x = g.flash ? g.aimX : (g.lock ?? g.x)
      const y = g.flash ? 381 : front - 14
      if (g.lock != null) box(x - 58, 350, 116, 190, '#ff383c44')
      box(x - 68, y, 136, 166, '#8c2333')
      for (let i = 0; i < 6; i++) {
        const a = x - 66 + i * 22
        poly([a, y + 3, a + 11, y - 23, a + 21, y + 3], '#ffcd91', red, 2)
      }
      if (g.lock != null) label(clamp(x, 28, 372), 365, g.threat > 0.69 ? 'TRACK' : 'MOVE', 18, '#ff8445')
    }
    const gradient = c.createLinearGradient(0, front - 19, 0, front + 42)
    gradient.addColorStop(0, '#ff375000')
    gradient.addColorStop(0.55, '#ff3b3188')
    gradient.addColorStop(1, '#93102e')
    c.fillStyle = gradient
    c.fillRect(0, front - 19, 400, 570 - front)
    c.beginPath()
    for (let i = 0; i <= 400; i += 5)
      c.lineTo(i, front + Math.sin(i * 0.14 + t * 8) * 3 + Math.sin(i * 0.77 + t * 14) * 4)
    c.strokeStyle = '#ffbe83'
    c.lineWidth = 2
    c.stroke()
    if (g.near) {
      box(8, 9, 92, 24, '#081530db')
      label(54, 21, 'CHAIN ×' + g.near, 16, mint)
    }
    if (g.boostTime) for (const d of [-1, 1]) line(g.x + d * 13, 433, g.x + d * 31, 540, mint, 5)
  }
  function fx(type, p, k) {
    if (type === 'phase') {
      trail = []
      recoil = 0
      parts = []
      rings = []
      flies = []
      return
    }
    if (type === 'fire') recoil = 0.08
    if (type === 'pulse') recoil = 0.16
    if (type === 'blast') shake = Math.max(shake, 0.08)
    if (type === 'vent' || type === 'implosion') {
      rings.push({ x: p.x, y: p.y, t: 0, [type]: k })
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
        shard: type === 'blast' || (type === 'loot' && i < 3),
        life: 0.16 + Math.random() * 0.26,
      })
    }
  }
  function effects(dt) {
    for (const a of rings) {
      a.t += dt
      c.globalAlpha = clamp(1 - a.t / (a.pulse ? 0.58 : 0.32), 0, 1)
      if (a.vent) {
        const dx = a.vent * 112
        for (const y of [a.y - 6, a.y + 6]) line(a.x, y, a.x + dx, y, '#ffbc5888', 3)
        const progress = reduced.matches ? 1 : Math.min(1, a.t / 0.18)
        for (const offset of [0, 13, 26]) {
          const x = a.x + a.vent * (112 * progress - offset)
          if ((x - a.x) * a.vent < 0) continue
          for (const d of [-1, 1]) line(x, a.y, x - a.vent * 7, a.y + d * 9, '#ffe6a8', 3)
        }
      } else if (a.implosion) {
        const radius = a.implosion * (reduced.matches ? 1 : (1 - Math.min(1, a.t / 0.32)) ** 2)
        circle(a.x, a.y, radius, '#d5a1ff', 2)
        if (!reduced.matches)
          for (let i = 0; i < 12; i++) {
            const angle = (tau * i) / 12 + a.t * 3
            const x = Math.cos(angle),
              y = Math.sin(angle)
            line(
              a.x + x * radius,
              a.y + y * radius,
              a.x + x * (radius + 12),
              a.y + y * (radius + 12),
              '#f3cfff',
              2,
            )
          }
      } else if (a.to) line(a.x, a.y, a.to.x, a.to.y, a.col, 3)
      else circle(a.x, a.y, a.t * (a.pulse ? 1050 : 120), a.col, a.pulse ? 5 : 2)
    }
    rings = rings.filter((a) => a.t < (a.pulse ? 0.58 : 0.32))
    for (const p of parts) {
      p.life -= dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      c.globalAlpha = clamp(p.life * 5, 0, 1)
      if (p.shard) {
        c.save()
        c.translate(p.x, p.y)
        c.rotate(p.life * 12 + p.vx)
        poly([-3, -5, 4, -2, 0, 5], p.col, '#fffbdb', 0.7)
        c.restore()
      } else line(p.x, p.y, p.x - p.vx * 0.036, p.y - p.vy * 0.036, p.col, 2.2)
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
  function rigArt(g, t) {
    const r = g.rig,
      col = builds[g.build].color
    c.save()
    if (g.build === 'lancer') {
      for (const v of r.trails || []) {
        c.globalAlpha = 0.6
        for (let y = 0; y < g.y - 12; y += 12)
          line(v.x + Math.sin(t * 18 + y) * 7, y, v.x + Math.sin(t * 18 + y + 12) * 7, y + 12, '#91efff', 2)
      }
      for (const b of r.beams) {
        c.globalAlpha = reduced.matches ? 0.45 : Math.min(1, b.life * 6)
        box(b.x - b.width, 0, b.width * 2, g.y, col + '45')
        for (const d of [-1, 1]) line(b.x + d * b.width, 0, b.x + d * b.width, g.y, col, 1.5)
        beam(b.x, g.y - 25, { x: b.x, y: 0 }, col)
      }
      c.globalAlpha = 1
    }
    if (g.build !== 'echo') {
      const x = clamp(g.x, 37, 363),
        y = Math.min(516, g.y + 46)
      box(x - 32, y, 64, 6, '#050c20')
      box(x - 31, y + 1, 62 * r.charge, 4, col)
      if (r.charge === 1) label(x, y + 14, 'STOP', 12, col)
    } else if (merged(g)) circle(g.x, g.y, 33, col, 2)
    for (const p of r.pods) {
      if (p.flash) beam(p.x, p.y - 12, p.end, col)
      c.save()
      c.translate(p.x, p.y)
      if (g.build === 'echo') {
        c.globalAlpha = 0.64
        c.scale(0.78, 0.78)
        vessel(c, g, reduced.matches ? 0 : t)
        if (g.hull <= 2) {
          for (const d of [-1, 1]) {
            glow(c, d * 10, 14, 15, '#ff5235ab')
            disc(d * 10, 17, 1.5, '#ff8d58')
          }
        }
        if (g.focus > 0.01) {
          c.beginPath()
          c.arc(0, 0, 38, Math.PI, Math.PI * (1 + g.focus))
          c.strokeStyle = '#fff8b0'
          c.lineWidth = 2
          c.stroke()
        }
        c.restore()
        continue
      }
      if (g.mode === 2 && !p.guard) box(-46, 0, 92, 86, col + '22')
      if (!p.guard) circle(0, 0, g.mode === 2 ? 21 : perk(g, 1, 1) ? 45 : 24, col + '95', 1.6)
      poly([-16, -4, -9, -13, 9, -13, 16, -4, 13, 9, 0, 14, -13, 9], '#142a45', col, 1.6)
      for (const d of [-1, 1]) box(d * 7 - 2, -19, 4, 18, '#ddfff5')
      disc(0, 0, 6, r.burst ? '#fff' : p.guard ? '#5b7b8b' : col)
      c.restore()
    }
    c.restore()
  }
  function draw(g, dt, t) {
    if (!bg.width || !bg.height) return
    c.drawImage(bg, 0, 0, 400, 540)
    c.save()
    shake = Math.max(0, shake - dt)
    if (shake && !reduced.matches) c.translate(shake * 14 * Math.sin(t * 100), shake * 13 * Math.cos(t * 190))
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
        beam(x, y - 20, g.beam)
      } else {
        c.setLineDash([4, 7])
        line(x, y - 28, x, end, '#94fffa80', 1.4)
        c.setLineDash([])
      }
      formation(g, t)
      if (firing) disc(g.beam.x, end + 21, 3, '#fff')
    } else if (fast) runArt(g, t)
    else {
      c.setLineDash([6, 12])
      line(x, y - 28, x, 0, '#98ffff48', 1.5)
      c.setLineDash([])
      battle(g, t)
    }
    if (g.spec.mission === 'rift') {
      for (const edge of [3, 397]) {
        line(edge, 0, edge, 540, '#b065ff', 2)
        for (let h = 0; h < 540; h += 36) {
          const offset = (edge === 3 ? 1 : -1) * (5 + Math.sin(h + (reduced.matches ? 0 : t * 4)) * 4)
          line(edge, h, edge + offset, h + 15, '#ecabff99', 2)
          line(edge + offset, h + 15, edge, h + 36, '#9a50ff', 1)
        }
      }
    }
    if (g.fissure) {
      const { x, radius, left } = g.fissure
      const span = Math.min(1, left / 1.45) * radius
      box(x - radius, 0, radius * 2, 540, '#bd38ff42')
      for (const d of [-1, 1]) {
        line(x + d * radius, 0, x + d * radius, 540, '#edafff', 2)
        line(x + d * span, 0, x + d * span, 540, '#ffdcff', 2)
        for (let h = 25; h < 540; h += 60) {
          const u = x + d * (radius - 6)
          line(u, h, u - d * 8, h - 8, '#ffcfff', 2)
          line(u, h, u - d * 8, h + 8, '#ffcfff', 2)
        }
      }
      label(clamp(x, 45, 355), 70, left.toFixed(1) + 's', 18, '#fff')
    }
    if (!reduced.matches && g.started) {
      recoil = Math.max(0, recoil - dt)
      if (dt) {
        trail.unshift({ x, y })
        if (trail.length > 12) trail.pop()
      }
      for (let i = trail.length - 1; i > 0; i--) {
        const a = trail[i],
          b = trail[i - 1],
          len = g.boostTime ? 9 : fast ? 6 : 3
        for (const offset of [-10, 10]) {
          const sx = a.x + offset,
            sy = a.y + 19 + i * len
          line(sx, sy, b.x + offset, b.y + 19 + (i - 1) * len, '#42dcff36', 7 - i * 0.5)
          line(sx, sy, b.x + offset, b.y + 19 + (i - 1) * len, '#6bf4ff68', 3 - i * 0.25)
        }
      }
    }
    if (g.build) rigArt(g, t)
    effects(dt)
    if (Math.abs(g.tx - g.x) > 18) {
      const ty = g.ty - 40
      poly([g.tx - 7, ty + 5, g.tx, ty, g.tx + 7, ty + 5], null, mint, 2)
    }
    for (let i = 0; i < g.drones; i++) {
      const p = g.drone(i)
      drone(c, p.x, p.y)
    }
    c.translate(x, y + (reduced.matches ? 0 : recoil * 34))
    c.rotate(clamp((g.tx - x) * 0.003, -0.2, 0.2))
    if ((g.invuln > 0 && g.started) || (fast && g.pulseTime > 0)) {
      disc(0, 1, 31, '#56eaff23')
      circle(0, 1, 31, mint, 1.35)
      c.save()
      c.rotate(reduced.matches ? 0 : t * 1.7)
      c.setLineDash([12, 15])
      circle(0, 0, 34, '#adfffcaa', 2)
      c.restore()
    }
    vessel(c, g, reduced.matches ? 0 : t)
    if (g.hull <= 2) {
      for (const d of [-1, 1]) {
        glow(c, d * 10, 14, 15, '#ff5235ab')
        disc(d * 10, 17, 1.5, '#ff8d58')
      }
    }
    if (g.focus > 0.01) {
      c.beginPath()
      c.arc(0, 0, 38, Math.PI, Math.PI * (1 + g.focus))
      c.strokeStyle = '#fff8b0'
      c.lineWidth = 2
      c.stroke()
    }
    c.restore()
  }
  function preview(canvas, g) {
    try {
      c = canvas.getContext('2d')
      c.setTransform(2, 0, 0, 2, 0, 0)
      flagship(g, 0)
    } finally {
      c = screen
    }
  }
  return { draw, resize, fx, preview }
}
