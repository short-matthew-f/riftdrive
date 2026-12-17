import { renderer } from '../render.js';
import { Flight, command, replay, step } from './flight.js';
import { title } from './world.js';
import { gear, rooms } from './content.js';
import { cue, music } from './audio.js';
import { clamp } from './world.js';
const el = (id) => document.getElementById(id);
const set = (id, text) => {
    if (el(id).textContent !== text)
        el(id).textContent = text;
};
const controls = {
    ArrowLeft: [-1, 0],
    KeyA: [-1, 0],
    ArrowRight: [1, 0],
    KeyD: [1, 0],
    ArrowUp: [0, -1],
    KeyW: [0, -1],
    ArrowDown: [0, 1],
    KeyS: [0, 1],
};
const sum = (a) => a.reduce((x, y) => x + y, 0);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export class Pilot {
    t;
    ghost;
    cargo;
    end;
    pause;
    view = el('view');
    art = renderer(this.view);
    g;
    active = false;
    time = 0;
    cursor = 0;
    acc = 0;
    freeze = 0;
    notice = 0;
    keys = new Set();
    anchor = null;
    abort = new AbortController();
    constructor(t, ghost, cargo, end, pause) {
        this.t = t;
        this.ghost = ghost;
        this.cargo = cargo;
        this.end = end;
        this.pause = pause;
        this.g = ghost ? new Flight(t.spec) : replay(t);
        const g = this.g;
        el('flight').hidden = false;
        el('deck').hidden = true;
        this.art.resize(g.sector);
        this.art.fx('phase');
        g.event = (k, p, n) => {
            if (k === 'message') {
                set('toast', String(p));
                el('toast').hidden = false;
                this.notice = 1.45;
            }
            else {
                this.art.fx(k, p, n);
                cue(k);
                if ((k === 'blast' || k === 'hurt') && !reduced.matches)
                    this.freeze = k === 'hurt' ? 0.11 : 0.036;
            }
        };
        set('room', title(t.spec.key, g.zone));
        set('reactor', gear[2][t.spec.fit[2]][0]);
        el('toast').hidden = true;
        el('boost').hidden = g.mode !== 2;
        el('pulse').hidden = ghost;
        if (ghost)
            el('boost').hidden = true;
        this.input();
        this.draw(0);
    }
    send(x, y = 0) {
        if (!this.active || this.ghost || this.g.cleared || this.g.docked)
            return;
        if ((x === -1 && this.g.cool) ||
            (x === -2 && (this.g.mode !== 2 || this.g.boost < 1 || this.g.boostTime)))
            return;
        const a = [this.t.ticks, Math.round(x < 0 ? x : clamp(x, 19, 381)), Math.round(clamp(y, 0, 540))];
        const log = this.t.commands, last = log.at(-1);
        if (last && x >= 0 && last[0] === a[0] && last[1] >= 0)
            log.pop();
        log.push(a);
        command(this.g, a);
    }
    input() {
        const view = this.view, opts = { signal: this.abort.signal };
        view.addEventListener('pointerdown', (e) => {
            if (!this.active || this.anchor || this.ghost || e.button !== 0)
                return;
            view.setPointerCapture(e.pointerId);
            this.anchor = {
                x: e.clientX,
                y: e.clientY,
                tx: this.g.x,
                ty: this.g.y,
                id: e.pointerId,
                drag: false,
            };
        }, opts);
        view.addEventListener('pointermove', (e) => {
            const a = this.anchor;
            if (!a || a.id !== e.pointerId)
                return;
            const dx = e.clientX - a.x, dy = e.clientY - a.y;
            if (!a.drag && Math.hypot(dx, dy) < 5)
                return;
            a.drag = true;
            this.send(Math.max(0, a.tx + (dx * 448) / view.clientWidth), a.ty + (dy * 550) / view.clientHeight);
        }, opts);
        view.addEventListener('pointerup', (e) => {
            const a = this.anchor;
            if (!a || a.id !== e.pointerId)
                return;
            if (!a.drag)
                this.send(Math.max(0, ((e.clientX - view.getBoundingClientRect().left) * 400) / view.clientWidth), this.g.y);
            this.anchor = null;
        }, opts);
        view.addEventListener('lostpointercapture', (e) => {
            if (e.pointerId === this.anchor?.id)
                this.anchor = null;
        }, opts);
        for (const [i, id] of ['pulse', 'boost'].entries()) {
            el(id).addEventListener('pointerdown', (e) => {
                e.preventDefault();
                this.send(-1 - i);
            }, opts);
            el(id).addEventListener('click', (e) => {
                if (e.detail === 0)
                    this.send(-1 - i);
            }, opts);
        }
        el('pause').addEventListener('click', this.pause, opts);
        window.addEventListener('keydown', (e) => {
            if (!this.active)
                return;
            if (e.code === 'Escape' || e.code === 'KeyP') {
                e.preventDefault();
                this.pause();
                return;
            }
            if (controls[e.code] || e.code === 'Space' || e.key === 'Shift') {
                e.preventDefault();
                if (e.repeat)
                    return;
                if (controls[e.code])
                    this.keys.add(e.code);
                else
                    this.send(e.code === 'Space' ? -1 : -2);
            }
        }, opts);
        window.addEventListener('keyup', (e) => this.keys.delete(e.code), opts);
        window.addEventListener('resize', () => {
            this.art.resize(this.g.sector);
            this.draw(0);
        }, opts);
    }
    stop() {
        this.active = false;
        this.keys.clear();
        this.anchor = null;
    }
    dispose() {
        this.stop();
        this.abort.abort();
        el('flight').hidden = true;
    }
    hint() {
        const g = this.g;
        if (this.ghost)
            return 'Flight recorder • 2× replay';
        if (g.fissure)
            return 'Rift strike • Leave the violet lane';
        if (g.spec.mission && !g.mode)
            return (g.counter.machine ?? 0) >= g.salvageGoal
                ? 'Gears secured • Survive to keep the haul'
                : 'Cut gears • ' + (g.counter.machine ?? 0) + '/' + g.salvageGoal + ' recovered • Avoid blasts';
        if (g.mode === 2 && g.spec.stage !== 6)
            return 'Chain 5 clean passes • Best ' + g.bestChain + ' • Boost to phase';
        if (g.strain > 0.7 || (g.jam && g.mode))
            return 'Overclock • Move to vent ' + Math.round(g.strain * 100) + '% heat';
        if (g.spec.deep && g.clock < 3)
            return 'Deep orbit • Counter the crosswind';
        if (g.mode === 3)
            return g.bossStage ? 'Hold the cutter over the exposed core' : 'Break both wings • Dodge red sights';
        const job = g.contract;
        if (job)
            return (job.name +
                ' ' +
                job.count +
                '/' +
                job.need +
                ' • ' +
                (job.count >= job.need
                    ? 'Bonus secured'
                    : job.stat === 'machine'
                        ? 'Cut gears, avoid blasts'
                        : job.stat === 'cobalt'
                            ? 'Chain the blue deposits'
                            : 'Hold gold lanes'));
        if (g.mark)
            return 'Hold the gold lane • ' + (g.mod('yield') ? 18 : 6) + ' copper';
        if (g.jam)
            return 'Beam cooling • Find an open lane';
        if (!g.mode && g.clock < 5 && g.key === 'harvest')
            return 'Tap a lane or drag to fly • Pulse breaks ore';
        if (g.mode === 1)
            return g.protect
                ? 'Protect the relay • ' + g.ally.hp + ' / 7 hull'
                : g.key === 'rescue'
                    ? 'Catch green pods • ' + g.saved + ' / 3'
                    : 'Break the squadron • ' + g.kills + ' / 12 kills';
        return rooms[g.key][2];
    }
    draw(dt) {
        const g = this.g;
        const remain = g.mode === 3
            ? Math.round((1 - g.progress) * 100) + '% · ' + Math.ceil(g.duration - g.clock) + 's'
            : Math.max(0, Math.ceil(g.duration - g.clock)) + 's';
        set('distance', (this.ghost
            ? 'Replay'
            : g.spec.mission === 'lead'
                ? 'Distress call'
                : g.spec.mission === 'rift'
                    ? 'Rift ' + g.spec.danger
                    : 'Leg ' + (g.spec.stage + 1) + ' / 7') +
            ' · ' +
            remain);
        el('progress').style.width = 100 * g.progress + '%';
        set('tip', this.hint());
        set('hp', g.hull + '/' + g.maxHull + (g.armor ? ' +' + g.armor : ''));
        el('hp').style.color = g.hull < 3 ? '#ff8371' : '';
        set('cargo', String(this.cargo + sum(g.cargo)));
        set('energy', [
            Math.round(g.meter * 6) + ' / 6',
            g.drones + ' drones',
            g.drones + ' drones',
            Math.round(g.meter * 100) + '%',
        ][g.spec.fit[2]]);
        const p = el('pulse'), b = el('boost');
        p.disabled = g.cool > 0;
        b.disabled = g.boost < 1 || !!g.boostTime;
        p.style.setProperty('--charge', Math.round(100 * (1 - g.cool / g.reload)) + '%');
        b.style.setProperty('--charge', Math.round(100 * g.boost) + '%');
        set('pulse', g.cool ? 'Pulse · ' + Math.ceil(g.cool) + 's' : g.model === 2 && !g.extraCharge ? 'Pulse ×2' : 'Pulse');
        set('boost', g.boostTime ? 'Boosting' : g.boost < 1 ? 'Boost ' + Math.floor(g.boost * 100) + '%' : 'Boost');
        this.art.draw(g, dt, this.g.time);
    }
    frame(dt) {
        if (!this.active)
            return;
        const g = this.g, t = this.t;
        this.notice -= dt;
        if (this.notice <= 0)
            el('toast').hidden = true;
        music(g.zone, g.mode);
        this.freeze -= dt;
        if (this.freeze <= 0)
            this.acc += dt * (this.ghost ? 2 : 1);
        while (this.acc >= step && this.freeze <= 0) {
            this.acc -= step;
            if (this.ghost) {
                while (t.commands[this.cursor]?.[0] === this.time)
                    command(g, t.commands[this.cursor++]);
                if (this.time >= t.ticks) {
                    this.end(g.outcome());
                    return;
                }
                this.time++;
            }
            else
                for (const k of this.keys) {
                    const [x, y] = controls[k];
                    this.send(g.tx + x * 6, g.ty + y * 6);
                }
            g.tick();
            if (!this.ghost)
                t.ticks++;
            if (g.docked || g.cleared) {
                this.end(g.outcome());
                return;
            }
        }
        this.draw(dt);
    }
}
