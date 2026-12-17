import { ships, canMake, recipes } from './base.js'
import { tech, cost } from './game.js'
import { routes, pad } from './campaign.js'

export const milestones = [
  'Excavator',
  'Wasp',
  'Atlas',
  'Hive',
  'Reaper + heist',
  'Phantom',
  'Extra queue slot',
  'Eventide',
  'Fourth drone',
  'Third relic slot',
]
const lessons = [
  'Cut through linked seams. Keep moving when the jaws lock on.',
  'Carriers shield their escorts. Fly through rings to escape gravity.',
  'Watch your heat. Find a gap between turbine blades.',
  'Collect green pods. Sweep the dark with Pulse.',
  'Choose a tool, raid the refinery and break through the exit.',
  'Shatter ice and drill your own path through the cave-in.',
  'Start at racing speed. Steal freight to add a pursuer.',
  'Protect the convoy and steer against the current.',
  'Defend the station. Shelter in blue during flares.',
  'Dodge the rotating volleys while gravity pulls you in.',
]
export function chart(g, zone) {
  const lap = g.sector - 1 - g.zone
  const n = lap + zone + 1
  const ship = ships.find((s, i) => i && s[2] === n)
  const prize = ship
    ? ship[0] + ' • ' + ship[3] + ' credits in Hangar'
    : n <= 10
      ? milestones[zone]
      : 'Stronger enemies • Repeat salvage'
  return (
    '<div class="chart">' +
    routes
      .map(
        ([name, , color], i) =>
          '<button data-zone="' +
          i +
          '" style="--tint:' +
          color +
          '" aria-pressed="' +
          (i === zone) +
          '"><i>' +
          pad(lap + i + 1) +
          '</i><span>' +
          name +
          '<small>' +
          (g.records?.[i]
            ? '★'.repeat(g.records[i].stars) + ' • ' + g.records[i].points
            : lap
              ? 'Boss • ' + routes[i][1]
              : milestones[i]) +
          '</small></span>' +
          (i < g.zone || (i === g.zone && g.cleared) ? '✓' : i === g.zone ? '◆' : '') +
          '</button>',
      )
      .join('') +
    '</div><div class="intel"><b>' +
    prize +
    '</b><br>' +
    lessons[zone] +
    '</div>'
  )
}
// Recommend one affordable action without automatically spending ore or credits.
export function suggestion(g) {
  const funds = g.credits + g.value
  const first = g.sector === 1
  function upgrade(i) {
    const t = tech[i],
      price = cost(t, g.levels[t[0]])
    if (funds < price) return null
    const target = t[1] + ' • ' + price + ' cr'
    if (g.credits < price) return { refine: true, title: 'Refine for ' + target }
    return {
      section: 0,
      tab: Math.floor(i / 4),
      row: i % 4,
      title: !i && !g.levels.laser ? 'Upgrade beam • 1 → 2 damage' : 'Upgrade ' + target,
    }
  }
  if (!g.levels.laser && upgrade(0)) return upgrade(0)
  if (!g.levels.gun && upgrade(4)) return upgrade(4)
  if (g.owned.some((i) => !g.has(i)) && g.equipment.length < g.slots) {
    const id = g.owned.find((i) => !g.has(i))
    return { section: 3, tab: Math.floor(id / 4), row: id % 4, title: 'Fit a recovered relic' }
  }
  if (g.bay && canMake(g, 3)) return { section: 1, row: 3, title: 'Build a permanent drone' }
  // Keep the next few upgrades useful for the encounter the pilot is returning to.
  if (g.mode === 1 || g.mode === 3 || g.mode === 2) {
    const i = g.mode === 2 ? 6 : g.mode === 3 && g.bossStage ? 0 : 4
    const target = i === 6 ? 3 : Math.min(10, Math.max(3, g.sector + 1))
    if (g.levels[tech[i][0]] < target && upgrade(i)) return upgrade(i)
  }
  const id = ships.findLastIndex((s, i) => s[2] <= g.sector && !g.fleet.includes(i) && funds >= s[3])
  if (id > 0) {
    const s = ships[id]
    if (g.credits < s[3]) return { refine: true, title: 'Refine for ' + s[0] + ' • ' + s[3] + ' cr' }
    return { section: 2, ship: id, row: 0, title: 'Try ' + s[0] + ' • ' + s[3] + ' cr' }
  }
  if (g.fragments >= 8 && g.owned.length < 8)
    return { section: 3, tab: 2, row: 0, title: 'Research a relic • 8 parts' }
  if (canMake(g, 1) && !g.stock[1] && !g.jobs.some((j) => j.id === 1))
    return { section: 1, row: 1, title: 'Queue a ' + recipes[1][0].toLowerCase() + ' before refining' }
  for (const i of [0, 4, 6, 8, 1, 5].sort((a, b) => g.levels[tech[a][0]] - g.levels[tech[b][0]])) {
    const item = upgrade(i)
    if (item) return item
  }
  return {
    title:
      first && !g.levels.laser
        ? 'Mine ' + (14 - funds) + ' more credits for beam power'
        : g.sector < 10
          ? 'Next sector • ' + milestones[g.sector]
          : 'Next • ' + g.current[2],
  }
}
