import { paintCount } from './trials.js'
import { suggestion } from './progress.js'
import { materials, tech, categories, cost, pad } from './game.js'
import {
  ships,
  parts,
  recipes,
  lines,
  trades,
  recipeCost,
  canMake,
  queue,
  equip,
  switchShip,
} from './base.js'
import { mission } from './campaign.js'
import { dockArt, paints } from './fleet.js'

const $ = (id) => document.getElementById(id)
const coin = '<i class="credit"></i>'
const icons = [
  'M4 19 14 9M5 4Q14 1 20 14L15 11 11 7Z M16 18h6m-3-3v6',
  'M4 21V9l6 4V9l6 4 1-10h3l1 18Z M8 17h1m4 0h1m3 0h1',
  'M12 2 22 21 12 16 2 21Z M12 9v7',
  'M2 8 7 3H17L22 8 12 22Z M2 8H22M8 8l4 14 4-14M8 8l4-5 4 5',
  'M3 7H21l-4-4M21 17H3l4 4M4 10v3M20 11v3',
  'M2 6 9 3 16 6 22 3V18L16 21 9 18 2 21Z M9 3V18M16 6V21',
]
const home = ['Ship tech', 'Production', 'Hangar', 'Equipment', 'Exchange', 'Navigation']
const numbers = (n) => (n >= 100000 ? Math.floor(n / 1000) + 'k' : n)
const price = (n) => (n === Infinity ? 'MAX' : coin + numbers(n))
const list = (v) =>
  v
    .map((n, i) => (n ? n + ' ' + materials[i][0].toLowerCase() : ''))
    .filter(Boolean)
    .join(' + ')
const modes = ['Balanced', 'Mining +2', 'Pulse −1.1s', 'Cannons +2']
const item = (name, desc, cost, enable, action, level = '') => ({ name, desc, cost, enable, action, level })
export function stationUI(g, save, sound) {
  let section = -1,
    tab = 0,
    inspect = g.model
  const canvas = $('baseArt')
  canvas.getContext('2d').scale(2, 2)
  const menu = $('console')
  function redraw(t) {
    if (section === 2) {
      dockArt(canvas, { ...g, model: inspect, mode: 0, boostTime: 0 }, t, true)
    } else dockArt(canvas, g, t, false)
  }
  function btn(parent, title, call, cls = '') {
    const el = document.createElement('button')
    el.className = cls
    el.innerHTML = title
    el.onclick = () => {
      const result = call()
      if (result !== false) {
        sound(result)
        show(result)
        if (result)
          $('report').animate?.([{ color: '#ffd977', opacity: 0.45 }, { opacity: 1 }], { duration: 510 })
      }
    }
    parent.append(el)
    return el
  }
  function spend(n) {
    if (n > g.credits) return false
    g.credits -= n
    return true
  }
  function tabs(names) {
    const nav = document.createElement('nav')
    names.forEach((name, i) =>
      btn(nav, name, () => {
        tab = i
      }).setAttribute('aria-pressed', i === tab),
    )
    menu.append(nav)
  }
  function rows(items) {
    const el = document.createElement('div')
    el.id = 'tech'
    for (const { name, desc, cost, enable, action, level } of items) {
      const b = btn(
        el,
        '<span>' + name + ' <em>' + level + '</em><small>' + desc + '</small></span><b>' + cost + '</b>',
        action,
      )
      b.disabled = !enable
    }
    menu.append(el)
  }
  function note(text) {
    const el = document.createElement('div')
    el.className = 'dockNote'
    el.innerHTML = text
    menu.append(el)
  }
  function addRefine() {
    const value = g.value
    const b = btn(
      menu,
      value ? 'Refine cargo &nbsp; +' + price(value) : 'Cargo empty',
      () => {
        g.refine()
        return '+' + value + ' credits • Cargo refined'
      },
      'gold',
    )
    b.id = 'refine'
    b.disabled = !value
  }
  function overview() {
    addRefine()
    const grid = document.createElement('div')
    grid.id = 'modules'
    const details = [
      'Mining, combat, industry',
      g.jobs.length
        ? recipes[g.jobs[0].id][0] + ' • ' + Math.ceil(g.jobs[0].left / (1 + 0.35 * g.factories[0])) + 's'
        : 'Craft before refining',
      ships[g.model][0] + ' • ' + g.fleet.length + '/8',
      g.owned.length + ' finds • ' + g.equipment.length + '/' + g.slots + ' fitted',
      g.fragments + ' machine parts',
      g.name + ' • ' + pad(g.sector),
    ]
    home.forEach((title, i) => {
      btn(
        grid,
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
          icons[i] +
          '"/></svg><span>' +
          title +
          '<small>' +
          details[i] +
          '</small></span>',
        () => {
          section = i
          tab = 0
          inspect = g.model
        },
      )
    })
    menu.append(grid)
  }
  function systems() {
    tabs(categories)
    rows(
      tech.slice(tab * 4, tab * 4 + 4).map((t) => {
        const n = g.levels[t[0]],
          p = cost(t, n)
        return item(
          t[1],
          t[2],
          price(p),
          g.credits >= p,
          () => {
            g.buy(t)
            return [0, 4].includes(tech.indexOf(t))
              ? t[1] +
                  ' • ' +
                  ((t[0] === 'laser' ? g.beamDamage : g.gunDamage) - 1) +
                  ' → ' +
                  (t[0] === 'laser' ? g.beamDamage : g.gunDamage) +
                  ' damage'
              : t[1] + ' upgraded • Level ' + (n + 1)
          },
          'LV ' + n,
        )
      }),
    )
  }
  function production() {
    tabs(['Forge', 'Queue', 'Factory'])
    if (!tab) {
      rows(
        recipes.map(([name, , d, desc, key], id) => {
          const locked = key && !g[key]
          return item(
            name,
            locked
              ? 'Salvage at the end of a boss fight'
              : list(recipeCost(g, id)) + ' • ' + Math.ceil(d / (1 + 0.35 * g.factories[0])) + 's',
            locked ? 'LOCKED' : 'QUEUE',
            canMake(g, id),
            () => {
              queue(g, id)
              return name + ' queued • ' + desc
            },
            '×' + g.stock[id] + (g[key] ? ' • LV ' + Number(g[key]) : ''),
          )
        }),
      )
    } else if (tab === 1) {
      const speed = 1 + 0.35 * g.factories[0]
      note(
        g.jobs.length
          ? g.jobs
              .map(
                (j, i) =>
                  '<div class="job"><b>' +
                  recipes[j.id][0] +
                  '</b> ' +
                  Math.ceil(j.left / speed) +
                  's' +
                  (i === 0 ? ' • Active' : '') +
                  '</div>',
              )
              .join('')
          : 'Production runs while you fly. Queue a recipe before refining cargo.',
      )
      if (g.factories[2])
        btn(menu, 'Auto • ' + (g.auto < 0 ? 'Off' : recipes[g.auto][0]), () => {
          do {
            g.auto = ((g.auto + 2) % 6) - 1
          } while (g.auto >= 0 && recipes[g.auto][4] && !g[recipes[g.auto][4]])
        })
      else note('Upgrade automation to repeat a recipe when fresh ore arrives.')
    } else
      rows(
        lines.map(([name, desc, base, max], i) => {
          const n = g.factories[i],
            p = n < max ? Math.round(base * 1.65 ** n) : Infinity
          return item(
            name,
            desc,
            price(p),
            g.credits >= p,
            () => {
              if (!spend(p)) return false
              g.factories[i]++
              return name + ' upgraded'
            },
            'LV ' + n,
          )
        }),
      )
  }
  function hangar() {
    const [name, desc, unlock, p] = ships[inspect]
    const el = document.createElement('div')
    el.className = 'shipPicker'
    btn(el, '‹', () => {
      inspect = (inspect + 7) % 8
    }).ariaLabel = 'Previous ship'
    const h = document.createElement('h3')
    h.textContent = name + ' • ' + (inspect + 1) + '/8'
    el.append(h)
    btn(el, '›', () => {
      inspect = (inspect + 1) % 8
    }).ariaLabel = 'Next ship'
    menu.append(el)
    note(desc)
    const owned = g.fleet.includes(inspect)
    const n = g.mastery[inspect],
      tune = n < 8 ? Math.round(190 * 1.88 ** n) : Infinity
    rows([
      item(
        owned ? 'Hangar' : 'Shipyard',
        owned
          ? g.model === inspect
            ? 'Currently flying'
            : 'Ready to fly'
          : 'Available in sector ' + unlock,
        owned ? (g.model === inspect ? 'ACTIVE' : 'PILOT') : price(p),
        g.model !== inspect && (owned || (g.sector >= unlock && g.credits >= p)),
        () => {
          switchShip(g, inspect)
          return name + ' deployed'
        },
      ),
      item(
        'Hull tuning',
        n % 2 ? '+1 hull on this ship' : '+1 beam and cannon damage',
        price(tune),
        owned && g.credits >= tune,
        () => {
          if (!spend(tune)) return false
          g.mastery[inspect]++
          g.hull = g.maxHull
          return name + ' tuned'
        },
        'LV ' + n,
      ),
      item(
        'Engine color',
        'Cycle your fleet colors',
        '<i style="background:' + paints[g.paint] + '"></i>SWAP',
        true,
        () => {
          g.paint = (g.paint + 1) % paintCount(g)
        },
      ),
    ])
  }
  function equipment() {
    tabs(['Relics I', 'Relics II', 'Lab'])
    if (tab < 2) {
      rows(
        parts.slice(tab * 4, tab * 4 + 4).map(([name, desc], i) => {
          const id = tab * 4 + i,
            has = g.has(id),
            owned = g.owned.includes(id)
          return item(
            name,
            desc,
            !owned ? 'LOCKED' : has ? 'REMOVE' : g.equipment.length === g.slots ? 'FULL' : 'FIT',
            owned && (has || g.equipment.length < g.slots),
            () => {
              equip(g, id)
              return name + (has ? ' removed' : ' fitted')
            },
          )
        }),
      )
    } else {
      const missing = parts.map((_, i) => i).filter((i) => !g.owned.includes(i))
      note(
        'Recover parts from buried machinery and enemy wrecks. Salvage new equipment from bosses and geodes.',
      )
      rows([
        item(
          'Research',
          'Discover the next missing relic',
          missing.length ? '8 PARTS' : 'MAX',
          g.fragments >= 8 && missing.length,
          () => {
            g.fragments -= 8
            g.owned.push(missing[0])
            return parts[missing[0]][0] + ' discovered'
          },
        ),
        item('Salvage', 'Trade one relic ore for a machine part', 'BREAK', g.cargo[3] > 0, () => {
          g.cargo[3]--
          g.fragments++
        }),
      ])
    }
  }
  function exchange() {
    rows(
      trades.map(([name, id, n, reward]) => {
        const amount = reward * (1 + Math.floor(g.sector / 4))
        return item(
          name,
          n + ' ' + materials[id][0] + ' • ' + g.cargo[id] + ' held',
          '+' + price(amount),
          g.cargo[id] >= n,
          () => {
            g.cargo[id] -= n
            g.credits += amount
            g.delivered++
            return 'Order delivered • +' + amount + ' credits'
          },
        )
      }),
    )
    note('Museum • ' + g.fossils + ' fossils • Every 5 earns 175 credits')
  }
  function navigation() {
    tabs(['Route', 'Reactor', 'Tools'])
    if (tab === 0) {
      const route = g.route.slice()
      if (route.length === 7) route.splice(g.zone === 4 ? 2 : 1, 0, null)
      note(
        route
          .map(
            (k, i) =>
              '<div class="job ' +
              (g.index === i ? 'current' : '') +
              '">' +
              pad(i + 1) +
              ' &nbsp; ' +
              (!k ? 'Route choice' : k === 'boss' ? g.flagship : mission(k)[2]) +
              '<b>' +
              (g.index === i
                ? 'NOW'
                : i < g.index
                  ? '✓'
                  : !k
                    ? '?'
                    : mission(k)[1]
                      ? mission(k)[1] + 's'
                      : 'BOSS') +
              '</b></div>',
          )
          .join(''),
      )
    } else if (tab === 1) {
      rows(
        modes.map((name, i) =>
          item(
            name,
            [
              'Base settings',
              'Route power to the mining beam',
              'Accelerate pulse recharge',
              'Route power to the guns',
            ][i],
            g.power === i ? 'ACTIVE' : 'ROUTE',
            i !== g.power,
            () => {
              g.power = i
            },
          ),
        ),
      )
    } else {
      note(
        'Convoy tools • Fit before the first junction. Changes apply to the next heist once the route is set.',
      )
      rows(
        ['Ore scanner', 'Tractor winch'].map((name, i) =>
          item(
            name,
            i ? 'Tow 120 extra credits of freight' : 'Bypass sealed doors at Saffron Rift',
            g.tool === i ? 'ACTIVE' : 'FIT',
            g.tool !== i,
            () => {
              g.tool = i
              g.toolChosen = true
            },
          ),
        ),
      )
    }
  }
  function show(message) {
    $('station').hidden = false
    $('flight').hidden = true
    $('credits').textContent = numbers(g.credits)
    $('report').textContent =
      message ||
      [
        g.maxHull + ' hull • ' + g.beamDamage + ' beam • ' + g.gunDamage + ' shot',
        g.jobs.length + ' / ' + g.queueLimit + ' queued • Runs in flight',
        g.fleet.length + ' built • ' + ships[g.model][0] + ' active',
        g.equipment.length + '/' + g.slots + ' fitted • ' + g.fragments + ' parts',
        'Trade before refining • ' + g.delivered + ' filled',
        'Sector ' + pad(g.sector) + ' • ' + g.name,
      ][section] ||
      'Hull restored • Refinery ×' + g.mult.toFixed(2)
    $('ore').innerHTML = materials
      .map(
        ([name, , col], i) =>
          '<div><b><svg viewBox="0 0 24 24" fill="' +
          col +
          '"><path d="M12 0 20 8 18 18 12 24 4 15 5 6Z"/><path d="M5 6 12 0 20 8 9 10Z" fill="#ffffff80"/><path d="M9 10 20 8 18 18 12 24Z" fill="#31055b55"/></svg>' +
          numbers(g.cargo[i]) +
          '</b><small>' +
          name +
          '</small></div>',
      )
      .join('')
    $('baseTitle').textContent = section === -1 ? 'Helix Dock' : home[section]
    $('home').hidden = section === -1
    $('zone').hidden = true
    $('trials').hidden = section !== -1
    $('zone').textContent = 'Refinery  ×' + g.mult.toFixed(2)
    menu.replaceChildren()
    ;[overview, systems, production, hangar, equipment, exchange, navigation][section + 1]()
    const hint = suggestion(g)
    const cta = $('suggest')
    cta.hidden = section !== -1
    cta.disabled = hint.section == null && !hint.refine
    cta.innerHTML =
      '<small>' +
      (cta.disabled ? 'Flight plan' : 'Try next') +
      '</small><span>' +
      hint.title +
      '</span>' +
      (cta.disabled ? '' : '›')
    cta.onclick = () => {
      if (hint.refine) return $('refine').click()
      section = hint.section
      inspect = hint.ship ?? g.model
      tab = hint.tab || 0
      sound()
      show()
    }
    if (section === hint.section && tab === (hint.tab || 0) && (section !== 2 || inspect === hint.ship))
      menu.querySelectorAll('#tech button')[hint.row]?.classList.add('recommended')
    if (hint.refine && section === -1) $('refine').classList.add('recommended')
    $('launch').textContent = (g.value ? 'Refine & launch' : 'Launch') + ' / ' + g.current[2] + ' →'
    redraw(0)
    save()
  }
  $('home').onclick = () => {
    section = -1
    show()
  }
  return {
    redraw,
    open(message) {
      section = -1
      show(message)
    },
  }
}
