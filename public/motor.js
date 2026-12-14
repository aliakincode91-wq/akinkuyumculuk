/* Fiyat motoru: hem tarayıcıda (eski TV'ler dahil, ES5) hem Node testlerinde çalışır. */
(function (kok) {
  'use strict';
  var TARAFLAR = ['alis', 'satis'];
  var SICRAMA = 0.05;   // tek seferde %5'ten büyük değişim şüphelidir
  var ONAY_MS = 10000;  // bu süre kalıcı olursa kabul edilir

  // Harem sayıları "6146.740" ya da 9984 biçiminde gönderir (ondalık ayırıcı nokta).
  function sayi(v) {
    var n = typeof v === 'number' ? v : (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.replace(/^\s+|\s+$/g, '')) ? Number(v) : NaN);
    return isFinite(n) && n > 0 ? n : null;
  }

  function Kaynaklar() { this.m = {}; }
  Kaynaklar.prototype.isle = function (data, simdi) {
    if (simdi == null) simdi = Date.now();
    for (var kod in data) {
      if (!Object.prototype.hasOwnProperty.call(data, kod)) continue;
      var d = data[kod];
      if (!d || typeof d !== 'object') continue;
      for (var i = 0; i < TARAFLAR.length; i++) this._yaz(kod + '.' + TARAFLAR[i], sayi(d[TARAFLAR[i]]), simdi);
    }
  };
  Kaynaklar.prototype._yaz = function (key, yeni, simdi) {
    if (yeni === null) return;
    var e = this.m[key];
    if (!e) { this.m[key] = { deger: yeni, aday: null, beri: 0 }; return; }
    if (Math.abs(yeni / e.deger - 1) <= SICRAMA) { e.deger = yeni; e.aday = null; return; }
    if (e.aday === null || Math.abs(yeni / e.aday - 1) > SICRAMA) e.beri = simdi;
    e.aday = yeni;
  };
  // Onay bekleyen anormal fiyat varsa null: yanlış fiyat göstermektense boş göster.
  Kaynaklar.prototype.al = function (kod, taraf, simdi) {
    if (simdi == null) simdi = Date.now();
    var e = this.m[kod + '.' + taraf];
    if (!e) return null;
    if (e.aday !== null) {
      if (simdi - e.beri < ONAY_MS) return null;
      e.deger = e.aday; e.aday = null;
    }
    return e.deger;
  };

  function yuvarla(n, adim) { return Math.round((n < 0 ? Math.ceil(n) : Math.floor(n)) / adim) * adim; }
  function taraf(kural, adim, k, simdi) {
    if (!kural) return null;
    var h = k.al(kural.kaynak, kural.taraf, simdi);
    if (h === null) return null;
    var f = h * kural.carpan + kural.ekle;
    return f > 0 ? yuvarla(f, adim) : null;
  }
  function hesapla(ayar, k, simdi) {
    if (simdi == null) simdi = Date.now();
    var out = [];
    for (var i = 0; i < ayar.urunler.length; i++) {
      var u = ayar.urunler[i];
      var alis = taraf(u.alis, u.yuvarla, k, simdi), satis = taraf(u.satis, u.yuvarla, k, simdi);
      // Alış satıştan yüksekse kural ya da veri hatalıdır: zararına fiyat gösterme.
      var ters = alis !== null && satis !== null && alis > satis;
      if (ters) alis = satis = null;
      out.push({ id: u.id, ad: u.ad, grup: u.grup, goster: u.goster !== false, alis: alis, satis: satis, alisVar: !!u.alis, satisVar: !!u.satis, ters: ters });
    }
    return out;
  }

  var api = { Kaynaklar: Kaynaklar, hesapla: hesapla, sayi: sayi, yuvarla: yuvarla, ONAY_MS: ONAY_MS };
  if (typeof module === 'object' && module.exports) module.exports = api; else kok.Motor = api;
})(this);
