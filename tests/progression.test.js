import test from 'node:test'
import assert from 'node:assert/strict'
import { Flight, tech, STEP } from '../game.js'
import { suggestion, chart } from '../progress.js'
import { queue, equip } from '../base.js'
import { spawn } from '../combat.js'

function play(sector) {
  const g = new Flight(
    () => {},
    () => 0.4,
  )
  g.sector = sector
  g.startSector()
  return g
}
test('the first pulse funds the beam lesson, which leaves purchases up to the pilot', () => {
  const g = play(1)
  assert.equal(g.beamDamage, 1)
  assert.equal(g.invuln, 12)
  g.pulse()
  g.dock()
  assert.ok(suggestion(g).refine)
  assert.equal(g.credits, 0)
  g.refine()
  const hint = suggestion(g)
  assert.equal(hint.row, 0)
  assert.equal(hint.section, 0)
  assert.equal(g.beamDamage, 1)
  assert.ok(g.buy(tech[0]))
  assert.equal(g.beamDamage, 2)
  assert.equal(suggestion(g).refine, undefined)
})
test('all ten destinations have a chart entry and late perks persist into another orbit', () => {
  for (let i = 1; i <= 11; i++) {
    const g = play(i)
    assert.equal(chart(g, g.zone).match(/data-zone/g).length, 10)
    assert.equal(g.queueLimit, i >= 7 ? 3 : 2)
    assert.equal(g.droneLimit, i >= 9 ? 4 : 3)
    assert.equal(g.slots, i >= 10 ? 3 : 2)
    g.dock()
    g.owned = [0, 1, 2]
    g.equipment = [0, 1]
    assert.equal(equip(g, 2), i >= 10)
    g.bay = 1
    g.stock[3] = 3
    g.cargo = [50, 50, 50, 50]
    assert.equal(queue(g, 3), i >= 9)
  }
})
test('aces appear in sector three, fire a spread and pay one bounty', () => {
  for (const n of [2, 3, 9]) {
    const g = play(n)
    g.enter('siege')
    g.foes = []
    spawn(g)
    const f = g.foes[0]
    assert.equal(f.ace, n >= 3)
    if (!f.ace) continue
    f.fire = 0.002
    f.y = 80
    g.tick(STEP)
    assert.ok(g.shots.filter((s) => s.hostile).length >= 3)
    g.strike(f, 1e5)
    g.strike(f, 1e5)
    assert.equal(g.bonus, 85)
  }
})
test('dock tips prioritize the current fight or escape over buying a mining ship', () => {
  const g = play(1)
  g.credits = 900
  g.levels.gun = g.levels.laser = 1
  g.enter('swarm')
  assert.match(suggestion(g).title, /Cannons/)
  g.mode = 3
  g.bossStage = 1
  assert.match(suggestion(g).title, /Beam power/)
  g.enter('devourer')
  assert.match(suggestion(g).title, /Plating/)
})
