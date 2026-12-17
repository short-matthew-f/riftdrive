import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  route,
  chart,
  options,
  visit,
  take,
  extract,
  land,
  embark,
  build,
  passive,
  collect,
  price,
  refine,
  equip,
  perks,
} from '../exp/world.js'
import { load, decode } from '../exp/storage.js'
import { rooms, rigs, limits } from '../exp/content.js'
import { Flight, command, replay } from '../exp/flight.js'
function start(z = 0, seed = 492) {
  const s = fresh()
  s.wins = Array.from({ length: z }, (_, i) => i)
  assert.ok(embark(s, z, seed))
  return s
}
function roundTrip(s) {
  assert.deepEqual(decode(JSON.stringify(s)), s)
}
function win(s) {
  if (s.run.tape) land(s, { hull: s.run.hull, cargo: [40, 5, 2], report: 'OK', drones: 1, failed: false })
  roundTrip(s)
  if (s.run?.offer.length) {
    assert.equal(s.run.offer.length, 3)
    assert.ok(!take(s, 'unknown'))
    assert.ok(take(s, s.run.offer[0]))
    roundTrip(s)
  }
}
test('retired build saves become one fresh station', () => {
  assert.deepEqual(
    load(JSON.stringify({ game: { sector: 5 }, parked: { lancer: {} }, backup: {} })),
    fresh(),
  )
  assert.throws(() => load('not json'))
})
test('invalid and tampered imports fail validation', () => {
  const s = start()
  visit(s, 0)
  roundTrip(s)
  for (const change of [
    (a) => (a.stock[0] = -1),
    (a) => (a.credits = 1.23),
    (a) => (a.fit[0] = 5),
    (a) => (a.run.path = [4]),
    (a) => (a.run.offer = ['bad']),
    (a) => (a.run.tape.spec.key = 'constructor'),
    (a) => (a.run.tape.spec.fit = [6, 0, 0, 1, 3]),
    (a) => (a.run.tape.commands = [[100, 24, 300]]),
  ]) {
    const o = structuredClone(s)
    change(o)
    assert.throws(() => decode(JSON.stringify(o)))
  }
})
test('all maps expose connected routes and seeded variations', () => {
  for (const rig of rigs)
    for (let z = 0; z < 10; z++) {
      const s = start(z)
      s.rig = rig
      const r = s.run,
        map = chart(s, r)
      assert.deepEqual(map, route(r.seed, z, rig, false))
      assert.equal(map[5][0].key, 'boss')
      assert.equal(rooms[map[6][0].key][1], 'chase')
      for (let i = 0; i < 7; i++) {
        const lanes = options(s, r)
        assert.ok(lanes.length)
        assert.ok(!visit(s, 10))
        assert.ok(visit(s, lanes.at(-1)))
        win(s)
        if (i === 5) assert.ok(!extract(s))
      }
      assert.equal(s.wins.length, z + 1)
      assert.ok(s.result.cleared)
      assert.ok(!s.run)
    }
  assert.notDeepEqual(route(1234, 0, 'echo', false), route(2222, 0, 'echo', false))
})
test('extraction keeps resources and removes temporary equipment', () => {
  const s = start()
  visit(s, 0)
  assert.ok(!extract(s))
  assert.ok(!visit(s, 0))
  assert.ok(!equip(s, 1, 1))
  win(s)
  assert.ok(s.run.mods.length)
  assert.ok(extract(s))
  assert.ok(!extract(s))
  assert.deepEqual(s.stock, [40, 5, 2])
  assert.equal(refine(s), 40)
  assert.equal(refine(s), 0)
  assert.ok(build(s, 1, 0))
  assert.equal(s.credits, 20)
  s.result = null
  embark(s, 0, 26)
  visit(s, 0)
  assert.equal(new Flight(s.run.tape.spec).beamDamage, 2)
  assert.deepEqual(s.run.mods, [])
})
test('wrecks salvage ore without granting victory or discoveries', () => {
  const s = start()
  visit(s, 0)
  s.run.find = 0
  land(s, { hull: 0, cargo: [20, 8, 2], report: '', drones: 0, failed: true })
  assert.deepEqual(s.stock, [5, 2, 0])
  assert.ok(s.result.wreck)
  assert.equal(s.signal, 0)
  assert.deepEqual(s.wins, [])
})
test('the archive needs four safe returns to reveal the forge', () => {
  const s = fresh()
  for (let i = 0; i < 4; i++) {
    s.result = null
    embark(s, 0, 721 + i)
    const rows = chart(s, s.run)
    const j = rows[2].findIndex((n) => n.key === 'relay')
    for (const k of [0, j / 2, j]) {
      assert.ok(visit(s, k))
      win(s)
    }
    extract(s)
    assert.equal(s.signal, i + 1)
  }
  s.result = null
  s.levels[5] = 1
  embark(s, 0, 3)
  assert.equal(chart(s, s.run)[2][1].key, 'ark')
})
test('facility prices scale, require stock and stop at the cap', () => {
  const s = fresh()
  for (let i = 0; i < 6; i++) {
    s.credits = 0
    assert.ok(!build(s, i, 0))
    s.credits = 9999999
    s.stock = [0, 10000, 10000]
    for (let k = 0; k < limits[i]; k++) {
      const prev = price(s, i)[0]
      assert.ok(build(s, i, 600))
      assert.ok(price(s, i)[0] > prev)
    }
    assert.ok(!build(s, i, 1000))
  }
  assert.ok(equip(s, 0, 6))
  assert.ok(equip(s, 4, 0))
  assert.deepEqual(s.fit.slice(3), [1, 0])
  s.wins = [0, 1, 2, 3, 4, 5]
  assert.equal(perks(s).length, 3)
})
test('dispatch caps at eight hours and cannot be collected twice', () => {
  const s = fresh()
  s.levels[4] = 2
  s.timestamp = 1000
  const now = 1000 + 60000 * 900
  assert.deepEqual(passive(s, now), [960, 80])
  collect(s, now)
  collect(s, now)
  assert.deepEqual(s.stock, [960, 80, 0])
  assert.deepEqual(passive(s, 0), [0, 0])
})
function game(key = 'harvest', rig = 'lancer', fit = [0, 0, 0, 0, 1]) {
  return new Flight({
    seed: 101,
    stage: 0,
    key,
    region: 0,
    hull: 5,
    drones: 0,
    mods: [],
    fit,
    levels: [0, 0, 0, 0, 0, 0],
    rig,
    perks: [],
  })
}
test('every active encounter replays exactly across all rigs', () => {
  for (const [key, [, kind]] of Object.entries(rooms))
    for (const rig of rigs) {
      if (['port', 'echo'].includes(kind)) continue
      const g = game(key, rig)
      const t = { spec: g.spec, commands: [], ticks: 0 }
      for (let i = 0; i < 430; i++) {
        if (i % 49 === 0) {
          const a = [i, i % 3 ? 68 : 330, 420]
          t.commands.push(a)
          command(g, a)
        }
        if (i === 33) {
          t.commands.push([i, -1, 0])
          g.pulse()
        }
        g.tick()
        t.ticks++
      }
      const h = replay(JSON.parse(JSON.stringify(t)))
      assert.equal(JSON.stringify(g), JSON.stringify(h), rig + ' ' + key)
    }
})
test('cobalt conducts, quartz splits and explosives ruin fragile gears', () => {
  const g = game()
  const blocks = (ks) => ks.map((k, i) => ({ ...g.rocks[0], x: i * 56, y: 280, k, hp: 1 }))
  g.rocks = blocks([1, 1, 1])
  g.breakRock(g.rocks[0], 1)
  assert.equal(g.cargo[1], 3)
  g.rocks = blocks([0, 2, 0])
  g.breakRock(g.rocks[1], 1)
  assert.equal(g.cargo[0], 4)
  g.rocks = blocks([4, 12])
  g.breakRock(g.rocks[0], 1)
  assert.equal(g.cargo[2], 0)
  g.rocks = blocks([12])
  g.breakRock(g.rocks[0], 1)
  assert.equal(g.cargo[2], 1)
})
test('reactors reward different play styles and drones have a cap', () => {
  const g = game()
  g.cool = 10
  for (let i = 0; i < 6; i++) g.trigger('blast', g.ship)
  assert.ok(g.cool <= 5.5)
  assert.ok(g.rocks.some((r) => r.hp < r.max))
  const h = game('swarm', 'bastion', [0, 0, 2, 0, 1])
  for (let i = 0; i < 18; i++) h.trigger('kill', h.ship)
  assert.equal(h.drones, 5)
  assert.equal(h.cargo[1], 3)
})
test('deep orbit requires a cleared region, removes armor and grants repeat-safe medals', () => {
  const s = fresh()
  assert.equal(embark(s, 0, 33, true), false)
  s.wins.push(0)
  for (let n = 0; n < 2; n++) {
    assert.ok(embark(s, 0, 320 + n, true))
    while (s.run) {
      const r = s.run
      assert.ok(visit(s, options(s, r)[0]))
      if (r.tape) {
        const g = new Flight(r.tape.spec)
        assert.equal(g.armor, 0)
        assert.ok(g.spec.deep)
      }
      win(s)
    }
    assert.deepEqual(s.medals, [0])
    assert.equal(s.paint, 1)
    s.result = null
  }
})
test('adjacent legs always offer distinct encounters', () => {
  for (let i = 0; i < 100; i++) {
    const levels = route(i * 3345, i % 10, rigs[i % 3], !!(i % 2))
    levels.slice(1).forEach((level, k) => {
      for (const node of level) assert.ok(!levels[k].some((a) => a.key === node.key))
    })
  }
})
test('field trades consume cargo once, rerolls survive reload and repair is capped', async () => {
  const { trade } = await import('../exp/world.js')
  const s = start()
  visit(s, 0)
  land(s, { hull: 4, drones: 0, cargo: [0, 50, 10], report: '', failed: false })
  const h = structuredClone(s)
  const offer = s.run.offer
  assert.ok(trade(s, 'reroll'))
  assert.ok(s.run.offer.every((k) => !offer.includes(k)))
  assert.equal(s.run.cargo[2], 4)
  assert.ok(!trade(s, 'patch'))
  roundTrip(s)
  assert.ok(trade(h, 'patch'))
  assert.equal(h.run.hull, 5)
  assert.equal(h.run.cargo[1], 10)
  roundTrip(h)
})

test('vent chains hit only the next two spaces in the arrow direction and leave lanes intact', () => {
  for (const dir of [-1, 1]) {
    const g = game('tides')
    const ore = (offset, row = 0) => {
      const col = 3 + dir * offset
      return { ...g.rocks[0], k: 0, col, x: 32 + col * 56, y: 200 + row * 56, hp: 10 }
    }
    const vent = { ...ore(0), k: 7, dir }
    g.rocks = [vent, ore(-1), ore(1), ore(2), ore(3), ore(1, 1)]
    const lanes = g.rocks.map((r) => r.x)
    g.breakRock(vent, 10, true)
    assert.deepEqual(
      g.rocks.map((r) => r.x),
      lanes,
    )
    assert.deepEqual(
      g.rocks.map((r) => r.hp),
      [0, 10, 9, 9, 10, 10],
    )
  }
})
test('wells and Event Horizon damage ore without pulling survivors out of their lanes', () => {
  const g = game('mist')
  const cells = [0, 1, 2, 3].map((col) => ({
    ...g.rocks[0],
    x: 32 + 56 * col,
    col,
    y: 140,
    hp: 20,
    k: col ? 0 : 6,
  }))
  g.rocks = cells
  g.x = g.tx = 368 // Keep the automatic cutter away from the test row.
  for (let i = 0; i < 30; i++) g.tick()
  assert.deepEqual(
    cells.map((r) => r.x),
    [32, 88, 144, 200],
  )
  g.breakRock(cells[0], 20)
  assert.deepEqual(
    cells.map((r) => r.hp),
    [0, 19, 20, 20],
  )
  g.spec.mods.push('horizon')
  g.counter.ore = 7
  g.loot(0, cells[0])
  assert.deepEqual(
    cells.map((r) => r.hp),
    [0, 15, 16, 20],
  )
  assert.deepEqual(
    cells.map((r) => r.x),
    [32, 88, 144, 200],
  )
})
