import { merged, mirror } from '../builds.js';
import { distance } from './flight.js';
import { clamp } from './world.js';
const features = {
    ark: 6,
    harvest: 4,
    storm: 1,
    slag: 4,
    mist: 6,
    ruins: 12,
    frost: 2,
    glacier: 5,
    tides: 7,
};
const hp = [2, 4, 5, 5, 1, 5, 7, 2, 4, 4, 3, 3, 5];
const openings = {
    echo: ['.00.00.', '1.101.1', '2.000.2', '0104010', '10.1.01', '0.101.0'],
    lancer: ['0..0..0', '0.1.1.0', '0001000', '1..4..1', '0.0.0.0', '0101010'],
    bastion: ['.0.1.0.', '1001001', '.0.2.0.', '1.101.1', '.0.1.0.', '0104010'],
};
export function row(g, y) {
    const n = g.rows++, rand = g.layout(n + 1);
    const special = features[g.key];
    const gap = Math.floor(rand() * 7), focus = (gap + 3) % 7;
    for (let col = 0; col < 7; col++) {
        let k;
        if (!g.spec.stage && !g.zone && n < 6) {
            const c = openings[g.build][n][col];
            if (c === '.')
                continue;
            k = Number(c);
        }
        else {
            if (col === gap || (rand() < 0.09 && col !== focus))
                continue;
            const r = rand();
            k =
                g.key === 'ark' && n % 3 === 1 && Math.abs(focus - col) === 1
                    ? 12
                    : col === focus && n % 2 === 0
                        ? special
                        : special === 1 && Math.abs(focus - col) <= 2
                            ? 1
                            : special === 5 && Math.abs(focus - col) === 1
                                ? 10
                                : r < 0.42
                                    ? 0
                                    : r < 0.66
                                        ? 1
                                        : r < 0.76
                                            ? 2
                                            : r < 0.86
                                                ? 4
                                                : r < 0.9
                                                    ? 12
                                                    : r < 0.935
                                                        ? 7
                                                        : r < 0.97
                                                            ? 0
                                                            : 3;
        }
        if ((g.spec.mission || (g.spec.stage && g.key === 'mist')) && col === focus && n % 2 === 0)
            k = 12;
        const max = Math.ceil(hp[k] * (1 + 0.48 * g.zone + g.spec.stage * 0.065));
        g.rocks.push({
            x: 32 + 56 * col,
            y,
            k,
            seed: rand(),
            hp: max,
            max,
            flash: 0,
            slab: n >> 2,
            col,
            dir: col < 3 ? 1 : -1,
        });
    }
}
export function fracture(g, r, damage, blast) {
    if (!r.hp)
        return;
    r.hp = Math.max(0, r.hp - damage);
    r.flash = 0.08;
    if (r.hp)
        return;
    const near = (n) => g.rocks.filter((a) => a.hp && distance(a, r) < n);
    switch (r.k) {
        case 0:
        case 10:
            g.loot(0, r, 2);
            break;
        case 1:
            g.loot(1, r);
            for (const a of near(g.mod('ricochet') ? 125 : 63))
                if (a.k === 1 && a.hp) {
                    g.event('arc', r, a);
                    g.breakRock(a, a.hp);
                }
            break;
        case 2:
            g.loot(2, r, 2);
            for (const dir of [-1, 1]) {
                const a = near(122)
                    .filter((a) => (a.x - r.x) * dir > 10)
                    .sort((a, b) => distance(a, r) - distance(b, r))[0];
                if (a) {
                    g.event('arc', r, a);
                    g.breakRock(a, 2 * g.power);
                }
            }
            break;
        case 4:
            g.explode(r);
            break;
        case 5:
            g.repair(1);
            g.loot(1, r, 2);
            break;
        case 6:
            g.event('pulse', r);
            g.loot(3, r);
            break;
        case 7:
            for (const a of near(145)) {
                a.x = clamp(a.x + 44 * r.dir, 21, 379);
                g.event('arc', r, a);
            }
            g.loot(0, r, 4);
            break;
        case 3:
        case 12:
            if (blast) {
                g.event('dust', r);
                break;
            }
            g.loot(3, r, r.k === 12 && g.module(3) ? 2 : 1);
            if (r.k === 12)
                g.trigger('machine', r);
    }
}
function survey(g, dt) {
    if (!g.mark) {
        if ((g.markWait -= dt) > 0 || g.duration - g.clock < 4)
            return;
        const lanes = [32, 88, 144, 200, 256, 312, 368].filter((x) => Math.abs(x - g.x) > (g.build === 'lancer' ? 143 : 60));
        g.mark = { x: lanes[Math.floor(g.rand() * lanes.length)], left: 4.5, charge: 0 };
    }
    const m = g.mark;
    if ((m.left -= dt) <= 0) {
        g.mark = null;
        g.markWait = 1.5;
        return;
    }
    m.charge =
        Math.abs(g.x - m.x) < 26 || (mirror(g) && g.perks[0] === 0 && Math.abs(400 - g.x - m.x) < 26)
            ? m.charge + dt
            : 0;
    if (m.charge < 0.58)
        return;
    g.mark = null;
    g.markWait = 2.5;
    for (const a of g.rocks)
        if (a.hp && a.y < g.y && a.y > 0 && Math.abs(a.x - m.x) < 28)
            g.breakRock(a, a.hp);
    g.trigger('survey', { x: m.x, y: 92 });
    g.event('message', 'Survey • +' + (g.mod('yield') ? 18 : 6) + ' copper');
    g.clock += 1;
}
export function mine(g, dt) {
    if (g.clock >= g.duration) {
        g.finishPart();
        return;
    }
    if (!g.spec.mission)
        survey(g, dt);
    if ((g.wait -= dt) <= 0 && g.clock < g.duration - 240 / g.speed) {
        row(g, -28);
        g.wait += 56 / g.speed;
    }
    g.hot = g.key === 'slag';
    g.dark = g.key === 'mist' && !g.pulseTime;
    for (const a of g.rocks) {
        a.y += g.speed * dt;
        a.flash = Math.max(0, a.flash - dt);
        if (a.hp && a.k === 6)
            for (const b of g.rocks)
                if (b !== a && Math.abs(a.y - b.y) < 115 && Math.abs(a.x - b.x) > 44)
                    b.x += Math.sign(a.x - b.x) * dt * 18;
        if (a.hp && a.k === 5)
            for (const b of g.rocks)
                if (b.k === 10 && b.hp && distance(a, b) < 90)
                    b.hp = Math.min(b.max, b.hp + dt * g.power);
    }
    const r = g.rocks.find((a) => a.hp > 0 && a.y > 0 && a.y < g.y && Math.abs(a.x - g.x) < 27);
    g.beam = r && !g.jam ? { x: r.x, y: r.y } : null;
    if (g.hot) {
        g.heat = clamp(g.heat + dt * (g.beam ? 0.23 : -0.58), 0, 1);
        if (g.heat >= 1)
            g.jam = 1.45;
    }
    if (r && !g.jam && !g.firing) {
        g.firing = g.mod('overclock') ? 0.09 : 0.18;
        const d = g.beamDamage * (merged(g) ? 2 : 1);
        g.breakRock(r, d);
        g.trigger('cut', r);
        g.event('cut', r);
        const pierce = Number(g.model === 1) + Number(g.mod('focus') && g.focus >= 1);
        if (pierce) {
            const column = g.rocks.filter((a) => a.hp && a.y < r.y && Math.abs(a.x - r.x) < 28);
            for (const a of column.slice(0, pierce)) {
                g.event('arc', r, a);
                g.breakRock(a, d);
            }
        }
        if (g.spec.fit[1] === 3)
            for (const a of g.rocks.filter((a) => a !== r && a.hp && distance(a, r) < 87).slice(0, 2)) {
                g.event('arc', r, a);
                g.breakRock(a, Math.ceil(d * 0.65));
            }
    }
    for (const a of g.rocks)
        if (a.hp && distance(a, g.ship) < 30) {
            a.hp = 0;
            if (g.hurt())
                return;
        }
    g.rocks = g.rocks.filter((a) => a.hp && a.y < 550);
    if (!g.rocks.length) {
        if (g.clock + 240 / g.speed >= g.duration)
            g.finishPart();
        else {
            row(g, 68);
            row(g, 12);
            g.wait = 56 / g.speed;
        }
    }
}
