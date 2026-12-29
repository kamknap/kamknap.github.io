// Łączność przez darmowe, publiczne przekaźniki MQTT (kilka naraz, wystarczy że działa jeden).
// Dwie warstwy szyfrowania:
//  1. klucz pokoju z kodu zaproszenia: przekaźnik nie wie, co przesyła;
//  2. osobny klucz ECDH dla każdej pary gospodarz-gracz: inny gracz, choć zna kod, nie odczyta cudzych kart.
const enc = new TextEncoder(), dec = new TextDecoder();
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const brokers = () => { try {
    return JSON.parse(localStorage.sen_brokers);
}
catch {
    return BROKERS;
} };
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez I, O, 0 i 1, żeby nie mylić przy przepisywaniu
export const rid = (n = 6) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => ABC[x % 32]).join('');
export const cleanCode = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const b64 = (b) => btoa(String.fromCharCode(...b));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// --- MQTT 3.1.1, tylko to, co potrzebne ---
const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(head, body) {
    const len = [];
    let n = body.length;
    do {
        const d = n % 128;
        n >>= 7;
        len.push(n ? d | 128 : d);
    } while (n);
    const out = new Uint8Array(1 + len.length + body.length);
    out.set([head, ...len]);
    out.set(body, 1 + len.length);
    return out;
}
class Mqtt {
    url;
    topic;
    onmsg;
    onstate;
    up = false;
    seen = 0;
    ws = null;
    buf = new Uint8Array(0);
    wait = 1000;
    dead = false;
    retry;
    beat;
    constructor(url, topic, onmsg, onstate) {
        this.url = url;
        this.topic = topic;
        this.onmsg = onmsg;
        this.onstate = onstate;
        this.open();
    }
    open() {
        if (this.dead)
            return;
        clearTimeout(this.retry);
        clearInterval(this.beat);
        let ws;
        try {
            ws = new WebSocket(this.url, 'mqtt');
        }
        catch {
            return this.again();
        }
        this.ws = ws;
        ws.binaryType = 'arraybuffer';
        this.buf = new Uint8Array(0);
        this.seen = Date.now();
        ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('sen' + rid(16))]));
        ws.onmessage = e => { if (this.ws === ws)
            this.feed(new Uint8Array(e.data)); };
        ws.onclose = () => { if (this.ws === ws)
            this.again(); };
        this.beat = setInterval(() => {
            if (Date.now() - this.seen > (this.up ? 35000 : 10000))
                this.kick();
            else if (this.up && ws.readyState === 1)
                ws.send(new Uint8Array([0xc0, 0]));
        }, 12000);
    }
    again() { this.set(false); clearInterval(this.beat); if (this.dead)
        return; clearTimeout(this.retry); this.retry = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 2, 15000); }
    kick() { const w = this.ws; this.ws = null; try {
        w?.close();
    }
    catch { /* już zamknięte */ } this.set(false); this.wait = 1000; this.open(); }
    set(v) { if (this.up !== v) {
        this.up = v;
        this.onstate();
    } }
    feed(d) {
        this.seen = Date.now();
        const b = new Uint8Array(this.buf.length + d.length);
        b.set(this.buf);
        b.set(d, this.buf.length);
        let p = 0;
        while (p + 2 <= b.length) {
            let q = p + 1, n = 0, m = 1, x;
            do {
                x = b[q++];
                if (x === undefined)
                    break;
                n += (x & 127) * m;
                m *= 128;
            } while (x & 128);
            if (x === undefined || q + n > b.length)
                break;
            const type = b[p] >> 4, body = b.slice(q, q + n);
            p = q + n;
            if (type === 2) {
                if (body[1] !== 0)
                    return this.kick();
                this.ws.send(packet(0x82, [0, 1, ...str(this.topic), 0]));
            }
            if (type === 9) {
                this.wait = 1000;
                this.set(true);
            }
            if (type === 3)
                this.onmsg(body.slice(2 + (body[0] << 8) + body[1])); // QoS 0, więc bez numeru pakietu
        }
        this.buf = b.slice(p);
    }
    send(topic, data) { if (this.up && this.ws?.readyState === 1)
        this.ws.send(packet(0x30, [...str(topic), ...data])); }
    close() { this.dead = true; clearTimeout(this.retry); clearInterval(this.beat); try {
        this.ws?.close();
    }
    catch { /* już zamknięte */ } }
}
// --- szyfrowanie ---
async function seal(key, o) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(o))));
    const out = new Uint8Array(12 + ct.length);
    out.set(iv);
    out.set(ct, 12);
    return out;
}
async function unseal(key, d) {
    try {
        return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12))));
    }
    catch {
        return null;
    }
}
const EC = { name: 'ECDH', namedCurve: 'P-256' };
export async function newKeys() {
    const k = await crypto.subtle.generateKey(EC, true, ['deriveKey']);
    return { priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))) };
}
export async function idOf(pub) {
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(pub)))].slice(0, 12).map(x => ABC[x % 32]).join('');
}
async function pairKey(mine, pub) {
    const a = await crypto.subtle.importKey('jwk', mine.priv, EC, false, ['deriveKey']), b = await crypto.subtle.importKey('raw', unb64(pub), EC, false, []);
    return crypto.subtle.deriveKey({ name: 'ECDH', public: b }, a, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
class Room {
    code;
    me;
    onwire;
    onstate;
    links = [];
    key;
    topic = '';
    seen = new Set();
    dead = false;
    constructor(code, me, onwire, onstate) {
        this.code = code;
        this.me = me;
        this.onwire = onwire;
        this.onstate = onstate;
    }
    async open() {
        const base = await crypto.subtle.importKey('raw', enc.encode(this.code), 'PBKDF2', false, ['deriveBits']);
        const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('sen-gra'), iterations: 150000 }, base, 384));
        this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
        this.topic = 'sen-gra/' + [...bits.slice(32)].map(x => x.toString(16).padStart(2, '0')).join('');
        if (this.dead)
            return;
        this.links = brokers().map(u => new Mqtt(u, `${this.topic}/${this.me}`, d => this.got(d), () => this.onstate()));
    }
    get up() { return this.links.filter(l => l.up).length; }
    async send(to, m) {
        if (!this.key || !this.up)
            return;
        const d = await seal(this.key, { ...m, from: this.me, id: rid(10) });
        this.links.forEach(l => l.send(`${this.topic}/${to}`, d));
    }
    async got(d) {
        const m = await unseal(this.key, d);
        if (!m || typeof m.from !== 'string' || this.seen.has(m.id))
            return; // ta sama wiadomość przychodzi z kilku przekaźników
        this.seen.add(m.id);
        if (this.seen.size > 500)
            this.seen.delete(this.seen.values().next().value);
        this.onwire(m);
    }
    wake() { this.links.forEach(l => { if (!l.up || Date.now() - l.seen > 15000)
        l.kick(); }); }
    close() { this.dead = true; this.links.forEach(l => l.close()); }
}
/** Końcówka gospodarza: rozmawia z każdym graczem jego własnym kluczem. */
export class HostLink {
    keys;
    onmsg;
    room;
    peers = new Map();
    constructor(code, keys, onmsg, onstate) {
        this.keys = keys;
        this.onmsg = onmsg;
        this.room = new Room(code, 'host', m => this.wire(m), onstate);
        this.room.open();
    }
    async wire(m) {
        if (m.pk) {
            if (await idOf(m.pk) !== m.from)
                return; // nie da się podszyć pod cudzy identyfikator
            if (!this.peers.has(m.from)) {
                try {
                    this.peers.set(m.from, { key: await pairKey(this.keys, m.pk), last: 0 });
                }
                catch {
                    return;
                }
            }
            return this.room.send(m.from, { pk: this.keys.pub });
        }
        const p = this.peers.get(m.from);
        if (!p)
            return this.room.send(m.from, { ask: 1 });
        const x = m.box && await unseal(p.key, unb64(m.box));
        if (!x || typeof x.n !== 'number' || x.n <= p.last)
            return;
        p.last = x.n;
        this.onmsg(m.from, x.m);
    }
    async send(gid, m) { const p = this.peers.get(gid); if (p)
        this.room.send(gid, { box: b64(await seal(p.key, { m })) }); }
    get up() { return this.room.up; }
    wake() { this.room.wake(); }
    close() { this.room.close(); }
}
/** Końcówka gracza. Zapamiętuje klucz gospodarza z pierwszego spotkania. */
export class GuestLink {
    keys;
    hostPub;
    onmsg;
    onready;
    room;
    key = null;
    n = 0;
    constructor(code, gid, keys, hostPub, onmsg, onready, onstate) {
        this.keys = keys;
        this.hostPub = hostPub;
        this.onmsg = onmsg;
        this.onready = onready;
        this.room = new Room(code, gid, m => this.wire(m), () => { this.hello(); onstate(); });
        this.room.open();
    }
    hello() { this.room.send('host', { pk: this.keys.pub }); }
    async wire(m) {
        if (m.from !== 'host')
            return;
        if (m.ask)
            return this.hello();
        if (m.pk) {
            if (this.hostPub && m.pk !== this.hostPub)
                return;
            try {
                this.key = await pairKey(this.keys, m.pk);
            }
            catch {
                return;
            }
            this.hostPub = m.pk;
            return this.onready();
        }
        const x = this.key && m.box && await unseal(this.key, unb64(m.box));
        if (x)
            this.onmsg(x.m);
    }
    async send(m) {
        if (!this.key)
            return this.hello();
        const n = this.n = Math.max(Date.now(), this.n + 1);
        this.room.send('host', { box: b64(await seal(this.key, { n, m })) });
    }
    get up() { return this.room.up; }
    wake() { this.room.wake(); }
    close() { this.room.close(); }
}
