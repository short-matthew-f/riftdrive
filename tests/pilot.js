import { grant } from '../builds.js'
// Steer with delayed reactions, upgrade at Helix and log each encounter.
import { Flight, STEP, tech, cost } from '../game.js'
let seed = +process.argv[2] || 707
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
let deaths = 0,
  hits = 0
const g = new Flight(
  (name) => {
    if (name === 'hurt') hits++
    if (name === 'dock' && g.wrecked) deaths++
  },
  rand,
  null,
  process.argv[3],
)
let next = 0,
  start = 0
function upgrade() {
  g.refine()
  for (;;) {
    const best = tech
      .filter((t) => cost(t, g.levels[t[0]]) <= g.credits)
      .sort((a, b) => cost(a, g.levels[a[0]]) - cost(b, g.levels[b[0]]))[0]
    if (!best) break
    g.buy(best)
  }
  g.launch()
}
while (g.sector <= 20 && g.time < 10000) {
  if (
    g.sector === 1 &&
    !g.docked &&
    !g.cleared &&
    ((!g.levels.laser && g.value >= 14) || (g.levels.laser && !g.levels.gun && g.value + g.credits >= 22))
  )
    g.dock()
  if (g.mode === 3 && !g.clock && !g.docked && g.hull < g.maxHull) g.dock()
  if (g.docked) upgrade()
  if (g.cleared) {
    grant(g, Number(process.argv[4] || 0))
    console.log(
      g.sector,
      g.name,
      Math.round(g.time - start) + 's',
      g.value + ' credits',
      g.levels.laser + ' beam',
      g.levels.gun + ' guns',
      hits + ' hits',
      deaths + ' wrecks',
    )
    deaths = hits = 0
    start = g.time
    g.dock()
    upgrade()
    continue
  }
  if (g.time >= next) {
    next = g.time + 0.31

    let target
    if (g.choice) {
      if (g.choice === 'exit') target = { x: g.aim < 1 ? 260 : 100 }
      else target = { x: g.sector % 2 ? 100 : 300 }
    } else if (!g.mode) {
      target = g.rocks.filter((a) => a.y < 363).sort((a, b) => b.y - a.y)[0]
    } else if (g.mode === 1) {
      target = g.foes.find((a) => a.hp && a.y < 280)
    } else if (g.mode === 3) {
      target = g.parts.find((p) => p.hp)
    } else {
      const a = g.gates.find((a) => !a.checked)
      target = a?.kind === 'ring' || a?.width ? a : { x: (a?.x ?? 0) < 200 ? 320 : 80 }
      if (g.key === 'solar' && g.lock != null) target = { x: g.cover }
      if (g.boost >= 1) g.boostRun()
    }
    if (target) g.move(target.x + (rand() - 0.5) * 30, 432)
    if (g.mode !== 2 || g.pressure > 0.4) g.pulse()
  }
  g.tick(STEP)
}
if (g.sector < 21) process.exitCode = 1
