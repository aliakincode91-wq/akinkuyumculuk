'use strict';
const { io } = require('socket.io-client');
const ADRES = process.env.HAREM_WS || 'wss://hrmsocketonly.haremaltin.com:443';
const KANAL = Math.max(1, Number(process.env.HAREM_KANAL) || 2); // paralel bağlantı sayısı
const TAKILMA_MS = 30_000; // bağlı görünüp bu kadar veri gelmeyen kanal tazelenir

// Harem'e birden fazla bağımsız bağlantı açılır; biri koparsa ya da takılırsa diğeri veriyi taşır.
function baglan(onVeri) {
  const durum = { bagli: false, sonVeri: 0, sonHata: null, hataSayisi: 0, sonBaglanti: 0, kanallar: [] };
  const hata = (k, mesaj) => {
    durum.sonHata = { zaman: Date.now(), kanal: k.no, mesaj: String(mesaj).slice(0, 300) };
    durum.hataSayisi++;
    console.warn(`[harem ${k.no}]`, durum.sonHata.mesaj);
  };
  const guncelle = () => { durum.bagli = durum.kanallar.some((k) => k.bagli); };

  for (let no = 1; no <= KANAL; no++) {
    const k = { no, bagli: false, sonVeri: 0, sonDeneme: Date.now() };
    const s = io(ADRES, { transports: ['websocket'], reconnectionDelay: 1000, reconnectionDelayMax: 5000, timeout: 10_000 });
    k.s = s;
    s.on('connect', () => {
      k.bagli = true; k.sonDeneme = durum.sonBaglanti = Date.now(); guncelle();
      console.log(`[harem ${no}] bağlandı`);
    });
    s.on('disconnect', (r) => {
      k.bagli = false; guncelle(); hata(k, 'koptu: ' + r);
      // Bu nedenle kopunca socket.io kendiliğinden bağlanmaz.
      if (r === 'io server disconnect') setTimeout(() => s.connect(), 1000);
    });
    s.on('connect_error', (e) => {
      const d = e.description && (e.description.message || e.description.code || e.description);
      hata(k, 'bağlanamadı: ' + e.message + (d ? ' / ' + d : ''));
    });
    s.on('price_changed', (p) => {
      if (!p || typeof p.data !== 'object') return;
      const simdi = Date.now();
      k.sonVeri = simdi;
      const t = Number(p.meta && p.meta.time);
      durum.sonVeri = Math.max(durum.sonVeri, Number.isFinite(t) && t > 0 ? Math.min(t, simdi) : simdi);
      onVeri(p.data, simdi);
    });
    durum.kanallar.push(k);
  }

  // Bağlı görünüp veri akmayan kanalı tazele. Kanallar aynı anda tazelenmez, biri hep açık kalır.
  setInterval(() => {
    const simdi = Date.now();
    for (const k of durum.kanallar) {
      if (simdi - Math.max(k.sonVeri, k.sonDeneme) <= TAKILMA_MS) continue;
      if (durum.kanallar.some((o) => o !== k && simdi - o.sonDeneme < 5000)) continue;
      k.sonDeneme = simdi;
      hata(k, 'veri gelmiyor, yeniden bağlanılıyor');
      k.s.disconnect(); k.s.connect();
    }
  }, 5000).unref();

  durum.kapat = () => durum.kanallar.forEach((k) => k.s.close());
  return durum;
}
module.exports = { baglan };
