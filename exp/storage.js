import { leads, rift, riftLimit, crew, multipliers } from './expedition.js';
import { fresh, accessible, maxHull, chart, options, draft, perks, } from './world.js';
import { rooms, gifts, rigs, limits } from './content.js';
export const key = 'riftdrive-v1';
const int = (v, n = 100000000) => Number.isInteger(v) && v >= 0 && v <= n;
const nums = (v, n, limit) => Array.isArray(v) && v.length === n && v.every((x) => int(x, limit));
const mods = (a) => Array.isArray(a) &&
    a.length <= 9 &&
    new Set(a).size === a.length &&
    a.every((k) => typeof k === 'string' && Object.hasOwn(gifts, k));
function loadout(s) {
    return (rigs.includes(s.rig) &&
        nums(s.levels, 6) &&
        s.levels.every((n, i) => n <= limits[i]) &&
        nums(s.fit, 5) &&
        s.fit.every((n, i) => accessible(s, i, n)) &&
        s.fit[3] !== s.fit[4] &&
        nums(s.perks, s.perks.length, 1) &&
        s.perks.length <= 3);
}
export function validTape(t) {
    const a = t.spec;
    return (int((a.officer ?? -1) + 1, crew.length) &&
        (a.mission === undefined || ['lead', 'rift'].includes(a.mission)) &&
        int(a.danger ?? 0, 3) &&
        int(a.paint ?? 0, 9) &&
        int(t.ticks, 12602) &&
        loadout(a) &&
        int(a.hull, maxHull(a)) &&
        a.hull > 0 &&
        int(a.drones, 5) &&
        mods(a.mods) &&
        int(a.seed, 4294967295) &&
        int(a.region, 9) &&
        int(a.stage, 6) &&
        typeof a.key === 'string' &&
        Object.hasOwn(rooms, a.key) &&
        !['relay', 'port'].includes(a.key) &&
        Array.isArray(t.commands) &&
        t.commands.length <= 40000 &&
        t.commands.every(([n, x, y], i) => int(n, t.ticks) && (!i || n >= t.commands[i - 1][0]) && int(x + 2, 402) && int(y, 540)));
}
// Saves are untrusted data. Validate references and the complete path before replacing the campaign.
export function decode(raw) {
    const s = JSON.parse(raw);
    function check(value) {
        if (!value)
            throw Error('Invalid expedition save');
    }
    check(s.version === 1 &&
        loadout(s) &&
        s.perks.length === 3 &&
        int(s.credits) &&
        nums(s.stock, 3) &&
        typeof s.muted === 'boolean' &&
        int(s.timestamp, Number.MAX_SAFE_INTEGER) &&
        int(s.signal, 4) &&
        int(s.runs));
    check(nums(s.medals, s.medals.length, 9) &&
        s.medals.length <= 10 &&
        s.medals.every((z) => s.wins.includes(z)) &&
        int(s.paint, Math.min(9, s.medals.length)));
    check(nums(s.record, s.record.length, 7) &&
        s.record.length <= 8 &&
        nums(s.wins, s.wins.length, 9) &&
        s.wins.every((z, i) => i === z));
    // Older Expeditions saves have no roster or detours. Preserve active flight tapes.
    const legacy = s.crew === undefined;
    if (legacy) {
        s.crew = [];
        s.officer = -1;
        if (s.run)
            Object.assign(s.run, { history: [], passengers: [], rifts: 0, sealed: false });
    }
    const list = (v, max, n = crew.length) => Array.isArray(v) && v.length <= max && nums(v, v.length, n - 1) && new Set(v).size === v.length;
    check(list(s.crew, crew.length) && (s.officer === -1 || s.crew.includes(s.officer)));
    if (s.last)
        check(validTape(s.last));
    const r = s.run;
    if (r) {
        check(!r.trade || r.trade === 'reroll' || r.trade === 'patch');
        check(typeof r.deep === 'boolean' && (!r.deep || s.wins.includes(r.region)));
        check(int(r.region, Math.min(9, s.wins.length)) &&
            int(r.seed, 4294967295) &&
            nums(r.path, r.path.length, 2) &&
            r.path.length <= 7 &&
            mods(r.mods) &&
            mods(r.offer) &&
            nums(r.cargo, 3) &&
            int(r.drones, 5) &&
            int(r.hull, maxHull(s)) &&
            r.hull > 0 &&
            int(r.find + 1, 8) &&
            typeof r.report === 'string');
        check(list(r.history, 2, leads.length) &&
            list(r.passengers, r.history.length) &&
            r.passengers.every((i) => r.history.some((id) => leads[id][4] === i)) &&
            int(r.rifts, riftLimit(r)) &&
            typeof r.sealed === 'boolean' &&
            (!r.sealed || r.rifts < 3) &&
            (!(r.rifts || r.sealed) || r.path.length >= 6) &&
            (r.lead === undefined ||
                (int(r.lead, leads.length - 1) &&
                    r.path.length > 0 &&
                    r.path.length < 6 &&
                    r.history.length < 2 &&
                    !r.history.includes(r.lead))) &&
            (r.debrief === undefined ||
                (!r.tape && !r.offer.length && typeof r.debrief === 'string' && r.debrief.length > 0)));
        r.path.forEach((n, i) => check(options(s, { ...r, path: r.path.slice(0, i) }).includes(n)));
        if (legacy && r.offer.length)
            r.offer = draft(s, r);
        if (r.offer.length)
            check(JSON.stringify(r.offer) === JSON.stringify(draft(s, r)));
        if (r.tape) {
            check(validTape(r.tape) && !r.offer.length);
            const a = r.tape.spec;
            check(a.stage === r.path.length - Number(!a.mission) &&
                a.region === r.region &&
                (a.officer ?? -1) === s.officer &&
                (a.mission === 'rift'
                    ? a.key === rift(r) && a.danger === r.rifts + 1
                    : a.mission === 'lead'
                        ? r.lead != null && a.key === leads[r.lead][3] && !a.danger
                        : !a.danger && a.key === chart(s, r)[a.stage][r.path[a.stage]].key) &&
                a.rig === s.rig &&
                a.hull === r.hull &&
                a.drones === r.drones &&
                a.fit.join() === s.fit.join() &&
                a.levels.join() === s.levels.join() &&
                a.perks.join() === perks(s).join() &&
                a.mods.join() === r.mods.join());
        }
        else
            check(r.path.length <= 6);
    }
    const f = s.result;
    if (f)
        check(!r &&
            int(f.region, 9) &&
            nums(f.cargo, 3) &&
            int(f.count, 12) &&
            list(f.recruits ?? [], 2) &&
            [100, ...multipliers].includes(f.bonus ?? 100) &&
            int(f.find + 1, 8));
    return s;
}
export function load(raw) {
    if (!raw)
        return fresh();
    const obj = JSON.parse(raw);
    // The retired arcade save occupied this same key. Its economy and slots are intentionally discarded.
    if (obj?.game && !obj.version)
        return fresh();
    return decode(raw);
}
