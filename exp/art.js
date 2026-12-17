import { sky, glow } from '../vista.js';
import { vessel, polygon } from '../fleet.js';
import { routes } from './content.js';
import { random } from './world.js';
const aqua = '#68ffef', ice = '#c9deee', gold = '#ffac55', black = '#071328', tau = Math.PI * 2;
const accents = [gold, '#ff7560', '#d094ff', aqua, '#71c1ff', '#ffe898'];
function rect(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
}
function line(c, x, y, u, v, col, width = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = col;
    c.lineWidth = width;
    c.stroke();
}
function ring(c, x, y, a, b, col, width = 1, start = 0, end = tau) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, start, end);
    c.stroke();
}
function block(c, x, y, w, h, col, light = true) {
    const d = Math.min(6, w * 0.24);
    rect(c, x, y, w, h, '#0c1c34');
    rect(c, x + 1, y + 1, w - 2, h - 3, col);
    rect(c, x + 1, y + h * 0.42, w - 2, h * 0.55, '#08162f89');
    polygon(c, [x, y, x + d, y - d, x + w + d, y - d, x + w, y], light ? '#cee4f1' : '#7797ae', black, 0.7);
    polygon(c, [x + w, y, x + w + d, y - d, x + w + d, y + h - d, x + w, y + h], '#253455', black, 0.7);
    if (w > 9) {
        rect(c, x + 2, y + 2, w - 4, 1, '#fff6');
        rect(c, x + 2, y + h - 4, w - 4, 2, black);
    }
}
function truss(c, x, y, n) {
    rect(c, x, y, n * 10, 10, black);
    for (let i = 0; i < n; i++) {
        const p = x + 10 * i;
        line(c, p, y, p + 10, y + 9, '#748fa9', 2);
        line(c, p + 10, y, p, y + 9, '#476387', 1.5);
    }
    for (const v of [0, 9])
        line(c, x, y + v, x + 10 * n, y + v, ice, 1.4);
}
function facility(c, i, lv, t) {
    const col = accents[i];
    block(c, -19, -3, 37, 14, '#4d617d');
    for (let j = -14; j <= 14; j += 7)
        rect(c, j, 2, 4, 2, col);
    if (i === 0 || i === 1) {
        for (let n = 0; n < 3; n++) {
            const h = 18 + (n % 2) * 9 + lv * 1.1, x = -17 + n * 11;
            block(c, x, -h, 9, h - 3, i ? '#b66340' : '#8ba5c4');
            rect(c, x + 1, -h + 6, 7, 3, col);
            rect(c, x + 2, -h - 3, 6, 3, black);
            if (i) {
                glow(c, x + 5, -h, 12, col + 'd0');
                line(c, x + 3, -h - 4, x + 4, -h - 10 - Math.sin(t * 6 + n) * 3, col, 1.5);
            }
        }
    }
    else if (i === 2) {
        c.fillStyle = '#6357b8';
        c.beginPath();
        c.arc(0, -6, 16, Math.PI, tau);
        c.fill();
        for (const w of [9, 16])
            ring(c, 0, -6, w, 16, '#d7cfff', 1.4, Math.PI, tau);
        glow(c, -4, -13, 14, '#f4cbffad');
    }
    else if (i === 3) {
        for (const d of [-1, 1]) {
            block(c, d * 15 - 3, -24, 6, 23, '#66b3bd');
            rect(c, d * 15 - 2, -19, 3, 11, col);
        }
        truss(c, -15, -31, 3);
        line(c, 8, -24, 8, -14 + 3 * Math.sin(t), gold);
        block(c, 4, -15 + 3 * Math.sin(t), 7, 6, gold);
    }
    else if (i === 4) {
        for (let j = 0; j < 3; j++)
            block(c, -17 + j * 11, -11 - (j % 2) * 7, 10, 9, j === 1 ? gold : ice);
    }
    else {
        line(c, 0, 0, 0, -22, ice, 3);
        c.save();
        c.translate(0, -23);
        c.rotate(-0.62 + 0.3 * Math.sin(t));
        ring(c, 0, 0, 17, 10, ice, 4, 0, Math.PI);
        for (const x of [-14, 14])
            line(c, x, 4, 0, -9, ice);
        glow(c, 0, -9, 10, col);
        c.restore();
    }
    const blink = Math.sin(t * 3 + i) > 0;
    if (blink)
        glow(c, -14, 4, 7, col);
}
function station(c, s, t) {
    c.save();
    c.translate(196, 130 + Math.sin(t * 0.67) * 2);
    c.rotate(-0.095);
    glow(c, 0, 3, 131, '#216bafad');
    const rad = 74 + s.levels.filter(Boolean).length * 5;
    for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        truss(c, 21, -2, 11);
        block(c, 104, -6, 14, 19, '#7a92a9');
        for (let i = 0; i < 4; i++) {
            const x = 123 + i * 11;
            rect(c, x, -16, 10, 39, '#102545');
            rect(c, x + 1, -15, 8, 36, '#246299');
            for (let y = -12; y < 22; y += 6)
                line(c, x + 1, y, x + 9, y, '#54b7eb');
            rect(c, x + 1, -15, 1, 36, '#b0ddff');
        }
        rect(c, 120, 1, 48, 3, black);
        rect(c, 120, 2, 48, 1, ice);
        c.restore();
    }
    for (const front of [false, true]) {
        const start = front ? 0 : Math.PI;
        for (let i = 0; i <= 10; i++)
            ring(c, 0, 4 - i, rad, rad * 0.32, i === 10 ? ice : i < 2 ? black : '#273853', i === 10 ? 3 : 4, start, start + Math.PI);
        for (let n = 0; n < 24; n++) {
            const a = ((n / 24 + t * 0.018) % 1) * tau;
            if (a < Math.PI !== front)
                continue;
            ring(c, 0, 1, rad, rad * 0.32, n % 3 === 0 ? gold : aqua, 2, a, a + 0.105);
            if (n % 4 === 0)
                block(c, Math.cos(a) * rad - 5, Math.sin(a) * rad * 0.32 - 6, 10, 12, '#6986a0');
        }
        if (!front) {
            block(c, -22, -41, 44, 84, '#5d7897');
            for (const side of [-1, 1]) {
                block(c, side * 24 - 7, -22, 13, 64, '#c7d4dd');
                rect(c, side * 24 - 6, 8, 11, 11, gold);
            }
            for (let j = 0; j < 4; j++)
                block(c, -15 + j * 8, 37, 7, 12 + (j % 2) * 6, '#334362');
            for (let j = 0; j < 5; j++)
                rect(c, -17, -39 + j * 8, 33, 4, j === 2 ? gold : black);
            for (let j = 0; j < 5; j++)
                rect(c, -16 + j * 7, -31, 4, 2, aqua);
            block(c, -12, -61, 24, 18, '#8ca1b7');
            for (const x of [-8, 1, 8]) {
                const h = x === 1 ? 94 : 75;
                line(c, x, -59, x, -h, ice, 1.5);
                rect(c, x - 1, -h, 3, 3, '#ff8c68');
                glow(c, x, -h, 7, '#ff6950');
            }
            for (const y of [-19, -4, 10]) {
                ring(c, 0, y, 42, 12, black, 9);
                ring(c, 0, y - 3, 42, 12, ice, 3);
                ring(c, 0, y + 1, 42, 12, '#60c6eb', 1.7);
            }
            block(c, -12, -14, 24, 37, '#49617b');
            rect(c, -8, -10, 16, 18, black);
            for (let j = 0; j < 3; j++)
                rect(c, -6, -8 + j * 5, 12, 2, aqua);
            glow(c, 0, 0, 21, '#64fff998');
        }
    }
    for (const [i, [x, y]] of [
        [-84, -13],
        [67, -22],
        [-49, -36],
        [96, 24],
        [-103, 27],
        [42, -43],
    ].entries()) {
        if (!s.levels[i])
            continue;
        line(c, x, y, x * 0.65, 0, '#61839f', 6);
        c.save();
        c.translate(x, y);
        facility(c, i, s.levels[i], t);
        c.restore();
    }
    // Docking arm, articulated elbow and a suspended cargo train.
    line(c, -29, 21, -45, 54, '#7f9db8', 6);
    truss(c, -103, 50, 6);
    for (let i = 0; i < Math.min(5, 1 + Math.floor(s.stock[0] / 40)); i++)
        block(c, -98 + i * 10, 42, 9, 8, i % 2 ? ice : gold);
    c.save();
    c.translate(-104, 45);
    c.rotate(-0.8 + 0.28 * Math.sin(t));
    block(c, -3, -22, 6, 25, gold);
    c.translate(0, -22);
    c.rotate(1.65 + 0.45 * Math.cos(t));
    block(c, -2, -16, 5, 18, '#e2a768');
    c.restore();
    for (let j = 0; j < 2 + s.levels[4]; j++) {
        const a = t * 0.4 + j * 2.35;
        c.save();
        c.translate(163 * Math.cos(a), 70 * Math.sin(a));
        c.rotate(a + 1.55);
        rect(c, -5, -3, 10, 6, ice);
        rect(c, -4, -2, 5, 4, gold);
        glow(c, 6, 0, 6, aqua);
        line(c, 6, 0, 17, 0, '#73dfff9b', 2);
        c.restore();
    }
    c.save();
    // The lower docking arm gains a lit berth for each returning specialist.
    if (s.crew.length) {
        truss(c, 29, 37, 9);
        for (const [n, id] of s.crew.entries()) {
            const x = 39 + n * 17, col = accents[id];
            block(c, x, 43, 13, 14, '#486592');
            rect(c, x + 2, 46, 9, 3, col);
            glow(c, x + 6, 47, 10, col + '9a');
            c.save();
            c.translate(x + 6, 64 + 2 * Math.sin(t + n));
            polygon(c, [0, -9, 6, 5, 0, 3, -6, 5], ice, black, 1);
            polygon(c, [0, -7, 2, 2, -2, 2], col, black, 0.6);
            line(c, 0, 5, 0, 9, col, 1.5);
            c.restore();
        }
    }
    c.translate(68, 36 + Math.sin(t) * 1.5);
    c.rotate(-0.52);
    c.scale(0.56, 0.56);
    ship(c, s, t);
    c.restore();
    c.restore();
}
export function ship(c, s, t) {
    vessel(c, { model: s.fit[0], build: s.rig, mode: 0, paint: s.paint, equipment: s.fit.slice(3) }, t);
}
export function scene(canvas, s, t, view) {
    const c = canvas.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 400, 232);
    if (view === 'station')
        station(c, s, t);
    else {
        c.save();
        c.translate(200, 115);
        for (let i = 0; i < 3; i++) {
            c.rotate(t * 0.1 + i * 2);
            ring(c, 0, 0, 90 + i * 10, 90 + i * 10, '#74e6ff4d', 1.4, 0, 2.2);
        }
        c.restore();
        for (const d of [-1, 1]) {
            c.save();
            c.translate(200, 115);
            c.scale(d, 1);
            truss(c, 102, 0, 10);
            block(c, 104, -27, 17, 65, '#455876');
            rect(c, 105, -19, 2, 47, aqua);
            line(c, 88, -22, 105, -6, ice, 1);
            line(c, 87, 34, 112, 12, ice, 1);
            c.restore();
        }
        c.translate(200, 106 + Math.sin(t * 1.6) * 3);
        c.scale(2.9, 2.9);
        ship(c, s, t);
    }
}
export function backdrop(canvas, z) {
    const c = canvas.getContext('2d');
    canvas.width = 900;
    canvas.height = 1800;
    c.scale(2.25, 2.25);
    sky(c, 400, 800, true, z + 1);
    const hue = '#' + routes[z][4];
    const ran = random(z + 75);
    c.translate(360, 118);
    c.rotate(-0.36);
    glow(c, 0, 0, 189, hue + '54');
    ring(c, 0, 0, 160, 23, hue + '6a', 4);
    c.beginPath();
    c.arc(0, 0, 102, 0, tau);
    c.clip();
    const grad = c.createRadialGradient(-89, -68, 11, -48, -40, 123);
    grad.addColorStop(0, '#eafaff');
    grad.addColorStop(0.3, hue);
    grad.addColorStop(0.69, '#35538a');
    grad.addColorStop(1, '#07112b');
    c.fillStyle = grad;
    c.fillRect(-110, -110, 220, 220);
    for (let i = 0; i < 90; i++) {
        const y = ran() * 204 - 102;
        line(c, -110, y, 110, y + 13, ran() > 0.5 ? '#040e3430' : '#e3f7ff21', ran() * 6);
    }
}
