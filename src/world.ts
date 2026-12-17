import {
  crew,
  discover,
  leads,
  prototype,
  multipliers,
  rift,
  riftLimit,
  evolves,
  evolution,
  pairs,
  salvageRate,
} from './expedition.js'
import { rooms, rigs, routes, jobs, mines, limits, gear, gifts, type Rig } from './content.js'
export function random(seed: number) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export type Load = { rig: Rig; fit: number[]; perks: number[]; levels: number[] }
export type Launch = Load & {
  officer?: number
  mission?: 'lead' | 'rift'
  danger?: number
  deep?: boolean
  paint?: number
  seed: number
  region: number
  key: string
  hull: number
  mods: string[]
  drones: number
  stage: number
}
export type Tape = { spec: Launch; ticks: number; commands: number[][] }
export type Run = {
  deep: boolean
  region: number
  seed: number
  history: number[]
  passengers: number[]
  rifts: number
  sealed: boolean
  lead?: number
  debrief?: string
  path: number[]
  mods: string[]
  hull: number
  cargo: number[]
  drones: number
  find: number
  trade?: 'patch' | 'reroll'
  offer: string[]
  tape: Tape | null
  report: string
}
export type Result = {
  deep: boolean
  cleared: boolean
  wreck: boolean
  cargo: number[]
  region: number
  count: number
  find: number
  first: boolean
  recruits?: number[]
  bonus?: number
}
export type Save = Load & {
  crew: number[]
  officer: number
  medals: number[]
  paint: number
  version: number
  credits: number
  stock: number[]
  timestamp: number
  record: number[]
  signal: number
  runs: number
  wins: number[]
  run: Run | null
  last: Tape | null
  result: Result | null
  muted: boolean
}
export function fresh(): Save {
  return {
    crew: [],
    officer: -1,
    medals: [],
    paint: 0,
    version: 1,
    rig: 'echo',
    fit: [0, 0, 0, 0, 1],
    perks: [0, 0, 0],
    levels: [0, 0, 0, 0, 0, 0],
    credits: 0,
    stock: [0, 0, 0],
    timestamp: 0,
    record: [],
    signal: 0,
    runs: 0,
    wins: [],
    run: null,
    last: null,
    result: null,
    muted: false,
  }
}
export const maxHull = (s: Load) => 6 + s.levels[3] + (s.fit[0] === 3 ? 3 : 0) - (s.rig === 'echo' ? 1 : 0)
export const perks = (s: Save) => s.perks.slice(0, [1, 3, 6].filter((n) => s.wins.length >= n).length)
export const unlocked = (s: Save) => Math.min(9, s.wins.length)
export function accessible(s: Load, slot: number, item: number) {
  const part = gear[Math.min(slot, 3)]?.[item]
  return !!part && s.levels[part[2]] >= part[3]
}
export function equip(s: Save, slot: number, item: number) {
  if (s.run || slot < 0 || slot > 4 || !accessible(s, slot, item)) return false
  if (slot >= 3 && s.fit[7 - slot] === item) s.fit[7 - slot] = s.fit[slot]
  s.fit[slot] = item
  return true
}
export const value = (s: Save) => Math.floor(s.stock[0] * (1 + s.levels[0] * 0.25))
export function refine(s: Save) {
  const n = value(s)
  s.stock[0] = 0
  s.credits += n
  return n
}
export function price(s: Save, i: number) {
  const lv = s.levels[i]
  const cost = Math.ceil(
    [85, 20, 120, 145, 215, 260][i] * Math.pow(i === 1 ? 1.57 : 2.12, lv) * (i === 1 && lv > 0 ? 2.2 : 1),
  )
  return [
    cost,
    Math.ceil([8, 0, 10, 18, 18, 15][i] * (1 + lv * 0.94) + lv * lv * (i === 1 ? 2 : 7)),
    i === 2 ? 2 + lv * lv * 6 : i === 5 ? 1 + lv * lv * 4 : 0,
  ]
}
export function canBuild(s: Save, i: number) {
  const [cr, co, a] = price(s, i)
  return !s.run && s.levels[i] < limits[i] && s.credits >= cr && s.stock[1] >= co && s.stock[2] >= a
}
export function build(s: Save, i: number, now: number) {
  if (!canBuild(s, i)) return false
  const [cr, co, a] = price(s, i)
  s.credits -= cr
  s.stock[1] -= co
  s.stock[2] -= a
  if (i === 4) {
    collect(s, now)
    s.timestamp = now
  }
  s.levels[i]++
  return true
}
export function passive(s: Save, now: number) {
  const min = clamp(Math.floor((now - s.timestamp) / 60000), 0, 480)
  return [min * s.levels[4], Math.floor((min * s.levels[4]) / 12)]
}
export function collect(s: Save, now: number) {
  const [cu, co] = passive(s, now)
  if (cu) {
    s.stock[0] += cu
    s.stock[1] += co
    s.timestamp = now
  }
}
export type Node = { key: string; lane: number }
export function route(seed: number, z: number, rig: Rig, secret: boolean) {
  const rng = random(seed + z * 1389)
  const pick = (a: string[]) => a[Math.floor(rng() * a.length)]
  const field = () => pick(mines.slice(0, Math.min(8, z + 4)))
  const fight = () => pick(jobs)
  const cross = pick(['race', 'gravity', 'collapse', 'reactor'])
  const a = [
    mines[z],
    z === 0 ? ['rescue', 'ambush', 'siege'][rigs.indexOf(rig)] : fight(),
    'relay',
    fight(),
    field(),
    'boss',
    routes[z][2],
  ]
  const b = [
    a[0],
    pick(['ruins', 'storm', 'frost', 'glacier', 'tides'].filter((k) => k !== a[0])),
    cross,
    pick(mines.slice(0, Math.min(8, z + 4)).filter((k) => k !== a[4])),
    pick(jobs.filter((k) => k !== a[3])),
  ]
  const rows: Node[][] = []
  for (let i = 0; i < 7; i++) {
    if (i === 0 || i >= 5) rows.push([{ key: a[i], lane: 1 }])
    else {
      const keys = [a[i], b[i]]
      if (rng() > 0.5) keys.reverse()
      const mid =
        i === 2
          ? secret
            ? 'ark'
            : pick(jobs.filter((k) => k !== a[1] && k !== a[3]))
          : i === 3
            ? 'port'
            : ''
      rows.push(
        mid
          ? [
              { key: keys[0], lane: 0 },
              { key: mid, lane: 1 },
              { key: keys[1], lane: 2 },
            ]
          : [
              { key: keys[0], lane: 0 },
              { key: keys[1], lane: 2 },
            ],
      )
    }
  }
  return rows
}
export const chart = (s: Save, r: Run) => route(r.seed, r.region, s.rig, s.signal >= 4 && s.levels[5] > 0)
export const linked = (a: Node, b: Node) => Math.abs(a.lane - b.lane) <= 1
export function options(s: Save, r: Run) {
  const rows = chart(s, r),
    i = r.path.length
  return rows[i].map((n, j) => (!i || linked(rows[i - 1][r.path[i - 1]], n) ? j : -1)).filter((j) => j >= 0)
}
export function embark(s: Save, z: number, seed: number, deep = false) {
  if (deep && !s.wins.includes(z)) return false
  if (s.run || s.result || z < 0 || z > unlocked(s) || !Number.isInteger(z)) return false
  s.run = {
    seed,
    deep,
    region: z,
    history: [],
    passengers: [],
    rifts: 0,
    sealed: false,
    path: [],
    mods: [],
    cargo: [0, 0, 0],
    find: -1,
    offer: [],
    tape: null,
    report: '',
    drones: 0,
    hull: maxHull(s),
  }
  return true
}
export function draft(s: Save, r: Run) {
  const n = r.path.length
  if (n === 6) return ['decoy', 'burn', 'wager']
  const rng = random(r.seed + n * 347 + (r.path[n - 1] ?? 0) * 941)
  const pool = Object.keys(gifts).filter((k) => {
    if (r.mods.includes(k) || gifts[k][2] > s.levels[2]) return false
    if (k === 'fire' && s.fit[1] === 1) return false
    if (k === 'armor' && r.deep) return false
    if (
      k === 'scout' &&
      !r.drones &&
      s.fit[0] !== 4 &&
      ![1, 2].includes(s.fit[2]) &&
      !['hive', 'salvage', 'mutiny'].some((m) => r.mods.includes(m))
    )
      return false
    if (
      n === 5 &&
      !evolves(s, r, k) &&
      !['boost', 'armor', 'focus', 'battery', 'overload', 'singular', 'ricochet'].includes(k)
    )
      return false
    return true
  })
  // A late draft can exhaust useful cards. Fill short offers with combat hardware.
  const original = r.trade === 'reroll' ? draft(s, { ...r, trade: undefined }) : []
  for (const key of original) {
    const index = pool.indexOf(key)
    if (index >= 0) pool.splice(index, 1)
  }
  for (const k of ['overclock', 'mutiny', 'lens', 'reserve', 'twinshot']) {
    if (pool.length >= 3) break
    if (!r.mods.includes(k) && !original.includes(k)) pool.push(k)
  }
  while (pool.length < 3 && original.length) pool.push(original.pop()!)
  const pick: string[] = []
  if (!r.trade && n < 5) {
    const pair = pairs[s.rig]
    const wanted = pair.find((k) => pool.includes(k) && evolves(s, r, k))
    if (wanted && n >= 3) pick.push(...pool.splice(pool.indexOf(wanted), 1))
  }
  while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(rng() * pool.length), 1)[0])
  return pick
}
export function trade(s: Save, action: 'patch' | 'reroll') {
  const r = s.run
  if (!r?.offer.length || r.trade) return false
  if (action === 'patch') {
    if (r.hull >= maxHull(s) || r.cargo[1] < 40) return false
    r.cargo[1] -= 40
    r.hull++
    r.trade = action
  } else {
    if (r.cargo[2] < 6 || r.path.length === 6) return false
    r.cargo[2] -= 6
    r.trade = action
    r.offer = draft(s, r)
  }
  return true
}
export function take(s: Save, id: string) {
  const r = s.run
  if (!r?.offer.includes(id)) return false
  if (evolves(s, r, id)) r.mods.push(evolution[s.rig])
  r.mods.push(id)
  if (id === 'armor') r.hull = Math.min(maxHull(s), r.hull + 2)
  r.offer = []
  return true
}
export function visit(s: Save, j: number) {
  const r = s.run
  if (!r || r.tape || r.debrief || r.offer.length || !options(s, r).includes(j)) return false
  const stage = r.path.length,
    key = chart(s, r)[stage][j].key
  delete r.trade
  delete r.lead
  delete r.debrief
  r.path.push(j)
  const seed = (r.seed + (stage + 1) * 7301 + j * 34859) >>> 0
  r.report = ''
  if (key === 'port') {
    r.hull = Math.min(maxHull(s), r.hull + 3)
    r.report = 'Depot • Hull patched by up to 3'
    r.offer = draft(s, r)
  } else if (key === 'relay') {
    r.find = s.signal < 4 ? s.signal : 4 + (seed % 4)
    r.cargo[2] += 3
    discover(s, r, key, true)
    r.report = 'Signal recorded • Bring it home to decode'
    r.offer = draft(s, r)
  } else {
    launch(s, r, key, stage, seed)
  }
  return true
}
function launch(s: Save, r: Run, key: string, stage: number, seed: number, mission?: Launch['mission']) {
  r.tape = {
    ticks: 0,
    commands: [],
    spec: {
      ...(mission ? { mission, danger: mission === 'rift' ? r.rifts + 1 : 0 } : {}),
      officer: s.officer,
      deep: r.deep,
      paint: s.paint,
      region: r.region,
      stage,
      seed,
      key,
      hull: r.hull,
      drones: r.drones,
      mods: [...r.mods],
      levels: [...s.levels],
      rig: s.rig,
      fit: [...s.fit],
      perks: perks(s),
    },
  }
}
export function detour(s: Save) {
  const r = s.run
  if (!r || r.offer.length || r.tape || r.debrief) return false
  const key = r.lead != null ? leads[r.lead][3] : rift(r)
  if (!key) return false
  const seed = (r.seed + r.path.length * 41539 + r.rifts * 34987) >>> 0
  launch(s, r, key, r.path.length, seed, r.lead != null ? 'lead' : 'rift')
  return true
}
export type Outcome = {
  hull: number
  drones: number
  cargo: number[]
  report: string
  failed: boolean
  met?: boolean
}
export function land(s: Save, out: Outcome) {
  const r = s.run
  if (!r?.tape) return
  const { key, mission } = r.tape.spec
  s.last = r.tape
  r.tape = null
  r.hull = out.hull
  r.drones = out.drones
  r.report = out.report
  // Freight bounties reward deeper legs even if the pilot extracts before the gate.
  const bounty = out.failed ? 0 : (r.path.length - 1) * 8 + r.region * 5
  for (let i = 0; i < 3; i++) r.cargo[i] += out.cargo[i]
  if (bounty) {
    r.cargo[0] += bounty
    if (!mission) r.report += ' · +' + bounty + ' Cu freight'
  }
  if (out.failed) return extract(s, true)
  if (mission === 'lead' && r.lead != null) {
    const id = r.lead,
      [, name, , , contact] = leads[id]
    r.history.push(id)
    delete r.lead
    r.debrief = name
    if (out.met) {
      const mod = prototype(s, r, id)
      r.mods.push(mod)
      if (s.crew.includes(contact) || r.passengers.includes(contact)) {
        r.cargo[2] += 8
        r.report = crew[contact][0] + ' sent 8 artifacts.'
      } else {
        r.passengers.push(contact)
        r.report =
          crew[contact][0] +
          ' is aboard. Return safely to recruit your new ' +
          crew[contact][1].toLowerCase() +
          '.'
      }
      r.report += ' ' + gifts[mod][0] + ' fitted • ' + gifts[mod][1]
    } else r.report = 'Contact lost • ' + out.report + '. Keep the salvage and rejoin your route.'
    return
  }
  if (mission === 'rift') {
    if (out.met) r.rifts++
    else r.sealed = true
    r.debrief = out.met ? 'Rift cleared' : 'Rift collapsed'
    r.report = out.report + ' • Escape for ' + multipliers[r.rifts] + '% cargo.'
    if (out.met && r.rifts === riftLimit(r) && r.rifts < 3)
      r.report += ' Deeper rifts open in ' + routes[r.rifts === 1 ? 2 : 5][0] + '.'
    return
  }
  if (r.path.length === 7) return extract(s, false)
  discover(s, r, key, !!out.met)
  if (r.path.length === 3 && r.path[2] === 1 && s.signal >= 4 && s.levels[5]) {
    r.cargo[2] += 8
    r.report += ' • Hidden forge +8 artifacts'
  }
  r.offer = draft(s, r)
}
export function extract(s: Save, wreck = false) {
  const r = s.run
  if (!r || r.tape || (!wreck && r.path.length === 6)) return false
  const cleared = !wreck && r.path.length === 7,
    first = cleared && !s.wins.includes(r.region)
  const recruits = wreck ? [] : r.passengers.filter((i) => !s.crew.includes(i))
  s.crew.push(...recruits)
  if (s.officer === -1 && s.crew.length) s.officer = s.crew[0]
  const bonus = cleared ? multipliers[r.rifts] : 100
  const cargo = r.cargo.map((n, i) =>
    Math.floor((n * (wreck ? (i === 2 ? (s.officer === 4 ? 50 : 0) : salvageRate(s)) : bonus)) / 100),
  )
  cargo.forEach((n, i) => (s.stock[i] += n))
  if (first) s.wins.push(r.region)
  if (cleared && r.deep && !s.medals.includes(r.region)) {
    s.medals.push(r.region)
    s.paint = Math.min(9, s.medals.length)
  }
  if (!wreck && r.find >= 0) {
    if (r.find === s.signal && s.signal < 4) s.signal++
    if (!s.record.includes(r.find)) s.record.push(r.find)
  }
  s.runs++
  s.result = {
    deep: r.deep,
    cleared,
    wreck,
    cargo,
    region: r.region,
    count:
      r.path.length +
      r.history.length +
      r.rifts +
      Number(r.sealed) +
      Number(!!wreck && !!s.last?.spec.mission),
    recruits,
    bonus,
    find: wreck ? -1 : r.find,
    first,
  }
  s.run = null
  return true
}
export const title = (key: string, z: number) => (key === 'boss' ? routes[z][1] : rooms[key][0])
