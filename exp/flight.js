import { startBattle, combatPulse, fight, damagePart, strike } from '../combat.js';
import { beginEscape, chase, boost } from '../escape.js';
import { resetRig, updateRig, mirror } from '../builds.js';
import { clamp, random, maxHull } from './world.js';
import { bounty, oreGoal } from './expedition.js';
import { rooms } from './content.js';
import { mine, row, fracture } from './ore.js';
export const step = 1 / 60;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class Flight {
    spec;
    x = 200;
    y = 432;
    tx = 200;
    ty = 432;
    clock = 0;
    time = 0;
    started = true;
    cleared = false;
    docked = false;
    hull;
    maxHull;
    armor;
    sector;
    zone;
    key;
    mode;
    duration;
    build;
    model;
    perks;
    paint = 0;
    equipment;
    levels = { rapid: 0, fire: 0, gun: 0 };
    rocks = [];
    foes = [];
    parts = [];
    gates = [];
    shots = [];
    pickups = [];
    lasers = [];
    ally = { hp: 7 };
    protect = false;
    saved = 0;
    rescued = 0;
    kills = 0;
    bossStage = 0;
    mark = null;
    markWait = 4;
    wait = 0;
    rows = 0;
    speed = 36;
    dark = false;
    heat = 0;
    hot = false;
    jam = 0;
    boost = 1;
    threat = 0;
    boostTime = 0;
    near = 0;
    bestChain = 0;
    decoys = 0;
    met = false;
    strain = 0;
    fissure = null;
    quake = 3.5;
    get salvageGoal() {
        return this.spec.mission === 'rift' ? 8 : 3;
    }
    get contract() {
        if (this.mode || !this.spec.stage || this.spec.mission)
            return;
        const goal = oreGoal(this.key);
        if (!goal)
            return;
        const count = goal.stat === 'cobalt'
            ? this.cargo[1]
            : goal.stat === 'machine'
                ? this.counter.machine
                : this.counter.survey;
        return { ...goal, count: count ?? 0 };
    }
    lock = null;
    pressure = 0;
    cool = 0;
    pulses = 0;
    pulseTime = 0;
    pulseX = 0;
    extraCharge = false;
    cargo = [0, 0, 0];
    reward = '';
    beam = null;
    firing = 0;
    invuln = 1.8;
    slow = 0;
    lensTimer = 0;
    phaseTimer = 0;
    focus = 0;
    meter = 0;
    burst = 0;
    droneTimer = 0;
    allies = 0;
    counter = {};
    rand;
    event = () => { };
    constructor(spec) {
        this.spec = spec;
        this.paint = spec.paint ?? 0;
        this.build = spec.rig;
        this.model = spec.fit[0];
        this.perks = spec.perks;
        this.equipment = spec.fit.slice(3);
        this.zone = spec.region;
        this.sector = spec.region + 1;
        this.key = spec.key;
        this.rand = random(spec.seed);
        this.maxHull = maxHull(spec);
        this.hull = spec.hull;
        this.allies = spec.drones;
        this.armor = Number(this.module(1)) + Number(this.mod('armor')) + Number(spec.levels[5] >= 3);
        if (spec.deep || spec.mission === 'rift')
            this.armor = 0;
        if (this.mod('decoy'))
            this.decoys = 2;
        this.levels.gun = spec.levels[1];
        this.mode = { ore: 0, fight: 1, chase: 2, boss: 3, port: 4, echo: 4 }[rooms[this.key][1]];
        this.duration =
            this.mode === 0
                ? (spec.stage ? 47 : 34) + Math.min(12, this.zone * 2)
                : this.mode === 1
                    ? 38 + this.zone
                    : this.mode === 2
                        ? spec.stage === 6
                            ? 42
                            : 24
                        : 180;
        if (spec.mission && !this.mode)
            this.duration = 32;
        resetRig(this);
        if (!this.mode) {
            this.speed = 38 + this.zone * 3.7 + (spec.danger ?? 0) * 9 + (spec.deep ? 12 : 0);
            if (this.zone === 0 && !spec.stage)
                this.invuln = 9;
            for (let i = 0; i < 6; i++)
                row(this, 305 - 56 * i);
            this.wait = 0.9;
        }
        else if (this.mode === 2)
            beginEscape(this);
        else
            startBattle(this);
    }
    layout(n) {
        return random(this.spec.seed + n * 1811);
    }
    get depth() {
        return this.zone + (this.spec.danger ?? 0) * 1.45 + this.spec.stage * 0.11 + (this.spec.deep ? 2 : 0);
    }
    get ship() {
        return { x: this.x, y: this.y };
    }
    get drones() {
        return this.allies + (this.model === 4 ? 2 : 0);
    }
    get precision() {
        return this.spec.fit[1] === 0 || this.mod('focus');
    }
    get magnet() {
        return this.module(0) || this.mod('singular');
    }
    get reload() {
        return ((this.build === 'lancer' ? 12 : 10) +
            (this.model === 0 ? 0 : 1) -
            (this.module(4) ? 2 : 0) -
            (this.mod('boost') ? 2 : 0) -
            Number(this.spec.officer === 0) -
            (this.mod('reserve') ? 2 : 0));
    }
    get power() {
        return ((1 + this.spec.levels[1] + (this.mod('lens') ? 2 : 0) + Number(this.lensTimer > 0)) *
            (this.burst > 0 ? 2 : 1));
    }
    get beamDamage() {
        return this.power * (this.focus >= 1 ? 3 : 1);
    }
    get gunDamage() {
        return this.beamDamage;
    }
    mod(id) {
        return this.spec.mods.includes(id);
    }
    module(id) {
        return this.equipment.includes(id);
    }
    has(i) {
        return (i === 5 && (this.spec.fit[1] === 3 || this.mod('singular'))) || (i === 3 && this.module(2));
    }
    get progress() {
        return this.mode === 3
            ? 1 - this.parts.reduce((n, p) => n + p.hp, 0) / this.parts.reduce((n, p) => n + p.max, 0)
            : Math.min(1, this.clock / this.duration);
    }
    move(x, y) {
        this.tx = clamp(x, 19, 381);
        this.ty = this.mode === 2 ? 432 : clamp(y, 288, 475);
    }
    pull(dt, strength) {
        const dx = ((200 - this.x) * strength * dt) / 160;
        this.x = clamp(this.x + dx, 19, 381);
        this.tx = clamp(this.tx + dx, 19, 381);
    }
    shoot(x, y, vx, vy, hostile) {
        this.shots.push({ x, y, vx, vy, hostile });
    }
    hitPart(p, n) {
        damagePart(this, p, n);
    }
    strike(p, n) {
        strike(this, p, n);
    }
    breakRock(r, n, blast = false) {
        fracture(this, r, n, blast);
    }
    loot(k, p, n = 1) {
        this.cargo[k === 3 ? 2 : k === 2 ? 1 : k] += n;
        this.event('loot', p, k);
        if (!this.mode)
            this.trigger('ore', p);
    }
    repair(n) {
        if (this.spec.mission === 'rift' || this.hull >= this.maxHull)
            return;
        this.hull = Math.min(this.maxHull, this.hull + n);
        this.event('repair', this.ship);
    }
    hurt() {
        if (this.invuln || this.docked || this.cleared)
            return false;
        this.invuln = 1.55;
        this.focus = 0;
        if (this.armor) {
            this.armor--;
            this.event('message', 'Plate shattered • Hull safe');
            return false;
        }
        if (this.model === 6 && !this.phaseTimer) {
            this.phaseTimer = 7;
            this.event('message', 'Phased through impact');
            return false;
        }
        this.hull--;
        this.event('hurt', this.ship);
        if (this.hull <= 0) {
            this.dock();
            return true;
        }
        return false;
    }
    dock() {
        this.docked = true;
    }
    finishPart() {
        if (this.cleared || this.docked)
            return;
        this.cleared = true;
        if (this.mode === 1) {
            this.met = this.protect ? this.ally.hp > 0 : this.key === 'rescue' ? this.saved >= 3 : this.kills >= 12;
            if (this.met) {
                const pay = bounty(this.zone, this.key, this.spec.officer);
                pay.forEach((v, i) => (this.cargo[i] += v));
                this.reward = 'Contract paid • ' + pay[0] + ' Cu · ' + pay[1] + ' Co · ' + pay[2] + ' art.';
            }
            else
                this.reward =
                    (this.protect
                        ? 'Convoy lost'
                        : this.key === 'rescue'
                            ? this.saved + '/3 pilots saved'
                            : this.kills + '/12 kills') + ' • Bounty missed';
        }
        else if (this.mode === 2) {
            this.met = this.bestChain >= 5;
            if (this.met && this.spec.stage !== 6) {
                this.cargo[2] += 5;
                this.reward = 'Best chain • ' + this.bestChain + ' · +5 artifacts';
            }
        }
        else if (!this.mode) {
            this.met = this.spec.mission
                ? (this.counter.machine ?? 0) >= this.salvageGoal
                : (this.counter.survey ?? 0) >= 3;
            if (this.spec.mission)
                this.reward = (this.counter.machine ?? 0) + '/' + this.salvageGoal + ' gears salvaged';
            const job = this.contract;
            if (job) {
                this.met = job.count >= job.need;
                if (this.met)
                    this.cargo[job.index] += job.amount;
                this.reward =
                    job.name +
                        ' ' +
                        job.count +
                        '/' +
                        job.need +
                        (this.met
                            ? ' • +' + job.amount + ' ' + ['copper', 'cobalt', 'artifacts'][job.index]
                            : ' • Bonus missed');
            }
        }
    }
    drone(i) {
        const a = this.time * 1.52 + (6.283 * i) / this.drones;
        return { x: clamp(this.x + Math.sin(a) * 49, 10, 390), y: this.y + Math.cos(a) * 29 };
    }
    addDrone(p) {
        if (this.allies < 5) {
            this.allies++;
            this.event('message', 'Wing joined • ' + this.drones + ' drones');
        }
        else {
            this.loot(1, p, 3);
            if (this.mod('thorn'))
                this.waveHit(p);
        }
    }
    targets() {
        return this.mode ? this.foes : this.rocks;
    }
    chain(p, range) {
        const t = this.targets().find((t) => t !== p && t.hp > 0 && t.y > 0 && distance(t, p) < range);
        if (!t)
            return;
        this.event('arc', p, t);
        if (this.mode)
            this.strike(t, this.power);
        else
            this.breakRock(t, this.power);
    }
    waveHit(p) {
        const dmg = this.power + (this.mod('thorn') ? this.drones : 0);
        this.event('pulse', p);
        for (const t of this.targets())
            if (t.y > 0 && t.hp) {
                if (this.mode)
                    this.strike(t, dmg);
                else
                    this.breakRock(t, dmg, true);
            }
        if (this.mode === 3)
            for (const a of this.parts)
                if (!!a.side !== !!this.bossStage)
                    this.hitPart(a, dmg);
    }
    explode(p) {
        this.trigger('blast', p);
        this.event('blast', p);
        for (const a of this.targets()) {
            if (!a.hp || a === p || distance(a, p) > (this.mod('charge') ? 125 : 83))
                continue;
            if (this.mode)
                this.strike(a, 2 * this.power);
            else
                this.breakRock(a, 3 * this.power, true);
            if (!a.hp && this.mod('unstable') && (this.mode || a.k !== 4))
                this.explode(a);
        }
    }
    trigger(k, p) {
        const n = (this.counter[k] = (this.counter[k] || 0) + 1);
        const [, weapon, reactor] = this.spec.fit;
        if (k === 'cut' || k === 'hit') {
            if ((weapon === 2 || this.mod('ricochet')) && n % 3 === 0)
                this.chain(p, 155);
            if (k === 'cut' && ((weapon === 1 && n % 4 === 0) || (this.mod('unstable') && n % 5 === 0)))
                this.explode(p);
        }
        if (k === 'machine') {
            if (this.mod('hive') || reactor === 1)
                this.addDrone(p);
        }
        if (k === 'kill') {
            if (((reactor === 2 || this.mod('mutiny')) && n % 3 === 0) ||
                (reactor === 1 && n % 6 === 0) ||
                (this.mod('salvage') && n % 4 === 0))
                this.addDrone(p);
            if (this.mod('harvest') && n % 6 === 0)
                this.loot(3, p);
            if ((this.mod('fire') || weapon === 1) && n % 4 === 0)
                this.explode(p);
        }
        if (k === 'ore') {
            if (this.mod('horizon') && n % 8 === 0) {
                this.event('pulse', p);
                for (const a of this.rocks)
                    if (a.hp && distance(a, p) < 130) {
                        this.event('arc', a, p);
                        a.x = (a.x + p.x) / 2;
                        this.breakRock(a, this.power * 4, true);
                    }
            }
            if (this.mod('hive') && n % 25 === 0)
                this.addDrone(p);
            if ((this.mod('living') && n % 35 === 0) || (this.module(5) && n % 50 === 0))
                this.repair(1);
        }
        if (k === 'blast') {
            if (this.mod('heat'))
                this.burst = 2;
            if (reactor === 0) {
                this.cool = Math.max(0, this.cool - 0.75);
                this.meter = (n % 6) / 6;
                if (n % 6 === 0)
                    this.waveHit(p);
            }
        }
        if (k === 'pass' && this.module(2))
            this.clock += 0.32;
        if (k === 'pulse' && this.mod('overload') && n % 2 === 0)
            this.waveHit(p);
        if (k === 'survey')
            this.loot(0, p, this.mod('yield') ? 18 : 6);
    }
    pulse() {
        if (this.cool || this.docked || this.cleared)
            return;
        this.pulses++;
        if (this.model === 2 && !this.extraCharge)
            this.extraCharge = true;
        else {
            this.extraCharge = false;
            if (!this.mod('battery') || this.pulses % 3)
                this.cool = this.reload;
        }
        this.pulseX = this.x;
        this.pulseTime = this.mode === 2 ? 2.3 : 0.55;
        this.event('pulse', this.ship);
        this.trigger('pulse', this.ship);
        const twin = mirror(this) && this.perks[1] === 0;
        if (!this.mode) {
            this.heat = this.jam = 0;
            for (const r of this.rocks)
                if (r.hp &&
                    r.y > 0 &&
                    r.y < this.y &&
                    (Math.abs(this.x - r.x) < (this.model ? 79 : 87) || (twin && Math.abs(400 - this.x - r.x) < 80)))
                    this.breakRock(r, this.power + 3, true);
        }
        else if (this.mode === 2) {
            this.pressure = Math.max(0, this.pressure - 0.24);
            if (this.key === 'devourer') {
                this.threat = 4;
                this.lock = null;
                this.boost = 1;
                this.event('blast', { x: this.x, y: 510 });
            }
        }
        else {
            combatPulse(this);
            if (twin)
                for (const a of [...this.foes, ...this.parts])
                    if (a.hp && a.y > 0 && Math.abs(400 - this.x - a.x) < 80) {
                        if (a.side === undefined)
                            this.strike(a, this.power + 3);
                        else if (!!a.side !== !!this.bossStage)
                            this.hitPart(a, this.power + 3);
                    }
        }
        if (this.module(6) && this.mode !== 2)
            for (const dir of [-1, 1]) {
                const p = { x: this.x + dir * 112, y: 0 };
                this.event('arc', this.ship, p);
                for (const a of this.targets())
                    if (a.hp && a.y > 0 && Math.abs(a.x - p.x) < 28)
                        this.mode ? this.strike(a, this.power * 2) : this.breakRock(a, this.power * 2, true);
            }
    }
    escort() {
        if (!this.drones || this.droneTimer || this.mode === 2)
            return;
        this.droneTimer = 0.65;
        if (this.mode && this.mod('mutiny'))
            for (let i = 0; i < this.drones; i++) {
                const a = this.drone(i);
                this.shoot(a.x, a.y, 0, -590, false);
            }
        const list = this.targets()
            .filter((a) => a.hp && a.y > (this.mode ? 0 : 98) && a.y < this.y)
            .sort((a, b) => b.y - a.y);
        for (let i = 0; i < Math.min(this.drones, list.length); i++) {
            const a = list[i];
            if (!a.hp)
                continue;
            this.event('arc', this.drone(i), a);
            if (this.mode)
                this.strike(a, Math.ceil(this.power * 0.55));
            else
                this.breakRock(a, Math.ceil(this.power * 0.55));
            if ((this.module(0) || this.mod('scout')) && i < 2)
                this.cargo[0] += this.mod('scout') ? 2 : 1;
        }
    }
    // A fixed warning gives even the slowest hull time to move out of the fracture.
    riftStorm(dt) {
        const level = this.spec.danger ?? 1;
        if (this.fissure) {
            if ((this.fissure.left -= dt) > 0)
                return;
            const { x, radius } = this.fissure;
            this.fissure = null;
            this.event('blast', { x, y: this.y });
            if (Math.abs(this.x - x) < radius && !this.pulseTime)
                this.hurt();
            this.quake = 4.2 - level * 0.6;
        }
        else if ((this.quake -= dt) <= 0) {
            this.fissure = { x: this.x, left: 1.6 - level * 0.15, radius: 42 + level * 10 };
        }
    }
    tick() {
        if (this.cleared || this.docked)
            return;
        const dt = step;
        for (const k of [
            'invuln',
            'cool',
            'firing',
            'slow',
            'lensTimer',
            'burst',
            'phaseTimer',
            'pulseTime',
            'jam',
            'droneTimer',
        ])
            this[k] = Math.max(0, this[k] - dt);
        this.clock += dt;
        this.time += dt;
        if (this.spec.deep || this.spec.mission === 'rift') {
            const wind = Math.sin(this.clock * 1.2) * dt * 76;
            this.x = clamp(this.x + wind, 19, 381);
            this.tx = clamp(this.tx + wind, 19, 381);
        }
        const speed = (this.mode === 2 ? 535 : this.model === 2 ? 610 : this.model === 1 ? 380 : 445) *
            (this.build === 'bastion' ? 0.82 : 1) *
            (this.slow ? 0.42 : 1) *
            dt;
        const x = this.x;
        this.x += clamp(this.tx - x, -speed, speed);
        this.y += clamp(this.ty - this.y, -speed, speed);
        const dx = Math.abs(x - this.x);
        if (this.mod('overclock') && this.mode !== 2) {
            this.strain = clamp(this.strain + dt * (dx > 1 || this.jam || !this.firing ? -1.4 : 0.25), 0, 1);
            if (this.strain === 1)
                this.jam = 1.3;
        }
        if (this.precision)
            this.focus = clamp(this.focus + (dx > 1 ? -dt * 9 : dt * 0.67), 0, 1);
        if (this.spec.fit[2] === 3) {
            this.meter += dx / 500;
            if (this.meter >= 1) {
                this.burst = 1.45;
                this.meter -= 1;
            }
        }
        if (this.spec.mission === 'rift') {
            this.riftStorm(dt);
            if (this.docked)
                return;
        }
        updateRig(this, dt, x);
        this.escort();
        if (this.mode === 0)
            mine(this, dt);
        else if (this.mode === 2)
            chase(this, dt);
        else
            fight(this, dt);
        if (this.mode === 3 && this.clock >= this.duration && !this.cleared)
            this.dock();
    }
    outcome() {
        const report = this.reward ||
            (this.mode === 2
                ? 'Best chain • ' + this.bestChain
                : this.mode === 0
                    ? 'Survey locks • ' + (this.counter.survey || 0)
                    : this.kills + ' ships down');
        return {
            hull: this.hull,
            drones: this.allies,
            cargo: this.cargo.slice(),
            report,
            met: this.met,
            failed: this.docked,
        };
    }
}
// Only one steer command per fixed step. The same tape restores an interrupted flight.
export function command(g, cmd) {
    const [, x, y] = cmd;
    if (x === -1)
        g.pulse();
    else if (x === -2)
        boost(g);
    else
        g.move(x, y);
}
export function replay(t) {
    const g = new Flight(t.spec);
    let i = 0;
    for (let tick = 0; tick <= t.ticks; tick++) {
        while (t.commands[i]?.[0] === tick)
            command(g, t.commands[i++]);
        if (tick < t.ticks)
            g.tick();
    }
    return g;
}
