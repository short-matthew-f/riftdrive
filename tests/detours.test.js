import test from 'node:test'
import assert from 'node:assert/strict'
import { Flight, replay } from '../exp/flight.js'
import { fresh, embark, take, visit, land, trade, detour, extract, draft, options } from '../exp/world.js'
import { decode } from '../exp/storage.js'
import { pairs, evolution, leads, rift, bounty } from '../exp/expedition.js'
import { rigs, presets } from '../exp/content.js'
const check = (s) => assert.deepEqual(decode(JSON.stringify(s)), s)
function start(seed = 22226, z = 0) {
  const s = fresh()
  s.wins = Array.from({ length: z }, (_, i) => i)
  embark(s, z, seed)
  return s
}
function complete(s, met = true, failed = false) {
  const r = s.run
  if (r.tape) land(s, { hull: r.hull, drones: 0, cargo: [5, 4, 3], met, failed, report: 'Test' })
  check(s)
  if (s.run?.offer.length) {
    assert.ok(take(s, r.offer[0]))
    check(s)
  }
}
function mayday() {
  const s = start()
  for (const j of [0, 1]) {
    visit(s, j)
    complete(s)
  }
  assert.equal(leads[s.run.lead][0], 'rescue')
  return s
}
function gate(s) {
  while (s.run.path.length < 6) {
    assert.ok(visit(s, options(s, s.run)[0]))
    complete(s)
  }
  assert.ok(s.run.mods.includes('decoy'))
  assert.equal(extract(s), false)
}
test('a detour is optional, expires on departure and can be resumed independently of the main path', () => {
  const s = mayday(),
    r = s.run
  const skip = structuredClone(s)
  visit(skip, 1)
  assert.equal(skip.run.lead, undefined)
  assert.equal(detour(skip), false)
  const [, , , key, contact] = leads[r.lead]
  assert.ok(detour(s))
  check(s)
  assert.equal(r.tape.spec.key, key)
  assert.equal(detour(s), false)
  assert.equal(extract(s), false)
  const bad = structuredClone(s)
  bad.run.tape.spec.mission = 'rift'
  assert.throws(() => decode(JSON.stringify(bad)))
  complete(s)
  assert.equal(r.path.length, 2)
  assert.equal(r.lead, undefined)
  assert.equal(r.history.length, 1)
  assert.deepEqual(r.passengers, [contact])
  assert.equal(s.crew.length, 0)
  assert.ok(r.mods.includes('fracture'))
  delete r.debrief
  const wreck = structuredClone(s)
  extract(wreck, true)
  assert.deepEqual(wreck.crew, [])
  assert.ok(extract(s))
  assert.equal(s.officer, contact)
  assert.deepEqual(s.crew, [contact])
  check(s)
})
test('failed follow-ups never grant their prototype or passengers', () => {
  const s = mayday(),
    before = s.run.mods.slice()
  detour(s)
  complete(s, false)
  assert.deepEqual(s.run.passengers, [])
  assert.deepEqual(s.run.mods, before)
  assert.ok(s.run.debrief)
  check(s)
})
test('only escape pays the multiplier, and the fourth rift stays closed', () => {
  const s = start(3, 5)
  gate(s)
  for (let i = 0; i < 3; i++) {
    assert.ok(rift(s.run))
    assert.ok(detour(s))
    assert.equal(s.run.tape.spec.danger, i + 1)
    check(s)
    complete(s)
    delete s.run.debrief
    assert.equal(s.run.rifts, i + 1)
    assert.equal(extract(s), false)
    assert.equal(s.stock[0], 0)
  }
  assert.equal(detour(s), false)
  const before = s.run.cargo[0]
  visit(s, 0)
  const wreck = structuredClone(s)
  complete(wreck, false, true)
  assert.equal(wreck.stock[0], Math.floor((before + 5) / 4))
  assert.equal(wreck.wins.length, 5)
  complete(s)
  assert.equal(s.result.bonus, 400)
  assert.equal(s.stock[0], 4 * (before + 5 + 48 + 25))
  assert.equal(s.result.count, 10)
  assert.deepEqual(s.wins, [0, 1, 2, 3, 4, 5])
})
test('a missed rift objective seals the portal and preserves earlier successes', () => {
  const s = start(12, 2)
  gate(s)
  for (const met of [true, false]) {
    detour(s)
    complete(s, met)
    delete s.run.debrief
  }
  assert.equal(detour(s), false)
  visit(s, 0)
  complete(s)
  assert.equal(s.result.bonus, 250)
})
test('an old Expeditions save migrates once without abandoning a leg or resetting a station', () => {
  for (const inFlight of [true, false]) {
    const s = start()
    s.credits = 37
    visit(s, 0)
    if (!inFlight) land(s, { hull: 5, cargo: [1, 2, 0], drones: 0, report: 'Survey', failed: false })
    delete s.crew
    delete s.officer
    if (inFlight) delete s.run.tape.spec.officer
    for (const k of ['history', 'rifts', 'passengers', 'sealed']) delete s.run[k]
    const result = decode(JSON.stringify(s))
    assert.equal(result.credits, 37)
    assert.deepEqual(result.run.path, [0])
    assert.equal(!!result.run.tape, inFlight)
    check(result)
  }
})
test('every rig evolves once and only for its recipe', () => {
  for (const rig of rigs) {
    const s = start()
    s.rig = rig
    for (const id of pairs[rig]) {
      s.run.offer = [id]
      assert.ok(take(s, id))
    }
    assert.equal(s.run.mods.filter((k) => k === evolution[rig]).length, 1)
    visit(s, 0)
    const g = new Flight(s.run.tape.spec)
    g.move(372, 432)
    for (let i = 0; i < 60; i++) g.tick()
    if (rig === 'echo') assert.equal(g.rig.pods.length, 3)
    if (rig === 'lancer') assert.ok(g.rig.trails.length)
    if (rig === 'bastion') assert.equal(g.rig.pods.length, 1)
  }
})
test('Blast drill never draws Chain reaction. Escape always offers three useful unique choices', () => {
  for (let n = 0; n < 50; n++) {
    const s = start(n * 13561)
    s.fit = [...presets[1]]
    for (let i = 0; i < 6; i++) {
      const r = s.run
      visit(s, options(s, r)[0])
      if (r.tape) land(s, { hull: 4, cargo: [10, 40, 10], drones: 0, report: '', failed: false })
      if (i < 5) trade(s, 'reroll')
      else {
        assert.deepEqual(draft(s, r), ['decoy', 'burn', 'wager'])
        assert.equal(trade(s, 'reroll'), false)
      }
      assert.equal(new Set(r.offer).size, 3)
      assert.ok(!r.offer.includes('fire'))
      take(s, r.offer[0])
      check(s)
    }
  }
})
test('contracts reward objectives, and not just surviving the timer', () => {
  const s = start()
  visit(s, 0)
  const spec = s.run.tape.spec
  for (const key of ['swarm', 'rescue', 'siege', 'ambush', 'escort']) {
    const g = new Flight({ ...spec, key })
    g.kills = 12
    g.saved = 3
    g.finishPart()
    g.finishPart()
    assert.deepEqual(g.cargo, bounty(0, key))
    const miss = new Flight({ ...spec, key })
    miss.ally.hp = 0
    miss.finishPart()
    assert.deepEqual(miss.cargo, [0, 0, 0])
  }
})
test('rift pressure is deterministic, strips armor, disables repairs and follows a warning', () => {
  const s = start(3)
  gate(s)
  detour(s)
  const t = s.run.tape
  t.spec.hull = 4
  const g = new Flight(t.spec)
  assert.equal(g.armor, 0)
  g.repair(1)
  assert.equal(g.hull, 4)
  for (let n = 0; n < 240; n++) {
    g.tick()
    t.ticks++
  }
  assert.ok(g.fissure)
  assert.deepEqual(JSON.stringify(replay(t)), JSON.stringify(g))
})

test('deeper rifts open in Furnace Belt and Icefall', () => {
  for (const [z, n] of [
    [0, 1],
    [1, 1],
    [2, 2],
    [4, 2],
    [5, 3],
    [9, 3],
  ]) {
    const s = start(6, z)
    gate(s)
    for (let i = 0; i < n; i++) {
      assert.ok(detour(s))
      complete(s)
      delete s.run.debrief
    }
    assert.equal(detour(s), false)
  }
})
