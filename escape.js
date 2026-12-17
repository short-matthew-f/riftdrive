import { guard, collector, perk } from './builds.js'
import { clamp, distance } from './campaign.js'

export const escapeHelp = {
  devourer: 'The jaws track you, then snap. Sidestep the red zone. Pulse drops a bomb behind you.',
  collapse: 'Drill the cracked wall by lining up early. Graze the edge for boost or slip through the gap.',
  reactor: 'Watch the turbine spokes. Dodge the tips and fly through gaps in the shutters.',
  gravity: 'The well pulls you inward. Chain rings to keep the shockwave back. Dodge the vortices.',
  race: 'Dodge traffic and skim the pylons to charge your boost.',
  solar: 'Stay inside the blue shadow when the solar flare erupts. Pulse shields you.',
  pursuit: 'The sight locks just before firing. Sidestep the shot and steer around the debris.',
}
export function beginEscape(g) {
  g.pressure = 0
  g.spawned = 0
  g.gap = 200
  g.wait = 0.7
  g.passed = 0
  g.speed = 148 + Math.min(88, g.depth * 9)
  g.threat = 3.4
  g.lock = null
  g.flash = 0
  g.boost = 1
  g.boostTime = 0
  g.near = 0
  g.cover = 200
  g.aimX = 200
  g.beam = null
  g.sealed = false
  if (g.key === 'pursuit') g.hunted ??= true
  g.gates = []
}
export function gate(g) {
  const key = g.key,
    i = g.spawned++,
    rand = g.layout(900 + i)
  g.gap = clamp(g.gap + (rand() < 0.5 ? -1 : 1) * (85 + rand() * 112), 64, 336)
  const add = (kind, x, extra = {}) => g.gates.push({ x, kind, y: -40, checked: false, ...extra })
  if (key === 'reactor' && i % 3 !== 2)
    add('rotor', g.gap, { angle: rand() * Math.PI, spin: (rand() > 0.5 ? 1 : -1) * 2.2 })
  else if (key === 'collapse') add('wall', g.gap, { width: 91, hp: 4, breakX: null })
  else if (key === 'reactor') add('door', g.gap, { width: 127 })
  else if (key === 'gravity' || key === 'race') {
    add('ring', g.gap)
    add(key === 'gravity' ? 'well' : 'car', g.gap < 200 ? g.gap + 87 : g.gap - 87)
  } else {
    add('rock', 36 + rand() * 328)
    if (rand() < 0.62) add('ring', g.gap)
  }
  g.wait = key === 'reactor' ? 1.65 : key === 'collapse' ? 1.42 : key === 'race' ? 0.93 : 1.25
}
function gain(g, n) {
  g.pressure = Math.max(0, g.pressure - 0.115)
  g.boost = Math.min(1, g.boost + n)
  g.near++
  g.trigger('pass', g.ship)
  g.bestChain = Math.max(g.bestChain || 0, g.near)
  if (g.near % 5 === 0) {
    const credits = 10 + g.near + (g.mod('wager') ? 60 : 0)
    if (g.mod('wager')) g.loot(3, g.ship, 3)
    g.loot(0, g.ship, credits)
    g.event('message', g.near + ' clean passes • +' + credits + ' copper')
  }
  g.event('rush', g.ship)
}
function crash(g) {
  if (g.invuln || g.pulseTime || g.boostTime || guard(g)) return
  if (g.decoys) {
    g.decoys--
    g.invuln = 1
    g.event('message', 'Decoy deployed • ' + g.decoys + ' left')
    return
  }
  g.near = 0
  g.pressure += 0.18
  g.event('crash', g.ship)
  g.hurt()
}
export function boost(g) {
  if (g.mode !== 2 || g.docked || g.cleared || g.boost < 1 || g.boostTime) return false
  g.boost = 0
  g.boostTime =
    2.25 + Number(g.spec.officer === 2) + (g.mod('burn') ? 2 : 0) + (g.module(2) || g.mod('boost') ? 1 : 0)
  g.pressure = Math.max(0, g.pressure - 0.28)
  g.event('rush', g.ship)
  return true
}
function threats(g, dt) {
  g.flash = Math.max(0, g.flash - dt)
  if (g.key === 'gravity') {
    g.pull(dt, 134)
  }
  const key = g.hunted ? 'pursuit' : g.key
  if (!['solar', 'pursuit', 'devourer'].includes(key)) return
  if (key === 'pursuit' && !g.hunted) return
  g.threat -= dt
  if (g.threat < 2.4 && g.lock === null) {
    g.cover = 55 + g.rand() * 290
    g.lock = g.x
  }
  if (g.lock !== null && g.threat > 0.69) g.lock = g.x
  if (g.threat <= 0) {
    g.aimX = g.lock
    g.flash = 0.33
    g.lock = null
    g.threat = key === 'solar' ? 4.9 : key === 'devourer' ? 3.7 : g.key === 'pursuit' ? 3.25 : 5.5
    if (
      key === 'solar' ? Math.abs(g.x - g.cover) > 51 : Math.abs(g.x - g.aimX) < (key === 'devourer' ? 58 : 24)
    )
      crash(g)
    else gain(g, 0.25)
  }
}
export function chase(g, dt) {
  g.beam = null
  g.boostTime = Math.max(0, g.boostTime - dt)
  if (g.boostTime) g.clock += dt * 0.72
  g.pressure += dt * (g.key === 'gravity' ? 0.036 : 0.016)
  threats(g, dt)
  if (g.docked) return
  g.wait -= dt
  if (g.wait <= 0 && g.clock < g.duration - 2) gate(g)
  for (const a of g.gates) {
    a.y += g.speed * dt * (g.boostTime ? 1.52 : 1)
    if (a.kind === 'rotor') a.angle += dt * a.spin
    if (a.kind === 'door') a.width = Math.max(88, a.width - dt * 15)
    const dx = Math.abs(a.x - g.x),
      dy = g.y - a.y
    if (a.kind === 'wall' && dy > 22 && dy < 300 && dx > 44 && a.hp) {
      if (a.breakX === null || Math.abs(g.x - a.breakX) > 30) {
        a.breakX = g.x
        a.hp = 4
      }
      g.beam = { x: g.x, y: a.y }
      if (g.firing <= 0) {
        g.firing = 0.16
        a.hp = Math.max(0, a.hp - (g.model === 1 ? 2 : 1))
        g.event(a.hp <= 0 ? 'blast' : 'cut', g.beam)
      }
    }
    if (a.checked) continue
    if (a.kind === 'rotor') {
      // Project the ship onto each of the two spinning blades.
      const vx = g.x - a.x,
        vy = g.y - a.y
      let hit = false
      for (const angle of [a.angle, a.angle + Math.PI / 2]) {
        const along = vx * Math.cos(angle) + vy * Math.sin(angle)
        const normal = vy * Math.cos(angle) - vx * Math.sin(angle)
        if (Math.abs(along) < 88 && Math.abs(normal) < 14) hit = true
      }
      if (hit) {
        a.checked = true
        crash(g)
      } else if (dy < -90) {
        a.checked = true
        if (dx < 114) gain(g, 0.36)
      }
    } else if (dy <= 10) {
      a.checked = true
      g.passed++
      const kind = a.kind
      if (kind === 'ring') {
        if (dx < 30 || collector(g, a.x, 30)) {
          if (dx >= 30 && g.build === 'echo' && perk(g, 1, 1)) g.repair(1)
          gain(g, 0.4)
          g.loot(1, a, g.mod('yield') ? 4 : 1)
        } else if (g.key === 'gravity') g.pressure += 0.042
      } else if (kind === 'wall' || kind === 'door') {
        if (dx > a.width / 2 - 9 && (a.hp !== 0 || Math.abs(a.breakX - g.x) > 30)) crash(g)
        else {
          gain(g, 0.24)
          if (kind === 'door' && dx < 24) g.loot(1, a, g.mod('yield') ? 4 : 1)
        }
      } else if (dx < 32) crash(g)
      else if (dx < 60) gain(g, 0.5)
      if (g.pulseTime && g.has(3)) g.boost = 1
    }
    if (g.docked) return
  }
  g.gates = g.gates.filter((a) => a.y < 645)
  if (g.pressure >= 1) {
    g.dock(true)
    return
  }
  if (g.clock >= g.duration) g.finishPart()
}
