// Trial loadouts and seeds don't depend on campaign gear or play time.
import { Flight } from './game.js'
import { routes, mission } from './campaign.js'
import { ships } from './base.js'

export const courses = [
  ['gallery', 'swarm', 'devourer'],
  ['storm', 'siege', 'gravity'],
  ['slag', 'rescue', 'reactor'],
  ['mist', 'ambush', 'pursuit'],
  ['vault', 'convoy', 'race'],
  ['glacier', 'escort', 'collapse'],
  ['circuit', 'convoy', 'reactor'],
  ['tides', 'rescue', 'gravity'],
  ['magma', 'siege', 'solar'],
  ['void', 'ambush', 'pursuit'],
]
export const kits = [
  [1, 1, 'Drill through two rocks and fork to a neighbor.'],
  [5, 5, 'Sweeping side guns and homing rounds.'],
  [2, 6, 'Fast steering, twin Pulse and free third casts.'],
]
const rules = [
  ['Afterburn', 'Pulse charges twice as fast. Escape at high speed.'],
  ['Undertow', 'Gravity pulls inward. Every clean pass scores double.'],
  ['Glass cannon', 'Double damage. Just four hull points.'],
]
export const medals = ['', 'Bronze', 'Silver', 'Gold']
const unlocks = [1, 4, 8, 15, 22, 30]
export function paintCount(g) {
  return 4 + unlocks.filter((n) => n <= tally(g)).length
}
export function tally(g) {
  return courses.reduce((sum, _, i) => sum + (g.records?.[i]?.stars || 0), 0)
}
export function challenge(zone, day = 0) {
  if (!day) return { zone, key: String(zone), seed: 16453 + zone * 301, rule: -1, day: 0 }
  return { zone: day % 10, key: 'daily', day, seed: day * 97, rule: day % 3 }
}
export function daily(now = Date.now()) {
  return challenge(0, Math.floor(now / 86400000))
}
export function recordFor(g, spec) {
  const rec = g.records?.[spec.key]
  return rec?.day === spec.day ? rec : null
}
function routeFor(spec) {
  const route = courses[spec.zone].slice()
  if (spec.day) route[1] = courses[(spec.day * 3 + Math.floor(spec.day / 10)) % 10][1]
  return route
}
export function newTrial(spec, kit, event = () => {}) {
  const g = new Flight()
  const [model, part] = kits[kit]
  g.trial = { ...spec, kit, passes: 0, marks: 0, objectives: 0 }
  g.sector = spec.zone + 1
  g.toolChosen = true
  g.model = model
  g.equipment = [part]
  const damage = 2 + spec.zone
  Object.assign(g.levels, {
    laser: damage,
    gun: kit === 1 ? Math.max(1, damage - 2) : damage + 1,
    rapid: 3,
    fire: kit === 1 ? 1 : 5,
    phase: 2,
    hull: 3,
    blast: 2,
  })
  g.hull = g.maxHull
  if (spec.zone >= 6) g.stock[2] = spec.zone === 9 ? 2 : 1
  g.route = routeFor(spec)
  g.enter(g.route[0])
  g.event = event
  g.started = true
  return g
}
export function score(g) {
  const t = g.trial
  return (
    3 * g.mined +
    12 * g.killsTotal +
    100 * t.marks +
    (t.rule === 1 ? 50 : 25) * t.passes +
    200 * t.objectives +
    (g.cleared ? 25 * g.hull : 0)
  )
}
export function finishTrial(campaign, g) {
  const t = g.trial
  if (t.result) return t.result
  const points = score(g)
  const stars = g.cleared ? 1 + Number(points >= 1400) + Number(points >= 2000 && t.marks >= 4) : 0
  const old = recordFor(campaign, t)
  const best = stars > 0 && points > (old?.points || 0)
  const before = paintCount(campaign)
  if (best || stars > (old?.stars || 0)) {
    campaign.records ??= {}
    campaign.records[t.key] = {
      points: best ? points : old.points,
      stars: Math.max(stars, old?.stars || 0),
      day: t.day,
      kit: best ? t.kit : old.kit,
    }
  }
  const paint = paintCount(campaign) > before
  if (paint) campaign.paint = paintCount(campaign) - 1
  return (t.result = { stars, points, best, previous: old?.points || 0, paint })
}
export function rulesText(spec) {
  return spec.day ? rules[spec.rule].join(' • ') : 'Replay this layout to beat your best score.'
}
export function briefing(campaign, spec, kit) {
  const rec = recordFor(campaign, spec)
  const stars = tally(campaign)
  const next = unlocks.find((n) => n > stars)
  const [, , detail] = kits[kit]
  return (
    '<div class="course"><button id="prevCourse" aria-label="Previous course">‹</button><div><b>' +
    routes[spec.zone][0] +
    '</b><small>' +
    (rec ? medals[rec.stars] + ' • Best ' + rec.points : 'No finish yet') +
    '</small></div><button id="nextCourse" aria-label="Next course">›</button></div>' +
    '<p class="legs">' +
    routeFor(spec)
      .map((k) => mission(k)[2])
      .join(' › ') +
    '</p><p>' +
    rulesText(spec) +
    '</p>' +
    '<div class="loans">' +
    kits
      .map(
        ([m], i) =>
          '<button data-kit="' +
          i +
          '" aria-pressed="' +
          (kit === i) +
          '"><canvas width="148" height="110"></canvas>' +
          ships[m][0] +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<p class="kitNote">' +
    detail +
    '</p><p>Finish for bronze • Silver 1,400<br>Gold 2,000 + four surveys</p>' +
    '<p class="prize">' +
    (spec.day
      ? 'Daily best resets at midnight UTC'
      : stars + ' / 30 stars • ' + (next ? 'New engine color at ' + next : 'All engine colors earned')) +
    '</p>'
  )
}
