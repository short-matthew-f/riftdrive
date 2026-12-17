export const ships = [
  ['Prospector', 'Wide pulse and faster recharge', 1, 0, '#56ecff'],
  ['Excavator', 'Rotary drill hits the next rock too', 1, 180, '#ffae45'],
  ['Wasp', 'Fast steering and two pulse charges', 2, 380, '#ffee69'],
  ['Atlas', '+3 hull and a 25% mobile refinery bonus', 3, 700, '#ff8656'],
  ['Hive', 'Two extra mining and combat drones', 4, 1250, '#85ff97'],
  ['Reaper', 'Sweeping twin side cannons', 5, 1800, '#ff5176'],
  ['Phantom', 'Phase through hits every 7 seconds', 6, 2400, '#e899ff'],
  ['Eventide', 'Wide beam and homing cannon rounds', 8, 3500, '#9296ff'],
]
export const parts = [
  ['Midas reactor', 'Every tenth block yields 8 extra credits.'],
  ['Fractal lens', 'A second beam forks to adjacent rock.'],
  ['Devourer’s heart', 'Every 55 ore pickups restore one hull.'],
  ['Ghost engine', 'Passing a barrier in phase resets your boost.'],
  ['Swarm queen', 'Kills can convert an escort into a friendly drone.'],
  ['Singularity cannon', 'Rounds bend toward nearby enemies.'],
  ['Unstable battery', 'Every third pulse recharges immediately.'],
  ['Living metal', 'Repair one hull for 5 copper every 20s.'],
]
export const recipes = [
  ['Armor plate', [14, 0, 0, 0], 28, 'Absorbs a hit', 'foundry'],
  ['Repair bot', [8, 3, 0, 0], 18, 'Auto-repair +2 hull below half'],
  ['Shield cell', [0, 4, 2, 0], 28, '5 seconds of cover on impact'],
  ['Mining drone', [0, 10, 3, 0], 42, 'Permanent mining and combat wing', 'bay'],
  ['Plasma lens', [8, 0, 0, 2], 34, '+1 to both weapons for 90s'],
]
export const lines = [
  ['Conveyors', '+35% faster production', 165, 5],
  ['Storage', 'One extra queue slot', 120, 4],
  ['Automation', 'Repeat a recipe from fresh ore', 500, 1],
  ['Recovery', 'Extract an extra relic from geodes', 875, 1],
]
export const trades = [
  ['Shipyard order', 0, 40, 155],
  ['Coolant order', 1, 20, 210],
  ['Lens order', 2, 12, 285],
  ['Museum order', 3, 6, 390],
]
export function supplies() {
  return {
    fleet: [0],
    model: 0,
    mastery: ships.map(() => 0),
    owned: [],
    equipment: [],
    power: 0,
    factories: [0, 0, 0, 0],
    stock: recipes.map(() => 0),
    jobs: [],
    auto: -1,
    delivered: 0,
    foundry: 0,
    bay: 0,
    fossils: 0,
    fragments: 0,
    blocks: 0,
    mined: 0,
    pulses: 0,
    allies: 0,
    droneTimer: 0,
    metalTimer: 0,
    phaseTimer: 0,
    lensTimer: 0,
    extraCharge: false,
    rescued: 0,
    bonus: 0,
    tool: 0,
    paint: 0,
    killsTotal: 0,
  }
}
export function recipeCost(g, id) {
  if (id === 0) return [14 - 2 * Math.max(0, g.foundry - 1), 0, 0, 0]
  return recipes[id][1]
}
export function canMake(g, id) {
  const cost = recipeCost(g, id),
    need = recipes[id][4]
  return (
    (!need || g[need]) &&
    g.jobs.length < g.queueLimit &&
    cost.every((n, k) => g.cargo[k] >= n) &&
    (id !== 3 || g.stock[3] + g.jobs.filter((j) => j.id === 3).length < g.droneLimit)
  )
}
export function queue(g, id) {
  if (!canMake(g, id)) return false
  recipeCost(g, id).forEach((n, k) => (g.cargo[k] -= n))
  g.jobs.push({ id, left: recipes[id][2] })
  return true
}
export function production(g, dt) {
  const job = g.jobs[0]
  if (job) {
    job.left -= dt * (1 + 0.35 * g.factories[0])
    if (job.left <= 0) {
      g.stock[job.id]++
      g.jobs.shift()
      g.event('message', recipes[job.id][0] + ' ready')
    }
  }
  if (g.auto >= 0 && g.factories[2] && !g.jobs.length && g.time >= g.retry) {
    queue(g, g.auto)
    g.retry = g.time + 1
  }
  if (g.stock[1] && g.hull <= g.maxHull / 2) {
    g.stock[1]--
    g.repair(2)
  }
  if (g.stock[4] && !g.lensTimer) {
    g.stock[4]--
    g.lensTimer = 90
  }
  if (g.has(7) && !g.metalTimer && g.hull < g.maxHull && g.cargo[0] >= 5) {
    g.metalTimer = 20
    g.cargo[0] -= 5
    g.repair(1)
  }
}
export function award(g, index) {
  if (g.owned.includes(index)) {
    g.fragments += 2
    return
  }
  g.owned.push(index)
  if (g.equipment.length < g.slots) g.equipment.push(index)
  g.event('message', parts[index][0] + ' recovered')
}
export function install(g, right) {
  const fac = right ? 'bay' : 'foundry'
  if (g[fac] >= 5) g.fragments += 3
  else g[fac]++
  if (right && g.stock[3] < g.droneLimit && !g.jobs.some((j) => j.id === 3)) g.stock[3]++
  else g.stock[0] += 2
}
export function equip(g, n) {
  if (!g.docked || !g.owned.includes(n)) return false
  if (g.has(n)) g.equipment = g.equipment.filter((i) => i !== n)
  else if (g.equipment.length < g.slots) g.equipment.push(n)
  else return false
  return true
}
export function switchShip(g, n) {
  if (!g.docked) return false
  if (!g.fleet.includes(n)) {
    const [, , unlock, price] = ships[n]
    if (g.sector < unlock || g.credits < price) return false
    g.credits -= price
    g.fleet.push(n)
  }
  if (g.model !== n) g.extraCharge = false
  g.model = n
  g.hull = g.maxHull
  return true
}
