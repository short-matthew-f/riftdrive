import { Flight, STEP, seamRules, tech, categories, cost, pad, modes, materials } from './game.js'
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
  tab = 0,
  notice = 0,
  audio,
  lastTone = 0
const g = new Flight(event, Math.random, saved?.game)
const keys = new Set()
const credit = '<i class="credit"></i>'
const hint = [
  'Fly under ore to cut it. Red cores blast nearby rocks. Green pods repair your hull.',
  'Line up with raiders to fire. Dodge the red shots and watch for spread attacks.',
  'Steer through gaps. Hit the purple crystals to push back the shockwave.',
]
const ability = [
  'Fracture a wide strip of ore directly ahead.',
  'Clear enemy shots and strike all ships in view.',
  'Pass through barriers for 2.3 seconds and push the shockwave back.',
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
    case 'phase':
      chime()
      banner(
        ['New seam', 'Hostile pocket', 'Rift collapse'][g.mode],
        [
          'Mine the next sector',
          'Line up shots and dodge incoming fire',
          'Fly through gaps • Crystals push the wave back',
        ][g.mode],
      )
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
  phaseText = ''
function hud() {
  set('sector', 'Sector ' + pad(g.sector))
  set('location', g.name)
  set('cargo', g.count)
  set('value', concise(g.value))
  const text =
    modes[g.mode] +
    '<small>' +
    [
      Math.floor(g.progress * 100) + '% through',
      g.kills + ' / ' + g.total + ' cleared',
      g.passed + ' / ' + g.target + ' gates',
    ][g.mode] +
    '</small>'
  if (phaseText !== text) {
    $('phase').innerHTML = phaseText = text
    $('flight').style.setProperty('--signal', ['#53f6e8', '#ff8290', '#ffb04e'][g.mode])
  }
  for (const [i, bar] of Array.from($('progress').children).entries())
    bar.style.setProperty('--p', i < g.mode ? 1 : i === g.mode ? g.progress : 0)
  const status = g.hull + ' / ' + g.maxHull
  if (oldHull !== status) {
    $('hull').ariaLabel = oldHull = status
    $('hull').classList.toggle('low', g.hull <= 2)
    $('hull').innerHTML = '<i class="on"></i>'.repeat(g.hull) + '<i></i>'.repeat(g.maxHull - g.hull)
  }
  const label = g.cool > 0 ? 'Pulse • ' + Math.ceil(g.cool) + 's' : 'Pulse'
  $('pulse').disabled = g.cool > 0
  if ($('pulse').lastElementChild.textContent !== label) $('pulse').lastElementChild.textContent = label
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
function resume() {
  if (g.docked || g.cleared) return
  playing = g.started
  if (playing && !g.mode && g.seam && g.clock < 0.1) banner(g.name, seamRules[g.seam])
  $('prompt').hidden = playing
  prev = performance.now()
  keys.clear()
  sound()
}
function pause() {
  if (g.docked || g.cleared || dialog.open) return
  modal(
    'Sector ' + pad(g.sector) + ' / ' + modes[g.mode],
    'Flight paused',
    '<p>' +
      (g.mode === 0 && g.seam ? seamRules[g.seam] + '. ' : '') +
      hint[g.mode] +
      '</p><p><b>Pulse</b> &nbsp;' +
      ability[g.mode] +
      '</p><p>Dock to refine cargo, repair and upgrade. Your position is saved.</p>',
    [
      [g.started ? 'Resume' : 'Back to ship', resume],
      ['Dock at Helix', () => g.dock()],
      ['Flight guide', guide],
    ],
  )
}
function guide() {
  modal(
    'Pilot manual',
    'Flight guide',
    '<p><b>Mining</b> &nbsp;Drag to steer. Your beam locks onto ore directly ahead. Dodge rocks you can’t break.</p><p><b>Combat</b> &nbsp;Cannons fire automatically. Clear every wave of raiders to escape.</p><p><b>Escape</b> &nbsp;Slide sideways through gaps. Collect crystals to slow the shockwave. Pulse makes you intangible.</p><p>Clear a sector for a relic and +25% cargo value. After a wreck, recover ' +
      Math.round(g.retention * 100) +
      '% of each ore and keep your progress.</p><p>Keyboard &nbsp; Arrows / WASD • Space to pulse • Esc to pause</p>',
    [['Back', () => (g.docked ? dockScreen() : pause())]],
  )
}
function complete() {
  modal(
    'Sector ' + pad(g.sector) + ' / ' + g.name,
    'Rift escaped',
    '<p>Relic secured. Your cargo is worth <b>' +
      g.value +
      ' credits</b> with the sector bonus.</p><p>Dock for repairs and upgrades, or carry your cargo into the next sector to build a bigger bonus. A wreck costs your streak.</p>',
    [
      ['Dock & refine', () => g.dock()],
      [
        'Continue to sector ' + pad(g.sector + 1),
        () => {
          g.next()
          art.fx('phase')
          resize()
          resume()
          save()
        },
      ],
    ],
  )
}
function dockScreen(message) {
  playing = false
  keys.clear()
  $('flight').hidden = true
  $('station').hidden = false
  $('pause').ariaLabel = 'Flight guide'
  $('pause').innerHTML =
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" fill="none"><path d="M7 8a5 5 0 1 1 7 4q-2 1-2 4M12 19v3"/></svg>'
  set(
    'report',
    message ||
      (g.wrecked
        ? 'Ship recovered • ' + Math.round(100 * g.retention) + '% cargo salvage • Hull restored'
        : 'Hull restored • Sector ' + pad(g.sector) + ' position saved'),
  )
  set('credits', concise(g.credits))
  set('mult', '×' + g.mult.toFixed(2) + ' yield')
  $('ore').innerHTML = materials
    .map(
      ([name, v, col], i) =>
        '<div><b><svg viewBox="0 0 24 24" fill="' +
        col +
        '"><path d="M12 0 20 8 18 18 12 24 4 15 5 6Z"/><path d="M5 6 12 0 20 8 9 10Z" fill="#ffffff80"/><path d="M9 10 20 8 18 18 12 24Z" fill="#31055b55"/></svg>' +
        g.cargo[i] +
        '</b><small>' +
        name +
        '</small></div>',
    )
    .join('')
  $('refine').disabled = !g.count
  $('refine').innerHTML = g.count ? 'Refine cargo &nbsp; +' + credit + g.value : 'Cargo empty'
  set('systems', g.maxHull + ' hull • ' + (1 + g.levels.laser) + ' beam • ' + (1 + g.levels.gun) + ' shot')
  $('tabs').replaceChildren()
  categories.forEach((name, i) => {
    const btn = document.createElement('button')
    btn.setAttribute('aria-pressed', i === tab)
    btn.textContent = name
    btn.onclick = () => {
      tab = i
      dockScreen($('report').textContent)
    }
    $('tabs').append(btn)
  })
  $('tech').replaceChildren()
  for (const item of tech.slice(tab * 4, tab * 4 + 4)) {
    const [key, title, desc] = item,
      n = g.levels[key],
      price = cost(item, n)
    const btn = document.createElement('button')
    btn.disabled = price > g.credits
    btn.innerHTML =
      '<span>' +
      title +
      ' <em>LV ' +
      n +
      '</em><small>' +
      desc +
      '</small></span><b>' +
      (price === Infinity ? 'MAX' : credit + concise(price)) +
      '</b>'
    btn.onclick = () => {
      if (!g.buy(item)) return
      sound()
      tone(390, 1047, 0.24, 0.06, 'triangle')
      dockScreen(title + ' upgraded to level ' + (n + 1))
    }
    $('tech').append(btn)
  }
  set('launch', (g.count ? 'Refine & launch' : 'Launch') + '  /  ' + modes[g.mode] + '  →')
  save()
}
$('refine').onclick = () => {
  const value = g.refine()
  sound()
  chime()
  dockScreen('Cargo refined • +' + value + ' credits')
}
const pauseIcon = $('pause').innerHTML
$('launch').onclick = () => {
  g.launch()
  $('pause').ariaLabel = 'Pause'
  $('pause').innerHTML = pauseIcon
  $('flight').hidden = false
  $('station').hidden = true
  $('banner').hidden = true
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
$('pulse').onclick = pulse
// A second thumb can trigger Pulse while the first is still steering.
$('pulse').onpointerdown = (e) => {
  if (!e.isPrimary && playing) pulse()
}
dialog.oncancel = (e) => {
  e.preventDefault()
  if (g.cleared) return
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
    if (notice <= 0) $('banner').hidden = true
    if (now - lastSave > 2000) {
      save()
      lastSave = now
    }
    hud()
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
