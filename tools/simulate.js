import { Flight } from '../exp/flight.js'
import { rigs, rooms, presets } from '../exp/content.js'
import { maxHull } from '../exp/world.js'
import { boost } from '../escape.js'
const [, , key, region = '0', pilot, weapon] = process.argv
let attempts = 0,
  losses = 0,
  seconds = 0
for (const rig of pilot ? [pilot] : rigs)
  for (const [i, fit] of presets.entries()) {
    if (weapon && i !== Number(weapon)) continue
    for (const [idx, [id, [, kind]]] of Object.entries(rooms).entries()) {
      if ((key && key !== id) || kind === 'port' || kind === 'echo') continue
      const z = Number(region),
        load = { fit, rig, perks: [], levels: [0, z, 2, Math.floor(z * 0.5), 0, 0] }
      const g = new Flight({
        ...load,
        region: z,
        key: id,
        hull: maxHull(load),
        stage: kind === 'boss' ? 5 : 0,
        seed: 103 + idx,
        drones: 0,
        mods: [],
      })
      for (let t = 0; t < 13000 && !g.cleared && !g.docked; t++) {
        if (t % 20 === 0) {
          const target = [
            g.mark || g.rocks.find((a) => a.hp && a.y < g.y),
            g.foes.find((a) => a.hp && a.y > 0),
            g.gates.find((a) => !a.checked && (a.width || a.kind === 'ring')),
            g.parts.find((a) => a.hp),
          ][g.mode]
          g.move(target?.x ?? (g.lock !== null && g.threat < 0.6 ? (g.x < 200 ? 330 : 70) : g.x), 432)
          if (g.mode !== 2 || g.pressure > 0.2) g.pulse()
          if (g.mode === 2) boost(g)
        }
        g.tick()
      }
      if (
        !Number.isFinite(g.hull + g.time + g.x + g.power + g.cargo.reduce((a, b) => a + b, 0)) ||
        (!g.cleared && !g.docked)
      )
        throw Error(rig + id)
      attempts++
      losses += +g.docked
      seconds += g.time
      if (key) console.log(rig, id, i, Math.round(g.time), g.hull, g.cargo)
    }
  }
console.log({ attempts, losses, seconds: Math.round(seconds) })
