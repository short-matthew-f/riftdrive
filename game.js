import { resetRig, updateRig, mirror, perk } from './builds.js'
import { routes, itinerary, mission, fork, sectorName, clamp, contracts } from './campaign.js'
import { supplies, production, install } from './base.js'
import { row, breakRock, mine } from './mining.js'
import { startBattle, fight, strike, combatPulse, damagePart } from './combat.js'
import { beginEscape, chase, boost } from './escape.js'
export { pad, clamp, modes, sectorName } from './campaign.js'
export const STEP = 1 / 120
export const materials = [
  ['Copper', 1, '#ff914a'],
  ['Cobalt', 3, '#45dbff'],
  ['Amethyst', 6, '#c288ff'],
  ['Relic', 12, '#ffe36f'],
]
export const categories = ['Mining', 'Combat', 'Industry']
export const tech = [
  ['laser', 'Beam power', '+1 damage per mining tick', 14, 1.49, 25],
  ['rapid', 'Overclock', '+15% mining speed', 34, 1.67, 10],
  ['split', 'Arc cutter', 'Arc to nearby ore at 20% power per level', 95, 2.1, 5],
  ['blast', 'Seismic charge', '+50% pulse damage to ore', 62, 1.68, 8],
  ['gun', 'Cannons', '+1 damage per shot', 22, 1.52, 25],
  ['fire', 'Autoloader', '+12% cannon fire rate', 42, 1.65, 10],
  ['hull', 'Plating', '+1 hull throughout the sector', 38, 1.78, 8],
  ['phase', 'Phase drive', 'Pulse recharges 0.6s faster', 75, 1.8, 8],
  ['mill', 'Refinery', '+20% credits for all cargo', 36, 1.78, 10],
  ['salvage', 'Recovery bay', 'Retain 10% more cargo on wrecks', 40, 1.9, 5],
  ['scanner', 'Spectrometer', 'More rich veins and rare relics', 70, 1.85, 6],
  ['forge', 'Smelter', '+1 credit per copper ore', 50, 2.2, 5],
]
export const cost = (item, n) =>
  n >= item[5] ? Infinity : Math.round(item[3] * item[4] ** n * (1 + Math.max(0, n - 2) ** 1.45 * 0.28))
export class Flight {
  constructor(event = () => {}, rand = Math.random, data = null, build = null) {
    this.build = build
    this.perks = []
    this.event = event
    this.rand = rand
    this.levels = Object.fromEntries(tech.map((t) => [t[0], 0]))
    Object.assign(this, supplies())
    this.credits = 0
    this.cargo = [0, 0, 0, 0]
    this.sector = 1
    this.streak = this.time = this.retry = 0
    this.docked = this.cleared = this.wrecked = this.started = false
    this.hull = this.maxHull
    this.version = 2
    if (data?.version === 2) {
      Object.assign(this, data)
      if (this.trial) this.seedTrial(this.trial.random)
      return
    }
    if (data) {
      // Keep the old board as a short opening leg. The expanded route follows it.
      Object.assign(this, data)
      this.version = 2
      this.route = itinerary(this.sector)
      this.index = 0
      this.intro = true
      this.key = ['harvest', 'swarm', 'reactor'][data.mode]
      this.duration =
        data.mode === 0
          ? 32
          : data.clock +
            Math.max(
              2,
              data.mode === 1
                ? Math.min(35, (data.total - data.kills) * 2)
                : 1.45 * (data.target - data.passed),
            )
      Object.assign(this, {
        rows: 0,
        heat: 0,
        keys: 0,
        jam: 0,
        reveal: 0,
        slow: 0,
        allies: 0,
        lasers: [],
        pickups: [],
        wave: 0,
        reinforce: 4,
        saved: 0,
        protect: false,
        boost: 1,
        boostTime: 0,
        flash: 0,
        near: 0,
        lock: null,
        pressure: data.pressure || 0,
        threat: 4,
        toolChosen: false,
        parts: [],
        speed: data.mode === 2 ? 190 : data.speed,
      })
      this.gates.forEach((a) => (a.kind = 'door'))
      for (const f of this.foes) {
        f.shape = 0
        f.shield = 0
      }
      return
    }
    this.startSector()
  }
  seedTrial(seed) {
    const t = this.trial
    t.random = seed
    this.rand = () => (t.random = (t.random * 16807) % 2147483647) / 2147483647
  }
  // Gameplay rolls such as drops must not change a later trial layout.
  layout(seed) {
    if (!this.trial) return this.rand
    let state = (this.trial.seed + seed * 13691) % 2147483647
    return () => (state = (state * 16807) % 2147483647) / 2147483647
  }
  get slots() {
    return this.sector >= 10 ? 3 : 2
  }
  get droneLimit() {
    return this.sector >= 9 ? 4 : 3
  }
  get queueLimit() {
    return 2 + this.factories[1] + Number(this.sector >= 7)
  }
  get zone() {
    return (this.sector - 1) % 10
  }
  get depth() {
    return Math.min(30, this.sector - 1)
  }
  get detours() {
    let base = contracts[this.zone]
    if (base && this.build) {
      // Seed the first fork with a job that suits this rig, then vary it by sector.
      const jobs = ['rescue', 'ambush', 'siege', 'swarm', 'escort']
      const mines = ['geode', 'circuit', 'ruins', 'mist', 'storm', 'tides', 'frost', 'vault']
      const offset = ['echo', 'lancer', 'bastion'].indexOf(this.build)
      base = [jobs, mines].map((pool) => {
        const open = pool.filter((k) => !this.route.includes(k))
        return open[(this.zone + offset) % open.length]
      })
    }
    const orbit = Math.floor((this.sector - 1) / 10)
    if (!base || !orbit) return base
    const pools = [
      ['escort', 'rescue', 'swarm', 'ambush', 'siege'],
      ['geode', 'ruins', 'mist', 'frost', 'tides', 'vault', 'circuit', 'magma'],
    ]
    return pools.map((pool, i) => {
      const offers = pool.filter((k) => k !== base[i] && !this.route.includes(k))
      return offers[
        (orbit - 1 + this.zone + (this.build === 'bastion' ? 2 : this.build === 'lancer' ? 1 : 0)) %
          offers.length
      ]
    })
  }
  get seam() {
    return this.zone % 5
  }
  get name() {
    return sectorName(this.sector)
  }
  get flagship() {
    return routes[this.zone][1]
  }
  get current() {
    return mission(this.key)
  }
  get ship() {
    return { x: this.x, y: this.y }
  }
  get maxHull() {
    if (this.trial?.rule === 2) return 4
    return (
      (this.build === 'echo' ? 4 : 5) +
      this.levels.hull +
      (this.model === 3 ? 3 : 0) +
      Math.floor(this.mastery[this.model] / 2)
    )
  }
  get reload() {
    if (this.trial?.rule === 0) return 4.4
    return (
      (this.build === 'lancer' ? 12 : 10) -
      this.levels.phase * 0.6 +
      (this.model === 0 ? 0 : 0.8) +
      (this.power === 2 ? -1.1 : 0)
    )
  }
  get retention() {
    return (5 + this.levels.salvage) / 10
  }
  get mult() {
    return (
      1 +
      this.levels.mill * 0.2 +
      Math.min(4, this.streak + Number(this.cleared)) * 0.25 +
      (this.model === 3 ? 0.25 : 0)
    )
  }
  get value() {
    return (
      this.bonus +
      Math.round(
        this.mult *
          this.cargo.reduce((sum, n, i) => sum + n * (materials[i][1] + (i ? 0 : this.levels.forge)), 0),
      )
    )
  }
  get count() {
    return this.cargo.reduce((a, b) => a + b, 0)
  }
  get beamDamage() {
    return (
      (this.trial?.rule === 2 ? 2 : 1) *
      (1 +
        this.levels.laser +
        Number(this.lensTimer > 0) +
        (this.power === 1 ? 2 : 0) +
        Math.ceil(this.mastery[this.model] / 2))
    )
  }
  get gunDamage() {
    return (
      (this.trial?.rule === 2 ? 2 : 1) *
      (1 +
        this.levels.gun +
        Number(this.lensTimer > 0) +
        (this.power === 3 ? 2 : 0) +
        Math.ceil(this.mastery[this.model] / 2))
    )
  }
  get drones() {
    return this.stock[3] + (this.model === 4 ? 2 : 0) + this.allies
  }
  get progress() {
    if (this.choice) return 1
    if (this.mode === 3)
      return (
        1 - this.parts.reduce((sum, p) => sum + p.hp, 0) / this.parts.reduce((sum, p) => sum + p.max, 0)
      )
    return Math.min(1, this.clock / this.duration)
  }
  has(n) {
    return this.equipment.includes(n)
  }
  startSector() {
    this.intro = false
    this.route = itinerary(this.sector)
    this.allies = 0
    this.index = 0
    this.offline = false
    this.hunted = null
    this.toolChosen = false
    this.history = []
    this.heistTool = null
    this.reward = ''
    this.sealed = false
    this.rescued = 0
    this.startMined = this.mined
    this.startKills = this.killsTotal
    this.bestChain = 0
    this.enter(this.route[0])
  }
  enter(key) {
    this.key = key
    const [mode, duration] = this.current
    this.mode = mode
    this.duration = this.trial ? 30 : duration
    if (this.trial) this.seedTrial(this.trial.seed + this.index * 271)
    this.marks = 0
    this.surveys = 0
    this.markWait = key === 'harvest' ? 10 : 2
    this.lastMark = -1
    this.mark = null
    this.legOre = this.mined
    this.clock = 0
    this.choice = null
    this.x = this.tx = 200
    this.y = this.ty = 432
    if (this.build) resetRig(this)
    this.beam = null
    this.sight = null
    this.lock = null
    this.tracked = null
    this.foes = []
    this.shots = []
    this.rocks = []
    this.gates = []
    this.parts = []
    this.lasers = []
    this.pickups = []
    this.invuln = !this.trial && this.sector === 1 && key === 'harvest' ? 12 : 1.6
    this.pressure = this.heat = this.jam = this.slow = this.reveal = this.boostTime = 0
    this.dark = this.hot = this.protect = false
    this.firing = this.cool = this.wait = this.pulseTime = this.rows = this.keys = 0
    this.extraCharge = false
    if (mode === 0) {
      this.speed = 40 + Math.min(37, this.depth * 3.1)
      for (let row = 0; row < 6; row++)
        this.row(
          308 - row * 56,
          !this.trial && this.sector === 1 && key === 'harvest' && !this.index ? row : -1,
        )
      this.wait = 1 / this.speed
    } else if (mode === 2) beginEscape(this)
    else startBattle(this)
    this.event('phase')
  }
  finishPart() {
    if (this.mode === 0 && !this.intro) {
      const extra =
        this.key === 'vault'
          ? Math.floor(this.keys / 3) + ' vaults'
          : (this.marks || 0) + ' survey' + (this.marks === 1 ? '' : 's')
      this.reward = '+' + (this.mined - (this.legOre ?? 0)) + ' ore • ' + extra
    }
    if (this.trial) {
      this.advance()
      return
    }
    if (this.intro) {
      this.intro = false
      this.history = []
      this.enter(this.route[0])
      return
    }
    if (this.index === 0 || this.key === 'convoy' || this.key === 'boss') {
      this.choice = this.index === 0 ? 'junction' : this.key === 'convoy' ? 'convoy' : 'salvage'
      this.x = this.tx = 200
      this.y = this.ty = 432
      this.choiceTime = 0
      this.charge = [0, 0]
      this.beam = null
      this.pulseTime = 0
      this.event('fork')
    } else if (this.index === this.route.length - 1 && this.zone === 4) {
      this.choice = 'exit'
      this.choiceTime = 0
      this.aim = 0
      this.charge = [0, 0]
      this.beam = null
      this.event('fork')
    } else this.advance()
  }
  advance() {
    this.choice = null
    if (this.index + 1 < this.route.length) {
      this.index++
      if (this.mode === 0) this.hull = Math.min(this.maxHull, this.hull + 1)
      this.enter(this.route[this.index])
    } else {
      this.cleared = true
      this.cargo[3]++
      this.event('clear')
    }
  }
  junction(dt) {
    this.choiceTime += dt
    if (this.choice === 'exit') {
      const rate = this.hunted ? 2.25 : 1.45
      if (this.aim < 1) {
        this.aim = Math.min(1, this.aim + (dt * rate) / 4)
        this.tracked = this.x
      } else {
        this.aim += dt
        if (this.aim > 1.72) {
          const hit = Math.abs(this.tracked - 260) < 38
          const dodged = !this.hunted || Math.abs(this.tracked - this.x) > 32
          this.resolveExit(hit, dodged)
        }
      }
      return
    }
    const i = this.x < 200 ? 0 : 1
    const x = i ? 300 : 100
    this.charge[1 - i] = 0
    this.beam = null
    if (Math.abs(this.x - x) < 54 && this.choiceTime > 0.75) {
      this.beam = { x, y: 165 }
      this.charge[i] += dt * 0.94
      if (this.charge[i] >= 1) this.choose(i)
    } else this.charge[i] = 0
  }
  resolveExit(hit, dodged) {
    if (this.choice !== 'exit') return
    this.choice = null
    const pay = hit ? (this.sealed ? 0 : 100) : this.sealed ? -200 : 0
    if (pay > 0) this.bonus += pay
    if (pay < 0) {
      const debt = Math.max(0, -pay - this.bonus)
      this.bonus = Math.max(0, this.bonus + pay)
      this.credits = Math.max(0, this.credits - debt)
    }
    this.reward = hit
      ? this.sealed
        ? 'Blast door breached'
        : 'Cache recovered • +100'
      : this.sealed
        ? 'Tug rescue • up to 200 paid'
        : 'Cache missed'
    if (!dodged) {
      this.bonus = Math.max(0, this.bonus - 60)
      this.reward += ' • Grazed'
    }
    this.history.push(this.reward)
    this.advance()
  }
  choose(i) {
    if (!this.choice || this.choice === 'exit' || ![0, 1].includes(i)) return
    const name = fork(this, this.choice)[i][0]
    this.history.push(name)
    this.reward = name
    if (this.choice === 'salvage') {
      install(this, i)
      this.reward = name + ' • Level ' + (i ? this.bay : this.foundry) + ' at Helix'
      if (this.sector === 1 && this.hull < this.maxHull) {
        const patch = Math.min(2, this.maxHull - this.hull)
        this.hull += patch
        this.reward = name + ' installed • +' + patch + ' hull'
      }
    } else if (this.choice === 'junction') {
      if (this.zone === 4) {
        this.offline = i === 0
        this.heistTool = this.tool
        this.route.splice(2, 0, i ? 'ambush' : 'race')
        if (i) this.bonus += 120
        this.reward = i ? 'Amethyst • +120 credits' : 'Shields offline • Doors sealed'
      } else {
        // Optional contracts redirect the flight, without replacing its signature encounter.
        this.route.splice(1, 0, this.detours[i])
        if (!i) this.stock[2]++
      }
    } else {
      this.hunted = i === 1
      const value =
        (this.offline ? 240 : 0) + ((this.heistTool ?? this.tool) === 1 ? 120 : 0) + (i ? 180 : 0)
      this.bonus += value
      this.reward = (i ? 'Carrier in pursuit' : 'Engines disabled') + (value ? ' • +' + value : '')
    }
    this.advance()
  }
  row(y, opening = -1) {
    row(this, y, opening)
  }
  loot(k, p, count = 1) {
    this.cargo[k] += count
    const old = this.mined
    this.mined += count
    if (this.has(2) && Math.floor(old / 55) < Math.floor(this.mined / 55)) this.repair(1)
    this.event('loot', p, k, count)
  }
  repair(n) {
    this.hull = Math.min(this.maxHull, this.hull + n)
    this.event('repair', this.ship)
  }
  breakRock(r, d, blast) {
    breakRock(this, r, d, blast)
  }
  shoot(x, y, vx, vy, hostile) {
    this.shots.push({ x, y, vx, vy, hostile })
  }
  strike(f, d) {
    strike(this, f, d)
  }
  hitPart(p, d) {
    damagePart(this, p, d)
  }
  pulse() {
    if (this.cool > 0 || this.docked || this.cleared || this.choice) return false
    this.pulses++
    if (this.build === 'bastion' && perk(this, 2, 0)) this.rig.burst = 5
    const twin = mirror(this) && perk(this, 1, 0)
    if (twin) this.event('pulse', { x: 400 - this.x, y: this.y })
    if (this.model === 2 && !this.extraCharge) this.extraCharge = true
    else {
      this.extraCharge = false
      if (!this.has(6) || this.pulses % 3) this.cool = this.reload
    }
    this.pulseTime = this.mode === 2 ? 2.3 : 0.55
    this.event('pulse', this.ship)
    if (this.mode === 0) {
      this.pulseX = this.x
      this.heat = 0
      this.jam = 0
      this.reveal = 4
      for (const r of this.rocks)
        if (
          r.y >= 0 &&
          r.y <= this.y &&
          (Math.abs(r.x - this.x) < (this.model === 0 ? 87 : 79) ||
            (twin && Math.abs(r.x - (400 - this.x)) < 80))
        )
          this.breakRock(r, Math.ceil((3 + this.beamDamage) * (1 + this.levels.blast * 0.5)))
    } else if (this.mode === 2) {
      this.pressure = Math.max(0, this.pressure - 0.24)
      if (this.key === 'devourer') {
        this.event('blast', { x: this.x, y: 514 })
        this.threat = 4
        this.lock = null
        this.boost = 1
      }
    } else {
      combatPulse(this)
      if (twin) {
        for (const f of this.foes)
          if (f.hp && f.y > 0 && Math.abs(f.x - (400 - this.x)) < 80) this.strike(f, 3 + this.gunDamage)
        if (this.mode === 3)
          for (const p of this.parts)
            if (Boolean(p.side) !== Boolean(this.bossStage) && Math.abs(p.x - (400 - this.x)) < 80)
              this.hitPart(p, 3 + this.gunDamage)
      }
    }
    return true
  }
  boostRun() {
    return boost(this)
  }
  hurt() {
    if (this.invuln > 0 || this.docked) return false
    if (this.stock[0]) {
      this.stock[0]--
      this.invuln = 1.5
      this.event('message', 'Armor blocked a hit')
      return false
    }
    if (this.stock[2]) {
      this.stock[2]--
      this.invuln = 5
      this.event('message', 'Shield engaged')
      return false
    }
    if (this.model === 6 && this.phaseTimer === 0) {
      this.invuln = 2
      this.phaseTimer = 7
      return false
    }
    this.invuln = 1.55
    this.hull--
    this.event('hurt', this.ship)
    if (!this.hull) {
      this.dock(true)
      return true
    }
    return false
  }
  move(x, y) {
    this.tx = clamp(x, 19, 381)
    this.ty = this.mode === 2 || this.choice ? 432 : clamp(y, 270, 480)
  }
  pull(dt, strength) {
    const delta = ((200 - this.x) * strength * dt) / 160
    this.x = clamp(this.x + delta, 19, 381)
    this.tx = clamp(this.tx + delta, 19, 381)
  }
  companions(dt) {
    this.droneTimer = Math.max(0, this.droneTimer - dt)
    if (!this.drones || this.droneTimer || this.mode === 2) return
    this.droneTimer = 0.58 / (1 + Math.max(0, this.bay - 1) * 0.18)
    const targets =
      this.mode === 0
        ? this.rocks.filter((r) => r.hp && r.y < this.y && r.y > 0).sort((a, b) => b.y - a.y)
        : this.foes.filter((f) => f.hp && f.y > 0)
    for (let i = 0; i < this.drones; i++) {
      const target = targets[i]
      if (!target) break
      const p = this.drone(i)
      this.event('arc', p, target)
      if (!this.mode) this.breakRock(target, Math.ceil(this.beamDamage * 0.55))
      else this.strike(target, Math.ceil(this.gunDamage * 0.67))
    }
  }
  drone(i) {
    const a = this.time * 1.55 + (Math.PI * 2 * i) / this.drones
    return { x: clamp(this.x + Math.sin(a) * 47, 10, 390), y: this.y + Math.cos(a) * 28 }
  }
  tick(dt) {
    if (this.cleared || this.docked) return
    this.started = true
    this.time += dt
    for (const k of [
      'cool',
      'invuln',
      'pulseTime',
      'firing',
      'phaseTimer',
      'lensTimer',
      'metalTimer',
      'slow',
      'jam',
      'reveal',
    ])
      this[k] = Math.max(0, this[k] - dt)
    const previous = this.x
    const step =
      dt *
      (this.mode === 2 ? 540 : this.model === 2 ? 625 : this.model === 1 ? 380 : 440) *
      (this.slow ? 0.42 : 1) *
      (this.build === 'bastion' ? 0.82 : 1)
    this.x += clamp(this.tx - this.x, -step, step)
    this.y += clamp(this.ty - this.y, -step, step)
    if (this.choice) {
      this.junction(dt)
      return
    }
    this.clock += dt
    if (this.trial?.rule === 1) this.pull(dt, 55)
    production(this, dt)
    if (this.build) updateRig(this, dt, previous)
    this.companions(dt)
    if (this.mode === 0) mine(this, dt)
    else if (this.mode === 2) chase(this, dt)
    else fight(this, dt)
  }
  next() {
    if (!this.cleared) return
    this.cleared = false
    this.sector++
    this.streak = Math.min(4, this.streak + 1)
    this.startSector()
  }
  dock(wrecked = false) {
    if (this.docked) return
    this.next()
    this.docked = true
    this.wrecked = wrecked
    if (this.trial) {
      this.event('dock')
      return
    }
    if (wrecked) {
      this.loss = this.count - this.cargo.reduce((s, n) => s + Math.ceil(n * this.retention), 0)
      this.cause = this.pressure >= 1 ? 'Shockwave caught you' : 'Hull breached'
      this.cargo = this.cargo.map((n) => Math.ceil(n * this.retention))
      this.streak = 0
      this.pressure = 0
      this.shots = []
    }
    this.hull = this.maxHull
    this.event('dock')
  }
  refine() {
    if (!this.docked) return 0
    const sum = this.value
    this.credits += sum
    this.cargo.fill(0)
    this.bonus = 0
    return sum
  }
  buy(item) {
    const key = item[0],
      price = cost(item, this.levels[key])
    if (!this.docked || this.credits < price) return false
    this.levels[key]++
    this.credits -= price
    this.hull = this.maxHull
    return true
  }
  launch() {
    if (!this.docked) return
    this.refine()
    this.streak = 0
    this.docked = false
    this.wrecked = false
    this.invuln = Math.max(this.invuln, 2)
    this.tx = this.x
    this.ty = this.y
  }
}
