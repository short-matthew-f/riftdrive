export const rigs = ['echo', 'lancer', 'bastion'];
export const pilots = [
    ['Echo', 'A mirrored ship mines, fights and gathers across the center. One less hull.'],
    ['Lancer', 'Slide three lanes and stop to fire through an entire column. Longer Pulse cooldown.'],
    ['Bastion', 'Hold a lane to plant a turret. Leave it covering you as you move. Slower steering.'],
];
export const routes = [
    ['Copper Drift', 'Pit Viper', 'devourer', 'Copper and cobalt', '59e0ff'],
    ['Azure Veil', 'Thunderhead', 'gravity', 'Conductive ore', '6d96ff'],
    ['Furnace Belt', 'Crucible', 'reactor', 'Volatile cores', 'ff8954'],
    ['Ghost Reach', 'The Wraith', 'pursuit', 'Dark matter', 'bc8bff'],
    ['Saffron Rift', 'Solar Foundry', 'race', 'Ancient machines', 'ffd25d'],
    ['Icefall', 'Ice Leviathan', 'collapse', 'Refracting quartz', '72fff9'],
    ['Neon Abyss', 'Overdrive', 'reactor', 'Living crystal', 'ff7dca'],
    ['Tidal Vault', 'Maelstrom', 'gravity', 'Gas pockets', '53f6ba'],
    ['Shattered Sun', 'Helios', 'solar', 'Volatile cores', 'ff6644'],
    ['Event Horizon', 'Singularity', 'pursuit', 'Dark matter', 'df89ff'],
];
export const rooms = {
    ark: ['The Ark', 'ore', 'The city is awake. Crack its dark wells and recover the lost cargo.'],
    harvest: ['Vein', 'ore', 'Steer under ore. Hold a gold lane for a survey bonus.'],
    storm: ['Conduit', 'ore', 'Break blue cobalt to arc through touching deposits.'],
    slag: ['Caldera', 'ore', 'Red cores explode. Keep fragile machines out of the blast.'],
    mist: ['Umbra', 'ore', 'Crack a black well to damage its neighbors. Pulse to illuminate the field.'],
    ruins: ['Foundry', 'ore', 'Drill gears with your beam. Explosions ruin their contents.'],
    frost: ['Prism', 'ore', 'Violet quartz splits your beam into nearby deposits.'],
    glacier: ['Garden', 'ore', 'Green roots regrow their crystal shells. Cut the roots first.'],
    tides: ['Vents', 'ore', 'Striped vents hit the next two spaces along the arrow.'],
    swarm: ['Swarm', 'fight', 'Cut through diving wings. Defeat 12 ships for a bonus.'],
    rescue: ['Mayday', 'fight', 'Catch three green escape pods to earn salvage.'],
    siege: ['Siege', 'fight', 'Intercept incoming bombs to protect the relay.'],
    escort: ['Escort', 'fight', 'Fly under the freighter and shoot down incoming fire.'],
    ambush: ['Snipers', 'fight', 'Move off the red sights. Knock out 12 ships.'],
    relay: [
        'Signal',
        'echo',
        'A broken transmission is repeating your launch code. Investigate to recover an artifact.',
    ],
    port: ['Depot', 'port', 'Trade with a drifting repair barge.'],
    boss: ['Gate', 'boss', 'Break both wings. Drill the exposed heart. A chase follows.'],
    devourer: ['Jaws', 'chase', 'Move when the red jaws lock. Pulse pushes them back.'],
    gravity: ['Gravity', 'chase', 'Catch the rings. Counter the pull toward the middle.'],
    reactor: ['Turbine', 'chase', 'Weave through rotating blades. Boost through danger.'],
    pursuit: ['Pursuit', 'chase', 'Dodge locked sights and skim debris.'],
    race: ['Skyway', 'chase', 'Chain rings and graze the traffic for Boost.'],
    collapse: ['Cave-in', 'chase', 'Aim early to drill a passage through the wall.'],
    solar: ['Flare', 'chase', 'Shelter in the blue shadow when the sun flashes.'],
};
export const mines = [
    'harvest',
    'storm',
    'slag',
    'mist',
    'ruins',
    'frost',
    'glacier',
    'tides',
    'slag',
    'mist',
];
export const jobs = ['swarm', 'rescue', 'ambush', 'siege', 'escort'];
export const story = [
    [
        'The lost tug',
        'A tug bearing your registry has been drifting for four hundred years. Its recorder contains a second set of coordinates.',
    ],
    [
        'Dead reckoning',
        'The coordinates describe an orbit around an empty patch of sky. Something the size of a city eclipses the stars.',
    ],
    [
        'The sleeper',
        'The hull is alive. It transmits the sound of your engines from the day you first left Helix. A hatch opens.',
    ],
    [
        'Homecoming',
        'Behind the hatch are blueprints signed by a future Helix crew. An observatory could reveal their hidden forge.',
    ],
];
export const notes = [
    ['Resonance', 'A line of blue sparks maps a vein beyond the survey grid.'],
    ['The orchard', 'Under a crystal canopy, tiny mining drones are tending gardens.'],
    ['Silent auction', 'A broker buys your radio static. Its last bid is an encrypted star chart.'],
    ['Cold storage', 'One pod is still warm. Behind the glass is a scale model of Helix.'],
];
export const facilities = [
    ['Refinery', 'Turn copper into credits. Each upgrade raises the price by 25%.'],
    ['Foundry', 'Forge permanent weapon cores. Each level adds 1 beam and cannon damage.'],
    ['Research', 'Decode artifacts for new gear, surprising field upgrades and lost signals.'],
    ['Shipyard', 'Build hulls and reinforce every ship. Each level adds one hull.'],
    ['Dispatch', 'Send mining tugs to gather ore, even offline. Collect up to eight hours.'],
    ['Observatory', 'Scan deeper routes. Reveal contacts, unlock hidden passages and launch with armor.'],
];
export const limits = [5, 15, 5, 6, 5, 4];
export const slots = ['Hull', 'Weapon', 'Reactor', 'Module A', 'Module B'];
export const gear = [
    [
        ['Prospector', 'Wide Pulse with a shorter cooldown.', 3, 0],
        ['Excavator', 'Drill through a second rock or wall.', 3, 1],
        ['Wasp', 'Fast thrusters and twin Pulse charges.', 3, 2],
        ['Atlas', 'Three extra hull points.', 3, 3],
        ['Hive', 'Two permanent escort drones.', 3, 4],
        ['Reaper', 'Sweeping side cannons.', 3, 5],
        ['Phantom', 'Phase through a hit every seven seconds.', 3, 6],
    ],
    [
        ['Line cutter', 'Stay on target to build precision. A full lock deals triple damage.', 1, 0],
        ['Blast drill', 'Every fourth direct cut or kill sets off a local blast.', 1, 0],
        ['Arc coil', 'Every third cut or hit jumps to a nearby target.', 1, 1],
        ['Lance array', 'Fork two mining beams. Rounds track targets.', 1, 3],
    ],
    [
        ['Dynamo', 'Explosions recharge Pulse. Six explosions trigger a seismic wave.', 1, 0],
        ['Brood', 'Salvaged machines and every six kills produce a drone.', 1, 0],
        ['Tow rig', 'Capture every third enemy as a combat drone. Recycle extras for cobalt.', 2, 1],
        ['Flywheel', 'Every 500 units of lateral travel power a burst of double damage.', 2, 2],
    ],
    [
        ['Vacuum', 'Draw pickups from farther away. Drones collect bonus copper.', 2, 0],
        ['Plating', 'Absorb one hit at the start of each room.', 2, 0],
        ['Afterburner', 'Boost lasts longer. Gain speed on clean passes.', 2, 1],
        ['Salvager', 'Machines yield extra artifacts. Recover half your ore on a wreck.', 2, 2],
        ['Capacitor', 'Pulse recharges two seconds faster.', 2, 3],
        ['Nanites', 'Repair a hull point every 50 ore.', 2, 4],
        ['Split lens', 'Pulse also fires both side lances.', 2, 5],
    ],
];
export const gifts = {
    charge: ['Seismic charge', 'Explosions trigger nearby red cores and reach farther.', 0],
    fire: ['Chain reaction', 'Every fourth destroyed enemy explodes.', 0],
    hive: ['Scrap nursery', 'Gears and every 25 ore build a drone.', 0],
    scout: ['Prospectors', 'Drone strikes pull in extra copper.', 0],
    focus: ['Dead center', 'Hold steady to pierce one more layer and deal triple damage.', 0],
    salvage: ['Boarding party', 'Capture every fourth destroyed enemy as a drone.', 0],
    armor: ['Spare plating', 'Repair two hull now. Gain one shield in each new room.', 0],
    boost: ['Cold start', 'Recharge Pulse faster and extend Boost.', 0],
    ricochet: ['Superconductor', 'Cobalt jumps farther. Every third shot chains to another ship.', 0],
    yield: ['Gold rush', 'Survey targets pay 12 extra copper. Escape rings pay cobalt.', 0],
    heat: ['Hot plasma', 'Blasts overcharge both weapons for two seconds.', 1],
    harvest: ['Scrap press', 'Every six kills produce an artifact.', 1],
    thorn: ['Hive mind', 'Each drone adds damage to your seismic waves. Extra drones become missiles.', 2],
    battery: ['Endless current', 'Every third Pulse is free.', 2],
    singular: ['Gravity lens', 'Bend rounds toward ships and draw in powerups.', 3],
    living: ['Living metal', 'Every 35 ore regrows one hull point.', 4],
    fracture: [
        'Mirror fracture',
        'Split wide to field two more armed reflections. All twins collect pickups.',
        99,
    ],
    railstorm: ['Railstorm', 'Each rail leaves a live column that hits twice more.', 99],
    fortress: ['Mobile fortress', 'Keep four turrets active. They deploy twice as fast.', 99],
    horizon: [
        'Event horizon',
        'Every eighth ore pickup unleashes an implosion for 4× damage to nearby ore.',
        99,
    ],
    unstable: [
        'Unstable reactor',
        'Explosions spread to every target they destroy. Direct cuts also detonate every fifth hit.',
        99,
    ],
    mutiny: ['Mutiny', 'Every third kill joins your wing. Drones fire a second cannon during combat.', 99],
    overclock: [
        'Overclock',
        'Double beam and cannon speed. Vent after four seconds of sustained fire by moving.',
        99,
    ],
    lens: ['Heavy lens', 'Add two damage to the cutter and cannons.', 99],
    reserve: ['Emergency cell', 'Pulse recharges two seconds faster.', 99],
    twinshot: ['Crossfire', 'Fire an extra pair of cannons in combat.', 99],
    decoy: ['Decoy flare', 'Cancel the first two chase collisions, including pressure.', 99],
    burn: ['Long burn', 'Each Boost lasts two seconds longer during the escape.', 99],
    wager: ['Photo finish', 'Every five clean passes earn 60 extra copper and 3 artifacts.', 99],
    overload: ['Meltdown', 'Every second Pulse triggers a seismic wave.', 5],
};
export const powerNames = ['Precision', 'Demolition', 'Swarm', 'Salvage'];
export const presets = [
    [0, 0, 0, 0, 1],
    [0, 1, 0, 0, 1],
    [0, 0, 1, 0, 1],
    [0, 1, 2, 0, 1],
];
export const presetHelp = [
    'Hold steady to triple damage. Look for Dead center to drill two layers.',
    'Every fourth cut explodes. Six blasts send a seismic wave through the field.',
    'Extract gears and shoot down enemies to grow a wing of drones.',
    'Capture every third enemy. A full wing recycles ships into cobalt.',
];
