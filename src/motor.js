'use strict';
const TARAFLAR = ['alis', 'satis'];
const SICRAMA = 0.05;        // tek seferde %5'ten büyük değişim şüphelidir
const ONAY_MS = 10_000;      // bu süre kalıcı olursa kabul edilir

// Harem sayıları "6146.740" ya da 9984 biçiminde gönderir (ondalık ayırıcı nokta).
function sayi(v) {
  const n = typeof v === 'number' ? v : (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : NaN);
  return Number.isFinite(n) && n > 0 ? n : null;
}

class Kaynaklar {
  constructor() { this.m = new Map(); }

  isle(data, simdi = Date.now()) {
    for (const [kod, d] of Object.entries(data || {})) {
      if (!d || typeof d !== 'object') continue;
      for (const t of TARAFLAR) this._yaz(kod + '.' + t, sayi(d[t]), simdi);
    }
  }

  _yaz(key, yeni, simdi) {
    if (yeni === null) return;
    const e = this.m.get(key);
    if (!e) { this.m.set(key, { deger: yeni, aday: null, beri: 0 }); return; }
    if (Math.abs(yeni / e.deger - 1) <= SICRAMA) { e.deger = yeni; e.aday = null; return; }
    if (e.aday === null || Math.abs(yeni / e.aday - 1) > SICRAMA) e.beri = simdi;
    e.aday = yeni;
  }

  // Onay bekleyen anormal fiyat varsa null: yanlış fiyat göstermektense boş göster.
  al(kod, taraf, simdi = Date.now()) {
    const e = this.m.get(kod + '.' + taraf);
    if (!e) return null;
    if (e.aday !== null) {
      if (simdi - e.beri < ONAY_MS) return null;
      e.deger = e.aday; e.aday = null;
    }
    return e.deger;
  }
}

function yuvarla(n, adim) { return Math.round(Math.trunc(n) / adim) * adim; }

function taraf(kural, adim, kaynaklar, simdi) {
  if (!kural) return null;
  const h = kaynaklar.al(kural.kaynak, kural.taraf, simdi);
  if (h === null) return null;
  const f = h * kural.carpan + kural.ekle;
  return f > 0 ? yuvarla(f, adim) : null;
}

function hesapla(ayar, kaynaklar, simdi = Date.now()) {
  return ayar.urunler.map((u) => {
    let alis = taraf(u.alis, u.yuvarla, kaynaklar, simdi);
    let satis = taraf(u.satis, u.yuvarla, kaynaklar, simdi);
    // Alış satıştan yüksekse kural ya da veri hatalıdır: zararına fiyat gösterme.
    const ters = alis !== null && satis !== null && alis > satis;
    if (ters) alis = satis = null;
    return { id: u.id, ad: u.ad, grup: u.grup, goster: u.goster, alis, satis, satisVar: !!u.satis, alisVar: !!u.alis, ters };
  });
}

module.exports = { Kaynaklar, hesapla, sayi, yuvarla, ONAY_MS };
