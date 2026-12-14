'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const ayarlar = require('./ayar');

const PORT = Number(process.env.PORT) || 3000;
const SIFRE = process.env.PANEL_SIFRE || '';
const PUBLIC = path.join(__dirname, '..', 'public');
const SURUM = Date.now().toString(36);
// Fiyatları sunucu değil ekranın tarayıcısı Harem'den alır (Harem sunucu IP'lerini engelliyor).
// Sunucu yalnızca sayfayı ve fiyat kurallarını dağıtır.
let ayar = ayarlar.oku();
function ekran() {
  return { surum: SURUM, ayar: { dukkan: ayar.dukkan, urunler: ayar.urunler.filter((u) => u.goster) } };
}

/* --- panel oturumu --- */
const GUN = 24 * 3600_000;
const anahtar = crypto.createHash('sha256').update('oturum:' + SIFRE).digest();
const imza = (s) => crypto.createHmac('sha256', anahtar).update(s).digest('base64url');
const ozet = (s) => crypto.createHash('sha256').update(s).digest();
const esit = (a, b) => crypto.timingSafeEqual(ozet(a), ozet(b));
function oturumVar(req) {
  const m = /(?:^|;\s*)oturum=(\d+)\.([\w-]+)/.exec(req.headers.cookie || '');
  return !!(SIFRE && m && Number(m[1]) > Date.now() && esit(m[2], imza(m[1])));
}
const denemeler = new Map();
function ip(req) {
  const x = process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-for'];
  return x ? x.split(',').pop().trim() : req.socket.remoteAddress;
}
function ayniSite(req) {
  if (!req.headers.origin) return true;
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}

function json(res, kod, v, ek) {
  res.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...ek });
  res.end(JSON.stringify(v));
}
async function govde(req) {
  let n = 0; const p = [];
  for await (const c of req) { n += c.length; if (n > 100_000) throw Object.assign(new Error('İstek çok büyük'), { gecersiz: true }); p.push(c); }
  try { return JSON.parse(Buffer.concat(p).toString('utf8')); } catch { throw Object.assign(new Error('Geçersiz istek'), { gecersiz: true }); }
}
const SAYFA = { '/': 'index.html', '/panel': 'panel.html' };
const BETIK = { '/motor.js': 'motor.js', '/harem.js': 'harem.js' };

async function yonlendir(req, res) {
  const yol = req.url.split('?')[0];
  if (req.method === 'GET' && SAYFA[yol]) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', ...(yol === '/panel' ? { 'X-Frame-Options': 'DENY' } : {}) });
    return fs.createReadStream(path.join(PUBLIC, SAYFA[yol])).pipe(res);
  }
  if (req.method === 'GET' && BETIK[yol]) {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    return fs.createReadStream(path.join(PUBLIC, BETIK[yol])).pipe(res);
  }
  if (yol === '/saglik') return json(res, 200, { sunucu: 'calisiyor', bagliEkran: wss.clients.size, not: 'Fiyatları ekranın tarayıcısı Harem’den alır' });
  if (req.method === 'POST' && !ayniSite(req)) return json(res, 403, { hata: 'İzin yok' });
  if (req.method === 'POST' && yol === '/api/giris') {
    if (!SIFRE) return json(res, 503, { hata: 'Panel şifresi tanımlı değil' });
    const simdi = Date.now(), k = ip(req);
    const d = (denemeler.get(k) || []).filter((t) => simdi - t < 15 * 60_000);
    if (d.length >= 10) return json(res, 429, { hata: 'Çok fazla deneme. 15 dakika sonra tekrar deneyin.' });
    const b = await govde(req);
    if (!esit(String((b && b.sifre) || ''), SIFRE)) {
      if (denemeler.size > 1000) denemeler.clear();
      denemeler.set(k, [...d, simdi]);
      return json(res, 401, { hata: 'Şifre yanlış' });
    }
    denemeler.delete(k);
    const bitis = String(simdi + 30 * GUN);
    const guvenli = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    return json(res, 200, { tamam: true }, { 'Set-Cookie': `oturum=${bitis}.${imza(bitis)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${30 * 24 * 3600}${guvenli}` });
  }
  if (yol.startsWith('/api/')) {
    if (!oturumVar(req)) return json(res, 401, { hata: 'Giriş gerekli' });
    if (req.method === 'GET' && yol === '/api/ayar') return json(res, 200, ayar);
    if (req.method === 'POST' && yol === '/api/ayar') {
      ayar = ayarlar.kaydet(await govde(req));
      yayinla();
      return json(res, 200, ayar);
    }
  }
  json(res, 404, { hata: 'Bulunamadı' });
}

const server = http.createServer((req, res) => {
  yonlendir(req, res).catch((e) => {
    if (!e.gecersiz) console.error(e);
    if (!res.headersSent) json(res, e.gecersiz ? 400 : 500, { hata: e.gecersiz ? e.message : 'Sunucu hatası' });
  });
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
wss.on('connection', (c) => { c.on('error', () => {}); c.send(JSON.stringify(ekran())); });

// Kurallar değişince hemen, yoksa 20 sn'de bir (bağlantıyı canlı tutmak için) gönderilir.
function yayinla() {
  const m = JSON.stringify(ekran());
  for (const c of wss.clients) if (c.readyState === 1 && c.bufferedAmount < 1e6) c.send(m);
}
setInterval(yayinla, 20_000).unref();

server.listen(PORT, () => console.log(`Ekran: http://localhost:${PORT}  Panel: http://localhost:${PORT}/panel`));
