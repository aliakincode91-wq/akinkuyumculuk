'use strict';
const fs = require('fs');
const path = require('path');
const varsayilan = require('./varsayilan');

const KLASOR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, '..', 'data');
const DOSYA = path.join(KLASOR, 'ayar.json');

function hata(m) { const e = new Error(m); e.gecersiz = true; throw e; }
function metin(v, enCok, ad) {
  if (typeof v !== 'string' || !v.trim() || v.length > enCok) hata(ad + ' geçersiz');
  return v.trim();
}
function kural(k, ad) {
  if (k === null) return null;
  if (!k || typeof k !== 'object') hata(ad + ': kural eksik');
  if (!/^[A-Z0-9_]{2,30}$/.test(k.kaynak)) hata(ad + ': kaynak geçersiz');
  if (k.taraf !== 'alis' && k.taraf !== 'satis') hata(ad + ': taraf geçersiz');
  if (!Number.isFinite(k.carpan) || k.carpan <= 0 || k.carpan > 100) hata(ad + ': çarpan 0 ile 100 arasında olmalı');
  if (!Number.isFinite(k.ekle) || Math.abs(k.ekle) > 1e6) hata(ad + ': ekleme tutarı geçersiz');
  return { kaynak: k.kaynak, taraf: k.taraf, carpan: k.carpan, ekle: k.ekle };
}
function dogrula(a) {
  if (!a || typeof a !== 'object' || !Array.isArray(a.urunler)) hata('Ayar biçimi geçersiz');
  if (!a.urunler.length || a.urunler.length > 40) hata('Ürün sayısı geçersiz');
  const ids = new Set();
  return {
    dukkan: metin(a.dukkan, 60, 'Dükkân adı'),
    urunler: a.urunler.map((u) => {
      const ad = metin(u && u.ad, 30, 'Ürün adı');
      if (!/^[a-z0-9-]{1,30}$/.test(u.id) || ids.has(u.id)) hata(ad + ': kimlik geçersiz');
      ids.add(u.id);
      if (u.grup !== 'ana' && u.grup !== 'ziynet') hata(ad + ': grup geçersiz');
      if (![1, 5, 10, 50].includes(u.yuvarla)) hata(ad + ': yuvarlama geçersiz');
      return { id: u.id, ad, grup: u.grup, alis: kural(u.alis, ad + ' alış'), satis: kural(u.satis, ad + ' satış'), yuvarla: u.yuvarla, goster: u.goster !== false };
    }),
  };
}
function oku() {
  if (!fs.existsSync(DOSYA)) return dogrula(varsayilan());
  // Bozuk dosyada sessizce varsayılana dönmek yanlış fiyat göstermek olur; açılışta dur.
  return dogrula(JSON.parse(fs.readFileSync(DOSYA, 'utf8')));
}
function kaydet(a) {
  const temiz = dogrula(a);
  fs.mkdirSync(KLASOR, { recursive: true });
  fs.writeFileSync(DOSYA + '.tmp', JSON.stringify(temiz, null, 2));
  fs.renameSync(DOSYA + '.tmp', DOSYA);
  return temiz;
}
module.exports = { oku, kaydet, dogrula };
