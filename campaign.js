// A route is stored on the flight so a save keeps its branch across releases.
// The first field branches at a physical fork. Its choice adds one later encounter.
export const routes = [
  ['Copper Drift', 'Pit Viper', '#ff9951', 'harvest escort gallery swarm vault devourer'],
  ['Azure Veil', 'Thunderhead', '#5aeaff', 'storm convoy geode siege circuit gravity'],
  ['Furnace Belt', 'Crucible', '#ff7649', 'slag race magma rescue vault reactor'],
  ['Ghost Reach', 'The Wraith', '#9c90ff', 'rescue mist ambush ruins geode pursuit'],
  ['Saffron Rift', 'Solar Foundry', '#ffc16e', 'cable convoy vault siege quarry pursuit'],
  ['Icefall', 'Ice Leviathan', '#9adfff', 'glacier ambush frost escort ruins collapse'],
  ['Neon Abyss', 'Overdrive', '#ff69ce', 'race circuit gallery convoy vault reactor'],
  ['Tidal Vault', 'Maelstrom', '#4de6b7', 'escort tides collapse ruins storm gravity'],
  ['Shattered Sun', 'Helios', '#ff9e56', 'magma siege slag ambush vault solar'],
  ['Event Horizon', 'Singularity', '#b783ff', 'void siege mist swarm tides gravity'],
]
// The first choice always offers a dangerous job and a rich ore field.
export const contracts = [
  ['rescue', 'geode'],
  ['ambush', 'frost'],
  ['swarm', 'ruins'],
  ['escort', 'circuit'],
  null,
  ['siege', 'geode'],
  ['swarm', 'storm'],
  ['rescue', 'vault'],
  ['swarm', 'quarry'],
  ['ambush', 'geode'],
]
export const sectorName = (n) => routes[(n - 1) % routes.length][0]
export const modes = ['Mining', 'Combat', 'Escape', 'Boss']
// seconds, name, short flight instruction
export const fields = {
  harvest: [48, 'Copper vein', 'Cut striped supports to collapse a slab.'],
  gallery: [53, 'Fault lines', 'Follow linked ore. Striped supports collapse nearby rock.'],
  geode: [54, 'Crystal nests', 'Crack the thick shells for a shower of gems.'],
  vault: [55, 'Ancient vault', 'Mine three gold keys for a relic cache.'],
  storm: [56, 'Storm belt', 'Cobalt conducts your beam through entire veins.'],
  circuit: [51, 'Live wires', 'Short out connected cobalt. Avoid charged crystals.'],
  slag: [52, 'Hot seam', 'Let your beam cool between cuts. Red cores vent heat.'],
  magma: [54, 'Magma vents', 'Charged rocks burst at the warning line. Clear them first.'],
  mist: [56, 'Blind passage', 'Move your searchlight or pulse to reveal hidden ore.'],
  ruins: [55, 'Lost shaft', 'Extract fossils and buried machinery before blasting.'],
  cable: [48, 'Power grid', 'At the junction, cut power or follow the amethyst.'],
  quarry: [56, 'Inner quarry', 'Mine relics before the refinery seals the shaft.'],
  glacier: [53, 'Glacier', 'Cut blue ice to shatter adjoining blocks.'],
  frost: [55, 'Buried giant', 'Excavate fossils. Chain ice to expose buried relics.'],
  tides: [56, 'Rip current', 'Watch the tide pull the formations sideways.'],
  void: [58, 'Dark matter', 'Gravity pulls you inward. Geodes vent unstable matter.'],
}
export const battles = {
  escort: [40, 'Escort', 'Protect the hauler. Intercept red rounds in its lane.'],
  siege: [42, 'Hold the line', 'Defend the station. Shoot down bombs and mines.'],
  rescue: [38, 'Rescue', 'Fly through escape pods. Save three pilots for a bonus.'],
  swarm: [38, 'Onslaught', 'Survive the swarm. Cut off the diving wings.'],
  convoy: [42, 'Convoy raid', 'Break the escort, then target engines or freight.'],
  ambush: [39, 'Crossfire', 'Dodge sniper sights. Destroy the blue shield ships.'],
}
export const escapes = {
  devourer: [47, 'The Devourer', 'Drop charges into the jaws. Evade the marked lunges.'],
  gravity: [48, 'Gravity well', 'Chain rings to fight the pull. Avoid dark vortices.'],
  reactor: [48, 'Meltdown', 'Slip past spinning turbines and closing blast doors.'],
  pursuit: [45, 'Hot pursuit', 'Bait the red sight, then dodge. Skim debris for boost.'],
  collapse: [46, 'Cave-in', 'Drill the falling wall or take the narrow shaft.'],
  solar: [48, 'Supernova', 'Shelter behind blue rocks when the flare peaks.'],
  race: [25, 'Skyway race', 'Draft through neon rings and graze the pylons.'],
}
export function mission(key) {
  if (fields[key]) return [0, ...fields[key]]
  if (battles[key]) return [1, ...battles[key]]
  if (escapes[key]) return [2, ...escapes[key]]
  if (key === 'boss') return [3, 0, 'Flagship', 'Break both wings. Drill the core and take a machine.']
  throw new Error('Unknown encounter ' + key)
}
export function itinerary(sector) {
  const path = routes[(sector - 1) % 10][3].split(' ')
  path.splice(-1, 0, 'boss')
  return path
}
export function fork(g, kind) {
  if (kind === 'salvage')
    return [
      [
        'Foundry',
        !g.foundry
          ? 'Forge copper into armor.'
          : g.foundry < 5
            ? 'Cheaper armor • +2 plates'
            : '2 plates • 3 spare parts',
      ],
      [
        'Drone bay',
        !g.bay ? 'Build a mining wing.' : g.bay < 5 ? 'Faster drone fire' : 'Spare parts + supplies',
      ],
    ]
  if (kind === 'convoy')
    return [
      ['Engines', 'Disable pursuit.'],
      ['Freight', '+180 • Carrier in pursuit.'],
    ]
  if (g.zone === 4)
    return [
      ['Cut power', 'Drop shields. Seal the exit.'],
      ['Amethyst', 'Earn 120. Keep the exit open.'],
    ]
  return [
    [battles[g.detours[0]][1], 'Shield + combat job'],
    [fields[g.detours[1]][1], 'Extra mining job'],
  ]
}
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const pad = (n) => String(n).padStart(2, '0')
