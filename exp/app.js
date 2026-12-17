import { crew, leads, rift, riftLimit, evolution, evolves, goal, multipliers, perkText, prize, prototype, salvageRate, } from './expedition.js';
import { builds, tiers } from '../builds.js';
import { scene, backdrop } from './art.js';
import { cue, note, sound } from './audio.js';
import { load, decode, key } from './storage.js';
import { Pilot } from './pilot.js';
import { facilities, gear, slots, pilots, rigs, routes, rooms, gifts, limits, story, notes, powerNames, presets, presetHelp, } from './content.js';
import { fresh, build, collect, canBuild, value, refine, passive, chart, title, options, embark, detour, visit, land, extract, trade, maxHull, take, equip, unlocked, perks, } from './world.js';
import { header, icon, nav, station, drydock, galaxy, stock, manifest, btn, row, rows, fitting, cost, pad, esc, } from './ui.js';
const $ = (id) => document.getElementById(id);
const deck = $('deck'), dialog = document.querySelector('dialog'), stars = $('stars');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
let s, raw = null, blocked = false, stored = true;
try {
    raw = localStorage.getItem(key);
    s = load(raw);
}
catch {
    s = fresh();
    blocked = true;
}
let page = 'station', region = unlocked(s), planSeed = seed(), pilot = null, notice = 0, prev = 0, lastSave = 0, lastArt = 0;
let deep = false;
let back = 'close', imported = null, preview;
function flash(message) {
    $('notice').textContent = message;
    $('notice').hidden = false;
    notice = 2;
}
function save() {
    if (blocked)
        return;
    try {
        if (localStorage.getItem(key) !== raw) {
            blocked = true;
            location.reload();
            return;
        }
        const data = JSON.stringify({ ...s, epoch: 6000000 });
        localStorage.setItem(key, data);
        raw = data;
        stored = true;
    }
    catch {
        stored = false;
        flash('Storage full • Export from Menu');
    }
}
function modal(top, name, body, actions, cancel = 'close') {
    back = cancel;
    dialog.innerHTML =
        '<small>' +
            top +
            '</small><h2 id="heading">' +
            name +
            '</h2>' +
            body +
            '<div class="buttons">' +
            actions.join('') +
            '</div>';
    if (!dialog.open)
        dialog.showModal();
}
function paint() {
    const cv = $('scene');
    if (cv)
        scene(cv, s, reduced.matches ? 0 : performance.now() / 1000, page);
}
function show(view = page) {
    $('notice').hidden = true;
    page = s.run ? 'galaxy' : view;
    deck.hidden = false;
    $('flight').hidden = true;
    if (page === 'galaxy' && !s.run) {
        const dummy = fresh();
        dummy.wins = Array.from({ length: region }, (_, i) => i);
        embark(dummy, region, planSeed);
        preview = dummy.run;
        preview.deep = deep;
    }
    const body = page === 'station' ? station(s) : page === 'ship' ? drydock(s) : galaxy(s, s.run || preview);
    deck.innerHTML = header(s, page) + body + (s.run ? '' : nav(page));
    backdrop(stars, page === 'galaxy' ? region : 0);
    paint();
}
function panel(i) {
    const lv = s.levels[i], ready = passive(s, Date.now());
    const detail = [
        'Current rate • ' + (100 + lv * 25) + ' credits per 100 copper',
        'Beam and cannons • ' + (1 + lv) + ' damage',
        lv
            ? 'Research tier ' +
                lv +
                ' • ' +
                Object.values(gifts).filter((x) => x[2] <= lv).length +
                ' field upgrades'
            : 'First unlock • Tow rig and Afterburner',
        lv < 6 ? 'Next hull • ' + gear[0][lv + 1][0] : 'All hulls operational',
        lv
            ? 'Tugs ready • ' + ready[0] + ' copper + ' + ready[1] + ' cobalt'
            : 'Earn 1 copper per minute and 1 cobalt per 12 minutes.',
        'Scan range • ' + (lv + 1) + ' legs ahead' + (lv >= 3 ? ' · Armor online' : ''),
    ][i];
    const actions = [];
    if (i === 0)
        actions.push(btn('refine:0', 'Refine all • ' + value(s) + ' cr', 'primary', !value(s)));
    if (i === 4 && lv)
        actions.push(btn('collect', 'Collect ore', 'primary', !ready[0]));
    if (!canBuild(s, i) && i !== 0 && value(s))
        actions.push(btn('refine:' + i, 'Refine copper • ' + value(s) + ' cr'));
    if (lv < limits[i])
        actions.push(btn('build:' + i, lv
            ? 'Upgrade to level ' + (lv + 1)
            : i === 1
                ? 'Forge core • +1 damage'
                : 'Build ' + facilities[i][0], actions.length ? '' : 'primary', !canBuild(s, i)));
    if (i === 2)
        actions.push(btn('archive:0', 'Signal archive • ' + s.record.length));
    actions.push(btn('station', 'Back to Helix'));
    modal('Helix · ' + (lv ? 'Level ' + pad(lv) : 'Construction'), facilities[i][0], stock(s.stock) +
        '<p>' +
        facilities[i][1] +
        '</p><p class="pill">' +
        detail +
        '</p><p>' +
        s.credits +
        ' cr available</p>' +
        (lv < limits[i] ? '<p class="gold">Cost · ' + cost(s, i) + '</p>' : '<b>Fully upgraded</b>'), actions);
}
function archive(n) {
    const id = s.record[n], entry = [...story, ...notes][id];
    modal('Research · ' + s.record.length + ' recovered', entry?.[0] || 'Signal archive', '<p>' +
        (entry?.[1] ||
            'Investigate a signal on the chart and extract safely. Each flight carries one part of the transmission.') +
        '</p><p class="gold">' +
        (s.signal === 4
            ? s.levels[5]
                ? 'Hidden forge • The Ark at leg 3 yield eight artifacts.'
                : 'Build an observatory to locate the hidden forge.'
            : 'Deep signal • ' + s.signal + ' / 4') +
        '</p>', [
        ...(s.record.length > 1 ? [btn('archive:' + ((n + 1) % s.record.length), 'Next recording')] : []),
        btn('bay:2', 'Back to lab'),
    ], 'bay:2');
}
function kits() {
    modal('Quick fit / Keep current hull', 'Loadouts', rows(presets.map((kit, i) => {
        const open = i !== 3 || s.levels[2] >= 1;
        return row('kit:' + i, powerNames[i], open ? presetHelp[i] : 'Unlock Tow rig at Research level 1.', open ? 'Fit' : 'Locked', '', !open);
    })) + '<p>Fits the weapons, reactor and two starter modules. Mix and match freely afterward.</p>', [btn('ship', 'Back')]);
}
function rigMenu() {
    modal('Dry dock', 'Flight rig', rows(pilots.map(([n, d], i) => row('pilot:' + i, n, d, s.rig === rigs[i] ? 'Active' : 'Fit', s.rig === rigs[i] ? 'chosen' : ''))) + '<p>Swap freely at Helix. Your station, hulls and research stay with you.</p>', [btn('ship', 'Back')]);
}
function tune(i) {
    const b = builds[s.rig], active = i < perks(s).length;
    modal(b.name + ' / Rig upgrades', 'Tier ' + (i + 1), '<div class="split">' +
        tiers
            .map((n, k) => btn('tune:' + k, 'Tier ' + (k + 1), k === i ? 'primary' : ''))
            .join('') +
        '</div><p>' +
        (active
            ? 'Choose either upgrade between expeditions.'
            : 'Clear ' + routes[tiers[i] - 1][0] + ' to unlock both options.') +
        '</p>' +
        rows(b.upgrades[i].map(([n, d], j) => row('perk:' + i + ':' + j, n, d, active ? (s.perks[i] === j ? 'Fitted' : 'Fit') : 'Locked', active && s.perks[i] === j ? 'chosen' : '', !active))), [btn('ship', 'Back')]);
}
function menu() {
    modal('Riftdrive / Expeditions', 'Flight computer', '<p>' +
        s.runs +
        ' return' +
        (s.runs === 1 ? '' : 's') +
        ' · ' +
        s.wins.length +
        ' regions cleared<br>' +
        (stored
            ? 'One campaign saved on this device.'
            : 'Storage unavailable • Export to keep your progress.') +
        '</p>', [
        btn('close', 'Back', 'primary'),
        btn('guide:0', 'Pilot handbook'),
        btn('audio', s.muted ? 'Enable sound' : 'Mute audio'),
        btn('replay', 'Replay last leg', '', !s.last || !!s.run?.tape),
        btn('files', 'Manage save'),
    ]);
}
const manual = [
    [
        'Flight',
        'Tap a lane or drag anywhere to steer. Use a second thumb for Pulse. On keyboards use WASD or arrows, Space for Pulse, Shift for Boost and Esc to pause.',
        'Mine and fire automatically. Pulse blasts ore, clears fire in combat and shields during escape. Boost surges through obstacles.',
    ],
    [
        'Materials',
        'Copper refines into credits. Blue cobalt chains between neighbors. Violet quartz splits into two rays and yields cobalt. Cut gears and gold artifacts directly. Explosions destroy them.',
        'Red cores explode. Green roots repair you and grow crystal shells. Vents hit two spaces along the arrow. Breaking a dark well damages nearby ore.',
    ],
    [
        'Expeditions',
        'Gold lanes pay extra when held. Pick a field upgrade after each stop. Extract from the chart to keep your cargo. Field upgrades and drones expire at Helix.',
        'Enter the gate to face a flagship and escape. Success pays 150% and opens the next region. A wreck usually saves 25% of ore. Pax or a Salvager can protect more.',
    ],
    [
        'Detours',
        'Follow gold transmissions before taking the next route. Finish the objective to fit a prototype and bring its specialist home. Assign your crew at Helix.',
        'Tap your hull on the chart for evolution recipes. Detours open rifts beyond the gate. Regions 1, 3 and 6 allow one, two and three extra encounters for 250%, 325% and 400% cargo.',
    ],
    [
        'Helix',
        'Refine copper, then forge a core to double both weapons. Build facilities to unlock ship equipment. Choose a flight rig and fit two different modules at the dry dock.',
        'Dispatch collects ore while away. Bring signals to Research to decode the lost transmission. The observatory reveals more of your route.',
    ],
];
function guide(n) {
    const [name, a, b] = manual[n];
    modal('Handbook · ' + (n + 1) + ' / ' + manual.length, name, '<p>' + a + '</p><p>' + b + '</p>', [
        btn('guide:' + ((n + 1) % manual.length), 'Next · ' + manual[(n + 1) % manual.length][0], 'primary'),
        btn('menu', 'Back'),
    ], 'menu');
}
function files() {
    modal('Local storage', 'Manage save', '<p>Export a copy to move your station and current expedition to another device. Import replaces this campaign.</p>', [
        btn('export', 'Export save', 'primary'),
        btn('import', 'Import save'),
        btn('reset', 'Reset game', 'danger'),
        btn('menu', 'Back'),
    ], 'menu');
}
function replace(next) {
    s = next;
    deep = false;
    region = unlocked(s);
    blocked = false;
    imported = null;
    planSeed = seed();
    save();
    restore();
}
function restore() {
    region = s.run?.region ?? unlocked(s);
    show('station');
    if (s.result)
        results();
    else if (s.run?.tape)
        fly(false, true);
    else if (s.run?.offer.length)
        choices();
    else if (s.run?.debrief)
        debrief();
}
function staff() {
    const aboard = s.officer >= 0 ? crew[s.officer] : null;
    modal('Helix  /  ' + s.crew.length + ' of 5 recruited', 'Flight crew', '<p>' +
        (aboard
            ? '“' + aboard[3] + '”  — ' + aboard[0]
            : 'Answer a gold detour, meet its objective and extract safely to recruit a specialist.') +
        '</p>' +
        rows(crew.map(([name, role, effect], i) => {
            const open = s.crew.includes(i);
            return row('assign:' + i, icon(['tools', 'fight', 'galaxy', 'lab', 'ore'][i]) + name + ' · ' + role, effect, open ? (s.officer === i ? 'On duty' : 'Assign') : 'Missing', 'specialist ' + (s.officer === i ? 'chosen' : ''), !open);
        })) +
        '<p>One specialist flies with you. Switch freely at Helix.</p>', [btn('station', 'Back to Helix')]);
}
function side() {
    const r = s.run;
    const key = rift(r);
    if (r.lead != null) {
        const [, name, story, target, who] = leads[r.lead];
        const mod = gifts[prototype(s, r, r.lead)];
        modal('Open channel  /  ' + rooms[target][0], name, '<div class="transmission"><small>' +
            crew[who][0] +
            '  /  ' +
            crew[who][1] +
            '</small><p>' +
            story +
            '</p></div><p>' +
            goal(target) +
            '</p><p class="gold">' +
            mod[0] +
            ' • ' +
            mod[1] +
            '</p><p>' +
            (s.crew.includes(who) || r.passengers.includes(who)
                ? crew[who][0] + ' offers eight extra artifacts.'
                : 'Bring ' + crew[who][0] + ' home to recruit a ' + crew[who][1].toLowerCase() + '.') +
            '</p><p>Hull carries over. Return to this fork afterward.</p>', [btn('detour', 'Take the detour', 'primary'), btn('close', 'Back to chart')]);
    }
    else if (key) {
        const rate = multipliers[r.rifts + 1];
        modal('Unstable rift  /  ' + (r.rifts + 1) + ' of ' + riftLimit(r), rooms[key][0], '<p>' +
            goal(key, true) +
            '</p><div class="transmission"><small>Escape payout</small><h2>' +
            multipliers[r.rifts] +
            '% → ' +
            rate +
            '%</h2>' +
            'Complete the objective to raise your multiplier. A miss seals the rift at your current rate.</div>' +
            '<p class="gold">' +
            r.hull +
            ' hull • Dodge violet strikes. Crosswinds, no armor or repairs inside.</p><p>You still have to escape. A wreck forfeits the entire multiplier.</p>', [btn('detour', 'Risk it for ' + rate + '%', 'primary'), btn('close', 'Back to chart')]);
    }
}
function debrief() {
    const r = s.run;
    modal('Expedition report  /  ' + r.hull + ' hull', esc(r.debrief), stock(r.cargo) + '<div class="transmission">' + esc(r.report) + '</div>', [btn('ack', 'Return to chart', 'primary')], 'ack');
}
function briefing(n, j) {
    const r = s.run || preview;
    if (n !== r.path.length || !options(s, r).includes(j))
        return;
    const key = chart(s, r)[n][j].key;
    const d = rooms[key][2];
    const rig = builds[s.rig];
    const line = !n && r.deep
        ? 'Deep orbit • Constant crosswinds, faster ore and no armor. Clear the gate to earn a medal.'
        : !n
            ? rig.name +
                ' · ' +
                (s.rig === 'lancer' && perks(s)[0] === 0
                    ? 'Move two lanes and stop to pierce the column.'
                    : rig.lesson)
            : key === 'boss'
                ? 'No extraction until you survive the chase. Escape to bank at least 150%.'
                : n === 6
                    ? 'Boost through obstacles and stay ahead of the wave.'
                    : prize(key, region, false, s.officer) +
                        (rooms[key][1] === 'fight' && r.history.length < 2 ? ' Expect a follow-up transmission.' : '');
    modal('Leg ' + (n + 1) + ' / 7 · ' + routes[region][0], title(key, region), '<p>' +
        d +
        '</p><p class="gold">' +
        line +
        '</p>' +
        (r.lead != null ? '<p>Continuing closes the ' + leads[r.lead][1] + ' detour.</p>' : '') +
        (!n && !s.runs
            ? '<p>Tap a lane or drag to steer. Weapons fire automatically. Extract after one leg to fund your first upgrade.</p>'
            : ''), [
        btn('enter:' + n + ':' + j, !n
            ? 'Launch'
            : key === 'boss'
                ? 'Cross the gate'
                : key === 'port'
                    ? 'Dock'
                    : key === 'relay'
                        ? 'Investigate'
                        : 'Engage', 'primary'),
        ...(!n ? [btn('ship', 'Change equipment')] : []),
        btn('close', 'Back to chart'),
    ]);
}
function choices() {
    const r = s.run;
    const signal = r.find !== -1 && r.path.length === 3 ? [...story, ...notes][r.find] : null;
    modal('Leg ' + r.path.length + ' complete · ' + r.hull + ' hull', signal ? signal[0] : r.path.length === 6 ? 'Escape systems' : 'Field upgrade', stock(r.cargo) +
        '<p>' +
        (signal ? signal[1] : esc(r.report)) +
        '</p><p class="pill">' +
        (r.lead != null
            ? 'Detour found · ' + leads[r.lead][1]
            : r.path.length === 6
                ? 'Choose a chase upgrade'
                : 'Choose a field upgrade') +
        '</p>' +
        rows(r.offer.map((k) => row('take:' + k, gifts[k][0], perkText(s, r, k), evolves(s, r, k) ? 'Evolve' : '+', evolves(s, r, k) ? 'side' : ''))), [
        ...(!r.trade && ((r.path.length !== 6 && r.cargo[2] >= 6) || (r.cargo[1] >= 40 && r.hull < maxHull(s)))
            ? [
                '<div class="split">' +
                    btn('patch', '+1 hull · 40 Co', '', r.cargo[1] < 40 || r.hull >= maxHull(s)) +
                    (r.path.length === 6 ? '' : btn('reroll', 'Reroll · 6 artifacts', '', r.cargo[2] < 6)) +
                    '</div>',
            ]
            : []),
        ...(r.path.length < 6 ? [btn('extract', 'Extract now')] : []),
    ], 'stay');
}
function results() {
    const f = s.result;
    const tier = tiers.indexOf(s.wins.length);
    modal(routes[f.region][0] + ' · ' + f.count + (f.count === 1 ? ' encounter' : ' encounters'), f.wreck ? 'Tug rescue' : f.cleared ? 'Gate cleared' : 'Cargo secured', stock(f.cargo) +
        '<p>' +
        (f.wreck
            ? 'Recovered ' +
                salvageRate(s) +
                '% of ore. ' +
                (s.officer === 4 ? 'Pax saved half the artifacts.' : 'Artifacts were lost.')
            : 'Cargo unloaded' + (f.cleared ? ' at ' + (f.bonus ?? 150) + '%.' : '.') + ' Hull restored.') +
        '</p>' +
        (f.recruits?.length
            ? '<p class="pill">Crew joined • ' + f.recruits.map((i) => crew[i][0]).join(' & ') + '</p>'
            : '') +
        (f.first
            ? '<p class="gold">' +
                (s.wins.length === 10
                    ? 'All ten regions mapped.'
                    : routes[s.wins.length][0] + ' discovered. Deep orbit unlocked here.') +
                (tier >= 0 ? ' Rig upgrade ' + (tier + 1) + ' active. Tune it in Ship.' : '') +
                '</p>'
            : '') +
        (f.cleared && f.deep
            ? '<p class="gold">Deep orbit • ' + s.medals.length + ' / 10 medals. Change paint in Ship.</p>'
            : '') +
        (f.find >= 0 ? '<p>Archived · ' + [...story, ...notes][f.find][0] + '</p>' : '') +
        (!s.levels[1] ? '<p>Refine copper and spend 20 credits at the foundry for +1 damage.</p>' : ''), [
        btn('home', 'Return to Helix', 'primary'),
        btn('cash', 'Refine all • ' + value(s) + ' cr', '', !value(s)),
    ], 'stay');
}
function pause() {
    if (!pilot)
        return;
    pilot.stop();
    save();
    const g = pilot.g;
    modal(pilot.ghost ? 'Flight recorder' : 'Flight paused', title(g.key, g.zone), '<p>' +
        (g.spec.mission ? goal(g.key, g.spec.mission === 'rift') : rooms[g.key][2]) +
        '</p><p>' +
        g.hull +
        ' hull · ' +
        g.armor +
        ' armor · ' +
        g.drones +
        ' drones</p><p>' +
        builds[g.build].name +
        ' · ' +
        builds[g.build].tip +
        '</p>', [
        btn('resume', 'Resume', 'primary'),
        btn('mute', s.muted ? 'Enable sound' : 'Mute audio'),
        pilot.ghost ? btn('stop', 'End replay') : btn('abandon', 'Call rescue tug'),
    ], 'resume');
}
function fly(ghost = false, paused = false) {
    const t = ghost ? s.last : s.run.tape;
    pilot = new Pilot(t, ghost, ghost ? 0 : s.run.cargo.reduce((a, b) => a + b, 0), (out) => {
        pilot.dispose();
        pilot = null;
        if (ghost) {
            show();
            menu();
            return;
        }
        land(s, out);
        save();
        show(s.run ? 'galaxy' : 'station');
        if (s.result) {
            cue(s.result.wreck ? 'hurt' : 'win');
            results();
        }
        else if (s.run?.debrief) {
            cue('buy');
            debrief();
        }
        else {
            cue('buy');
            choices();
        }
    }, pause);
    if (paused)
        pause();
    else {
        pilot.active = true;
        cue('jump');
    }
}
function action(id) {
    const [a, v, w] = id.split(':'), i = Number(v) || 0, j = Number(w) || 0;
    if (a === 'stay')
        return;
    dialog.close();
    if (a === 'close')
        return;
    if (['station', 'ship', 'galaxy'].includes(a))
        show(a);
    if (a === 'bay')
        panel(i);
    if (a === 'archive')
        archive(i);
    if (a === 'refine' || a === 'collect' || a === 'build') {
        if (a === 'build' && build(s, i, Date.now())) {
            cue('buy');
            show();
            flash(facilities[i][0] + ' · Level ' + s.levels[i] + ' online');
            save();
            return;
        }
        if (a === 'refine') {
            refine(s);
            cue('buy');
        }
        if (a === 'collect') {
            collect(s, Date.now());
            cue('buy');
        }
        show();
        panel(i);
    }
    if (a === 'crew')
        staff();
    if (a === 'assign' && !s.run && s.crew.includes(i)) {
        s.officer = i;
        show();
        cue('buy');
        staff();
    }
    if (a === 'side')
        side();
    if (a === 'detour' && detour(s))
        fly();
    if (a === 'ack' && s.run) {
        delete s.run.debrief;
        show();
    }
    if (a === 'rig')
        rigMenu();
    if (a === 'kits')
        kits();
    if (a === 'kit') {
        for (let k = 1; k < 5; k++)
            equip(s, k, presets[i][k]);
        show();
        flash(powerNames[i] + ' loadout fitted');
        cue('buy');
    }
    if (a === 'pilot') {
        s.rig = rigs[i];
        show();
        cue('buy');
    }
    if (a === 'fit')
        modal('Dry dock', slots[i], fitting(s, i), [btn('ship', 'Back')]);
    if (a === 'equip') {
        equip(s, i, j);
        show();
        cue('buy');
    }
    if (a === 'tune')
        tune(i);
    if (a === 'perk') {
        s.perks[i] = j;
        cue('buy');
        show();
        tune(i);
    }
    if (a === 'deep') {
        deep = !deep;
        show();
    }
    if (a === 'paint') {
        s.paint = (s.paint + 1) % (Math.min(9, s.medals.length) + 1);
        show();
    }
    if (a === 'prev' || a === 'next') {
        deep = false;
        region += a === 'prev' ? -1 : 1;
        show();
    }
    if (a === 'node')
        briefing(i, j);
    if (a === 'enter') {
        if (!s.run)
            embark(s, region, planSeed, deep);
        if (s.run?.path.length === i && visit(s, j)) {
            if (s.run.tape)
                fly();
            else {
                show();
                choices();
                cue('buy');
            }
        }
    }
    if (a === 'patch' || a === 'reroll') {
        if (trade(s, a))
            cue('buy');
        show();
        choices();
    }
    if (a === 'take') {
        const evolved = evolves(s, s.run, v);
        take(s, v);
        show();
        if (evolved) {
            const [name, detail] = gifts[evolution[s.rig]];
            modal('Rig evolution  /  Online', name, '<div class="transmission">' + detail + '</div>', [
                btn('close', 'Return to chart', 'primary'),
            ]);
            cue('win');
        }
        else {
            if (s.run.lead == null && !rift(s.run))
                flash(gifts[v][0] + ' fitted');
            cue('buy');
        }
    }
    if (a === 'manifest')
        modal('On board', 'Expedition log', manifest(s), [btn('close', 'Back to chart')]);
    if (a === 'extract')
        modal('Return flight', 'Extract cargo?', stock(s.run.cargo) +
            '<p>Keep all cargo. Field upgrades and temporary drones will be dismantled.</p>' +
            (s.run.passengers.length
                ? '<p class="gold">Recruit ' +
                    s.run.passengers.map((i) => crew[i][0]).join(' and ') +
                    ' at Helix.</p>'
                : ''), [btn('bank', 'Extract to Helix', 'primary'), btn('cancel', 'Keep exploring')], 'cancel');
    if (a === 'cancel' && s.run?.offer.length)
        choices();
    if (a === 'bank' && extract(s)) {
        cue('win');
        show('station');
        results();
    }
    if (a === 'home' || a === 'cash') {
        if (a === 'cash') {
            refine(s);
            cue('buy');
        }
        s.result = null;
        deep = false;
        region = unlocked(s);
        planSeed = seed();
        show('station');
    }
    if (a === 'menu')
        menu();
    if (a === 'guide')
        guide(i);
    if (a === 'audio' || a === 'mute') {
        s.muted = !s.muted;
        sound(!s.muted);
        if (a === 'mute')
            pause();
        else
            menu();
    }
    if (a === 'files')
        files();
    if (a === 'replay')
        fly(true);
    if (a === 'stop') {
        pilot.dispose();
        pilot = null;
        show();
        menu();
    }
    if (a === 'resume')
        pilot.active = true;
    if (a === 'abandon')
        modal('Emergency return', 'Abandon flight?', '<p>The tug saves ' +
            salvageRate(s) +
            '% of ore. ' +
            (s.officer === 4 ? 'Pax saves half the artifacts.' : 'Artifacts are lost.') +
            ' Passengers and upgrades are lost.</p>', [btn('resume', 'Resume', 'primary'), btn('rescue', 'Call tug', 'danger')], 'resume');
    if (a === 'rescue') {
        pilot.g.dock();
        pilot.end(pilot.g.outcome());
    }
    if (a === 'reset')
        modal('Permanent reset', 'Dismantle Helix?', '<p>This erases all progress, including any active expedition. Export first to keep a copy.</p>', [btn('files', 'Cancel', 'primary'), btn('erase', 'Erase and restart', 'danger')], 'files');
    if (a === 'erase')
        replace({ ...fresh(), muted: s.muted });
    if (a === 'export') {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([blocked && raw ? raw : JSON.stringify(s)], { type: 'application/json' }));
        link.download = 'riftdrive-helix.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        files();
    }
    if (a === 'import') {
        files();
        $('file').click();
    }
    if (a === 'replace' && imported)
        replace(imported);
    save();
}
document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b || b.disabled)
        return;
    sound(!s.muted);
    note(420, 680, 0.023, 0.075);
    action(b.dataset.act);
});
dialog.oncancel = (e) => {
    e.preventDefault();
    action(back);
};
$('file').onchange = async () => {
    const input = $('file'), f = input.files?.[0];
    input.value = '';
    if (!f)
        return;
    try {
        if (f.size > 2000000)
            throw Error();
        imported = decode(await f.text());
        modal('Import save', 'Replace Helix?', '<p>Load ' +
            imported.runs +
            ' returns and ' +
            imported.credits +
            ' credits? This replaces your current campaign.</p>', [btn('files', 'Cancel', 'primary'), btn('replace', 'Replace campaign', 'danger')], 'files');
    }
    catch {
        modal('Import failed', 'Save unchanged', '<p>Choose a valid Riftdrive Expeditions JSON export.</p>', [btn('files', 'Back')], 'files');
    }
};
function frame(now) {
    const dt = Math.min(0.09, (now - prev) / 1000);
    prev = now;
    if (notice > 0 && (notice -= dt) <= 0)
        $('notice').hidden = true;
    if (pilot) {
        pilot.frame(dt);
        if (now - lastSave > 1800) {
            save();
            lastSave = now;
        }
    }
    else if (!dialog.open && !reduced.matches && now - lastArt > 40) {
        paint();
        lastArt = now;
    }
    requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (pilot?.active)
            pause();
        save();
        sound(false);
    }
    else {
        if (!pilot && !dialog.open && page === 'station')
            show();
        sound(!s.muted);
    }
});
window.addEventListener('storage', (e) => {
    if (e.key === key && e.newValue !== raw) {
        blocked = true;
        location.reload();
    }
});
window.addEventListener('pagehide', save);
window.addEventListener('contextmenu', (e) => e.preventDefault());
if (blocked) {
    show();
    modal('Save unreadable', 'Storage recovery', '<p>Export the original data or import a valid save. Reset creates a new station.</p>', [btn('files', 'Manage save')], 'stay');
}
else {
    save();
    restore();
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator) {
    const sw = navigator.serviceWorker;
    let controlled = !!sw.controller;
    sw.oncontrollerchange = () => {
        if (controlled) {
            save();
            location.reload();
        }
        controlled = true;
    };
    sw.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
        const update = () => reg.update().catch(() => { });
        update();
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden)
                update();
        });
    })
        .catch(() => flash('Offline install pending'));
}
