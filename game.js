export const STEP = 1 / 120
export const sectors = [
  'Copper Drift',
  'Azure Veil',
  'Furnace Belt',
  'Ghost Reach',
  'Saffron Rift',
  'Icefall',
  'Neon Abyss',
  'Tidal Vault',
  'Shattered Sun',
  'Event Horizon',
]
export const modes = ['Mining', 'Combat', 'Escape']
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
  ['hull', 'Plating', '+1 hull in all three phases', 38, 1.78, 8],
  ['phase', 'Phase drive', 'Pulse recharges 0.6s faster', 75, 1.8, 8],
  ['mill', 'Refinery', '+20% credits for all cargo', 36, 1.78, 10],
  ['salvage', 'Recovery bay', 'Retain 10% more cargo on wrecks', 40, 1.9, 5],
  ['scanner', 'Spectrometer', 'More rich veins and rare relics', 70, 1.85, 6],
  ['forge', 'Smelter', '+1 credit per copper ore', 50, 2.2, 5],
]
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const cost = (item, n) => (n >= item[5] ? Infinity : Math.round(item[3] * item[4] ** n))
export const pad = (n) => String(n).padStart(2, '0')
export const sectorName = (n) => sectors[(n - 1) % sectors.length]
const lanes = 7,
  spacing = 56
const center = (i) => 32 + i * spacing
const mineDuration = 32
export const seamRules = [
  '',
  'Cobalt chains into nearby cobalt',
  'Unstable seam • Extra explosive cores',
  'Tidal pull • Ore drifts sideways',
  'Treasure seam • More buried relics',
]
export class Flight {
  constructor(event = () => {}, rand = Math.random, data = null) {
    this.event = event
    this.rand = rand
    if (data) {
      Object.assign(this, data)
      return
    }
    this.levels = Object.fromEntries(tech.map((t) => [t[0], 0]))
    this.credits = 0
    this.cargo = [0, 0, 0, 0]
    this.sector = 1
    this.mode = 0
    this.hull = this.maxHull
    this.cool = 0
    this.streak = 0
    this.docked = this.cleared = this.wrecked = false
    this.time = 0
    this.started = false
    this.enter(0)
  }
  get maxHull() {
    return 5 + this.levels.hull
  }
  get reload() {
    return 10 - this.levels.phase * 0.6
  }
  get retention() {
    return (5 + this.levels.salvage) / 10
  }
  get mult() {
    return 1 + this.levels.mill * 0.2 + Math.min(4, this.streak + Number(this.cleared)) * 0.25
  }
  get value() {
    return Math.round(
      this.mult *
        this.cargo.reduce((sum, n, i) => sum + n * (materials[i][1] + (i ? 0 : this.levels.forge)), 0),
    )
  }
  get count() {
    return this.cargo.reduce((a, b) => a + b, 0)
  }
  get progress() {
    if (this.mode === 0) return Math.min(1, this.clock / mineDuration)
    if (this.mode === 1) return this.kills / this.total
    return this.passed / this.target
  }
  get seam() {
    return (this.sector - 1) % seamRules.length
  }
  get name() {
    return sectorName(this.sector)
  }
  get ship() {
    return { x: this.x, y: this.y }
  }
  enter(mode) {
    this.mode = mode
    this.clock = 0
    this.shots = []
    this.rocks = []
    this.foes = []
    this.gates = []
    this.x = this.tx = 200
    this.y = this.ty = 432
    this.beam = null
    this.invuln = 1
    this.firing = 0
    this.cool = 0
    this.wait = 0
    this.pulseTime = 0
    if (mode === 0) {
      this.speed = 52 + Math.min(32, (this.sector - 1) * 2)
      for (let row = 0; row < 6; row++) this.row(308 - row * 56, this.sector === 1 ? row : -1)
      this.wait = 1 / this.speed
    } else if (mode === 1) {
      this.kills = this.spawned = 0
      this.total = Math.min(14, 8 + Math.floor(this.sector * 0.55))
      this.spawnWave()
    } else {
      this.pressure = 0
      this.passed = 0
      this.target = 10 + Math.min(10, this.sector - 1)
      this.gap = 200
      this.spawned = 0
      this.gate()
    }
    this.event('phase')
  }
  row(y, opening = -1) {
    const rich = this.levels.scanner
    const vein = Math.floor(this.rand() * 6)
    const type = this.rand() < 0.23 + rich * 0.045 ? 2 : 1
    // The first seam teaches the shapes of ore, volatile cores and repair pods.
    const intro = ['.00.1.0', '1.0200.', '0.100.1', '.0.4010', '210..02', '0.011.0']
    for (let i = 0; i < lanes; i++) {
      let k
      if (opening >= 0) {
        if (intro[opening][i] === '.') continue
        k = +intro[opening][i]
      } else {
        if (this.rand() < 0.27) continue
        const roll = this.rand()
        const core = this.seam === 2 ? 0.115 : 0.055
        if (roll < 0.012) k = 5
        else if (roll < core) k = 4
        else if (roll < core + 0.01 + 0.007 * rich + (this.seam === 4 ? 0.06 : 0)) k = 3
        else if (i === vein || i === vein + 1) k = type
        else if (roll < 0.13 + 0.025 * rich) k = 2
        else k = roll < 0.28 + 0.04 * rich ? 1 : 0
      }
      const hp = Math.ceil(
        [2, 4, 6, 8, 1, 1][k] * (1 + (this.sector - 1) * 0.44 + (this.sector - 1) ** 2 * 0.018),
      )
      this.rocks.push({
        x: center(i) + this.rand() * 5 - 2.5,
        y: y + this.rand() * 6 - 3,
        k,
        hp,
        max: hp,
        seed: this.rand(),
        flash: 0,
      })
    }
  }
  loot(k, obj) {
    this.cargo[k]++
    this.event('loot', obj, k)
  }
  breakRock(r, d) {
    if (r.hp <= 0) return
    r.hp = Math.max(0, r.hp - d)
    r.flash = 0.08
    if (r.hp) return
    if (r.k < 4) {
      this.loot(r.k, r)
      if (this.seam === 1 && r.k === 1) {
        for (const a of this.rocks)
          if (a.hp && a.k === 1 && distance(a, r) < 64) {
            this.event('arc', r, a)
            this.breakRock(a, a.hp)
          }
      }
    } else if (r.k === 5) {
      this.hull = Math.min(this.maxHull, this.hull + 1)
      this.event('repair', r)
    } else {
      this.event('blast', r)
      for (const a of this.rocks) if (a.hp && distance(a, r) < 100) this.breakRock(a, a.hp)
    }
  }
  mine(dt) {
    if (this.clock >= mineDuration) {
      this.enter(1)
      return
    }
    this.wait -= dt
    for (const r of this.rocks) {
      if (this.seam === 3) {
        r.origin ??= r.x
        r.x = clamp(r.origin + Math.sin(this.clock * 1.55 + r.y / 85) * 23, 24, 376)
      }
      r.y += this.speed * dt
      r.flash = Math.max(0, r.flash - dt)
    }
    if (this.wait <= 0 && this.clock < mineDuration - 520 / this.speed) {
      this.row(-32)
      this.wait += 56 / this.speed
    }
    let target = null
    for (const r of this.rocks)
      if (r.hp && r.y < this.y && Math.abs(r.x - this.x) < 27 && (!target || target.y < r.y)) target = r
    this.beam = target ? { x: target.x, y: target.y } : null
    if (target && this.firing <= 0) {
      this.firing = 0.18 / (1 + this.levels.rapid * 0.15)
      const damage = 1 + this.levels.laser
      this.breakRock(target, damage)
      if (this.levels.split) {
        const a = this.rocks.find((a) => a.hp && a !== target && distance(target, a) < 84)
        if (a) {
          this.event('arc', target, a)
          this.breakRock(a, Math.ceil(damage * this.levels.split * 0.2))
        }
      }
      this.event('cut', target)
    }
    for (const r of this.rocks) {
      if (!r.hp || distance(r, this.ship) > 31) continue
      if (r.k === 5) this.breakRock(r, r.hp)
      else {
        if (this.hurt()) return
        r.hp = 0
      }
    }
    this.rocks = this.rocks.filter((r) => r.hp && r.y < 573)
    if (!this.rocks.length) {
      if (this.clock >= mineDuration - 520 / this.speed) this.enter(1)
      else this.wait = 0
    }
  }
  spawnWave() {
    const n = Math.min(this.total - this.spawned, 3 + Math.floor(Math.min(6, this.sector) / 3))
    for (let i = 0; i < n; i++) {
      const final = ++this.spawned === this.total
      const kind =
        final && this.sector % 3 === 0 ? 3 : final ? 2 : (this.sector + this.spawned) % 3 === 0 ? 1 : 0
      const hp = Math.ceil(
        [5, 6, 10, 23][kind] * (1 + 0.58 * (this.sector - 1) + 0.031 * (this.sector - 1) ** 2),
      )
      const x = 200 + (i - (n - 1) / 2) * 72
      this.foes.push({
        x,
        base: x,
        y: -45 - i * 42,
        alt: 86 + (i % 2) * 76,
        kind,
        hp,
        max: hp,
        age: 0,
        phase: i * 2,
        fire: 1.45 + i * 0.43,
        flash: 0,
      })
    }
  }
  shoot(x, y, vx, vy, hostile) {
    this.shots.push({ x, y, vx, vy, hostile })
  }
  fight(dt) {
    if (this.firing <= 0) {
      this.firing = 0.21 / (1 + this.levels.fire * 0.12)
      this.shoot(this.x, this.y - 18, 0, -590, false)
      this.event('fire')
    }
    for (const f of this.foes) {
      f.age += dt
      f.flash = Math.max(0, f.flash - dt)
      f.x = clamp(
        f.base + Math.sin(f.age * (f.kind === 1 ? 1.9 : 0.96) + f.phase) * (f.kind === 1 ? 72 : 44),
        28,
        372,
      )
      f.y = Math.min(f.y + 168 * dt, f.alt + Math.sin(f.age * 1.6 + f.phase) * 18)
      f.fire -= dt
      if (f.fire <= 0 && f.y > 35) {
        f.fire = Math.max(1.28, 2.9 - this.sector * 0.09) + this.rand() * 0.35
        const angle = Math.atan2(this.y - f.y, this.x - f.x)
        const speed = 121 + Math.min(100, 7 * this.sector)
        const n = f.kind === 3 ? 2 : f.kind === 2 ? 1 : 0
        for (let i = -n; i <= n; i++)
          this.shoot(
            f.x,
            f.y + 12,
            Math.cos(angle + i * 0.28) * speed,
            Math.sin(angle + i * 0.28) * speed,
            true,
          )
        this.event('enemy', f)
      }
    }
    for (const s of this.shots) {
      s.y += s.vy * dt
      s.x += s.vx * dt
      if (s.hostile) {
        if (distance(s, this.ship) < 15) {
          s.dead = true
          if (this.hurt()) return
        }
      } else {
        const f = this.foes.find((f) => f.hp > 0 && distance(f, s) < (f.kind === 3 ? 36 : 23))
        if (f) {
          s.dead = true
          this.strike(f, 1 + this.levels.gun)
        }
      }
    }
    this.shots = this.shots.filter((s) => !s.dead && s.y > 0 && s.y < 545 && s.x > 0 && s.x < 400)
    this.foes = this.foes.filter((f) => f.hp)
    if (!this.foes.length) {
      if (this.kills >= this.total) this.enter(2)
      else this.spawnWave()
    }
  }
  strike(f, d) {
    if (!f.hp) return
    f.flash = 0.085
    f.hp = Math.max(0, f.hp - d)
    if (f.hp === 0) {
      this.kills++
      this.loot(f.kind >= 2 ? 3 : 1, f)
      this.event('blast', f)
    } else this.event('cut', f)
  }
  gate() {
    const width = Math.max(92, 146 - 3 * this.sector - this.spawned * 2)
    this.gap = clamp(
      this.gap + (this.rand() < 0.5 ? -1 : 1) * (65 + this.rand() * 85),
      width / 2 + 12,
      388 - width / 2,
    )
    this.gates.push({ y: -28, x: this.gap, width, checked: false })
    this.spawned++
    this.wait = Math.max(0.99, 1.7 - this.sector * 0.036 - this.spawned * 0.02)
  }
  chase(dt) {
    this.wait -= dt
    if (this.wait <= 0 && this.spawned < this.target) this.gate()
    this.pressure += dt * 0.028
    for (const g of this.gates) {
      g.y += dt * (187 + Math.min(110, this.sector * 7) + this.passed * 6)
      if (!g.checked && g.y >= this.y - 13) {
        g.checked = true
        this.passed++
        const diff = Math.abs(this.x - g.x)
        if (diff > g.width / 2 - 9 && this.pulseTime <= 0) {
          this.pressure += 0.29
          this.event('crash', this.ship)
          if (this.hurt()) return
        } else if (diff < 24) {
          this.pressure = Math.max(0, this.pressure - 0.17)
          this.loot(2, g)
        }
      }
    }
    this.gates = this.gates.filter((g) => g.y < 570)
    if (this.pressure >= 1) {
      this.hull = 0
      this.dock(true)
      return
    }
    if (this.passed === this.target && this.gates.length === 0) {
      this.cleared = true
      this.cargo[3]++
      this.event('clear')
    }
  }
  hurt() {
    if (this.invuln > 0) return false
    this.invuln = 1.15
    this.hull--
    this.event('hurt', this.ship)
    if (!this.hull) {
      this.dock(true)
      return true
    }
    return false
  }
  pulse() {
    if (this.cool > 0 || this.docked || this.cleared) return false
    this.cool = this.reload
    this.pulseTime = this.mode === 2 ? 2.3 : 0.55
    this.event('pulse', this.ship)
    if (this.mode === 0) {
      this.pulseX = this.x
      for (const r of this.rocks)
        if (r.y >= 0 && r.y <= this.y && Math.abs(r.x - this.x) < 82)
          this.breakRock(r, Math.ceil((4 + this.levels.laser) * (1 + this.levels.blast * 0.5)))
    } else if (this.mode === 1) {
      this.shots = this.shots.filter((s) => !s.hostile)
      for (const f of this.foes) if (f.y > 0) this.strike(f, 3 + this.levels.gun)
    } else this.pressure = Math.max(0, this.pressure - 0.24)
    return true
  }
  move(x, y) {
    this.tx = clamp(x, 19, 381)
    this.ty = this.mode === 2 ? 432 : clamp(y, 270, 480)
  }
  tick(dt) {
    if (this.cleared || this.docked) return
    this.started = true
    this.time += dt
    this.clock += dt
    for (const k of ['cool', 'invuln', 'pulseTime', 'firing']) this[k] = Math.max(0, this[k] - dt)
    const step = dt * (this.mode === 2 ? 540 : 440)
    this.x += clamp(this.tx - this.x, -step, step)
    this.y += clamp(this.ty - this.y, -step, step)
    if (this.mode === 0) this.mine(dt)
    else if (this.mode === 1) this.fight(dt)
    else this.chase(dt)
  }
  next() {
    if (!this.cleared) return
    this.cleared = false
    this.sector++
    this.streak = Math.min(4, this.streak + 1)
    this.enter(0)
  }
  dock(wrecked = false) {
    if (this.docked) return
    this.next()
    this.docked = true
    this.wrecked = wrecked
    if (wrecked) {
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
    this.invuln = 2
    this.tx = this.x
    this.ty = this.y
  }
}
