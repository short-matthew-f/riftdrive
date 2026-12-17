import { Flight, STEP, pad, modes } from './game.js'
import { ships } from './base.js'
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
const g = new Flight(event, Math.random, saved?.game)
const keys = new Set()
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
  try {
    localStorage.setItem(key, JSON.stringify({ muted, game: g }))
  } catch {}
}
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
function event(type, p, k) {
  // The constructor also prepares sector one, before the interface is mounted.
  if (type === 'phase' && !playing) return
  art.fx(type, p, k)
  switch (type) {
    case 'loot':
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
      tone(130, 36, 0.32, 0.068, 'sawtooth')
      break
    case 'pulse':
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
      $('toast').hidden = true
      $('banner').hidden = true
      chime()
      save()
      break
    case 'phase':
      chime()
      $('toast').hidden = true
      banner(g.mode === 3 ? g.flagship : g.current[2], g.reward || g.current[3])
      g.reward = ''
      save()
      break
    case 'dock':
      playing = false
      if (g.wrecked) tone(240, 35, 0.8, 0.065, 'sawtooth')
      dockScreen()
      break
    case 'clear':
      chime()
      complete()
      break
  }
}
function banner(title, description) {
  $('banner').innerHTML = '<strong>' + title + '</strong><span>' + description + '</span>'
  $('banner').hidden = false
  notice = 2.1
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
  if (g.mode === 3)
    return g.bossStage
      ? 'Core exposed • Hold your mining beam on target'
      : 'Target both wing reactors • Avoid the red sight'
  if (g.mode === 2) {
    if (g.key === 'pursuit' && !g.hunted) return 'Carrier disabled • Skim debris and collect rings'
    if (g.hunted && g.key !== 'pursuit') return 'Carrier in pursuit • Dodge its sight while escaping'
    return escapeHelp[g.key]
  }
  if (g.key === 'rescue') return 'Save 3 pilots • ' + g.saved + ' recovered • Fly into green pods'
  if (g.protect) return 'Ally hull ' + g.ally.hp + ' / 7 • Shoot incoming fire'
  if (g.mode === 1) return g.current[3] + ' • ' + g.kills + ' / 16'
  if (g.key === 'harvest' && g.clock < 10) return 'Cut red cores for a chain reaction • Pulse clears a path'
  if (g.key === 'vault') return 'Keys ' + (g.keys % 3) + ' / 3 • Mine the gold switches'
  return g.current[3]
}
function hud() {
  set(
    'sector',
    'Sector ' +
      pad(g.sector) +
      '   /   ' +
      (g.intro ? 'Arrival' : pad(g.index + 1) + ' of ' + pad(g.route.length)),
  )
  set('location', g.name)
  set('goal', goal())
  set('cargo', g.count)
  set('value', concise(g.value))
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
    $('progress').innerHTML = '<i></i>'.repeat(g.route.length)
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
      ' armor</p><p>Dock to craft, repair and upgrade. Your position is saved.</p>',
    [
      [g.started ? 'Resume' : 'Back to ship', resume],
      ['Dock at Helix', () => g.dock()],
      ['Flight guide', () => guide(0)],
    ],
  )
}
const manual = [
  [
    'Mining',
    'Linked veins shatter together. Striped braces release whole slabs. Red cores explode, destroying nearby fossils, relics and machinery. Green pods repair hull.',
    'Spiral fossils pay every five finds. Gold keys open caches. Purple geodes contain ore and rare equipment. Collect gears for the research lab.',
    'Drill a path with Pulse. Let go of the seam to cool your beam.',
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
    'Jobs run during flight. Drones are permanent. Salvage up to five levels of each machine at bosses. Fit two relics in Equipment.',
    'Docking repairs your ship. Launch refines all remaining ore. A wreck resets your streak but keeps your position.',
  ],
  [
    'Controls',
    'Tap or drag horizontally to steer. Drag vertically to adjust altitude during mining and combat. Hold under a highlighted target to select your route.',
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
function complete() {
  modal(
    'Sector ' + pad(g.sector) + ' / ' + g.name,
    'Rift escaped',
    '<p>Relic secured • <b>' +
      g.value +
      ' credits</b> with your sector bonus.</p><p>' +
      [...(g.history || []), ...(g.rescued ? [g.rescued + ' pilots rescued'] : [])].join(' • ') +
      '</p><p>Process cargo at Helix or continue with your streak. A wreck drops your bonus and some raw ore.</p>',
    [
      ['Dock at Helix', () => g.dock()],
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
const dock = stationUI(g, save, () => {
  sound()
  tone(470, 870, 0.105)
})
function dockScreen() {
  playing = false
  keys.clear()
  $('pause').ariaLabel = 'Flight guide'
  $('pause').innerHTML =
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" fill="none"><path d="M7 8a5 5 0 1 1 7 4q-2 1-2 4M12 19v3"/></svg>'
  dock.open(
    g.wrecked
      ? 'Recovered • ' + Math.round(100 * g.retention) + '% ore kept • Hull restored'
      : 'Hull restored • Sector ' + pad(g.sector) + ' saved',
  )
}
$('launch').onclick = () => {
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
$('dock').onclick = () => g.dock()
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
  if (playing && g.pulse()) save()
}
function boost() {
  if (playing && g.boostRun()) save()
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
  if (g.cleared || (g.zone === 4 && g.started && !g.toolChosen && !g.docked)) return
  dialog.close()
  if (!g.docked) resume()
}
let pointer = null,
  anchor
function steer(e, begin = false) {
  const r = view.getBoundingClientRect()
  const x = ((e.clientX - r.left) / r.width) * 400,
    y = ((e.clientY - r.top) / r.height) * 540
  if (begin) anchor = { y, ship: g.y }
  g.move(x, anchor.ship + y - anchor.y)
}
view.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || dialog.open) return
  start()
  pointer = e.pointerId
  view.setPointerCapture(pointer)
  steer(e, true)
}
view.onpointermove = (e) => {
  if (playing && e.pointerId === pointer) steer(e)
}
view.onlostpointercapture = () => (pointer = null)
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
    acc += dt
    while (acc >= STEP && playing) {
      for (const key of keys) {
        const [x, y] = changes[key]
        g.move(g.tx + x * STEP * 330, g.ty + y * STEP * 330)
      }
      g.tick(STEP)
      acc -= STEP
    }
    notice -= dt
    if (notice <= 0) {
      $('banner').hidden = true
      $('toast').hidden = true
    }
    if (now - lastSave > 2000) {
      save()
      lastSave = now
    }
    hud()
  }
  if (g.docked && now - lastDraw > 48) {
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
if (g.docked) dockScreen()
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
