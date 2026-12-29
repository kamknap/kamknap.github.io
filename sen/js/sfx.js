// Dźwięki tworzone na żywo w Web Audio. Żadnych plików do pobierania.
let ac = null, noise = null;
/** Przeglądarka pozwala grać dopiero po dotknięciu ekranu, więc wołamy to przy każdym stuknięciu. */
export function unlock() { try {
    ac ??= new AudioContext();
    if (ac.state !== 'running')
        void ac.resume();
}
catch {
    ac = null;
} }
const ready = () => ac && ac.state === 'running' ? ac : null;
function rustle(at, len, from, to, vol) {
    const c = ready();
    if (!c)
        return;
    if (!noise) {
        noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++)
            d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + .01 + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noise;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = .8;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + len * .3);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f).connect(g).connect(c.destination);
    s.start(t, Math.random() * .5);
    s.stop(t + len + .05);
}
/** Ton dzwonka: kilka alikwotów, które gasną z różną prędkością. */
function bell(at, hz, vol, len) {
    const c = ready();
    if (!c)
        return;
    for (const [mul, v, l] of [[1, 1, 1], [2, .35, .6], [2.76, .16, .4], [5.4, .05, .2]]) {
        const t = c.currentTime + .01 + at, o = c.createOscillator(), g = c.createGain();
        o.frequency.value = hz * mul;
        g.gain.setValueAtTime(.0001, t);
        g.gain.linearRampToValueAtTime(vol * v, t + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t + len * l);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + len * l + .05);
    }
}
export const sfx = {
    draw: () => rustle(0, .24, 1600, 4200, .16),
    toss: () => { rustle(0, .2, 3400, 1300, .15); rustle(.15, .07, 700, 400, .12); },
    flip: () => rustle(0, .11, 2400, 5000, .1),
    mix: () => { for (let i = 0; i < 6; i++)
        rustle(i * .07, .09, 1500 + i * 250, 3600, .1); },
    peek: () => { bell(0, 1175, .05, .9); bell(.09, 1568, .04, .9); },
    swap: () => { rustle(0, .4, 700, 2600, .13); bell(.1, 880, .04, .8); },
    turn: () => { bell(0, 659, .12, 1.1); bell(.16, 988, .1, 1.3); },
    wake: () => { [523, 659, 784, 1047, 784, 1319].forEach((h, i) => bell(i * .2, h, .13, 2.2)); }
};
