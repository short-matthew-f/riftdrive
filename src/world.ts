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
}
export type Save = Load & {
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
  const rng = random(r.seed + r.path.length * 347)
  const pool = Object.keys(gifts).filter((k) => !r.mods.includes(k) && gifts[k][2] <= s.levels[2])
  if (r.trade === 'reroll') {
    const original = draft(s, { ...r, trade: undefined })
    const fresh = pool.filter((k) => !original.includes(k))
    // With five remaining cards the new offer can share one card.
    while (fresh.length < 3) fresh.push(original.pop()!)
    pool.splice(0, pool.length, ...fresh)
  }
  const pick: string[] = []
  for (let i = 0; i < 3 && pool.length; i++) pick.push(pool.splice(Math.floor(rng() * pool.length), 1)[0])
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
    if (r.cargo[2] < 6) return false
    r.cargo[2] -= 6
    r.trade = action
    r.offer = draft(s, r)
  }
  return true
}
export function take(s: Save, id: string) {
  const r = s.run
  if (!r?.offer.includes(id)) return false
  r.mods.push(id)
  if (id === 'armor') r.hull = Math.min(maxHull(s), r.hull + 2)
  r.offer = []
  return true
}
export function visit(s: Save, j: number) {
  const r = s.run
  if (!r || r.tape || r.offer.length || !options(s, r).includes(j)) return false
  const stage = r.path.length,
    key = chart(s, r)[stage][j].key
  delete r.trade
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
    r.report = 'Signal recorded • Bring it home to decode'
    r.offer = draft(s, r)
  } else {
    r.tape = {
      ticks: 0,
      commands: [],
      spec: {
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
  return true
}
export type Outcome = { hull: number; drones: number; cargo: number[]; report: string; failed: boolean }
export function land(s: Save, out: Outcome) {
  const r = s.run
  if (!r?.tape) return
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
    r.report += ' · +' + bounty + ' copper'
  }
  if (out.failed) return extract(s, true)
  if (r.path.length === 7) return extract(s, false)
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
  const salvager = s.fit.slice(3).includes(3)
  const cargo = r.cargo.map((n, i) =>
    Math.floor(n * (wreck ? (i === 2 ? 0 : salvager ? 0.5 : 0.25) : cleared ? 1.5 : 1)),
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
    count: r.path.length,
    find: wreck ? -1 : r.find,
    first,
  }
  s.run = null
  return true
}
export const title = (key: string, z: number) => (key === 'boss' ? routes[z][1] : rooms[key][0])
