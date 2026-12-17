let ctx, enabled = true, last = 0;
export function sound(on) {
    enabled = on;
    if (!on) {
        void ctx?.suspend().catch(() => { });
        return;
    }
    if (!window.AudioContext)
        return;
    try {
        ctx ??= new AudioContext();
    }
    catch {
        return;
    }
    if (ctx.state === 'suspended')
        void ctx.resume().catch(() => { });
}
export function note(f, end = f, vol = 0.04, dur = 0.13, delay = 0, type = 'sine') {
    if (!enabled || !ctx || ctx.state !== 'running')
        return;
    const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
}
export function cue(k) {
    if (k === 'win' || k === 'buy')
        (k === 'win' ? [262, 392, 523, 659, 784, 1046] : [392, 494, 659, 784]).forEach((n, i) => note(n, n, 0.045, 0.44, i * 0.087, 'triangle'));
    else if (k === 'pulse' || k === 'rail')
        note(92, 890, 0.066, 0.4, 0, 'triangle');
    else if (k === 'hurt' || k === 'blast')
        note(k === 'hurt' ? 202 : 119, 35, 0.044, 0.22, 0, 'sawtooth');
    else if (k === 'jump')
        note(64, 538, 0.07, 0.8, 0, 'triangle');
    else if (performance.now() - last > 61) {
        last = performance.now();
        if (k === 'loot' || k === 'rush')
            note(659, 1030, 0.034, 0.17);
        if (k === 'fire' || k === 'cut')
            note(240, 70, 0.016, 0.08);
    }
}
let beat = 0, next = 0;
export function music(z, mode) {
    if (!ctx || !enabled || ctx.state !== 'running' || ctx.currentTime < next)
        return;
    const root = [110, 130.81, 98, 123.47, 146.83, 164.81, 116.54, 82.41, 138.59, 92.5][z];
    const scale = [
        [0, 3, 7, 10, 12, 15],
        [0, 5, 7, 9, 12, 17],
        [0, 1, 5, 7, 12, 13],
    ][z % 3];
    const urgent = mode === 3 || mode === 2;
    next = ctx.currentTime + (urgent ? 0.215 : mode === 1 ? 0.29 : 0.43) + (z % 3) * 0.015;
    if (beat % 4 === 0)
        note(root / 2, root / 2, 0.038, 1.5, 0, 'triangle');
    if (beat % 2 === 0 || urgent) {
        const f = root * 2 ** (scale[(beat * 5 + z + Math.floor(beat / 8)) % 6] / 12);
        note(f, f, 0.019, 0.42);
        note(f * 2, f * 2, 0.009, 0.5, 0.14);
    }
    if (mode && beat % 2 === 0)
        note(102, 37, 0.045, 0.2);
    beat++;
}
