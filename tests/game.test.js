import test from 'node:test'
import assert from 'node:assert/strict'
import { Flight, tech, cost, STEP } from '../game.js'
const flight = () =>
  new Flight(
    () => {},
    () => 0.45,
  )
function run(g, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) g.tick(STEP)
}
test('beam cuts directly ahead and a clear brings in a fresh row', () => {
  const g = flight()
  const ore = g.rocks.find((r) => r.k === 0)
  ore.x = g.x
  g.rocks = [ore]
  g.wait = 3
  g.tick(STEP)
  assert.equal(ore.hp, 1)
  run(g, 0.3)
  assert.equal(g.count, 1)
  assert.ok(g.rocks.length > 0)
  assert.equal(g.value, 1)
})
test('pulse cuts a strip, goes on cooldown, and charges again', () => {
  const g = flight()
  const side = g.rocks.find((r) => r.x < 45)
  assert.ok(g.pulse())
  assert.ok(g.count > 0)
  assert.equal(side.hp, side.max)
  assert.ok(!g.pulse())
  run(g, 10.1)
  assert.ok(g.pulse())
})
test('volatile cores and cobalt seams only pay for each ore once', () => {
  const g = flight()
  g.sector = 2
  g.rocks = [4, 4, 1, 1, 1].map((k, i) => ({ k, x: 10 + 55 * i, y: 100, hp: 3 }))
  g.breakRock(g.rocks[0], 3)
  g.breakRock(g.rocks[0], 3)
  assert.deepEqual(g.cargo, [0, 3, 0, 0])
})
test('end of seam opens a pocket, enemy fire can hit, final kill starts chase', () => {
  const g = flight()
  g.clock = 31
  g.rocks = []
  g.tick(STEP)
  assert.equal(g.mode, 1)
  g.invuln = 0
  g.shoot(g.x, g.y, 0, 100, true)
  g.tick(STEP)
  assert.equal(g.hull, 4)
  for (let i = 0; i < 4 && g.mode === 1; i++) {
    for (const f of g.foes) g.strike(f, f.hp)
    g.tick(STEP)
  }
  assert.equal(g.mode, 2)
  assert.ok(g.gates.length)
  assert.equal(g.shots.length, 0)
  assert.equal(g.count, g.total)
})
test('combat pulse clears enemy shots without removing the player volley', () => {
  const g = flight()
  g.enter(1)
  run(g, 1)
  g.shoot(50, 120, 10, 100, true)
  const hp = g.foes[0].hp
  g.pulse()
  assert.ok(g.foes[0].hp < hp)
  assert.ok(g.shots.length)
  assert.ok(g.shots.every((s) => !s.hostile))
})
test('accurate escape earns ore, a relic and a stackable bonus', () => {
  const g = flight()
  g.enter(2)
  for (let i = 0; i < 30 / STEP && !g.cleared; i++) {
    const gate = g.gates.find((a) => !a.checked)
    if (gate) g.move(gate.x, 0)
    g.tick(STEP)
  }
  assert.ok(g.cleared)
  assert.equal(g.cargo[2], g.target)
  assert.equal(g.cargo[3], 1)
  const value = g.value
  g.next()
  g.next()
  assert.equal(g.sector, 2)
  assert.equal(g.value, value)
  assert.equal(g.streak, 1)
  assert.equal(g.mode, 0)
})
test('the shockwave can catch a ship even with hull left, pulse can save it', () => {
  const g = flight()
  g.enter(2)
  g.pressure = 0.99
  g.cargo = [10, 10, 10, 10]
  const saved = JSON.parse(JSON.stringify(g))
  run(g, 0.5)
  assert.ok(g.docked && g.wrecked)
  assert.deepEqual(g.cargo, [5, 5, 5, 5])
  const other = new Flight(() => {}, Math.random, saved)
  other.pulse()
  run(other, 2.25)
  assert.equal(other.hull, other.maxHull)
  assert.ok(other.pressure < 1)
  assert.ok(!other.docked)
})
test('dock, refine, upgrade and resume at the same spot after reload', () => {
  const g = flight()
  g.enter(1)
  run(g, 1.2)
  g.cargo = [20, 20, 20, 20]
  const positions = JSON.stringify(g.foes)
  assert.equal(g.refine(), 0)
  g.dock()
  assert.equal(g.refine(), 440)
  assert.equal(g.refine(), 0)
  for (const i of [0, 4, 8]) assert.ok(g.buy(tech[i]))
  assert.equal(g.credits, 440 - 14 - 22 - 36)
  g.cargo[0] = 10
  const reload = new Flight(() => {}, Math.random, JSON.parse(JSON.stringify(g)))
  reload.launch()
  assert.equal(reload.credits, g.credits + 12)
  assert.equal(reload.mode, 1)
  assert.equal(reload.time, g.time)
  assert.equal(JSON.stringify(reload.foes), positions)
})
test('all systems respect upgrade caps and costs', () => {
  const g = flight()
  g.dock()
  for (const item of tech) {
    const [key, , , price, , cap] = item
    g.credits = price - 1
    assert.ok(!g.buy(item))
    for (let i = 0; i < cap; i++) {
      g.credits = cost(item, i)
      assert.ok(g.buy(item))
      assert.equal(g.credits, 0)
    }
    assert.equal(g.levels[key], cap)
    assert.ok(!g.buy(item))
  }
})
