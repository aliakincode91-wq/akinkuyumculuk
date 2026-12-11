'use strict';
const { io } = require('socket.io-client');
const ADRES = process.env.HAREM_WS || 'wss://hrmsocketonly.haremaltin.com:443';
const SESSIZLIK_MS = 5 * 60_000;

function baglan(onVeri) {
  const durum = { bagli: false, sonVeri: 0 };
  const s = io(ADRES, { transports: ['websocket'], reconnectionDelay: 2000, reconnectionDelayMax: 30_000 });
  let sonDeneme = Date.now();
  s.on('connect', () => { durum.bagli = true; sonDeneme = Date.now(); console.log('[harem] bağlandı'); });
  s.on('disconnect', (r) => {
    durum.bagli = false;
    console.warn('[harem] koptu:', r);
    // Bu iki nedende socket.io kendiliğinden bağlanmaz.
    if (r === 'io server disconnect') setTimeout(() => s.connect(), 5000);
  });
  s.on('connect_error', (e) => console.warn('[harem] bağlanamadı:', e.message));
  s.on('price_changed', (p) => {
    if (!p || typeof p.data !== 'object') return;
    const simdi = Date.now();
    const t = Number(p.meta && p.meta.time);
    durum.sonVeri = Math.max(durum.sonVeri, Number.isFinite(t) && t > 0 ? Math.min(t, simdi) : simdi);
    onVeri(p.data, simdi);
  });
  // Bağlı görünüp veri akmıyorsa bağlantıyı tazele.
  setInterval(() => {
    const simdi = Date.now();
    if (simdi - Math.max(durum.sonVeri, sonDeneme) > SESSIZLIK_MS) {
      sonDeneme = simdi;
      s.disconnect(); s.connect();
    }
  }, 30_000).unref();
  durum.kapat = () => s.close();
  return durum;
}
module.exports = { baglan };
