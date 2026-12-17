import { builds, tiers, grant } from './builds.js'
import { demo } from './demo.js'
import { newTrial, kits, challenge, daily, briefing, score, medals, finishTrial } from './trials.js'
import { vessel } from './fleet.js'
import { routes } from './campaign.js'
import { Flight, STEP, pad, modes } from './game.js'
import { chart, milestones } from './progress.js'
import { ships, parts } from './base.js'
import { stationUI } from './dock.js'
import { escapeHelp } from './escape.js'
import { renderer } from './render.js'
import { sky } from './vista.js'
const $ = (id) => document.getElementById(id)
const view = $('view'),
  dialog = document.querySelector('dialog'),
  art = renderer(view)
const key = 'riftdrive-v1'
let saved
try {
  saved = JSON.parse(localStorage.getItem(key))
} catch {}
let muted = saved?.muted ?? false,
  playing = false,
  notice = 0,
  audio,
  lastTone = 0
const campaign = new Flight(event, Math.random, saved?.game)
// Classic is a separate slot for flights created before selectable builds.
const parked = saved?.parked ?? {}
const active = campaign.build || (saved?.game ? 'classic' : null)
let g = saved?.trial ? new Flight(event, Math.random, saved.trial) : campaign
function trials(spec = challenge(campaign.zone), kit = 0) {
  const current = g.trial
  const available = Math.min(10, campaign.sector)
  const actions = [
    ['Launch ' + ships[kits[kit][0]][0], () => begin(spec, kit)],
    [
      spec.day ? 'Sector trials' : 'Daily challenge',
      () => trials(spec.day ? challenge(campaign.zone) : daily(), kit),
    ],
    [current ? 'Return to campaign' : 'Back', current ? returnCampaign : leaveMenu],
  ]
  modal(
    spec.day
      ? 'Daily • ' + new Date(spec.day * 86400000).toISOString().slice(0, 10)
      : 'Sector ' + pad(spec.zone + 1) + ' / ' + pad(available),
    'Rift trials',
    briefing(campaign, spec, kit),
    actions,
  )
  $('info').insertAdjacentHTML(
    'afterbegin',
    '<p class="fine">90 seconds • Loaner ships • Campaign paused</p>',
  )
  const cycle = (delta) => trials(challenge((spec.zone + available + delta) % available), kit)
  for (const [i, id] of ['prevCourse', 'nextCourse'].entries()) {
    $(id).disabled = !!spec.day || available === 1
    $(id).onclick = () => cycle(i ? 1 : -1)
  }
  for (const el of $('info').querySelectorAll('[data-kit]')) {
    const n = +el.dataset.kit
    const c = el.querySelector('canvas').getContext('2d')
    c.translate(74, 46)
    c.scale(1.5, 1.5)
    vessel(c, { model: kits[n][0], equipment: [], paint: 0, mode: 0 }, 0)
    el.onclick = () => {
      tone(388, 840)
      trials(spec, n)
    }
  }
}
function leaveMenu() {
  if (g.docked) return
  if (g.cleared) return complete()
  resume()
}
function prepareScreen() {
  hold = 0
  acc = 0
  notice = 0
  pendingLoot = lootClock = 0
  $('map').disabled = !!g.trial
  set('dockLabel', g.trial ? 'Trial' : 'Dock')
  set('priceLabel', g.trial ? 'Score' : 'Value')
  set('cargoLabel', g.trial ? 'Surveys' : 'Cargo')
  $('flight').classList.toggle('inTrial', !!g.trial)
  $('station').hidden = true
  $('flight').hidden = false
  $('pause').innerHTML = pauseIcon
  $('pause').ariaLabel = 'Pause'
  $('prompt').hidden = g.started
  for (const id of ['toast', 'yield', 'banner']) $(id).hidden = true
  art.fx('phase')
  hud()
  resize()
}
function begin(spec, kit) {
  const { zone, day } = spec
  g = newTrial(challenge(zone, day), kit, event)
  prepareScreen()
  signal([330, 490, 660])
  banner(g.current[2], g.name + ' • 30s per leg', 'Hold the gold lane for 100 points. Each ore adds 3.')
  hold = 2.6
  resume()
  save()
}
function returnCampaign() {
  g = campaign
  prepareScreen()
  if (g.docked) dockScreen()
  else if (g.cleared) complete()
  else resume()
  save()
}
function trialPause() {
  const t = g.trial
  modal(
    g.name + ' / ' + ships[g.model][0],
    'Trial paused',
    '<p>' +
      goal() +
      '</p><p>Each ore earns 3 points, surveys 100, kills 12 and combat objectives 200. Clean passes earn ' +
      (t.rule === 1 ? 50 : 25) +
      ' each. Each remaining hull point earns 25.</p><p>Leaving ends this attempt. Your campaign is safe.</p>',
    [
      ['Resume', resume],
      ['Restart trial', () => begin(t, t.kit)],
      ['Return to campaign', returnCampaign],
    ],
  )
}
function trialResult() {
  const t = g.trial
  const r = finishTrial(campaign, g)
  const title = g.cleared ? medals[r.stars] + ' • ' + r.points : 'Trial lost'
  const line = g.cleared
    ? r.best
      ? 'Personal best!'
      : 'Finished'
    : (g.pressure >= 1 ? 'Caught by the wave' : 'Hull breached') + ' • ' + r.points + ' points'
  modal(
    (t.day ? 'Daily' : 'Trial') + ' / ' + g.name,
    title,
    '<div class="results"><span><b>' +
      g.mined +
      '</b>Ore</span><span><b>' +
      t.marks +
      '</b>Surveys</span><span><b>' +
      g.killsTotal +
      '</b>Kills</span><span><b>' +
      t.passes +
      '</b>Passes</span></div><p>' +
      line +
      (r.previous ? ' • Previous best ' + r.previous : '') +
      '</p><p class="prize">' +
      (r.paint
        ? 'New engine color fitted at Helix'
        : !g.cleared
          ? 'Finish all three legs for bronze'
          : r.stars === 3
            ? 'Gold secured'
            : r.stars === 2 && t.marks < 4
              ? 'Gold needs 2,000 points and four surveys'
              : (r.stars === 2 ? 2000 : 1400) - r.points + ' more points for ' + medals[r.stars + 1]) +
      '</p>',
    [
      ['Retry same course', () => begin(t, t.kit)],
      ['Change ship or course', () => trials(t, t.kit)],
      ['Return to campaign', returnCampaign],
    ],
  )
}

const keys = new Set()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let hold = 0,
  lastValue = -1,
  pendingLoot = 0,
  lootClock = 0,
  pulseWasReady = true,
  firstDock = false
let pointer = null,
  anchor
const epoch = saved?.epoch || 0
let switching = false
function pop(el) {
  if (reduced.matches) return
  el.animate?.(
    [{ transform: 'scale(.93)' }, { transform: 'scale(1.07)', offset: 0.42 }, { transform: 'scale(1)' }],
    { duration: 310 },
  )
}
function signal(notes) {
  notes.forEach((f, i) => tone(f, f * 1.03, 0.33, 0.056, 'triangle', 0.078 * i))
}
function feedback(ms = 9) {
  if (!muted && !reduced.matches && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms)
}

const ability = [
  'Fracture a wide strip of ore directly ahead.',
  'Clear enemy shots and strike all ships in view.',
  'Pass hazards for 2.3 seconds and push the wave back.',
  'Strike every exposed system and cancel incoming shots.',
]
const concise = (n) => (n >= 100000 ? (n / 1000).toFixed(1) + 'k' : n)
const set = (id, str) => {
  if ($(id).textContent !== String(str)) $(id).textContent = str
}
function save() {
  if (switching || !active) return
  try {
    if ((JSON.parse(localStorage.getItem(key))?.epoch || 0) !== epoch) return
    localStorage.setItem(
      key,
      JSON.stringify({
        muted,
        game: campaign,
        trial: g.trial ? g : null,
        parked,
        backup: saved?.backup,
        epoch,
      }),
    )
  } catch {}
}
window.addEventListener('storage', (e) => {
  if (e.key !== key || !e.newValue) return
  let changed
  try {
    changed = JSON.parse(e.newValue)?.epoch
  } catch {
    return
  }
  if (changed !== undefined && changed !== epoch) {
    switching = true
    location.reload()
  }
})
function switchBuild(id) {
  if (id === active) return leaveMenu()
  const slots = { ...parked }
  if (active) slots[active] = { game: campaign, backup: saved?.backup }
  const target = slots[id] ?? { game: new Flight(undefined, undefined, null, id) }
  delete slots[id]
  writeSlot(target.game, target.backup, slots)
}
function replaceFlight(restore) {
  writeSlot(restore ? saved.backup : new Flight(undefined, undefined, null, g.build), g, parked)
}
function writeSlot(game, backup, slots) {
  try {
    if ((JSON.parse(localStorage.getItem(key))?.epoch || 0) !== epoch) throw Error()
    // Trials use fixed loaners, so personal records follow the player.
    game.records = campaign.records
    localStorage.setItem(key, JSON.stringify({ muted, game, backup, parked: slots, epoch: epoch + 1 }))
  } catch {
    modal(
      'Save unavailable',
      'Flight unchanged',
      '<p>Check available browser storage and reload before trying again.</p>',
      [['Back', active ? settings : () => buildMenu()]],
    )
    return
  }
  switching = true
  location.reload()
}
function lesson(id, perks) {
  return id === 'lancer' && perks[0] === 0
    ? 'Sweep two lanes. Stop to fire through the column.'
    : builds[id].lesson
}
function buildMenu(id = campaign.build || 'echo') {
  const b = builds[id]
  const slot = id === active ? campaign : parked[id]?.game
  const owned = slot?.perks || []
  const next = tiers[owned.length]
  const actions = [
    [
      id === active ? 'Back to ' + b.name : slot ? 'Resume ' + b.name : 'Start ' + b.name,
      () => switchBuild(id),
    ],
  ]
  if (parked.classic)
    actions.push([
      'Resume Classic • Sector ' + pad(parked.classic.game.sector),
      () => switchBuild('classic'),
    ])
  if (active && id !== active)
    actions.push([active === 'classic' ? 'Back to Classic' : 'Back to ' + builds[active].name, leaveMenu])
  modal(
    active ? 'Campaigns / Saved separately' : 'Riftdrive / New campaign',
    'Choose your build',
    '<div class="loans builds">' +
      Object.entries(builds)
        .map(([k, v]) => {
          const entry = k === active ? campaign : parked[k]?.game
          return (
            '<button data-build="' +
            k +
            '" style="--accent:' +
            v.color +
            '" aria-pressed="' +
            (id === k) +
            '"><canvas width="156" height="132"></canvas>' +
            v.name +
            '<small>' +
            (k === active ? 'Active' : entry ? 'Sector ' + pad(entry.sector) : 'New') +
            '</small></button>'
          )
        })
        .join('') +
      '</div><div class="demo" style="--accent:' +
      b.color +
      '"><canvas id="demo" width="640" height="222" aria-label="' +
      b.style +
      '"></canvas><strong>' +
      b.style +
      '</strong></div><p class="lesson">' +
      lesson(id, owned) +
      '</p><p class="kitNote">' +
      b.tip +
      '</p><p class="prize">' +
      b.cost +
      ' • ' +
      (next ? 'Upgrade after sector ' + pad(next) : 'Fully upgraded') +
      '</p>' +
      (owned.length ? '<button id="fitted">View fitted upgrades • ' + owned.length + ' / 3</button>' : ''),
    actions,
  )
  for (const el of $('info').querySelectorAll('[data-build]')) {
    const build = el.dataset.build,
      c = el.querySelector('canvas').getContext('2d')
    c.translate(78, 64)
    c.scale(1.7, 1.7)
    vessel(c, { model: 0, build, equipment: [], mode: 0 }, 0)
    el.onclick = () => {
      tone(430, 960)
      buildMenu(build)
    }
  }
  if (owned.length)
    $('fitted').onclick = () =>
      modal(
        b.name + ' / Sector ' + pad(slot.sector),
        'Fitted upgrades',
        owned
          .map((n, i) => '<p><b>' + b.upgrades[i][n][0] + '</b><br>' + b.upgrades[i][n][1] + '</p>')
          .join(''),
        [['Back', () => buildMenu(id)]],
      )
  $('demo').dataset.id = id
  demo($('demo'), reduced.matches ? 1.1 : 0)
}
function upgradeBuild() {
  const b = builds[g.build],
    options = b.upgrades[g.perks.length]
  modal(
    'Sector ' + pad(g.sector) + ' cleared / ' + b.name,
    'Evolve your build',
    '<p>Choose one permanent upgrade for this campaign. It travels with you on every ship.</p><div class="mods">' +
      options
        .map(
          ([name, desc], i) =>
            '<button data-mod="' +
            i +
            '"><b style="color:' +
            b.color +
            '">' +
            name +
            '</b><span>' +
            desc +
            '</span></button>',
        )
        .join('') +
      '</div>',
    [['Back to results', complete]],
  )
  for (const el of $('info').querySelectorAll('[data-mod]'))
    el.onclick = () => {
      const side = Number(el.dataset.mod)
      modal(b.name + ' / Permanent upgrade', options[side][0], '<p>' + options[side][1] + '</p>', [
        [
          'Fit ' + options[side][0],
          () => {
            if (grant(g, side)) {
              save()
              feedback(16)
            }
            complete()
          },
        ],
        ['Compare upgrades', upgradeBuild],
      ])
    }
}
function confirmFlight(restore) {
  const target = restore ? 'sector ' + pad(saved.backup.sector) : 'sector 01'
  modal(
    'Save management',
    restore ? 'Restore previous flight?' : 'Reset ' + (builds[g.build]?.name || 'Classic') + '?',
    '<p>' +
      (restore
        ? 'Swap this game with your previous save.'
        : 'Restart this build with 1 damage and no upgrades. Other campaigns and trial records stay safe.') +
      '</p><p>Your current sector ' +
      pad(g.sector) +
      ' flight will become the backup on this device. This replaces any earlier backup.</p>',
    [
      ['Cancel', settings],
      [restore ? 'Restore ' + target : 'Reset and start over', () => replaceFlight(restore)],
    ],
  )
  $('options').lastElementChild.className = 'danger'
}
function settings() {
  const actions = [
    [
      'Back',
      () => {
        if (!g.docked) pause()
      },
    ],
    ['Campaigns', () => buildMenu()],
    ['Reset game', () => confirmFlight(false)],
  ]
  if (saved?.backup)
    actions.splice(1, 0, [
      'Restore sector ' + pad(saved.backup.sector) + ' backup',
      () => confirmFlight(true),
    ])
  modal(
    'Saved on this device',
    'Manage save',
    '<p>' +
      ships[g.model][0] +
      ' • Sector ' +
      pad(g.sector) +
      ' • ' +
      g.name +
      '</p><p>' +
      g.credits +
      ' credits • ' +
      g.fleet.length +
      ' ships • ' +
      g.owned.length +
      ' relics</p>',
    actions,
  )
}
function atlas() {
  if (g.trial) return
  modal('Current sector ' + pad(g.sector) + ' / ' + g.name, 'Sector chart', chart(g, g.zone), [
    [g.docked ? 'Back to Helix' : g.started ? 'Resume' : 'Back to ship', resume],
    ['Rift trials', () => trials()],
    ['Campaigns', () => buildMenu()],
    ['Manage save', settings],
  ])
  $('info').onclick = (e) => {
    const zone = e.target.closest('[data-zone]')?.dataset.zone
    if (zone !== undefined) {
      const trialButton = $('options').children[1]
      trialButton.disabled = +zone >= Math.min(10, g.sector)
      if (trialButton.disabled) trialButton.textContent = 'Trial opens in sector ' + pad(+zone + 1)
      else {
        trialButton.textContent = 'Trial • ' + routes[+zone][0]
        trialButton.onclick = () => {
          dialog.close()
          trials(challenge(+zone))
        }
      }
      tone(490, 770)
      $('info').innerHTML = chart(g, +zone)
    }
  }
}
$('map').onclick = atlas
function sound() {
  if (muted || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}
function tone(freq, end, duration = 0.1, vol = 0.04, wave = 'sine', delay = 0) {
  if (muted || audio?.state !== 'running') return
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime + delay
  osc.type = wave
  osc.frequency.setValueAtTime(freq, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + duration)
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + duration)
}
function chime() {
  for (const [n, f] of [494, 740, 988].entries()) tone(f, f, 0.29, 0.065, 'triangle', n * 0.085)
}
function volume() {
  $('sound').ariaLabel = muted ? 'Enable sound' : 'Mute'
  $('sound').innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor"/><path d="' +
    (muted ? 'M16 9L22 15M16 15L22 9' : 'M16 7Q21 12 16 17M19 4Q27 12 19 20') +
    '"/></svg>'
}
$('sound').onclick = () => {
  muted = !muted
  volume()
  sound()
  tone(640, 860)
  save()
}
function event(type, p, k, count = 1) {
  // The constructor also prepares sector one, before the interface is mounted.
  if (type === 'phase' && !playing) return
  art.fx(type, p, k)
  switch (type) {
    case 'loot':
      pendingLoot += count
      if (!lootClock) lootClock = 0.16
      if (performance.now() - lastTone > 48) {
        tone(550 + k * 135, 940 + k * 205, 0.145, 0.052)
        lastTone = performance.now()
      }
      break
    case 'cut':
      tone(220, 110, 0.07, 0.03, 'triangle')
      break
    case 'fire':
      tone(520, 77, 0.085, 0.04, 'triangle')
      break
    case 'enemy':
      tone(192, 70, 0.2, 0.026, 'triangle')
      break
    case 'blast':
      tone(135, 28, 0.3, 0.12, 'triangle')
      break
    case 'repair':
      chime()
      break
    case 'hurt':
      feedback(32)
      if (!reduced.matches)
        $('arena').animate([{ boxShadow: '0 0 30px #fc355b' }, { boxShadow: 'none' }], { duration: 390 })
      tone(130, 36, 0.32, 0.068, 'sawtooth')
      break
    case 'rail':
      tone(840, 85, 0.25, 0.05, 'triangle')
      feedback(7)
      break
    case 'deploy':
      tone(270, 620, 0.13, 0.044, 'triangle')
      break
    case 'pulse':
      feedback(12)
      pop($('pulse'))
      tone(85, 750, 0.55, 0.095, 'triangle')
      break
    case 'message':
      set('toast', p)
      notice = 1.7
      $('toast').hidden = false
      break
    case 'rush':
      tone(290, 1190, 0.23, 0.045, 'triangle')
      break
    case 'fork':
      releaseSteer()
      keys.clear()
      if (g.choice === 'salvage') {
        signal([330, 495, 660, 830, 990])
        const id = g.zone % 8
        hold = 2.45
        banner(
          g.duplicate ? '2 machine parts' : parts[id][0],
          g.flagship + ' defeated',
          g.duplicate
            ? 'Duplicate relic salvaged'
            : (g.has(id) ? 'Fitted • ' : 'Recovered • ') + parts[id][1],
        )
      } else if (g.choice === 'exit') hold = 0.8
      $('toast').hidden = true
      if (g.choice !== 'salvage') {
        $('banner').hidden = true
        chime()
      }
      save()
      break
    case 'phase':
      chime()
      $('toast').hidden = true
      releaseSteer()
      keys.clear()
      if (g.mode === 3) {
        g.reward = ''
        bossBrief()
        return
      }
      hold = g.sector === 1 ? 2.25 : 1.65
      banner(g.current[2], g.reward, g.current[3])
      g.reward = ''
      save()
      break
    case 'dock':
      if (g.trial) {
        trialResult()
        return
      }
      playing = false
      if (g.wrecked) tone(240, 35, 0.8, 0.065, 'sawtooth')
      dockScreen()
      break
    case 'clear':
      if (g.trial) {
        signal([494, 659, 988])
        trialResult()
        return
      }
      chime()
      complete()
      break
  }
}
function banner(title, reward, description) {
  const b = $('banner')
  b.innerHTML =
    '<small>' +
    (reward || 'Leg ' + pad(g.index + 1) + ' / ' + modes[g.mode]) +
    '</small><strong>' +
    title +
    '</strong><span>' +
    description +
    '</span>'
  b.hidden = false
  if (!reduced.matches)
    b.animate(
      [
        { opacity: 0, transform: 'translateY(9px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 260 },
    )
}
function resize() {
  const el = $('sky')
  const scale = Math.min(1.6, devicePixelRatio)
  el.width = el.clientWidth * scale
  el.height = el.clientHeight * scale
  const ctx = el.getContext('2d')
  ctx.scale(scale, scale)
  sky(ctx, el.clientWidth, el.clientHeight, false, g.sector)
  if (!g.docked) art.resize(g.sector)
}
let oldHull = '',
  phaseText = '',
  oldRoute = ''
function goal() {
  if (g.build && !g.choice && g.clock < 4.5 && g.mode !== 3 && !g.mark) {
    if (g.mode === 0 && (!training() || g.credits + g.value < 14)) return lesson(g.build, g.perks)
    if (g.mode === 1)
      return {
        echo: 'Your twin fires and collects pickups across the center.',
        lancer: 'Stop with a full rail to pierce ships and enemy fire.',
        bastion: 'Plant a turret to catch incoming fire and cover a lane.',
      }[g.build]
    if (g.mode === 2)
      return {
        echo: 'Your twin can collect rings. Only dodge with your ship.',
        lancer: 'Stop to blast debris and gain Boost.',
        bastion: 'Stay near a charged turret to block an impact.',
      }[g.build]
  }
  if (!g.choice && g.mode === 0 && g.mark)
    return 'Hold the gold lane • ' + (g.trial ? '+100 points' : '+35 credits and a shortcut')
  if (g.trial && g.mode === 0) return 'Mine ore • Follow the gold survey targets'
  if (g.trial && g.mode === 2 && g.clock < 3) return 'Chain clean passes • Boost through danger'
  if (g.choice === 'convoy' && g.reward) return g.reward + ' • Pick a target'
  if (training()) {
    if (g.credits + g.value >= 14) return 'Beam upgrade ready • Tap Dock to double damage'
    if (!g.mined) return 'Line up with a crystal • Earn 14 credits for a stronger beam'
    return (
      (g.pulses ? 'Follow the bright seams' : 'Tap Pulse to cut a wide path') +
      ' • ' +
      (g.credits + g.value) +
      ' / 14 credits'
    )
  }
  if (g.choice === 'exit')
    return g.hunted
      ? 'Lure the sight onto gold • Dodge when it locks'
      : 'Aim your cutter at gold and hold until it fires'
  if (g.choice)
    return g.choice === 'junction' && g.zone === 4
      ? g.tool
        ? 'Winch fitted • Extra freight'
        : 'Scanner fitted • Service tunnel revealed'
      : 'Steer under a target to commit'
  if (g.mode === 1 && g.retreat) return 'Objective met • Dodge the last shots to collect'
  if (g.mode === 1 && g.foes.some((f) => f.ace && f.y > 0))
    return 'Gold crown • Dodge the spread and take down the ace'
  if (g.mode === 3)
    return g.bossStage
      ? 'Core exposed • Hold your mining beam on target'
      : 'Target both wing reactors • Avoid the red sight'
  if (g.mode === 2) {
    if (g.key === 'pursuit' && !g.hunted) return 'Carrier disabled • Skim debris and collect rings'
    if (g.hunted && g.key !== 'pursuit') return 'Carrier in pursuit • Dodge its sight while escaping'
    return escapeHelp[g.key]
  }
  if (g.key === 'rescue' && g.saved >= 3)
    return 'Rescue complete • ' + g.saved + ' saved • Survive to collect'
  if (g.key === 'rescue') return 'Save 3 pilots • ' + g.saved + ' recovered • Fly into green pods'
  if (g.protect && !g.ally.hp) return 'Ally lost • Survive to keep your cargo'
  if (g.protect) return 'Ally hull ' + g.ally.hp + ' / 7 • Shoot incoming fire'
  if (g.mode === 1)
    return g.kills >= 16
      ? 'Objective met • ' + g.kills + ' kills • Survive to collect'
      : g.current[3] + ' • ' + g.kills + ' / 16'
  if (g.sector === 1 && g.key === 'harvest' && !g.levels.gun && g.value + g.credits < 22)
    return 'Cut red cores • ' + (g.value + g.credits) + ' / 22 credits for cannons'
  if (g.sector === 1 && g.key === 'harvest' && !g.levels.gun && g.value + g.credits >= 22)
    return 'Combat ahead • Dock for +1 cannon damage at 22 credits'
  if (g.key === 'vault') return 'Keys ' + (g.keys % 3) + ' / 3 • Mine the gold switches'
  return g.current[3]
}
function training() {
  return g.sector === 1 && g.key === 'harvest' && !g.choice && !g.levels.laser && !g.intro
}
function hud() {
  const affordable =
    (training() && g.credits + g.value >= 14) ||
    (g.sector === 1 && g.key === 'harvest' && g.levels.laser && !g.levels.gun && g.credits + g.value >= 22)
  $('dock').classList.toggle('available', affordable)
  if (affordable && !firstDock) {
    firstDock = true
    signal([523, 659, 784])
    pop($('dock'))
  }
  const value = g.trial ? score(g) : g.value
  if (value !== lastValue) {
    lastValue = value
    set('value', concise(lastValue))
  }
  const ready = g.cool <= 0 && !g.choice
  if (ready && !pulseWasReady && !hold) {
    pop($('pulse'))
    tone(680, 960, 0.12, 0.035)
  }
  pulseWasReady = ready
  $('pulse').style.setProperty('--charge', Math.round(100 * (1 - g.cool / g.reload)) + '%')

  set(
    'sector',
    (g.trial ? 'Trial ' : g.build ? builds[g.build].name + ' • ' : 'Sector ') +
      pad(g.sector) +
      '   /   ' +
      (g.intro ? 'Arrival' : pad(g.index + 1) + ' of ' + pad(g.trial ? 3 : Math.max(8, g.route.length))),
  )
  set('location', g.name)
  set('goal', goal())
  set('cargo', g.trial ? g.trial.marks + (g.trial.marks >= 4 ? ' ✓' : ' / 4') : g.count)

  const headline = g.choice
    ? { salvage: 'Mine the boss', convoy: 'Convoy raid', junction: 'Route split', exit: 'Breakout' }[
        g.choice
      ]
    : g.mode === 3
      ? g.flagship
      : g.current[2]
  const extra =
    g.choice === 'exit'
      ? g.hunted
        ? 'Bait and dodge'
        : 'Line up'
      : g.choice
        ? 'Pick a target'
        : g.mode === 3
          ? Math.ceil((1 - g.progress) * 100) + '% intact'
          : modes[g.mode] + ' • ' + Math.max(0, Math.ceil(g.duration - g.clock)) + 's'
  const text = headline + '<small>' + extra + '</small>'
  if (phaseText !== text) {
    $('phase').innerHTML = phaseText = text
    $('flight').style.setProperty('--signal', ['#53f6e8', '#ff8290', '#ffb04e', '#cf96ff'][g.mode])
  }
  if (oldRoute !== g.route.join()) {
    oldRoute = g.route.join()
    $('progress').innerHTML = '<i></i>'.repeat(g.trial ? 3 : Math.max(8, g.route.length))
  }
  for (const [i, bar] of Array.from($('progress').children).entries())
    bar.style.setProperty('--p', i < g.index ? 1 : i === g.index ? g.progress : 0)
  const status = g.hull + ' / ' + g.maxHull
  if (oldHull !== status) {
    $('hull').ariaLabel = oldHull = status
    $('hull').classList.toggle('low', g.hull <= 2)
    $('hull').innerHTML = '<i class="on"></i>'.repeat(g.hull) + '<i></i>'.repeat(g.maxHull - g.hull)
  }
  const label = g.choice
    ? 'Steer'
    : g.cool > 0
      ? 'Pulse • ' + Math.ceil(g.cool) + 's'
      : g.model === 2 && !g.extraCharge
        ? 'Pulse ×2'
        : 'Pulse'
  $('pulse').disabled = g.cool > 0 || !!g.choice
  if ($('pulse').lastElementChild.textContent !== label) $('pulse').lastElementChild.textContent = label
  const chase = g.mode === 2 && !g.choice
  $('flight').classList.toggle('running', chase)
  $('boost').hidden = !chase
  if (chase) {
    $('boost').disabled = g.boost < 1 || !!g.boostTime
    $('boost').style.setProperty('--charged', Math.floor(100 * g.boost) + '%')
    set('boost', g.boostTime ? 'Boosting' : g.boost < 1 ? Math.floor(g.boost * 100) + '%' : 'Boost')
  }
}
function modal(top, title, html, buttons) {
  playing = false
  keys.clear()
  releaseSteer()
  $('info').onclick = null
  set('eyebrow', top)
  set('title', title)
  $('info').innerHTML = html
  $('options').replaceChildren()
  for (const [text, action] of buttons) {
    const button = document.createElement('button')
    button.textContent = text
    if (!$('options').children.length) button.className = 'primary'
    button.onclick = () => {
      sound()
      dialog.close()
      action()
    }
    $('options').append(button)
  }
  if (!dialog.open) dialog.showModal()
  save()
}
function toolChoice() {
  modal(
    'Sector ' + pad(g.sector) + ' / Saffron Rift',
    'The refinery heist',
    '<p>Cut the refinery’s power line or mine the amethyst. Disable the convoy or lure it into the escape tunnel. Bring a working machine back to Helix.</p><p>Choose your tool for this heist.</p>',
    [
      ['Scanner • Bypass sealed doors', () => chooseTool(0)],
      ['Winch • Tow extra freight', () => chooseTool(1)],
    ],
  )
}
function chooseTool(n) {
  g.tool = n
  g.toolChosen = true
  save()
  resume()
}
function resume() {
  if (g.docked || g.cleared) return
  if (g.started && g.zone === 4 && !g.toolChosen) return toolChoice()
  playing = g.started
  $('prompt').hidden = playing
  prev = performance.now()
  keys.clear()
  sound()
}
function pause() {
  if (g.docked || g.cleared || dialog.open) return
  if (g.trial) return trialPause()
  const current = g.choice ? 'Route decision' : g.mode === 3 ? g.flagship : g.current[2]
  modal(
    'Sector ' + pad(g.sector) + ' / ' + current,
    'Flight paused',
    '<p>' +
      goal() +
      '</p><p>' +
      (g.choice ? 'Your choice carries into later encounters.' : '<b>Pulse</b> • ' + ability[g.mode]) +
      '</p><p>' +
      ships[g.model][0] +
      ' • ' +
      g.beamDamage +
      ' beam • ' +
      g.gunDamage +
      ' shot • ' +
      g.stock[0] +
      ' armor</p><p>' +
      (g.build
        ? builds[g.build].name + ' • ' + lesson(g.build, g.perks)
        : 'Dock to craft, repair and upgrade. Your position is saved.') +
      '</p>',
    [
      [g.started ? 'Resume' : 'Back to ship', resume],
      ['Dock at Helix', () => g.dock()],
      ['Flight guide', () => guide(0)],
      ['Rift trials', () => trials()],
      ['Campaigns', () => buildMenu()],
      ['Manage save', settings],
    ],
  )
}
const manual = [
  [
    'Mining',
    'Linked veins shatter together. Striped braces release whole slabs. Red cores explode, destroying nearby fossils, relics and machinery. Green pods repair hull.',
    'Spiral fossils pay every five finds. Gold keys open caches. Purple geodes contain ore and rare equipment. Collect gears for the research lab.',
    'Hold your ship in a gold survey lane to clear that column, earn credits and shorten the mine. Pulse and drones cannot survey for you.',
  ],
  [
    'Combat',
    'Fire straight ahead. Blue carriers shield wings, green engineers repair them. Red sight lines warn of a sniper shot. Destroy yellow pirates to recover stolen ore.',
    'Save three pilots, preserve the hauler or reach 16 kills for extra salvage. Shoot mines and bombs. Collect lightning for Pulse, blue shields for cover and orange chevrons for damage.',
    'During flagship fights, break both wing targets, then drill the exposed core and choose a machine.',
  ],
  [
    'Escape',
    'Use Boost to gain distance and pass hazards. Skim debris or chain rings to recharge. Earn credits every five clean passes. Pulse gives 2.3 seconds of cover.',
    'Hide in a blue shadow during a solar flare. Evade jaw attacks, time turbine crossings and aim at the collapsing wall to drill through.',
    'At Saffron Rift line up with the lock or cache, then dodge the carrier sight after it freezes.',
  ],
  [
    'Helix Dock',
    'Queue recipes before refining ore. Armor blocks a hit, repair bots patch two hull below half and shields give five seconds of cover. Plasma lenses boost both weapons for 90 seconds.',
    'Jobs run during flight. Drones are permanent. Salvage up to five levels of each machine at bosses. Fit relics in Equipment. Sector 10 adds a third slot.',
    'Docking repairs your ship. Launch refines remaining ore. A wreck resets your streak but keeps your position. Trials use loaner ships and pause the campaign.',
  ],
  [
    'Controls',
    'Tap a lane to fly there. Drag anywhere to steer from your ship’s position. Drag vertically to adjust altitude during mining and combat. Hold under a highlighted target to select your route.',
    'Keyboard • Arrows or WASD steer, Space pulses, Shift boosts and Esc pauses.',
    'Clear a sector for a relic and a 25% cargo bonus. Stay out to stack up to 100%.',
  ],
]
function guide(page = 0) {
  const [title, ...lines] = manual[page]
  modal(
    'Pilot manual / ' + (page + 1) + ' of ' + manual.length,
    title,
    lines.map((line) => '<p>' + line + '</p>').join(''),
    [
      ['Next • ' + manual[(page + 1) % manual.length][0], () => guide((page + 1) % manual.length)],
      [
        'Back',
        () => {
          if (!g.docked) pause()
        },
      ],
    ],
  )
}
function bossBrief() {
  const id = g.zone % 8
  const reward = g.owned.includes(id) ? '2 machine parts' : parts[id][0]
  hold = 0
  $('banner').hidden = true
  tone(200, 61, 0.7, 0.1, 'triangle')
  modal(
    'Flagship • Sector ' + pad(g.sector),
    g.flagship,
    '<canvas class="bossArt" width="800" height="400"></canvas><p>Destroy both wing reactors. When the core opens, hold your mining beam on it.</p><p><b>' +
      g.hull +
      ' / ' +
      g.maxHull +
      ' hull</b> • ' +
      g.gunDamage +
      ' shot • ' +
      g.beamDamage +
      ' beam</p><p class="prize">Salvage • ' +
      reward +
      ' and a machine</p>',
    [
      ['Engage flagship', resume],
      ['Dock to refit', () => g.dock()],
    ],
  )
  art.preview(document.querySelector('.bossArt'), g)
}
function complete() {
  const upgrade = g.build && tiers[g.perks.length] === g.sector
  const last =
    g.build && g.perks.length && tiers[g.perks.length - 1] === g.sector
      ? builds[g.build].upgrades[g.perks.length - 1][g.perks.at(-1)][0]
      : null
  signal([392, 494, 587, 784, 988, 1175])
  feedback(20)
  modal(
    'Sector ' + pad(g.sector) + ' / ' + g.name,
    'Rift escaped',
    (g.startMined != null
      ? '<div class="results"><span><b>' +
        (g.mined - g.startMined) +
        '</b>Ore</span><span><b>' +
        (g.killsTotal - g.startKills) +
        '</b>Kills</span><span><b>' +
        g.bestChain +
        '</b>Best chain</span></div>'
      : '') +
      '<p>Relic secured • <b>' +
      g.value +
      ' credits</b> with your sector bonus.</p><p>' +
      [...(g.history || []), ...(g.rescued ? [g.rescued + ' pilots rescued'] : [])].join(' • ') +
      '</p><p class="prize">' +
      (g.sector < 10
        ? 'Sector ' + pad(g.sector + 1) + ' opens • ' + milestones[g.sector]
        : 'Next orbit • ' + pad(g.sector + 1)) +
      '</p><p>' +
      (upgrade
        ? 'Your ' + builds[g.build].name + ' upgrade is ready.'
        : last
          ? last + ' fitted aboard every ship.'
          : 'Dock to spend cargo or continue to keep your streak.') +
      '</p>',
    upgrade
      ? [['Choose ' + builds[g.build].name + ' upgrade', upgradeBuild]]
      : [
          ['Dock at Helix', () => g.dock()],
          ['Replay • 90-second trial', () => trials()],
          [
            'Continue to sector ' + pad(g.sector + 1),
            () => {
              g.next()
              art.fx('phase')
              resize()
              hud()
              resume()
              save()
            },
          ],
        ],
  )
}
const pauseIcon = $('pause').innerHTML
const dock = stationUI(campaign, save, (purchase) => {
  sound()
  feedback()
  if (purchase) {
    signal([494, 622, 740, 988])
    pop($('credits'))
  } else tone(470, 870, 0.105)
})
function dockScreen() {
  releaseSteer()
  hold = 0
  lootClock = pendingLoot = 0
  $('yield').hidden = true
  if (!g.wrecked) signal([660, 494, 554])
  playing = false
  keys.clear()
  $('pause').ariaLabel = 'Flight guide'
  $('pause').innerHTML =
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" fill="none"><path d="M7 8a5 5 0 1 1 7 4q-2 1-2 4M12 19v3"/></svg>'
  dock.open(
    g.wrecked
      ? (g.cause || 'Recovered') + ' • ' + (g.loss || 0) + ' ore lost • Hull restored'
      : 'Hull restored • Sector ' + pad(g.sector) + ' saved',
  )
}
$('launch').onclick = () => {
  sound()
  signal([330, 494, 660])
  feedback()
  g.launch()
  $('pause').ariaLabel = 'Pause'
  $('pause').innerHTML = pauseIcon
  $('flight').hidden = false
  $('station').hidden = true
  $('banner').hidden = true
  $('toast').hidden = true
  art.fx('phase')
  resize()
  hud()
  resume()
  save()
}
$('pause').onclick = () => (g.docked ? guide() : pause())
$('trials').onclick = () => trials()
$('dock').onclick = () => (g.trial ? trialPause() : g.dock())
function start() {
  if (g.docked || g.cleared || dialog.open) return
  if (!playing) {
    g.started = true
    resume()
    save()
  }
}
function pulse() {
  start()
  if (playing && g.pulse()) {
    hold = 0
    $('banner').hidden = true
    save()
  }
}
function boost() {
  if (playing && g.boostRun()) {
    hold = 0
    $('banner').hidden = true
    save()
  }
}
$('boost').onclick = boost
$('boost').onpointerdown = (e) => {
  if (!e.isPrimary) boost()
}
$('pulse').onclick = pulse
// A second thumb can trigger Pulse while the first is still steering.
$('pulse').onpointerdown = (e) => {
  if (!e.isPrimary && playing) pulse()
}
dialog.oncancel = (e) => {
  e.preventDefault()
  if (!active) return
  if (g.cleared || (g.trial && g.docked) || (g.zone === 4 && g.started && !g.toolChosen && !g.docked))
    return
  dialog.close()
  if (!g.docked) resume()
}

view.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || dialog.open) return
  start()
  if (!playing) return
  pointer = e.pointerId
  view.setPointerCapture(pointer)
  const r = view.getBoundingClientRect()
  anchor = {
    x: e.clientX,
    y: e.clientY,
    sx: g.x,
    sy: g.y,
    w: 400 / r.width,
    h: 540 / r.height,
    left: r.left,
    drag: false,
  }
  if (g.choice && g.choice !== 'exit') tapLane(e)
}
function tapLane(e) {
  const x = (e.clientX - anchor.left) * anchor.w
  g.move(g.choice && g.choice !== 'exit' ? (x < 200 ? 100 : 300) : x, g.y)
}
view.onpointermove = (e) => {
  if (!playing || e.pointerId !== pointer) return
  const dx = e.clientX - anchor.x,
    dy = e.clientY - anchor.y
  if (!anchor.drag && Math.hypot(dx, dy) < 5) return
  anchor.drag = true
  if (g.choice && g.choice !== 'exit') tapLane(e)
  else g.move(anchor.sx + dx * anchor.w * 1.2, anchor.sy + dy * anchor.h)
}
function releaseSteer() {
  pointer = null
  anchor = null
}
view.onpointerup = (e) => {
  if (pointer !== e.pointerId) return
  if (playing && !anchor.drag) tapLane(e)
  releaseSteer()
}
view.onlostpointercapture = (e) => {
  if (e.pointerId === pointer) releaseSteer()
}
const changes = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
}
window.onkeydown = (e) => {
  if (dialog.open || g.docked) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault()
    pause()
    return
  }
  if (e.key === 'Shift') {
    boost()
    return
  }
  if (changes[e.code] || e.code === 'Space') {
    e.preventDefault()
    if (e.repeat) return
    start()
    if (e.code === 'Space') $('pulse').click()
    else keys.add(e.code)
  }
}
window.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => keys.clear()
window.oncontextmenu = (e) => e.preventDefault()
window.onpagehide = save
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (playing) pause()
    save()
  }
})
let prev = performance.now(),
  acc = 0,
  lastSave = 0,
  lastDraw = 0
function frame(now) {
  const dt = Math.min(0.08, Math.max(0, (now - prev) / 1000))
  prev = now
  if (playing) {
    if (hold > 0) {
      hold = Math.max(0, hold - dt)
      if (!hold) $('banner').hidden = true
    } else acc += dt
    while (acc >= STEP && playing && !hold) {
      for (const key of keys) {
        const [x, y] = changes[key]
        g.move(g.tx + x * STEP * 330, g.ty + y * STEP * 330)
      }
      g.tick(STEP)
      acc -= STEP
    }
    if (hold) acc = 0
    if (lootClock) {
      lootClock = Math.max(0, lootClock - dt)
      if (!lootClock) {
        pop($('cargo'))
        if (pendingLoot >= 3) {
          const tag = $('yield')
          tag.textContent = '+' + pendingLoot + ' ore'
          tag.hidden = false
          tag.getAnimations().forEach((a) => a.cancel())
          tag.animate(
            [
              { opacity: 1 },
              { opacity: 1, offset: 0.6 },
              { opacity: 0, transform: reduced.matches ? 'none' : 'translateY(-14px)' },
            ],
            { duration: 950, fill: 'forwards' },
          )
          tone(820, 1340, 0.21, 0.04)
        }
        pendingLoot = 0
      }
    }
    notice -= dt
    if (notice <= 0) {
      $('toast').hidden = true
    }
    if (now - lastSave > 2000) {
      save()
      lastSave = now
    }
    hud()
  }
  const preview = dialog.open && $('demo')
  if (preview && !reduced.matches) demo(preview, now / 1000)
  if (g.docked && !g.trial && now - lastDraw > 48) {
    dock.redraw(now / 1000)
    lastDraw = now
  }
  if (!g.docked && (playing || now - lastDraw > 65)) {
    art.draw(g, playing ? dt : 0, now / 1000)
    lastDraw = now
  }
  requestAnimationFrame(frame)
}
volume()
if (!active) buildMenu()
else if (g.trial) {
  prepareScreen()
  if (g.cleared || g.docked) trialResult()
  else trialPause()
} else if (g.docked) dockScreen()
else if (g.cleared) complete()
else if (g.started) {
  $('prompt').hidden = true
  pause()
}
hud()
resize()
new ResizeObserver(resize).observe(document.querySelector('main'))
window.addEventListener('resize', resize)
requestAnimationFrame(frame)
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker
  let controlled = !!sw.controller
  sw.oncontrollerchange = () => {
    if (controlled) {
      save()
      location.reload()
    }
    controlled = true
  }
  sw.register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      const check = () => reg.update().catch(() => {})
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) check()
      })
      check()
    })
    .catch(() => {})
}
