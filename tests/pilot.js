// Steer with delayed reactions, upgrade at Helix and log each encounter.
import { Flight, STEP, tech, cost } from '../game.js'
let seed = 707
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
let deaths = 0,
  hits = 0
const g = new Flight((name) => {
  if (name === 'hurt') hits++
  if (name === 'dock' && g.wrecked) deaths++
}, rand)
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
while (g.sector <= 20 && g.time < 2400) {
  if (g.docked) upgrade()
  if (g.cleared) {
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
    const target =
      g.mode === 0
        ? g.rocks.find((r) => r.y < 420)
        : g.mode === 1
          ? g.foes[0]
          : g.gates.find((a) => !a.checked)
    if (target) g.move(target.x + (rand() - 0.5) * 32, 432)
    if (g.mode !== 2 || g.pressure > 0.44) g.pulse()
  }
  g.tick(STEP)
}
if (g.sector < 21) process.exitCode = 1
