import { rooms, gifts } from './content.js';
export const crew = [
    [
        'Mara',
        'Engineer',
        'Pulse recharges one second faster.',
        'I kept the freighter running with two wires and a fork.',
    ],
    ['Sol', 'Gunner', 'Cannons fire 25% faster.', 'Pick a wing. I’ll take the other one.'],
    [
        'Ivo',
        'Navigator',
        'Reveal two more legs. Boost lasts one second longer.',
        'That gap is wider than it looks. Trust me.',
    ],
    [
        'Juno',
        'Researcher',
        'Earn three artifacts on every completed combat contract.',
        'I know that ship. We buried it years ago.',
    ],
    [
        'Pax',
        'Salvager',
        'Recover 60% of ore and half your artifacts on a wreck.',
        'Whatever happens, I’ll find your transponder.',
    ],
];
export const salvageRate = (s) => (s.officer === 4 ? 60 : s.fit.slice(3).includes(3) ? 50 : 25);
export const leads = [
    [
        'rescue',
        'Last lifeboat',
        'A rescued pilot marks a freighter breaking apart. Mara is still aboard with the prototype.',
        'ruins',
        0,
        'rig',
    ],
    [
        'rescue',
        'Three empty suits',
        'The pods broadcast a fourth heartbeat. Sol is racing the shockwave home.',
        'gravity',
        1,
        'mutiny',
    ],
    [
        'ambush',
        'Dead reckoning',
        'The last scope holds a firing solution on Ivo’s convoy. Get there first.',
        'escort',
        2,
        'rig',
    ],
    [
        'ambush',
        'Counterfire',
        'Sol traced the red sights to a hidden battery. Break its escorts and steal the guns.',
        'swarm',
        1,
        'unstable',
    ],
    [
        'siege',
        'The black box',
        'A relay message puts Juno inside a collapsing archive. Drill a way out.',
        'collapse',
        3,
        'rig',
    ],
    [
        'siege',
        'Scrap kings',
        'Pax spotted the raiders dumping stolen drive cores. Recover the shipment.',
        'tides',
        4,
        'horizon',
    ],
    [
        'escort',
        'Stowaway',
        'A voice in the cargo bay knows a shortcut through the traffic. Follow Ivo’s tug.',
        'race',
        2,
        'overclock',
    ],
    [
        'escort',
        'Convoy debt',
        'The captain turns back for stranded miners. Help Mara get them aboard.',
        'rescue',
        0,
        'rig',
    ],
    [
        'swarm',
        'Stolen colors',
        'A captured fighter carries a Helix badge. Help Sol take the hangar back.',
        'siege',
        1,
        'mutiny',
    ],
    [
        'swarm',
        'Ghost fleet',
        'Juno found a second fleet frozen inside the ice. Salvage their flight computers.',
        'frost',
        3,
        'rig',
    ],
    [
        'relay',
        'Return address',
        'The transmission has a return address. Ivo is waiting beyond the turbines.',
        'reactor',
        2,
        'rig',
    ],
    [
        'relay',
        'The reply',
        'Someone heard your launch code. Break the blockade around Juno’s lab.',
        'ambush',
        3,
        'horizon',
    ],
    [
        'ore',
        'Buried alive',
        'Knocking from inside a broken crystal. Pax has seconds to eject.',
        'rescue',
        4,
        'rig',
    ],
    [
        'ore',
        'Sleeping guns',
        'Your beam woke a gun battery. Mara can reverse its targeting if you hold the relay.',
        'siege',
        0,
        'unstable',
    ],
    [
        'ore',
        'Blue shift',
        'A seam of cobalt maps a smuggling lane. Follow Ivo through the traffic.',
        'race',
        2,
        'overclock',
    ],
    [
        'ore',
        'The collector',
        'Juno found a machine feeding on broken ore. Catch its escort before it moves on.',
        'escort',
        3,
        'horizon',
    ],
    [
        'chase',
        'Slipstream',
        'A second set of engines kept pace with you. Sol needs cover against hunters.',
        'ambush',
        1,
        'rig',
    ],
    [
        'chase',
        'Thrown clear',
        'The shockwave stripped a wreck down to its vault. Recover the locks for Pax.',
        'ruins',
        4,
        'unstable',
    ],
    [
        'miss',
        'Loose end',
        'The attackers have your trail. Draw them off before they catch Pax’s tug.',
        'pursuit',
        4,
        'rig',
    ],
    [
        'miss',
        'Second chance',
        'Sol stayed behind to cover the retreat. Pick up the survivors.',
        'rescue',
        1,
        'mutiny',
    ],
    [
        'ore',
        'Red ledger',
        'A claim beacon lists the same lode twice. Pax wants the missing shipment back.',
        'swarm',
        4,
        'mutiny',
    ],
    [
        'ore',
        'Distress flare',
        'You cut a cable buried in the rock. Get Mara clear of the solar front.',
        'solar',
        0,
        'overclock',
    ],
    [
        'relay',
        'Quiet channel',
        'The static is a docking signal. Pax left a trail of caches in the dark.',
        'mist',
        4,
        'unstable',
    ],
    [
        'chase',
        'Hot pursuit',
        'Mara has a stolen cooling system. Help her outrun its owners.',
        'pursuit',
        0,
        'overclock',
    ],
];
export const evolution = { echo: 'fracture', lancer: 'railstorm', bastion: 'fortress' };
export const pairs = {
    echo: ['focus', 'ricochet'],
    lancer: ['charge', 'boost'],
    bastion: ['hive', 'scout'],
};
export const evolves = (s, r, k) => !r.mods.includes(evolution[s.rig]) &&
    pairs[s.rig].includes(k) &&
    pairs[s.rig].every((id) => k === id || r.mods.includes(id));
export const prototype = (s, r, id) => {
    const mod = leads[id][5];
    return [
        mod === 'rig' ? evolution[s.rig] : mod,
        evolution[s.rig],
        'horizon',
        'unstable',
        'overclock',
        'mutiny',
    ].find((k) => !r.mods.includes(k));
};
export function discover(s, r, key, met) {
    if (r.history.length >= 2 || r.path.length > 5 || (!s.runs && r.path.length === 1))
        return;
    const kind = rooms[key][1];
    const source = kind === 'fight' ? (met ? key : 'miss') : key === 'relay' ? key : kind;
    const roll = Math.imul(r.seed ^ (r.path.length * 191), 2654435761) >>> 0;
    if (kind === 'ore' && (!met || roll % 4 !== 0))
        return;
    if (kind === 'chase' && !met)
        return;
    const ids = leads.flatMap(([k, , , target], i) => k === source && target !== key && !r.history.includes(i) ? [i] : []);
    if (!ids.length)
        return;
    // Favor new faces until the station is staffed.
    const fresh = ids.filter((i) => !s.crew.includes(leads[i][4]) && !r.passengers.includes(leads[i][4]));
    const choices = fresh.length ? fresh : ids;
    r.lead = choices[(kind === 'ore' ? roll >>> 8 : roll) % choices.length];
}
export const multipliers = [150, 250, 325, 400];
export const riftLimit = (r) => (r.region >= 5 ? 3 : r.region >= 2 ? 2 : 1);
export function rift(r) {
    if (r.sealed ||
        r.path.length !== 6 ||
        r.rifts >= riftLimit(r) ||
        !(r.deep || r.history.length || r.seed % 3 === 0))
        return;
    return [
        ['swarm', 'ambush'],
        ['mist', 'slag'],
        ['siege', 'escort'],
    ][r.rifts][(r.seed >>> (r.rifts + 5)) % 2];
}
export function goal(key, rift = false) {
    const kind = rooms[key][1];
    return kind === 'ore'
        ? 'Recover ' + (rift ? 8 : 3) + ' gears with direct cuts. Blasts destroy them.'
        : kind === 'chase'
            ? 'Chain 5 clean passes and survive.'
            : rooms[key][2];
}
// Separate the reward profiles so ore favors cobalt and contracts favor artifacts.
export const bounty = (z, key, officer = -1) => [
    190 + 30 * z + (key === 'ambush' ? 65 : key === 'swarm' ? 30 : 0),
    42 + 6 * z + (key === 'escort' ? 44 : 0),
    7 + z + (officer === 3 ? 3 : 0) + (key === 'siege' ? 5 : key === 'rescue' ? 3 : 0),
];
export function prize(key, z, short = false, officer = -1) {
    const kind = rooms[key][1];
    if (kind === 'fight') {
        const [cu, co, art] = bounty(z, key, officer);
        return short
            ? key === 'escort'
                ? co + ' Co'
                : key === 'siege' || key === 'rescue'
                    ? art + ' art.'
                    : cu + ' Cu'
            : 'Complete the objective for ' + cu + ' copper, ' + co + ' cobalt and ' + art + ' artifacts.';
    }
    if (kind === 'ore') {
        if (key === 'ark')
            return short ? '+8 art.' : 'Hidden forge • Eight bonus artifacts.';
        if (key === 'ruins' || key === 'mist')
            return short
                ? 'Gear hunt'
                : 'Cut three gears to recover a cache of six artifacts. Blasts destroy gears.';
        if (key === 'frost' || key === 'storm')
            return short ? 'Cobalt rush' : 'Collect 65 cobalt to earn a bonus of 40 cobalt.';
        return short ? 'Gold lanes' : 'Lock six gold lanes to earn a bonus of 40 copper.';
    }
    if (kind === 'echo')
        return short ? '+3 art.' : 'Three artifacts and a recording to bring home.';
    if (kind === 'port')
        return short ? '+3 hull' : 'Repair up to three hull and choose a field upgrade.';
    if (kind === 'boss')
        return short ? 'Gate' : 'Defeat both wings and cut the heart.';
    return short ? '+5 art.' : 'Chain five clean passes for five bonus artifacts.';
}
export function oreGoal(key) {
    if (key === 'ark')
        return;
    if (['ruins', 'mist'].includes(key))
        return { stat: 'machine', name: 'Gears', need: 3, amount: 6, index: 2 };
    if (['frost', 'storm'].includes(key))
        return { stat: 'cobalt', name: 'Cobalt', need: 65, amount: 40, index: 1 };
    return { stat: 'survey', name: 'Locks', need: 6, amount: 40, index: 0 };
}
export function perkText(s, r, k) {
    if (evolves(s, r, k))
        return gifts[k][1] + ' + ' + gifts[evolution[s.rig]][0];
    if (!r.mods.includes(evolution[s.rig]) && pairs[s.rig].includes(k))
        return gifts[k][1] + ' Pair with ' + gifts[pairs[s.rig].find((id) => id !== k)][0] + '.';
    return gifts[k][1];
}
