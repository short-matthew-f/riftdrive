import test from 'node:test'
import assert from 'node:assert/strict'
import { Flight, STEP } from '../game.js'
import { challenge, daily, newTrial, finishTrial, paintCount, tally, score, recordFor } from '../trials.js'

const clone = (g) => JSON.parse(JSON.stringify(g))
function advance(g, seconds) {
  for (let i = 0; i < seconds / STEP; i++) g.tick(STEP)
}
test('survey requires steering and clears a column, skips time and pays once', () => {
  const g = new Flight()
  g.mark = { x: 32, left: 4.5, charge: 0 }
  g.pulse()
  advance(g, 1)
  assert.equal(g.marks, 0)
  g.move(32, 432)
  advance(g, 1.1)
  assert.equal(g.marks, 1)
  assert.equal(g.bonus, 35)
  assert.ok(g.clock > 4)
})
test('clearing a combat objective stops reinforcements and a missed rescue explains the shortfall', () => {
  const g = new Flight()
  g.index = 1
  g.enter('swarm')
  g.kills = 16
  g.tick(STEP)
  assert.equal(g.retreat, true)
  assert.ok(g.duration < 7)
  g.enter('rescue')
  g.saved = 2
  g.clock = g.duration
  g.tick(STEP)
  assert.match(g.reward, /2\/3 pilots saved/)
})
test('later orbits rotate contracts without duplicating another encounter', () => {
  for (let i = 11; i < 51; i++) {
    const g = new Flight()
    g.sector = i
    g.startSector()
    if (g.zone === 4) continue
    const old = g.detours
    assert.ok(old.every((k) => k && !g.route.includes(k)))
    g.sector -= 10
    g.startSector()
    assert.ok(old.every((k, j) => k !== g.detours[j]))
  }
})
test('all ten trials use three timed encounters, no campaign choices and no refit', () => {
  for (let zone = 0; zone < 10; zone++) {
    const g = newTrial(challenge(zone), zone % 3)
    for (let mode = 0; mode < 3; mode++) {
      assert.equal(g.mode, mode)
      assert.equal(g.duration, 30)
      g.clock = 30
      g.tick(STEP)
      assert.ok(!g.choice)
    }
    assert.ok(g.cleared)
  }
})
test('a reloaded trial retains its random sequence, and retry starts an identical layout', () => {
  const a = newTrial(daily(21000 * 86400000), 2)
  assert.deepEqual(a.rocks, newTrial(a.trial, 0).rocks)
  advance(a, 6)
  const b = new Flight(() => {}, Math.random, clone(a))
  for (const g of [a, b]) {
    g.move(118, 432)
    g.pulse()
    advance(g, 8)
  }
  assert.deepEqual(clone(a), clone(b))
})
test('cleared courses protect earned medals independently from best points', () => {
  const c = new Flight()
  c.credits = 500
  c.cargo = [15, 0, 1, 2]
  const initial = clone(c)
  function finish(marks, kills) {
    const g = newTrial(challenge(0), 1)
    g.trial.marks = marks
    g.killsTotal = kills
    g.cleared = true
    const result = finishTrial(c, g)
    assert.deepEqual(finishTrial(c, g), result)
    return result
  }
  assert.equal(finish(0, 200).stars, 2)
  assert.equal(finish(4, 130).stars, 3)
  assert.equal(finish(0, 201).stars, 2)
  assert.equal(tally(c), 3)
  assert.equal(paintCount(c), 5)
  assert.equal(c.records[0].points, 201 * 12 + 200)
  const after = clone(c)
  delete after.records
  after.paint = initial.paint
  assert.deepEqual(after, initial)
})
test('a wreck cannot earn medals and the daily best resets at midnight UTC', () => {
  const c = new Flight()
  const a = daily(20000 * 86400000 - 1),
    b = daily(20000 * 86400000)
  const g = newTrial(a, 1)
  g.killsTotal = 1000
  g.dock(true)
  assert.equal(finishTrial(c, g).stars, 0)
  assert.equal(recordFor(c, a), null)
  const win = newTrial(a, 1)
  win.cleared = true
  finishTrial(c, win)
  assert.equal(recordFor(c, a).points, score(win))
  assert.equal(recordFor(c, b), null)
  assert.equal(tally(c), 0)
})
