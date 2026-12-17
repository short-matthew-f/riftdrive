import { merged, mirror, perk } from './builds.js'
import { clamp, distance } from './campaign.js'
import { award } from './base.js'

const intro = ['.00.1.0', '1.0200.', '0.100.1', '.0.4010', '210..02', '0.011.0']
// Opening formations teach mirrored aim, long rail cuts and sentry coverage.
const formations = {
  echo: ['.00.00.', '1.101.1', '2.000.2', '0104010', '10.1.01', '0.101.0'],
  lancer: ['0..0..0', '0.1.1.0', '0001000', '1..4..1', '0.0.0.0', '0101010'],
  bastion: ['.0.1.0.', '1001001', '.0.2.0.', '1.101.1', '.0.1.0.', '0104010'],
}
// A slab is four successive rows. A support releases its own slab only.
const health = [2, 4, 6, 8, 1, 1, 10, 3, 4, 5, 15, 3, 6]
export function row(g, y, opening) {
  const rand = g.layout(g.rows + 1),
    rich = g.levels.scanner
  const row = g.rows++,
    layer = row % 4,
    slab = Math.floor(row / 4)
  const ice = ['glacier', 'frost'].includes(g.key)
  const fault = ['gallery', 'harvest', 'cable'].includes(g.key)
  const volatile = ['slag', 'magma', 'storm', 'circuit'].includes(g.key)
  if (!layer) {
    g.path = Math.floor(rand() * 7)
    g.seamCol = Math.floor(rand() * 5)
    g.seamType = ice || g.zone === 1 ? 1 : rand() < 0.25 + 0.04 * rich ? 2 : 1
    g.support = (g.seamCol + 3) % 7
  }
  for (let i = 0; i < 7; i++) {
    let k,
      linked = false
    if (opening >= 0) {
      const symbol = (formations[g.build] || intro)[opening][i]
      if (symbol === '.') continue
      k = +symbol
    } else {
      const roll = rand()
      const vein = i >= g.seamCol && i <= g.seamCol + 1 + (layer === 1 ? 1 : 0)
      if (i === g.path) continue
      if (layer === 2 && i === g.support && (fault || slab % 3 === 0)) k = 7
      else if (layer === 0 && i === (g.path + 1) % 7) {
        if (g.key === 'vault') k = 8
        else if (g.key === 'geode' || g.key === 'void') k = 6
        else if (g.key === 'ruins' || g.key === 'frost') k = slab % 2 ? 9 : 12
      }
      if (k === undefined && vein && layer !== 3) {
        k = g.seamType
        linked = true
      }
      if (k === undefined) {
        if (roll < 0.15 && layer !== 1) continue
        const chance = rand()
        if (chance < 0.012) k = 5
        else if (chance < 0.025) k = 12
        else if (chance < 0.046) k = 9
        else if (chance < 0.093) k = 4
        else if (chance < 0.14) k = 6
        else if (chance < 0.22) k = volatile ? 11 : 10
        else if (chance < 0.25 + 0.008 * rich + (g.zone === 4 ? 0.05 : 0)) k = 3
        else if (chance < 0.36 + 0.03 * rich) k = 2
        else if (chance < 0.51 + 0.045 * rich) k = 1
        else k = 0
      }
    }
    const hp = Math.ceil(health[k] * (1 + g.depth * 0.6 + g.depth ** 2 * 0.023))
    const x = 32 + 56 * i + rand() * 4 - 2
    g.rocks.push({
      x,
      origin: x,
      y: y + rand() * 4 - 2,
      k,
      hp,
      max: hp,
      seed: rand(),
      flash: 0,
      slab,
      col: i,
      linked,
    })
  }
}
export function connected(a, b) {
  return (
    a !== b &&
    a.hp >= 0 &&
    b.hp >= 0 &&
    a.k === b.k &&
    a.linked &&
    b.linked &&
    a.slab === b.slab &&
    distance(a, b) < 64
  )
}
function chain(g, r, a) {
  g.event('arc', r, a)
  g.breakRock(a, a.hp, true)
}
export function breakRock(g, r, d, blast = false) {
  if (!r.hp) return
  r.hp = Math.max(0, r.hp - d)
  r.flash = 0.075
  if (r.hp) return
  g.blocks++
  if (g.has(0) && g.blocks % 10 === 0) g.bonus += 8
  if (r.k < 4) {
    if (!blast || r.k !== 3) g.loot(r.k, r)
    if (blast && r.k === 3) g.event('dust', r)
    if (r.linked || (r.k === 1 && g.seam === 1)) {
      for (const a of g.rocks)
        if (
          a.hp &&
          a !== r &&
          (connected(r, a) || (r.k === 1 && a.k === 1 && g.seam === 1 && distance(a, r) < 64))
        )
          chain(g, r, a)
    }
  } else if (r.k === 5) g.repair(1)
  else if (r.k === 4 || r.k === 11) {
    g.event('blast', r)
    g.heat = 0
    for (const a of g.rocks) if (a.hp && distance(a, r) < 94) g.breakRock(a, a.hp, true)
  } else if (r.k === 6) {
    const prize = g.rand() < 0.2 ? 3 : 2
    g.loot(prize, r, 2 + Math.floor(g.rand() * 3))
    if (g.factories[3]) g.loot(3, r)
    if (g.rand() < 0.006) award(g, Math.floor(g.rand() * 8))
  } else if (r.k === 7) {
    g.event('blast', r)
    for (const a of g.rocks)
      if (a.slab === r.slab && a.hp && a.k !== 7 && Math.abs(a.y - r.y) < 118) chain(g, r, a)
  } else if (r.k === 8) {
    if (++g.keys % 3 === 0) {
      g.loot(3, r, 8)
      g.fragments++
      g.event('message', 'Vault opened • +8 relics')
    } else g.event('message', 'Vault keys • ' + (g.keys % 3) + ' / 3')
  } else if (r.k === 9 || r.k === 12) {
    if (blast) {
      g.event('dust', r)
      return
    }
    if (r.k === 12) {
      g.fragments++
      g.event('message', 'Machine part recovered')
    } else {
      g.fossils++
      if (g.fossils % 5 === 0) {
        g.credits += 175
        g.event('message', g.trial ? 'Fossil complete' : 'Fossil complete • +175 credits')
      } else g.event('message', 'Fossil • ' + (g.fossils % 5) + ' / 5')
    }
    g.loot(3, r)
  } else g.event('blast', r)
}
// A fault survey is completed by steering, so drones and Pulse cannot solve it.
function survey(g, dt, left) {
  if (g.intro || left < 1) {
    g.mark = null
    return
  }
  if (!g.mark) {
    g.markWait = (g.markWait ?? 2) - dt
    if (g.markWait > 0 || left < 4) return
    const lanes = [32, 88, 144, 200, 256, 312, 368].filter(
      (x) => x !== g.lastMark && (g.trial || Math.abs(x - g.x) > (g.build === 'lancer' ? 143 : 60)),
    )
    const x = lanes[Math.floor(g.layout(300 + (g.surveys || 0))() * lanes.length)]
    g.surveys = (g.surveys || 0) + 1
    g.mark = { x, left: 4.5, charge: 0 }
    g.lastMark = x
  }
  const m = g.mark
  m.left -= dt
  if (m.left <= 0) {
    g.mark = null
    g.markWait = 1.6
    return
  }
  m.charge =
    Math.abs(g.x - m.x) < 27 || (mirror(g) && perk(g, 0, 0) && Math.abs(400 - g.x - m.x) < 27)
      ? m.charge + dt
      : 0
  if (m.charge < 0.58) return
  g.mark = null
  g.markWait = 2.5
  g.marks = (g.marks || 0) + 1
  const p = { x: m.x, y: 92 }
  g.event('blast', p)
  for (const a of g.rocks)
    if (a.hp && Math.abs(a.x - m.x) < 28 && a.y < g.y && a.y > 0) g.breakRock(a, a.hp)
  if (g.trial) g.trial.marks++
  else {
    g.bonus += 35
    g.clock += Math.min(2, Math.max(0, left - 1))
  }
  g.event('message', g.trial ? 'Survey • +100 points' : 'Survey • +35 credits • Shortcut')
}
export function mine(g, dt) {
  const left = g.duration - g.clock
  if (left <= 0) {
    g.finishPart()
    return
  }
  survey(g, dt, left)
  g.wait -= dt
  const drift = g.key === 'tides' || (g.zone === 3 && g.key === 'ruins')
  g.hot = g.key === 'slag' || g.key === 'magma'
  g.dark = g.key === 'mist' && g.pulseTime === 0 && g.reveal <= 0
  if (g.key === 'void') g.pull(dt, g.trial ? 48 : 75)
  for (const r of g.rocks) {
    if (drift) {
      r.origin ??= r.x
      r.x = clamp(r.origin + Math.sin(g.clock * 1.3 + r.y / 90) * 34, 22, 378)
    }
    r.y += g.speed * dt
    r.flash = Math.max(0, r.flash - dt)
    if (r.k === 11 && r.hp && r.y >= 350) {
      r.hp = 0
      g.event('blast', r)
      if (distance(g.ship, r) < 103 && g.hurt()) return
    }
  }
  if (g.wait <= 0 && left > (g.trial ? 90 : 370) / g.speed) {
    row(g, -30, -1)
    g.wait += 56 / g.speed
  }
  let target = null
  for (const r of g.rocks)
    if (r.hp && r.y < g.y && Math.abs(r.x - g.x) < (g.model === 7 ? 47 : 27) && (!target || target.y < r.y))
      target = r
  g.beam = target && !g.jam ? { x: target.x, y: target.y } : null
  if (g.hot) g.heat = clamp(g.heat + dt * (g.beam ? 0.19 : -0.61), 0, 1)
  if (g.heat >= 1) {
    g.jam = 1.7
    g.heat = 0.8
    g.event('message', 'Beam cooling')
  }
  if (target && g.firing <= 0 && !g.jam) {
    g.firing = 0.18 / (1 + g.levels.rapid * 0.15)
    const damage = g.beamDamage * (merged(g) ? 2 : 1)
    g.breakRock(target, damage)
    const count = (g.levels.split ? 1 : 0) + (g.has(1) ? 1 : 0)
    let n = 0
    if (g.model === 1) {
      const behind = g.rocks.find((a) => a.hp && a.y < target.y && Math.abs(a.x - target.x) < 29)
      if (behind) {
        g.event('arc', target, behind)
        g.breakRock(behind, damage)
      }
    }
    if (count)
      for (const a of g.rocks) {
        if (a.hp && a !== target && distance(target, a) < 86) {
          g.event('arc', target, a)
          g.breakRock(a, Math.ceil(damage * (n === 0 && g.levels.split ? g.levels.split * 0.2 : 0.75)))
          if (++n >= count) break
        }
      }
    g.event('cut', target)
  }
  for (const r of g.rocks) {
    if (!r.hp || distance(r, g.ship) > 31) continue
    if (r.k === 5) g.breakRock(r, r.hp)
    else {
      r.hp = 0
      if (g.hurt()) return
    }
  }
  g.rocks = g.rocks.filter((r) => r.hp && r.y < 573)
  if (!g.rocks.length) {
    if (!g.trial && left <= 520 / g.speed) g.finishPart()
    else g.wait = 0
  }
}
