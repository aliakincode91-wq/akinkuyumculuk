'use strict';
const test = require('node:test'), assert = require('node:assert');
const { Kaynaklar, hesapla, sayi, ONAY_MS } = require('../src/motor');
const { dogrula } = require('../src/ayar');
const varsayilan = require('../src/varsayilan');

const VERI = {
  ALTIN: { alis: '6147.410', satis: '6182.750' }, KULCEALTIN: { alis: '6116.670', satis: 6207 },
  CEYREK_YENI: { alis: 9990, satis: 10114 }, ATA5_ESKI: { alis: 204080, satis: 206540 }, ATA5_YENI: { alis: 204690, satis: 207158 },
};
const bul = (l, id) => l.find((x) => x.id === id);

test('eski ekranla aynı fiyatlar', () => {
  const k = new Kaynaklar(); k.isle(VERI, 0);
  const l = hesapla(varsayilan(), k, 0);
  assert.deepEqual([bul(l, 'has-altin').alis, bul(l, 'has-altin').satis], [6147, 6182]);
  assert.deepEqual([bul(l, 'gram-altin').alis, bul(l, 'gram-altin').satis], [6120, 6195]);
  assert.deepEqual([bul(l, 'ayar-22').alis, bul(l, 'ayar-22').satis], [5605, 5725]);
  assert.deepEqual([bul(l, 'ayar-14').alis, bul(l, 'ayar-14').satis], [3475, null]);
  assert.deepEqual([bul(l, 'y-ceyrek').alis, bul(l, 'y-ceyrek').satis], [10000, 10125]);
  assert.deepEqual([bul(l, 'ata-5li').alis, bul(l, 'ata-5li').satis], [204180, 206160]);
  assert.equal(bul(l, 'y-tam').alis, null);
});
test('bozuk sayılar reddedilir', () => {
  for (const v of [0, -1, '', 'abc', null, undefined, NaN, '6.146,74']) assert.equal(sayi(v), null);
});
test('ani sıçrama onaylanana kadar gizlenir', () => {
  const k = new Kaynaklar(); k.isle({ A: { alis: 100 } }, 0);
  k.isle({ A: { alis: 200 } }, 1000);
  assert.equal(k.al('A', 'alis', 2000), null);
  k.isle({ A: { alis: 101 } }, 3000);
  assert.equal(k.al('A', 'alis', 3000), 101);
  k.isle({ A: { alis: 200 } }, 4000);
  assert.equal(k.al('A', 'alis', 4000 + ONAY_MS), 200);
});
test('alış satıştan yüksekse gösterilmez', () => {
  const k = new Kaynaklar(); k.isle({ CEYREK_YENI: { alis: 10000, satis: 9990 } }, 0);
  const c = bul(hesapla(varsayilan(), k, 0), 'y-ceyrek');
  assert.deepEqual([c.alis, c.satis, c.ters], [null, null, true]);
});
test('ayar doğrulama', () => {
  assert.ok(dogrula(varsayilan()));
  const a = varsayilan(); a.urunler[0].alis.carpan = 0;
  assert.throws(() => dogrula(a), /çarpan/);
  const b = varsayilan(); b.urunler[0].yuvarla = 0;
  assert.throws(() => dogrula(b), /yuvarlama/);
});
