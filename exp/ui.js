import { crew, leads, multipliers, rift, evolution, pairs, prototype, prize } from './expedition.js';
import { facilities, gear, slots, pilots, rigs, routes, rooms, gifts } from './content.js';
import { price, canBuild, value, passive, accessible, chart, options, linked, maxHull, unlocked, perks, } from './world.js';
import { builds } from '../builds.js';
const paths = {
    crew: 'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M1 21v-2q7-9 14 0v2M15 5q7 3 0 7M17 15q5 1 5 6',
    station: 'M2 9l10-6 10 6v7l-10 6-10-6z M2 9l10 6 10-6M12 15v7M7 6l10 6',
    ship: 'M12 2L3 21l9-4 9 4zM12 9v7M8 22l4-2 4 2',
    galaxy: 'M12 2l2 7 7 3-7 2-2 8-2-8-8-2 8-3zM19 2v4m-2-2h4M4 17v4m-2-2h4',
    menu: 'M3 6h18M3 12h12M3 18h18',
    ore: 'M2 9l5-6h10l5 6-10 13ZM2 9h20M7 3l5 19 5-19',
    fight: 'M3 21 20 4M15 4h5v5M4 4l16 16M4 9V4h5M3 15l6 6M15 21l6-6',
    port: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    echo: 'M9 7q-6 5 0 10M15 7q6 5 0 10M6 3q-10 9 0 18M18 3q10 9 0 18M11 12h2',
    boss: 'M2 5l6 4 4-6 4 6 6-4-4 13-6 3-6-3zM8 12l4 4 4-4',
    chase: 'M3 19l9-8 9 8M3 12l9-8 9 8',
    lab: 'M8 3h8m-6 0v7L3 20h18l-7-10V3M7 15h10',
    forge: 'M6 20Q1 15 7 8l2 4 4-10q10 11 4 18ZM10 20l2-6 2 6',
    refinery: 'M3 3h18l-7 10v6l-4 2v-8zM6 8h12',
    dish: 'M3 6Q1 20 18 19L3 6ZM12 12l7-8m-2 0h3v3M10 18l-3 4h9l-2-4',
    tools: 'M4 3l5 5-2 2-5-5M9 12l9 9 3-3-9-9M14 7l4-4 3 3-4 4M3 21l6-6',
    send: 'M3 4l19 8-19 8 4-8zM7 12h14',
    next: 'M5 12h14M13 6l6 6-6 6',
    check: 'M3 12l6 6L21 5',
    unknown: 'M7 8q0-5 5-5t5 5q0 3-5 5v2M12 19v1',
};
export const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>';
export const pad = (i) => String(i).padStart(2, '0');
export const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const btn = (action, text, cls = '', disabled = false) => '<button data-act="' +
    action +
    '" class="' +
    cls +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    text +
    '</button>';
export const stock = (resources) => '<div class="stock">' +
    resources
        .map((n, i) => '<div><i class="mineral m' +
        i +
        '"></i><b>' +
        n +
        '</b><small>' +
        ['Copper', 'Cobalt', 'Artifacts'][i] +
        '</small></div>')
        .join('') +
    '</div>';
const types = ['refinery', 'forge', 'lab', 'tools', 'send', 'dish'];
export function cost(s, i) {
    const p = price(s, i);
    return p
        .map((n, j) => n
        ? '<span class="' +
            (n > [s.credits, s.stock[1], s.stock[2]][j] ? 'short' : '') +
            '">' +
            n +
            ' ' +
            ['cr', 'cobalt', 'artifacts'][j] +
            '</span>'
        : '')
        .filter(Boolean)
        .join(' · ');
}
export const rows = (parts) => '<div class="rows">' + parts.join('') + '</div>';
export const row = (action, name, detail, tag = '', cls = '', disabled = false) => btn(action, '<div><b>' + name + '</b><span>' + detail + '</span></div><em>' + tag + '</em>', 'row ' + cls, disabled);
export function header(s, page) {
    return ('<header><div><small>Riftdrive <i> / </i> ' +
        ['Operations', 'Dry dock', 'Navigation'][['station', 'ship', 'galaxy'].indexOf(page)] +
        '</small><h1>' +
        { station: 'Helix Station', ship: 'Ship systems', galaxy: 'Galaxy chart' }[page] +
        '</h1></div><div class="bank"><small>Credits</small><b>⬡ ' +
        s.credits +
        '</b></div><button data-act="menu" aria-label="Menu">' +
        icon('menu') +
        '</button></header>');
}
export function nav(page) {
    return ('<nav>' +
        ['station', 'ship', 'galaxy'].map((k) => btn(k, icon(k) + k, page === k ? 'active' : '')).join('') +
        '</nav>');
}
export function suggestion(s) {
    if (s.run)
        return ['galaxy', 'Resume expedition', 'Your cargo is still aboard.'];
    if (!s.runs)
        return ['galaxy', 'Chart first expedition', 'Collect copper in the Drift.'];
    if (!s.levels[1] && s.credits >= 20)
        return ['bay:1', 'Forge a weapon core', 'Double both weapons for 20 cr.'];
    if (value(s) > 0)
        return ['bay:0', 'Refine your haul', 'Convert copper into ' + value(s) + ' credits.'];
    if (passive(s, Date.now())[0] >= 10)
        return ['bay:4', 'Collect from dispatch', 'Your mining tugs have returned.'];
    for (const i of [2, 3, 4, 0, 5, 1])
        if (canBuild(s, i) && s.levels[i] <= (i === 1 ? unlocked(s) + 1 : 0))
            return [
                'bay:' + i,
                'Upgrade ' + facilities[i][0],
                [
                    'Earn more per load.',
                    'Improve beam and cannon damage.',
                    'Unlock new technology.',
                    'Reinforce your ship.',
                    'Gather ore while away.',
                    'Scan for hidden routes.',
                ][i],
            ];
    return [
        'galaxy',
        'Plan expedition',
        s.wins.length < 10 ? 'Break through ' + routes[unlocked(s)][1] + '.' : 'Explore a new route.',
    ];
}
export function station(s) {
    const [act, goal, hint] = suggestion(s), lv = s.levels.reduce((a, b) => a + b, 0);
    return ('<div class="scene"><canvas id="scene" width="800" height="464"></canvas><small class="callsign">HX–01 <i> / </i> ' +
        (s.run ? 'AWAY' : 'DOCKED') +
        '</small><small class="growth">' +
        lv +
        ' upgrade' +
        (lv === 1 ? '' : 's') +
        '</small>' +
        btn('crew', icon('crew') + 'Crew ' + s.crew.length + '/5' + (s.officer >= 0 ? ' · ' + crew[s.officer][0] : ''), 'roster') +
        '</div>' +
        stock(s.stock) +
        '<div class="heading">Station facilities <span> ' +
        s.levels.filter(Boolean).length +
        ' / 6 online</span></div><div class="facilities">' +
        facilities
            .map(([n], i) => btn('bay:' + i, icon(types[i]) +
            '<div><b>' +
            n +
            '</b><small>' +
            (i === 0 && value(s)
                ? '+' + value(s) + ' cr'
                : i === 4 && s.levels[i]
                    ? '+' + passive(s, Date.now())[0] + ' copper'
                    : s.levels[i]
                        ? 'Level ' + pad(s.levels[i])
                        : i === 0
                            ? 'Manual'
                            : 'Build') +
            '</small></div>' +
            (canBuild(s, i) || (i === 0 && value(s)) ? '<i></i>' : ''), s.levels[i] ? 'online' : ''))
            .join('') +
        '</div>' +
        btn(act, '<div><b>' + goal + '</b><span>' + hint + '</span></div>' + icon('next'), 'primary goal'));
}
export function drydock(s) {
    const id = rigs.indexOf(s.rig);
    return ('<div class="scene"><canvas id="scene" width="800" height="464"></canvas><small class="callsign">' +
        maxHull(s) +
        ' Hull</small><small class="growth">' +
        (1 + s.levels[1]) +
        ' damage</small></div>' +
        row('rig', pilots[id][0] + '  ·  ' + builds[s.rig].style, pilots[id][1], 'Change', 'rig') +
        '<div class="heading">' +
        btn('kits', 'Loadouts') +
        (s.medals.length ? btn('paint', 'Paint') : '') +
        btn('tune', 'Rig upgrades · ' + perks(s).length + '/3') +
        '</div>' +
        '<div class="parts">' +
        s.fit
            .map((v, i) => btn('fit:' + i, '<small>' + slots[i] + '</small><b>' + gear[Math.min(i, 3)][v][0] + '</b><em>›</em>'))
            .join('') +
        '</div>' +
        btn('galaxy', 'Chart expedition ' + icon('next'), 'primary'));
}
export function galaxy(s, r) {
    const z = r.region, rows = chart(s, r), i = r.path.length, allowed = options(s, r);
    let lines = '', nodes = '';
    const px = (j) => [17, 50, 83][j], py = (n) => 93 - n * 14.3;
    rows.forEach((level, n) => level.forEach(({ key, lane }, j) => {
        const x = px(lane), y = py(n);
        if (n > 0)
            rows[n - 1].forEach((a, k) => {
                if (!linked(a, level[j]))
                    return;
                const lit = r.path[n - 1] === k && (r.path[n] === j || n === i);
                lines +=
                    '<line x1="' +
                        px(a.lane) +
                        '" y1="' +
                        py(n - 1) +
                        '" x2="' +
                        x +
                        '" y2="' +
                        y +
                        '" stroke="' +
                        (lit ? '#63fff2' : '#425677') +
                        '" stroke-width="' +
                        (lit ? 0.75 : 0.38) +
                        '" stroke-dasharray="' +
                        (lit ? '0' : '1.6 1.3') +
                        '"/>';
            });
        const ready = n === i && allowed.includes(j), done = r.path[n] === j, hidden = n > i + 1 + s.levels[5] + (s.officer === 2 ? 2 : 0) && n < 5;
        const kind = hidden ? 'unknown' : rooms[key][1];
        nodes +=
            '<button style="left:' +
                x +
                '%;top:' +
                y +
                '%" class="node ' +
                kind +
                (ready ? ' ready' : done ? ' visited' : n <= i ? ' skipped' : '') +
                '" data-act="node:' +
                n +
                ':' +
                j +
                '" ' +
                (ready ? '' : 'disabled') +
                '>' +
                (ready && n > 0 && n < 5 ? '' : icon(done ? 'check' : kind)) +
                '<b>' +
                (hidden ? 'Unknown' : rooms[key][0]) +
                '</b>' +
                (ready && n > 0 && n < 5 ? '<span>' + prize(key, z, true, s.officer) + '</span>' : '') +
                '</button>';
    }));
    const live = !!s.run;
    const portal = rift(r);
    let extra = '';
    if (r.lead != null) {
        const [, name, , , id] = leads[r.lead];
        extra = row('side', name, crew[id][0] + ' · ' + gifts[prototype(s, r, r.lead)][0], 'Detour ›', 'side');
    }
    else if (portal)
        extra = row('side', 'Enter the rift', rooms[portal][0] + ' · No armor or repairs', multipliers[r.rifts + 1] + '% ›', 'side portal');
    return ('<div class="region">' +
        btn('prev', '‹', '', live || !z) +
        '<div><small>Region ' +
        pad(z + 1) +
        ' / 10</small><h2>' +
        routes[z][0] +
        '</h2></div>' +
        btn('next', '›', '', live || z === 9) +
        '</div>' +
        '<div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' +
        lines +
        '</svg>' +
        nodes +
        '</div>' +
        (live
            ? extra +
                '<div class="brief">' +
                btn('manifest', r.hull + ' hull · ' + r.mods.length + ' mod' + (r.mods.length === 1 ? '' : 's') + '  ›') +
                '<small>' +
                r.cargo[0] +
                ' Cu · ' +
                r.cargo[1] +
                ' Co · ' +
                r.cargo[2] +
                ' art.</small></div><p class="hint">' +
                (i === 6
                    ? 'Survive the chase to bank ' + multipliers[r.rifts] + '% of your cargo.'
                    : extra
                        ? 'Detour expires when you take the next route.'
                        : i === 5
                            ? 'Beyond the gate you must survive the chase.'
                            : 'Choose a lit route or bring your haul home.') +
                '</p>' +
                (i === 6
                    ? btn('node:6:0', 'Begin escape', 'primary')
                    : btn('extract', 'Extract to Helix ' + icon('next'), 'primary'))
            : (s.wins.includes(z)
                ? btn('deep', r.deep ? 'Deep orbit · Switch to normal' : 'Try deep orbit · ' + s.medals.length + ' / 10', 'orbit')
                : '') +
                '<p class="hint">' +
                (r.deep
                    ? 'Crosswinds · No armor · ' + (s.medals.includes(z) ? 'Medal earned' : 'Medal on clear')
                    : z > unlocked(s)
                        ? 'Clear ' + routes[z - 1][0] + ' to unlock.'
                        : routes[z][3] + ' · ' + routes[z][1] + ' guards the gate.') +
                '</p>' +
                btn('node:0:0', 'Launch ' + pilots[rigs.indexOf(s.rig)][0] + ' ' + icon('next'), 'primary', z > unlocked(s))));
}
export function fitting(s, k) {
    return rows(gear[Math.min(3, k)].map(([n, d, i, l], j) => {
        const open = accessible(s, k, j);
        return row('equip:' + k + ':' + j, n, open ? d : facilities[i][0] + ' level ' + l, s.fit[k] === j ? 'Fitted' : open ? 'Fit' : 'Locked', s.fit[k] === j ? 'chosen' : '', !open);
    }));
}
export function manifest(s) {
    const r = s.run;
    const evo = evolution[s.rig];
    const names = r.passengers.map((i) => crew[i][0]);
    return (stock(r.cargo) +
        '<p>' +
        r.hull +
        ' / ' +
        maxHull(s) +
        ' hull · ' +
        r.drones +
        ' extra drones</p>' +
        (names.length ? '<p class="gold">Bring home ' + names.join(' and ') + '</p>' : '') +
        '<div class="transmission"><small>' +
        gifts[evo][0] +
        ' · ' +
        (r.mods.includes(evo) ? 'Online' : 'Evolution') +
        '</small><p>' +
        pairs[s.rig].map((k) => (r.mods.includes(k) ? '✓ ' : '') + gifts[k][0]).join(' + ') +
        '</p>' +
        gifts[evo][1] +
        '</div>' +
        '<p>' +
        (r.mods
            .filter((k) => k !== evo)
            .map((k) => '<b>' + gifts[k][0] + '</b> · ' + gifts[k][1])
            .join('<br>') || 'No field upgrades yet.') +
        '</p>');
}
