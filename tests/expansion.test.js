import test from 'node:test'
import assert from 'node:assert/strict'
import { Flight, STEP } from '../game.js'
import { ships, queue, production, install, award, equip, switchShip, recipeCost } from '../base.js'
import { mission, itinerary, fields, escapes, battles, routes } from '../campaign.js'
import { roles, spawn } from '../combat.js'

const fixed = () => 0.45
const clone = (g) => JSON.parse(JSON.stringify(g))
function flight(n = 1) {
  const g = new Flight(() => {}, fixed)
  g.sector = n
  g.startSector()
  return g
}
const reload = (g) => new Flight(() => {}, fixed, clone(g))
function run(g, seconds) {
  for (let n = 0; n < Math.round(seconds / STEP); n++) g.tick(STEP)
}
function at(g, key) {
  g.index = g.route.indexOf(key)
  assert.notEqual(g.index, -1)
  g.enter(key)
}
test('both branches of all ten routes have three mining stages, a flagship and a way out', () => {
  const seen = new Set()
  for (let n = 1; n <= routes.length; n++) {
    assert.deepEqual(itinerary(n), itinerary(n + 10))
    for (const side of [0, 1]) {
      const g = flight(n)
      g.finishPart()
      g.choose(side)
      assert.ok(g.route.length >= 5 && g.route.length <= 8)
      assert.equal(new Set(g.route).size, g.route.length)
      const ore = g.route.filter((k) => fields[k]).reduce((t, k) => t + mission(k)[1], 0)
      assert.ok(ore >= 120)
      assert.equal(g.route.at(-2), 'boss')
      assert.ok(escapes[g.route.at(-1)])
      assert.ok(g.route.some((k) => battles[k]))
      for (const key of g.route) seen.add(key)
    }
  }
  for (const key of Object.keys({ ...fields, ...escapes, ...battles })) assert.ok(seen.has(key), key)
})
test('the first junction waits for a deliberate choice and saves a partial cut', () => {
  let g = flight()
  g.move(90, 300)
  run(g, 0.5)
  g.finishPart()
  run(g, 4)
  assert.equal(g.choice, 'junction')
  g.move(300, 450)
  run(g, 0.8)
  assert.ok(g.charge[1] > 0.3)
  g = reload(g)
  g.move(100, 450)
  run(g, 0.5)
  assert.equal(g.charge[1], 0)
  run(g, 1.2)
  assert.equal(g.key, 'rescue')
  assert.equal(g.stock[2], 1)
  assert.equal(g.route.length, 8)
})
test('v1 sector five saves in each old phase preserve progress and join the expanded route', () => {
  for (const mode of [0, 1, 2]) {
    const old = {
      sector: 5,
      mode,
      started: true,
      time: 8,
      clock: 8,
      cargo: [51, 3, 8, 0],
      credits: 554,
      levels: { ...flight().levels, gun: 7 },
      cool: 4,
      x: 156,
      y: 432,
      tx: 156,
      ty: 432,
      hull: 4,
      streak: 2,
      invuln: 0,
      firing: 0,
      pulseTime: 0,
      speed: 60,
      wait: 1,
      shots: [],
      foes: [],
      rocks: [],
      gates: [],
      passed: 2,
      target: 10,
      total: 10,
      kills: 5,
      gap: 200,
    }
    const g = reload(old)
    assert.equal(g.intro, true)
    assert.equal(g.version, 2)
    assert.equal(g.x, 156)
    assert.equal(g.cool, 4)
    g.clock = g.duration - 0.001
    g.tick(STEP)
    assert.equal(g.key, 'cable')
    assert.equal(g.name, 'Saffron Rift')
    assert.equal(g.levels.gun, 7)
    assert.equal(g.credits, 554)
    assert.deepEqual(g.cargo, old.cargo)
    assert.equal(g.streak, 2)
    assert.equal(g.drones, 0)
    assert.equal(g.intro, false)
  }
})
test('all tool, power, convoy and salvage choices persist from the heist through breakout', () => {
  for (let mask = 0; mask < 16; mask++) {
    const tool = mask & 1,
      ore = (mask >> 1) & 1,
      freight = (mask >> 2) & 1,
      bay = (mask >> 3) & 1
    let g = flight(5)
    g.tool = tool
    g.finishPart()
    g.choose(ore)
    assert.equal(g.key, 'convoy')
    assert.equal(g.offline, !ore)
    g = reload(g)
    g.tool = 1 - tool
    g.finishPart()
    g.choose(freight)
    assert.equal(g.key, ore ? 'ambush' : 'race')
    assert.equal(g.bonus, (ore ? 120 : 240) + 120 * tool + 180 * freight)
    at(g, 'boss')
    g.finishPart()
    g.choose(bay)
    assert.equal(g.key, 'pursuit')
    assert.equal(g.sealed, Boolean(!ore && tool))
    assert.equal(g.hunted, !!freight)
    assert.equal(g.bay, bay)
    assert.equal(g.foundry, 1 - bay)
    const payout = g.bonus + (g.sealed ? 0 : 100)
    g.finishPart()
    g = reload(g)
    g.move(260, 432)
    while (g.aim < 1 && !g.cleared) g.tick(STEP)
    g.move(90, 432)
    run(g, 0.8)
    assert.equal(g.cleared, true)
    assert.equal(g.bonus, payout)
    assert.equal(g.cargo[3], 1)
    g.resolveExit(true, true)
    assert.equal(g.bonus, payout)
    assert.equal(g.cargo[3], 1)
    g.dock()
    assert.equal(g.sector, 6)
    assert.equal(g.hunted, null)
    assert.equal(g.bay, bay)
  }
})
test('missing a sealed door costs the tug fee once and leaves a way forward', () => {
  const g = flight(5)
  g.offline = true
  g.heistTool = 1
  g.hunted = true
  g.bonus = 420
  at(g, 'pursuit')
  g.finishPart()
  run(g, 4)
  assert.ok(g.cleared)
  assert.equal(g.bonus, 160)
})
test('a striped support releases one slab and destroys fragile items in the blast', () => {
  const g = flight()
  g.rocks = [7, 0, 9, 12, 3, 2].map((k, i) => ({ x: 40 * i, y: 60, k, hp: 5, slab: i < 5 ? 0 : 1 }))
  g.breakRock(g.rocks[0], 5)
  assert.deepEqual(g.cargo, [1, 0, 0, 0])
  assert.equal(g.fragments, 0)
  assert.equal(g.fossils, 0)
  assert.equal(g.rocks.at(-1).hp, 5)
  for (const k of [9, 12]) g.breakRock({ k, hp: 1 }, 1)
  assert.equal(g.fossils, 1)
  assert.equal(g.fragments, 1)
})
test('vault keys spawn even in rich veins and only pay once', () => {
  const g = flight(1)
  at(g, 'vault')
  for (let i = 0; i < 8; i++) g.row(-100)
  const keys = g.rocks.filter((r) => r.k === 8)
  assert.ok(keys.length >= 3)
  for (const k of keys.slice(0, 3)) {
    g.breakRock(k, k.hp)
    g.breakRock(k, k.max)
  }
  assert.equal(g.cargo[3], 8)
  assert.equal(g.fragments, 1)
})
test('Helix spends raw materials before refining and saves a running job', () => {
  let g = flight()
  g.dock()
  g.cargo = [100, 4, 0, 0]
  assert.equal(queue(g, 0), false)
  install(g, 0)
  install(g, 0)
  assert.equal(recipeCost(g, 0)[0], 12)
  assert.ok(queue(g, 0))
  assert.ok(queue(g, 1))
  assert.equal(queue(g, 0), false)
  assert.deepEqual(g.cargo, [80, 1, 0, 0])
  g.launch()
  assert.equal(g.credits, 83)
  run(g, 1)
  g = reload(g)
  assert.ok(g.jobs[0].left < 28)
  production(g, 27.5)
  assert.equal(g.stock[0], 5)
  assert.equal(g.jobs[0].id, 1)
  g.invuln = 0
  g.hurt()
  assert.equal(g.stock[0], 4)
  assert.equal(g.hull, g.maxHull)
})
test('automation consumes fresh ore, honors the drone cap and can be disabled', () => {
  const g = flight()
  g.factories[2] = 1
  install(g, 1)
  g.auto = 3
  g.cargo = [0, 50, 20, 0]
  production(g, 1)
  assert.equal(g.jobs.length, 1)
  for (let i = 0; i < 4; i++) {
    g.time += 45
    production(g, 45)
  }
  assert.equal(g.stock[3], 3)
  assert.equal(g.jobs.length, 0)
  assert.equal(g.cargo[1], 30)
  g.auto = -1
  production(g, 5)
  assert.equal(g.jobs.length, 0)
})
test('ships have unlock levels, persistent ownership, and distinct abilities', () => {
  const g = flight()
  g.credits = 50000
  g.dock()
  assert.equal(switchShip(g, 7), false)
  g.sector = 8
  for (let i = 0; i < ships.length; i++) assert.ok(switchShip(g, i))
  const left = g.credits
  switchShip(g, 3)
  assert.equal(g.maxHull, 8)
  switchShip(g, 4)
  assert.equal(g.drones, 2)
  switchShip(g, 2)
  g.launch()
  assert.equal(g.credits, left)
  assert.ok(g.pulse())
  assert.ok(g.pulse())
  assert.ok(!g.pulse())
  assert.equal(switchShip(g, 1), false)
})
test('duplicates provide parts and the two equipment slots limit the loadout', () => {
  const g = flight()
  for (const id of [0, 2, 1, 0]) award(g, id)
  assert.deepEqual(g.equipment, [0, 2])
  assert.equal(g.fragments, 2)
  g.dock()
  assert.ok(!equip(g, 1))
  assert.ok(equip(g, 0))
  assert.ok(equip(g, 1))
  assert.deepEqual(reload(g).equipment, [2, 1])
})
test('each enemy role can spawn, and shield carriers protect and release their escorts', () => {
  const g = flight()
  g.enter('ambush')
  g.foes = []
  spawn(
    g,
    roles.map((_, i) => i),
  )
  assert.equal(g.foes.length, 10)
  const carrier = g.foes[4],
    ally = g.foes[2]
  carrier.y = ally.y = 80
  carrier.fire = 0
  g.tick(STEP)
  assert.ok(ally.shield)
  g.strike(carrier, carrier.hp)
  assert.equal(ally.shield, 0)
})
test('rescue and supply pickups have separate effects', () => {
  const g = flight()
  g.enter('rescue')
  g.cool = 6
  g.pickups = ['pulse', 'plasma', 'shield', undefined].map((type) => ({ ...g.ship, type }))
  g.tick(STEP)
  assert.equal(g.saved, 1)
  assert.equal(g.lensTimer, 15)
  assert.equal(g.invuln, 5)
  assert.equal(g.cool, 0)
})
test('wing armor blocks damage until both reactors break, then a mining beam yields one machine', () => {
  const g = flight()
  at(g, 'boss')
  const [left, right, core] = g.parts
  g.pulse()
  assert.equal(core.hp, core.max)
  left.hp = right.hp = 0
  g.tick(STEP)
  assert.equal(g.bossStage, 1)
  core.hp = 1
  run(g, 0.25)
  assert.equal(g.choice, 'salvage')
  assert.deepEqual(g.owned, [0])
  assert.equal(g.fragments, 0)
  g.choose(1)
  assert.equal(g.drones, 1)
  assert.equal(g.key, 'devourer')
})
test('boost deflects an impact and rings replenish it', () => {
  const g = flight()
  at(g, 'devourer')
  g.invuln = 0
  g.gates = [{ x: g.x, y: g.y, kind: 'rock' }]
  assert.ok(g.boostRun())
  assert.ok(!g.boostRun())
  g.tick(STEP)
  assert.equal(g.hull, g.maxHull)
  assert.equal(g.boost, 0)
  g.gates = [{ x: g.x, y: g.y, kind: 'ring' }]
  g.tick(STEP)
  assert.equal(g.boost, 0.4)
  assert.equal(g.cargo[2], 1)
})
test('a chain of clean passes pays a bonus, a hit breaks the chain', () => {
  const g = flight()
  at(g, 'devourer')
  for (let i = 0; i < 5; i++) {
    g.gates = [{ x: g.x, y: g.y, kind: 'ring' }]
    g.tick(STEP)
  }
  assert.equal(g.near, 5)
  assert.equal(g.bonus, 120)
  g.invuln = 0
  g.gates = [{ x: g.x, y: g.y, kind: 'rock' }]
  g.tick(STEP)
  assert.equal(g.near, 0)
  assert.equal(g.bonus, 120)
})
test('convoy theft carries a tracking attack into the reactor escape', () => {
  for (const branch of [0, 1]) {
    const g = flight(7)
    at(g, 'convoy')
    g.finishPart()
    g.choose(branch)
    at(g, 'reactor')
    run(g, 2.1)
    assert.equal(g.lock !== null, Boolean(branch))
  }
})
