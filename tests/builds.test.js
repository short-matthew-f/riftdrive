import test from 'node:test'
import assert from 'node:assert/strict'
import { Flight, STEP } from '../game.js'
import { grant, builds, tiers, updateRig, guard, merged } from '../builds.js'
import { newTrial, challenge } from '../trials.js'
const make = (id) => new Flight(undefined, () => 0.45, null, id)
function step(g, seconds) {
  for (let n = 0; n < Math.round(seconds / STEP); n++) g.tick(STEP)
}
const copy = (g) => new Flight(undefined, () => 0.45, JSON.parse(JSON.stringify(g)))
test('different openings fund the first lesson and offer distinct contracts', () => {
  const first = new Set()
  for (const id in builds) {
    const g = make(id)
    assert.equal(g.gunDamage, 1)
    assert.equal(g.beamDamage, 1)
    first.add(g.detours.join())
    g.pulse()
    assert.ok(g.value >= 14)
    for (let i = 1; i <= 30; i++) {
      g.sector = i
      g.startSector()
      if (g.zone === 4) continue
      const jobs = g.detours
      assert.ok(jobs.every((k) => k && !g.route.includes(k)))
      g.finishPart()
      g.choose(i % 2)
      assert.equal(g.key, jobs[i % 2])
    }
  }
  assert.equal(first.size, 3)
})
test('each build has eight upgrade paths and saves all three choices', () => {
  for (const id in builds)
    for (let path = 0; path < 8; path++) {
      let g = make(id)
      for (const [i, sector] of tiers.entries()) {
        g.sector = sector
        g.cleared = false
        assert.equal(grant(g, 0), false)
        g.cleared = true
        assert.ok(grant(g, (path >> i) & 1))
        assert.equal(grant(g, 1), false)
        g.model = 2
        g.next()
        g = copy(g)
        assert.equal(g.build, id)
        assert.equal(g.perks[i], (path >> i) & 1)
      }
    }
})
test('Echo splits, surveys remotely and collects rings without taking mirror damage', () => {
  const g = make('echo')
  assert.equal(g.maxHull, 4)
  g.perks = [0, 1, 1]
  g.move(88, 432)
  g.mark = { x: 312, left: 3, charge: 0 }
  step(g, 1)
  assert.equal(g.rig.pods[0].x, 312)
  assert.equal(g.marks, 1)
  g.enter('devourer')
  g.invuln = 0
  g.hull = 2
  g.x = g.tx = 88
  g.gates = ['ring', 'rock'].map((kind) => ({ kind, x: 312, y: 431 }))
  g.tick(STEP)
  assert.equal(g.hull, 3)
  assert.equal(g.near, 1)
  g.move(312, 432)
  step(g, 0.5)
  assert.ok(g.invuln)
})
test('Echo convergence powers shots only in the middle', () => {
  const g = make('echo')
  g.perks = [1]
  g.enter('swarm')
  g.tick(STEP)
  assert.ok(merged(g))
  assert.equal(g.shots[0].force, 2)
  g.move(80, 432)
  step(g, 0.4)
  assert.ok(!merged(g))
  assert.ok(g.shots.some((s) => s.color))
})
test('Lancer fires after a stop, repeats its cut and respects the phase cooldown', () => {
  const g = make('lancer')
  g.perks = [0, 1, 0]
  g.invuln = 0
  g.move(32, 432)
  step(g, 0.36)
  assert.equal(g.rig.beams.length, 0)
  step(g, 0.2)
  assert.equal(g.rig.beams[0].x, 32)
  assert.ok(g.invuln)
  const h = copy(g)
  h.move(150, 432)
  step(h, 0.66)
  assert.equal(h.invuln, 0)
  assert.ok(h.rig.lock)
  assert.ok(h.rig.beams.some((b) => b.x === 32))
})
test('Lancer can pierce both wing and debris, with extra Boost from Redline', () => {
  const g = make('lancer')
  g.perks = [1, 0, 1]
  g.enter('boss')
  g.x = 90
  g.rig.charge = 1
  g.cool = 8
  updateRig(g, 0.2, g.x)
  assert.equal(g.parts[0].hp, g.parts[0].max - 4)
  assert.equal(g.parts[2].hp, g.parts[2].max)
  assert.equal(g.cool, 6.5)
  g.enter('devourer')
  g.boost = 0
  g.gates = [
    { kind: 'rock', x: 256, y: 170 },
    { kind: 'ring', x: 200, y: 150 },
  ]
  g.rig.charge = 1
  updateRig(g, 0.2, g.x)
  assert.equal(g.boost, 0.5)
  assert.deepEqual(
    g.gates.map((a) => a.kind),
    ['ring'],
  )
})
test('Bastion anchors its turret across moves, saves, ship changes and relocations', () => {
  const g = make('bastion')
  g.perks = [0, 1, 0]
  step(g, 1)
  g.move(50, 432)
  step(g, 0.55)
  assert.equal(g.rig.pods[0].x, 200)
  const h = copy(g)
  h.model = 3
  step(h, 1)
  assert.deepEqual(
    h.rig.pods.map((p) => p.x),
    [50, 200],
  )
  h.pulse()
  assert.equal(h.rig.burst, 5)
  h.enter('devourer')
  assert.equal(h.rig.pods.length, 0)
  step(h, 1)
  assert.ok(guard(h))
  assert.ok(!guard(h))
  assert.equal(h.rig.pods[0].guard, 3)
})
test('campaign builds do not change loaners or old saves', () => {
  const data = JSON.parse(JSON.stringify(make(null)))
  delete data.build
  delete data.perks
  const g = copy(data)
  assert.equal(g.build, null)
  assert.deepEqual(g.perks, [])
  const loan = newTrial(challenge(0), 1)
  step(loan, 2)
  assert.equal(loan.build, null)
  assert.ok(!loan.rig)
})
