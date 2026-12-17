import { merged, collector, perk } from './builds.js'
import { clamp, distance } from './campaign.js'
import { award } from './base.js'
export const roles = [
  'Fighter',
  'Interceptor',
  'Bomber',
  'Sniper',
  'Carrier',
  'Swarm',
  'Engineer',
  'Pirate',
  'Grappler',
  'Minelayer',
]
const armor = [5, 4, 8, 6, 11, 2, 6, 5, 7, 6]
const formations = {
  escort: [
    [1, 7, 1],
    [0, 3, 2, 0],
    [8, 2, 8],
    [5, 5, 5, 5, 5, 5, 5],
  ],
  siege: [
    [9, 4, 2],
    [2, 6, 3, 2],
    [1, 2, 2, 1],
    [8, 9, 2, 6],
  ],
  rescue: [
    [8, 7, 8],
    [7, 1, 1, 7],
    [0, 3, 0],
    [5, 5, 5, 5, 5, 5],
  ],
  convoy: [
    [0, 4, 0],
    [7, 2, 7],
    [1, 6, 4, 1],
    [9, 7, 9, 7],
  ],
  ambush: [
    [3, 1, 3],
    [4, 3, 6, 0],
    [3, 0, 0, 3],
    [8, 9, 3, 8],
  ],
  swarm: [
    [5, 5, 5, 5, 5, 5, 5, 5],
    [1, 1, 8, 1, 1],
    [5, 5, 4, 5, 5],
    [1, 7, 6, 1],
  ],
}
export function spawn(g, group) {
  const patterns = formations[g.key] || formations.swarm
  const step = g.wave++
  const pattern = (step + g.zone) % 4
  const kinds = group || patterns[pattern]
  const shape = (step + g.zone + Math.floor(g.layout(600 + step)() * 3)) % 4
  const dir = step % 2 ? 1 : -1
  const power = 1 + 1.24 * g.depth + 0.058 * g.depth ** 2
  for (const [i, kind] of kinds.entries()) {
    if (g.foes.length >= 10) break
    if (g.offline && kind === 4) continue
    // From Furnace Belt on, introduce one marked ace at a time.
    const ace =
      !group &&
      g.sector >= 3 &&
      step % (g.sector < 6 ? 3 : 2) === 1 &&
      i === 0 &&
      !g.foes.some((a) => a.ace)
    const max = Math.ceil(armor[kind] * power * (g.offline ? 0.8 : 1) * (ace ? 2 : 1))
    const offset = i - (kinds.length - 1) / 2
    const base = 200 + offset * Math.min(94, 328 / kinds.length)
    g.foes.push({
      x: base,
      base,
      y: -40 - i * 22,
      kind,
      hp: max,
      ace,
      max,
      age: 0,
      phase: i * 2,
      flash: 0,
      shape,
      dir,
      angle: (i * 2 * Math.PI) / kinds.length,
      alt: shape === 0 ? 180 - Math.abs(offset) * 36 : 70 + (i % 2) * 81,
      fire: ace ? 0.96 : Math.max(1.08, 2.14 - g.depth * 0.15) + i * 0.39,
      shield: 0,
    })
  }
  g.reinforce = Math.max(4.5, 8.3 - 0.36 * g.depth)
  g.emptyTime = 0
}
export function startBattle(g) {
  g.foes = []
  g.shots = []
  g.pickups = []
  g.wave = g.kills = 0
  g.retreat = false
  g.protect = ['escort', 'siege'].includes(g.key)
  g.ally = { x: 200, y: 377, hp: 7 }
  g.saved = 0
  g.podTimer = 2
  g.reinforce = 0
  if (g.mode === 3) {
    const power = 1 + 1.18 * g.depth + 0.041 * g.depth ** 2
    g.bossStage = 0
    g.parts = [-1, 1, 0].map((side) => {
      const max = Math.ceil((side ? 53 : 110) * power)
      return { x: 200 + side * 109, y: 110, side, hp: max, max, flash: 0 }
    })
    g.bossShot = 1.6
    g.sweep = 4
    g.sight = null
    g.beam = null
    g.reinforce = 8
  } else spawn(g)
}
function round(g, x, y, vx, vy, kind = 'bolt') {
  const shot = { x, y, vx, vy, hostile: true, kind, life: kind === 'mine' ? 6 : 9 }
  g.shots.push(shot)
  return shot
}
function aim(g, f, target, spread = 0, speed = 140, kind = 'bolt') {
  const a = Math.atan2(target.y - f.y, target.x - f.x)
  for (let i = -spread; i <= spread; i++)
    round(g, f.x, f.y + 8, Math.cos(a + i * 0.24) * speed, Math.sin(a + i * 0.24) * speed, kind)
}
function moveFoe(g, f, dt) {
  f.age += dt
  f.flash = Math.max(0, f.flash - dt)
  f.shield = Math.max(0, (f.shield || 0) - dt)
  const k = f.kind,
    t = f.age
  if (f.shape === 1) {
    const a = f.angle + t * 0.9
    f.x = 200 + Math.cos(a) * 127
    f.y = Math.min(f.y + 205 * dt, 134 + Math.sin(a) * 85)
  } else if (f.shape === 2) {
    f.x = clamp(f.base + f.dir * 97 * Math.cos(t * 1.6), 23, 377)
    f.y = Math.min(f.y + 172 * dt, f.alt + Math.sin(t * 2 + f.phase) * 30)
  } else {
    f.x = clamp(f.base + Math.sin(t * (k === 1 ? 2.1 : 0.96) + f.phase) * (k === 1 ? 70 : 41), 22, 378)
    f.y = Math.min(f.y + 180 * dt, f.alt + Math.sin(t * 1.6 + f.phase) * 18)
  }
  if (k === 1 || k === 5) {
    if (!f.diving && t > 2.4 + f.phase * 0.19) {
      f.diving = true
      f.diveX = f.x
      f.diveY = f.y
      f.to = g.x
      f.dive = 0
    }
    if (f.diving) {
      f.dive += dt * (k === 1 ? 0.64 : 0.49)
      f.x = clamp(f.diveX + (f.to - f.diveX) * f.dive, 15, 385)
      f.y = f.diveY + (g.y + 90 - f.diveY) * f.dive
      if (distance(f, g.ship) < 27) {
        f.gone = true
        g.hurt()
      }
      if (f.y > 565) f.gone = true
    }
  }
  if (f.age > 14 && g.mode !== 3) f.gone = true
}
function fire(g, f, dt) {
  if (f.gone || f.y < 15) return
  const k = f.kind
  f.fire -= dt
  if (k === 3 && f.fire < 0.85 && f.lock == null) f.lock = g.x
  if (f.fire > 0) return
  const target = g.protect && g.ally.hp && [2, 7, 9].includes(k) ? g.ally : g.ship
  f.fire = Math.max(1.8, 3.05 - g.depth * 0.105) + g.rand() * 0.6
  const speed = 112 + Math.min(98, g.depth * 10)
  if (k === 3) {
    g.lasers.push({ x: f.lock, time: 0.22 })
    if (Math.abs(g.x - f.lock) < 19) g.hurt()
    f.lock = null
  } else if (k === 6) {
    for (const a of g.foes)
      if (a !== f && a.hp > 0 && a.hp < a.max) {
        a.hp = Math.min(a.max, a.hp + Math.ceil(0.14 * a.max))
        g.event('arc', f, a)
      }
  } else if (k === 4) {
    for (const a of g.foes) if (a.kind !== 4 && distance(a, f) < 202) a.shield = 1.7
  } else if (k === 9) round(g, f.x, f.y, 0, 65, 'mine')
  else if (k === 2) aim(g, f, target, 0, 105, 'bomb')
  else if (!f.diving) aim(g, f, target, 0, speed, k === 8 ? 'hook' : k === 7 ? 'steal' : 'bolt')
  if (f.ace && !f.diving) aim(g, f, g.ship, g.sector >= 8 ? 2 : 1, speed * 0.8)
  g.event('enemy', f)
}
export function strike(g, f, d) {
  if (!f.hp || f.gone) return
  f.flash = 0.09
  f.hp = Math.max(0, f.hp - (f.shield ? Math.max(1, Math.floor(d * 0.15)) : d))
  if (f.hp) {
    g.event('cut', f)
    return
  }
  g.kills++
  g.killsTotal++
  if (f.ace) {
    g.bonus += 85
    g.event('message', g.trial ? 'Ace down' : 'Ace down • +85 credits')
  }
  if (f.kind === 4) for (const a of g.foes) a.shield = 0
  if (f.stolen) g.loot(f.stolen - 1, f, 1)
  g.loot([4, 6, 7].includes(f.kind) ? 3 : f.kind === 5 ? 0 : 1, f)
  if (g.has(4) && g.rand() < 0.35) g.allies = Math.min(3, g.allies + 1)
  if (g.killsTotal % 12 === 0) g.fragments++
  if (g.rand() < 0.085 && f.y > 0)
    g.pickups.push({ x: f.x, y: f.y, type: ['pulse', 'shield', 'plasma'][Math.floor(g.rand() * 3)] })
  g.event('blast', f)
}
function boss(g, dt) {
  const t = g.clock,
    core = g.parts[2]
  const exposed = g.bossStage === 1
  const x = 200 + Math.sin(t * (g.zone === 6 ? 1.65 : 0.72)) * (exposed ? 97 : 48)
  const y = 113 + 19 * Math.cos(t * 1.3)
  if (g.zone === 7 || g.zone === 9) g.pull(dt, g.zone === 7 ? 95 : 145)
  for (const p of g.parts) {
    p.x = x + 109 * p.side
    p.y = y + (p.side ? 0 : 16)
    p.flash = Math.max(0, p.flash - dt)
  }
  if (!exposed && g.parts[0].hp + g.parts[1].hp === 0) {
    g.bossStage = 1
    g.shots = []
    g.foes = []
    g.sight = null
    g.invuln = 2
    g.bossShot = 2
    g.event('message', 'Armor split • Drill the core')
    return
  }
  if (exposed) {
    g.beam = Math.abs(x - g.x) < 44 ? { x, y } : null
    if (g.beam && g.firing <= 0) {
      g.firing = 0.17 / (1 + g.levels.rapid * 0.13)
      damagePart(g, core, g.beamDamage * (merged(g) ? 2 : 1))
    }
    if (!core.hp) {
      g.duplicate = g.owned.includes(g.zone % 8)
      award(g, g.zone % 8)
      g.finishPart()
      return
    }
  }
  g.sweep -= dt
  if (g.sweep < 0.95 && g.sight === null) g.sight = g.x
  if (g.sweep <= 0) {
    const hazard = g.sight
    g.sight = null
    g.sweep = 5.7 - g.zone * 0.18
    g.lasers.push({ x: hazard, time: 0.23 })
    if (Math.abs(hazard - g.x) < 23 && g.hurt()) return
  }
  g.bossShot -= dt
  if (g.bossShot <= 0) {
    g.bossShot = exposed ? 2.6 : 2.15
    const speed = 110 + Math.min(100, g.depth * 9)
    switch (g.zone) {
      case 0:
        aim(g, core, g.ship, 2, speed)
        break
      case 1:
        for (let i = 0; i < 8; i++)
          round(g, x, y, Math.sin(t + (i * Math.PI) / 4) * 155, Math.cos(t + (i * Math.PI) / 4) * 155)
        break
      case 2:
        for (const dx of [-90, 0, 90]) round(g, x + dx, y, 0, 144, 'bomb')
        break
      case 3:
        aim(g, core, g.ship, 1, speed, 'hook')
        break
      case 4:
        for (const dx of [-99, 99]) aim(g, { x: x + dx, y }, g.ship, g.offline ? 0 : 1, speed)
        if (g.hunted) round(g, g.x, 0, 0, 130, 'mine')
        break
      case 5:
        for (const dx of [-140, -70, 0, 70, 140]) round(g, x + dx, y, 0, 162, 'hook')
        break
      case 6:
        aim(g, core, g.ship, 0, 285)
        g.bossShot = 0.94
        break
      case 7:
        aim(g, core, g.ship, 1, 92, 'mine')
        break
      case 8:
        for (let i = -3; i <= 3; i++)
          round(g, x, y, Math.sin(i * 0.34) * 156, Math.cos(i * 0.34) * 156, i === 0 ? 'bomb' : 'bolt')
        break
      case 9:
        for (const side of [-1, 1]) round(g, x, y, side * Math.cos(t * 2.6) * 148, 135)
        g.bossShot = 0.54
        break
    }
  }
  if (!exposed && g.reinforce <= 0 && g.foes.length < 2)
    spawn(
      g,
      [
        [5, 5, 5],
        [4, 1],
        [3, 9],
        [7, 8],
        [2, 6],
      ][g.zone % 5],
    )
}
export function damagePart(g, f, d) {
  if (!f.hp) return
  f.hp = Math.max(0, f.hp - d)
  f.flash = 0.08
  g.event(f.hp ? 'cut' : 'blast', f)
  if (!f.hp) g.loot(3, f, 3)
}
export function combatPulse(g) {
  g.shots = g.shots.filter((s) => !s.hostile)
  for (const f of g.foes) if (f.y > 0) strike(g, f, 3 + g.levels.gun)
  if (g.mode === 3)
    for (const p of g.parts) if (Boolean(p.side) !== Boolean(g.bossStage)) damagePart(g, p, 3 + g.gunDamage)
  g.sight = null
  g.sweep = Math.max(g.sweep || 0, 2)
}
function bullets(g, dt) {
  for (const s of g.shots) {
    if (!s.hostile && (g.has(5) || g.model === 7)) {
      const to = g.foes.find((a) => a.y < s.y && Math.abs(a.x - s.x) < 100)
      if (to) s.vx = clamp((to.x - s.x) * 6, -290, 290)
    }
    s.x += dt * s.vx
    s.y += dt * s.vy
    if (s.life != null) {
      s.life -= dt
      if (s.life <= 0) s.dead = true
    }
    if (s.dead) continue
    if (s.hostile) {
      if (g.build === 'bastion') {
        const turret = g.rig.pods.find((p) => !p.guard && distance(p, s) < (perk(g, 1, 1) ? 45 : 24))
        if (turret) {
          turret.guard = 2.4
          s.dead = true
          g.event('blast', s)
          continue
        }
      }
      if (g.protect && g.ally.hp && distance(s, g.ally) < 21) {
        g.ally.hp--
        s.dead = true
        g.event('blast', s)
        if (!g.ally.hp) g.event('message', 'Convoy lost • Salvage the wreck')
        continue
      }
      if (distance(s, g.ship) < (s.kind === 'bomb' || s.kind === 'mine' ? 23 : 15)) {
        s.dead = true
        if (s.kind === 'hook' && !g.invuln) g.slow = 1.55
        if (s.kind === 'steal' && !g.invuln) {
          const pirate = g.foes.find((a) => a.kind === 7 && !a.stolen)
          const k = g.cargo.findLastIndex((n) => n > 0)
          if (pirate && k >= 0) {
            pirate.stolen = k + 1
            g.cargo[k]--
            g.event('message', 'Pirate • Destroy it to recover ore')
          }
        }
        if (g.hurt()) return
      }
    } else {
      const mine = g.shots.find(
        (a) =>
          a.hostile &&
          !a.dead &&
          (a.kind === 'mine' || a.kind === 'bomb' || g.protect) &&
          distance(s, a) < 15,
      )
      if (mine) {
        s.dead = mine.dead = true
        g.event('blast', mine)
        continue
      }
      const f = g.foes.find((a) => a.hp && distance(a, s) < 22)
      if (f) {
        s.dead = true
        strike(g, f, g.gunDamage * (s.force || 1))
      } else if (g.mode === 3) {
        const wing = g.parts.find((p) => p.side && p.hp && distance(p, s) < 36)
        if (wing) {
          damagePart(g, wing, g.gunDamage * (s.force || 1))
          s.dead = true
        }
      }
    }
  }
  g.shots = g.shots.filter((s) => !s.dead && s.y > 0 && s.y < 552 && s.x > 0 && s.x < 400)
}
export function fight(g, dt) {
  g.reinforce -= dt
  g.lasers = g.lasers.filter((l) => (l.time -= dt) > 0)
  if (g.mode === 3) {
    boss(g, dt)
    if (g.choice || g.docked || g.mode !== 3) return
  } else {
    // An early win starts a short mop-up. Defense jobs still last the full watch.
    if (
      !g.trial &&
      !g.intro &&
      !g.protect &&
      !g.retreat &&
      (g.key === 'rescue' ? g.saved >= 3 : g.kills >= 16)
    ) {
      g.retreat = true
      g.duration = Math.min(g.duration, g.clock + 6)
      g.event('message', 'Objective met • Reinforcements stopped')
    }
    if (g.clock >= g.duration || (g.retreat && !g.foes.length && !g.shots.some((s) => s.hostile))) {
      if (g.protect ? g.ally.hp : g.key === 'rescue' ? g.saved >= 3 : g.kills >= 16) {
        g.bonus += 130
        g.fragments += 2
        if (g.trial) g.trial.objectives++
        g.reward = g.trial ? 'Objective met • +200 points' : 'Objective met • +130 credits'
        if (g.key === 'convoy') g.history.push(g.reward)
      } else
        g.reward =
          (g.protect
            ? 'Ally lost'
            : g.key === 'rescue'
              ? g.saved + '/3 pilots saved'
              : g.kills + '/16 kills') + ' • Bonus missed'
      g.finishPart()
      return
    }
    if (!g.foes.length) g.emptyTime = (g.emptyTime || 0) + dt
    if (
      !g.retreat &&
      (g.foes.length
        ? g.reinforce <= 0 && g.foes.length < 5
        : g.emptyTime >= Math.max(0.45, 1.15 - 0.09 * g.depth))
    )
      spawn(g)
    if (g.protect && g.key === 'escort') g.ally.x = 200 + Math.sin(g.clock * 0.7) * 112
    if (g.key === 'rescue') {
      g.podTimer -= dt
      if (g.podTimer <= 0) {
        g.podTimer = 4.3
        g.pickups.push({ x: 40 + 320 * g.rand(), y: -18 })
      }
    }
  }
  g.pickups = g.pickups.filter((p) => {
    p.y += dt * 92
    if (distance(p, g.ship) >= 36) {
      if (Math.abs(p.y - g.y) >= 30 || !collector(g, p.x, 32)) return p.y < 550
      if (g.build === 'echo' && perk(g, 1, 1)) g.repair(1)
    }
    if (p.type === 'pulse') {
      g.cool = 0
      g.event('message', 'Pulse recharged')
    } else if (p.type === 'shield') {
      g.invuln = 5
      g.event('message', 'Shield • 5s')
    } else if (p.type === 'plasma') {
      g.lensTimer += 15
      g.event('message', 'Plasma • +1 damage for 15s')
    } else {
      g.saved++
      g.rescued++
      g.repair(1)
      g.loot(3, p)
    }
    return false
  })
  if (g.firing <= 0 && !(g.mode === 3 && g.bossStage)) {
    g.firing = 0.21 / (1 + g.levels.fire * 0.12)
    g.shoot(g.x, g.y - 18, 0, -590, false)
    if (merged(g)) g.shots.at(-1).force = 2
    if (g.model === 5)
      for (const side of [-1, 1])
        g.shoot(g.x + side * 16, g.y - 7, side * (78 + 66 * Math.sin(g.time * 5)), -540, false)
    g.event('fire')
  }
  for (const f of g.foes) {
    if (!f.hp) continue
    moveFoe(g, f, dt)
    if (g.docked) return
    fire(g, f, dt)
    if (g.docked) return
  }
  bullets(g, dt)
  g.foes = g.foes.filter((f) => f.hp && !f.gone)
}
