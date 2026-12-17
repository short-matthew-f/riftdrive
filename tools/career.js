// A pilot with delayed reactions. Buy a core first, alternate industrial and combat purchases, extract on low hull.
import { Flight } from '../exp/flight.js'
import { boost } from '../escape.js'
import {
  build,
  embark,
  extract,
  options,
  visit,
  take,
  land,
  refine,
  equip,
  fresh,
  random,
} from '../exp/world.js'
const s = fresh(),
  rand = random(Number(process.argv[2]) || 421)
s.rig = process.argv[3] || 'echo'
let minutes = 0
for (let run = 1; run <= 60 && s.medals.length < 10; run++) {
  const deep = s.wins.length === 10
  embark(s, deep ? s.medals.length : s.wins.length, Math.floor(rand() * 1e9), deep)
  while (s.run) {
    const r = s.run
    if (r.path.length && r.path.length < 6 && (run === 1 || r.hull < 3)) {
      extract(s)
      break
    }
    const jobs = options(s, r)
    visit(s, jobs[Math.floor(rand() * jobs.length)])
    if (r.tape) {
      const g = new Flight(r.tape.spec)
      for (let t = 0; !g.cleared && !g.docked; t++) {
        if (t % 24 === 0) {
          const a = [
            g.mark || g.rocks.find((a) => a.hp && a.y < g.y),
            g.foes.find((a) => a.hp && a.y > 0),
            g.gates.find((a) => !a.checked && (a.width || a.kind === 'ring')),
            g.parts.find((a) => a.hp),
          ][g.mode]
          let x = a?.x ?? g.x
          if (g.mode === 2 && g.lock != null && g.threat < 0.65)
            x = g.key === 'solar' ? g.cover : g.x < 200 ? 320 : 80
          if (rand() < 0.88) g.move(x + rand() * 32 - 16, 432)
          if (g.mode !== 2 || g.pressure > 0.3) g.pulse()
          if (g.mode === 2) boost(g)
        }
        g.tick()
      }
      minutes += g.time / 60
      land(s, g.outcome())
    }
    if (s.run) take(s, r.offer[Math.floor(rand() * r.offer.length)])
  }
  const earnings = refine(s)
  for (const i of [1, 3, 2, 0, 5, 1, 4]) build(s, i, 100)
  if (s.levels[3] >= 3) equip(s, 0, 3)
  if (s.levels[3] >= 5) equip(s, 0, 5)
  console.log(
    run,
    Math.round(minutes) + 'm',
    s.result.region + 1,
    s.result.wreck ? 'wreck' : s.result.cleared ? 'clear' : 'bank',
    earnings + ' cr',
    s.levels.join('/'),
    s.stock.slice(1).join('/'),
  )
  s.result = null
}
