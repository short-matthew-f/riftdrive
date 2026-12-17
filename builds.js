// Campaign hardware stays fitted when the pilot switches hulls at Helix.
export const tiers = [1, 3, 6]
export const builds = {
  echo: {
    name: 'Echo',
    color: '#d89aff',
    style: 'Mirror wing',
    lesson: 'Move off center. Your twin mines and fires in the opposite lane.',
    tip: 'Split wide to catch pods and rings on both sides. Only your solid ship takes hits.',
    cost: 'One less hull',
    upgrades: [
      [
        ['Remote survey', 'Your twin can hold a gold lane.'],
        ['Convergence', 'Merge at the center for double beam and cannon damage.'],
      ],
      [
        ['Twin shock', 'Pulse also fractures the mirror lane and strikes enemies there.'],
        ['Lifeline', 'Mirror pickups and rings repair one hull.'],
      ],
      [
        ['Prism', 'Your twin fires twice as fast.'],
        ['Phase link', 'Cross the center to phase for 1.2s. Recharges in 5s.'],
      ],
    ],
  },
  lancer: {
    name: 'Lancer',
    color: '#ffad54',
    style: 'Rail cannon',
    lesson: 'Sweep across three lanes. Stop to fire through the entire column.',
    tip: 'Line up your stop to erase shots, pierce a boss or clear debris. Each blast also charges Boost during escape.',
    cost: 'Pulse takes 2s longer',
    upgrades: [
      [
        ['Short fuse', 'Two lanes of travel charge the rail.'],
        ['Broadside', 'Blast three lanes at once.'],
      ],
      [
        ['Capacitor', 'Each blast cuts 1.5s off Pulse.'],
        ['Slipstream', 'Phase for 0.6s after firing. Recharges in 2s.'],
      ],
      [
        ['Aftershock', 'Repeat each blast in the same lane after 0.45s.'],
        ['Redline', 'Deal double rail damage. Blasts fill half a Boost.'],
      ],
    ],
  },
  bastion: {
    name: 'Bastion',
    color: '#80ffad',
    style: 'Sentry platform',
    lesson: 'Hold a lane to plant a turret. Move away and it keeps firing.',
    tip: 'Hold a different lane to relocate. The turret stops enemy shots and guards you nearby during escape.',
    cost: 'Slower movement',
    upgrades: [
      [
        ['Watchtower', 'Leave a second turret behind when you relocate.'],
        ['Siege gun', 'Double turret damage, including against bosses.'],
      ],
      [
        ['Salvage net', 'Turrets collect pods, pickups and rings.'],
        ['Barrier', 'Turrets block shots in a wider area and guard escapes twice as often.'],
      ],
      [
        ['Overdrive', 'Pulse triples turret fire for 5s.'],
        ['Citadel', 'Deploy in 0.4s. Gain 1.2s of cover on relocation, once every 5s.'],
      ],
    ],
  },
}
export const perk = (g, tier, side) => g.perks?.[tier] === side
export function resetRig(g) {
  g.rig = { pods: [], charge: 0, anchor: g.x, delay: 0, lock: 0, burst: 0, beams: [], side: 0 }
}
export function merged(g) {
  return g.build === 'echo' && perk(g, 0, 1) && Math.abs(g.x - 200) < 30
}
export function mirror(g) {
  return g.build === 'echo' && Math.abs(g.x - 200) >= 30
}
export function collector(g, x, radius) {
  if (mirror(g))
    return Math.abs(400 - g.x - x) < radius || g.rig.pods.slice(1).some((p) => Math.abs(p.x - x) < radius)
  return g.build === 'bastion' && perk(g, 1, 0) && g.rig.pods.some((p) => Math.abs(p.x - x) < radius)
}
export function guard(g) {
  if (g.build !== 'bastion') return false
  const turret = g.rig.pods.find((p) => !p.guard && Math.abs(p.x - g.x) < 46)
  if (!turret) return false
  turret.guard = perk(g, 1, 1) ? 3 : 6
  g.invuln = 1
  g.event('message', 'Turret blocked impact')
  return true
}
function phase(g) {
  if (g.rig.lock) return
  g.rig.lock = 5
  g.invuln = Math.max(g.invuln, 1.2)
  g.event('rush', g.ship)
}
export function updateRig(g, dt, previous) {
  const r = g.rig
  r.lock = Math.max(0, r.lock - dt)
  r.burst = Math.max(0, r.burst - dt)
  if (g.build === 'echo') {
    r.twinDelay = Math.max(0, (r.twinDelay || 0) - dt)
    if (mirror(g)) {
      const side = Math.sign(g.x - 200)
      if (r.side && side !== r.side && perk(g, 2, 1)) phase(g)
      r.side = side
      const twin = (r.pods[0] ??= { timer: r.twinDelay })
      twin.x = 400 - g.x
      twin.y = g.y
      if (g.mod('fracture')) {
        for (let i = 1; i <= 2; i++) {
          const wing = (r.pods[i] ??= { timer: 0 })
          wing.x = 200 + (i === 1 ? 1 : -1) * (202 - Math.abs(200 - g.x))
          wing.y = g.y - 38
        }
      }
    } else r.pods.length = 0
  } else if (g.build === 'bastion') {
    if (Math.abs(g.x - r.anchor) > 10) {
      r.anchor = g.x
      r.charge = 0
    }
    if (r.pods.every((p) => Math.abs(p.x - g.x) > 38)) {
      r.charge = Math.min(1, r.charge + (dt * (g.mod('fortress') ? 2 : 1)) / (perk(g, 2, 1) ? 0.4 : 0.85))
      if (r.charge >= 1) {
        if (r.pods.length && perk(g, 2, 1)) phase(g)
        r.pods.unshift({ x: g.x, y: 385, timer: 0, guard: 0 })
        if (r.pods.length > (g.mod('fortress') ? 4 : perk(g, 0, 0) ? 2 : 1)) r.pods.pop()
        g.event('deploy', r.pods[0])
        r.charge = 0
      }
    } else r.charge = 0
    for (const p of r.pods) p.guard = Math.max(0, p.guard - dt)
  } else if (g.build === 'lancer') {
    r.beams = r.beams.filter((b) => (b.life -= dt) > 0)
    if (r.trails) {
      for (const b of r.trails)
        if ((b.left -= dt) <= 0) {
          rail(g, b.x, true)
          b.left = 0.62
          b.hits--
        }
      r.trails = r.trails.filter((b) => b.hits > 0)
    }
    if (r.repeat && (r.repeat.left -= dt) <= 0) {
      rail(g, r.repeat.x, true)
      r.repeat = null
    }
    const travel = Math.abs(g.x - previous)
    r.charge = Math.min(1, r.charge + travel / (perk(g, 0, 0) ? 100 : 150))
    r.delay = travel > dt * 100 ? 0 : r.delay + dt
    if (r.charge >= 1 && !r.repeat && r.delay >= 0.13) {
      rail(g, g.x, false)
      r.charge = 0
    }
  }
  for (const p of r.pods) {
    p.timer = Math.max(0, p.timer - dt)
    p.flash = Math.max(0, (p.flash || 0) - dt)
    if (p.timer || g.mode === 2) continue
    const echo = g.build === 'echo'
    const rate = echo ? (perk(g, 2, 0) ? 2 : 1) : r.burst ? 3 : 1
    const force = !echo && perk(g, 0, 1) ? 2 : 1
    const mining = !g.mode || (g.mode === 3 && g.bossStage)
    if (mining) {
      const target =
        g.mode === 3
          ? Math.abs(g.parts[2].x - p.x) < 44
            ? g.parts[2]
            : null
          : g.rocks.reduce(
              (best, a) =>
                a.hp && a.y < p.y && Math.abs(a.x - p.x) < 28 && (!best || a.y > best.y) ? a : best,
              null,
            )
      if (!target) continue
      p.end = { x: target.x, y: target.y }
      p.flash = 0.16
      if (g.mode === 3) g.hitPart(target, g.beamDamage * force)
      else g.breakRock(target, g.beamDamage * force)
    } else {
      g.shots.push({ x: p.x, y: p.y - 12, vx: 0, vy: -590, force, color: builds[g.build].color })
    }
    p.timer = (echo ? 0.29 : 0.24) / (1 + (mining ? g.levels.rapid * 0.15 : g.levels.fire * 0.12)) / rate
    if (echo) r.twinDelay = p.timer
  }
}
function rail(g, x, repeat) {
  const r = g.rig
  const width = perk(g, 0, 1) ? 80 : 29
  const force = perk(g, 2, 1) ? 4 : 2
  const inLane = (p) => Math.abs(p.x - x) < width && p.y > 0 && p.y < g.y
  r.beams.push({ x, width, life: 0.27 })
  g.event('rail', { x, y: g.y })
  if (!repeat) {
    if (g.mod('railstorm')) (r.trails ??= []).push({ x, left: 0.28, hits: 2 })
    if (perk(g, 1, 0)) g.cool = Math.max(0, g.cool - 1.5)
    if (perk(g, 1, 1) && !r.lock) {
      g.invuln = Math.max(g.invuln, 0.6)
      r.lock = 2
    }
    if (perk(g, 2, 0)) r.repeat = { left: 0.45, x }
  }
  if (!g.mode) {
    for (const a of g.rocks) if (a.hp && inLane(a)) g.breakRock(a, force * g.beamDamage)
  } else if (g.mode === 2) {
    g.boost = Math.min(1, g.boost + (force === 4 ? 0.5 : 0.2))
    for (const a of g.gates)
      if (!a.checked && inLane(a)) {
        if (a.kind === 'wall') {
          a.hp = 0
          a.breakX = x
        }
        if (['car', 'rock', 'well'].includes(a.kind)) {
          a.broken = true
          g.event('blast', a)
        }
      }
    g.gates = g.gates.filter((a) => !a.broken)
  } else {
    g.shots = g.shots.filter((s) => !s.hostile || !inLane(s))
    for (const f of g.foes) if (f.hp && inLane(f)) g.strike(f, g.gunDamage * force)
    if (g.mode === 3)
      for (const p of g.parts)
        if (Boolean(p.side) !== Boolean(g.bossStage) && inLane(p))
          g.hitPart(p, (g.bossStage ? g.beamDamage : g.gunDamage) * force)
  }
}
