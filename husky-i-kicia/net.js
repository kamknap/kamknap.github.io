// Łączność. Online: szyfrowane wiadomości przez kilka darmowych przekaźników MQTT naraz.
// Bez internetu: bezpośrednie WebRTC w jednej sieci Wi-Fi, parowanie kodami QR.
const enc = new TextEncoder(), dec = new TextDecoder();
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const brokers = () => { try { return JSON.parse(localStorage.hk_brokers) } catch { return BROKERS } };
export const rid = (n = 8) => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => a[x % 32]).join(''); };

const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(head, body) {
  const len = []; let n = body.length;
  do { let d = n % 128; n = n >> 7; len.push(n ? d | 128 : d); } while (n);
  const out = new Uint8Array(1 + len.length + body.length); out.set([head, ...len]); out.set(body, 1 + len.length); return out;
}
class Mqtt {
  constructor(url, topic, onmsg, onstate) { Object.assign(this, { url, topic, onmsg, onstate, up: false, wait: 1000 }); this.open(); }
  open() {
    if (this.dead) return;
    clearTimeout(this.retry);
    let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch { return this.again(); }
    this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0); this.seen = Date.now();
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('hk' + rid(16))]));
    ws.onmessage = e => { if (this.ws === ws) this.feed(new Uint8Array(e.data)); };
    ws.onclose = () => { if (this.ws === ws) this.again(); };
    clearInterval(this.beat);
    this.beat = setInterval(() => {
      if (Date.now() - this.seen > (this.up ? 35000 : 10000)) this.kick();
      else if (this.up && ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0]));
    }, 12000);
  }
  again() { this.set(false); clearInterval(this.beat); if (this.dead) return; clearTimeout(this.retry); this.retry = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 2, 15000); }
  kick() { const w = this.ws; this.ws = null; try { w.close(); } catch {} this.set(false); this.wait = 1000; this.open(); }
  set(v) { if (this.up !== v) { this.up = v; this.onstate(); } }
  feed(d) {
    this.seen = Date.now();
    const b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); let p = 0;
    while (p + 2 <= b.length) {
      let q = p + 1, n = 0, m = 1, x;
      do { x = b[q++]; if (x === undefined) break; n += (x & 127) * m; m *= 128; } while (x & 128);
      if (x === undefined || q + n > b.length) break;
      const type = b[p] >> 4, body = b.subarray(q, q + n); p = q + n;
      if (type === 2) { if (body[1] === 0) this.ws.send(packet(0x82, [0, 1, ...str(this.topic), 0])); else return this.kick(); }
      if (type === 9) { this.wait = 1000; this.set(true); }
      if (type === 3) this.onmsg(body.slice(2 + (body[0] << 8) + body[1]));   // QoS 0: bez numeru pakietu
    }
    this.buf = b.slice(p);
  }
  send(topic, data) { if (this.up && this.ws.readyState === 1) this.ws.send(packet(0x30, [...str(topic), ...data])); }
  close() { this.dead = true; clearTimeout(this.retry); clearInterval(this.beat); try { this.ws.close(); } catch {} }
}

// Pokój: ten sam kod daje ten sam temat i klucz. Przekaźnik widzi tylko szyfrogram.
export class Room {
  constructor(code, me, onmsg, onstate) { Object.assign(this, { code, me, onmsg, onstate: onstate || (() => {}), seen: new Set(), links: [] }); }
  async open() {
    const base = await crypto.subtle.importKey('raw', enc.encode(this.code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('husky-i-kicia'), iterations: 150000 }, base, 384));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.topic = 'husky-kicia/' + [...bits.slice(32)].map(x => x.toString(16).padStart(2, '0')).join('');
    if (this.dead) return;
    this.links = brokers().map(u => new Mqtt(u, this.topic + '/' + this.me, d => this.got(d), () => this.onstate(this.up)));
  }
  get up() { return this.links.filter(l => l.up).length; }
  async send(to, msg) {
    if (!this.key) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)), body = enc.encode(JSON.stringify({ ...msg, from: this.me, id: rid(10) }));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, body));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    this.links.forEach(l => l.send(this.topic + '/' + to, out));
  }
  async got(d) {
    let m; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key, d.slice(12)))); } catch { return; }
    if (this.seen.has(m.id)) return;
    this.seen.add(m.id); if (this.seen.size > 400) this.seen.delete(this.seen.values().next().value);
    this.onmsg(m);
  }
  wake() { this.links.forEach(l => { if (!l.up || Date.now() - l.seen > 15000) l.kick(); }); }
  close() { this.dead = true; this.links.forEach(l => l.close()); }
}

// --- WebRTC bez serwera ---
const b64 = h => btoa(String.fromCharCode(...h.split(':').map(x => parseInt(x, 16))));
const hex = b => [...atob(b)].map(c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
function pack(kind, sdp) {
  const f = r => (sdp.match(r) || [])[1] || '';
  const c = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => m[1] + ' ' + m[2]);
  const v4 = c.filter(x => !x.includes(':')), v6 = c.filter(x => x.includes(':') && !/^fe80/i.test(x));
  return ['HK1' + kind, f(/a=ice-ufrag:(\S+)/), f(/a=ice-pwd:(\S+)/), b64(f(/a=fingerprint:sha-256 (\S+)/i)), f(/a=mid:(\S+)/), [...v4.slice(0, 5), ...v6.slice(0, 2)].join(';')].join(',');
}
function unpack(kind, txt) {
  const p = String(txt).trim().split(',');
  if (p[0] !== 'HK1' + kind || p.length !== 6 || !p[5] || p.some(x => /[\r\n]/.test(x))) return null;
  const cands = p[5].split(';').map((c, i) => `a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${c} typ host generation 0\r\n`).join('');
  return `v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE ${p[4]}\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\n${cands}a=end-of-candidates\r\na=ice-ufrag:${p[1]}\r\na=ice-pwd:${p[2]}\r\na=fingerprint:sha-256 ${hex(p[3])}\r\na=setup:${kind === 'O' ? 'actpass' : 'active'}\r\na=mid:${p[4]}\r\na=sctp-port:5000\r\na=max-message-size:262144\r\n`;
}
const gathered = pc => new Promise(ok => {
  if (pc.iceGatheringState === 'complete') return ok();
  pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok()); setTimeout(ok, 4000);
});
export class Direct {
  constructor(onmsg, onstate) { this.onmsg = onmsg; this.onstate = onstate; this.pc = new RTCPeerConnection({ iceServers: [] }); this.pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(this.pc.connectionState)) this.set(false, this.pc.connectionState); }; }
  set(up, why) { this.up = up; this.onstate(up, why); }
  wire(ch) { this.ch = ch; ch.onopen = () => this.set(true); ch.onclose = () => this.set(false, 'closed'); ch.onmessage = e => { try { this.onmsg(JSON.parse(e.data)); } catch (x) { console.error(x); } }; }
  async offer() { this.wire(this.pc.createDataChannel('gra')); await this.pc.setLocalDescription(await this.pc.createOffer()); await gathered(this.pc); return pack('O', this.pc.localDescription.sdp); }
  async answer(txt) {
    const sdp = unpack('O', txt); if (!sdp) throw Error('kod');
    this.pc.ondatachannel = e => this.wire(e.channel);
    await this.pc.setRemoteDescription({ type: 'offer', sdp }); await this.pc.setLocalDescription(await this.pc.createAnswer()); await gathered(this.pc);
    return pack('A', this.pc.localDescription.sdp);
  }
  async accept(txt) { const sdp = unpack('A', txt); if (!sdp) throw Error('kod'); await this.pc.setRemoteDescription({ type: 'answer', sdp }); }
  send(m) { if (this.ch?.readyState === 'open') this.ch.send(JSON.stringify(m)); }
  close() { this.onstate = () => {}; try { this.pc.close(); } catch {} }
}
