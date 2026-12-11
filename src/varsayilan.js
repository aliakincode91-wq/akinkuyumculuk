'use strict';
// Kurallar, eski Bipiksel ekranı ile Harem akışı yan yana okunarak çıkarıldı (11.12.2026).
// fiyat = Harem[kaynak][taraf] × carpan + ekle
const k = (kaynak, taraf, carpan = 1, ekle = 0) => ({ kaynak, taraf, carpan, ekle });
const u = (id, ad, grup, alis, satis, yuvarla = 5) => ({ id, ad, grup, alis, satis, yuvarla, goster: true });
const cift = (kod, a = 0, s = 0) => [k(kod, 'alis', 1, a), k(kod, 'satis', 1, s)];

module.exports = () => ({
  dukkan: 'AKIN KUYUMCULUK',
  urunler: [
    u('has-altin', 'Has Altın', 'ana', ...cift('ALTIN'), 1),
    u('gram-altin', '24 Ayar Gram', 'ana', k('KULCEALTIN', 'alis', 1, 3), k('ALTIN', 'satis', 1.002)),
    u('ayar-22', '22 Ayar', 'ana', k('ALTIN', 'alis', 0.912), k('ALTIN', 'satis', 0.926)),
    u('ayar-14', '14 Ayar', 'ana', k('ALTIN', 'alis', 0.565), null),
    u('y-ceyrek', 'Yeni Çeyrek', 'ziynet', ...cift('CEYREK_YENI', 10, 10)),
    u('e-ceyrek', 'Eski Çeyrek', 'ziynet', ...cift('CEYREK_ESKI', 0, 10)),
    u('y-yarim', 'Yeni Yarım', 'ziynet', ...cift('YARIM_YENI')),
    u('e-yarim', 'Eski Yarım', 'ziynet', ...cift('YARIM_ESKI')),
    u('y-tam', 'Yeni Tam', 'ziynet', ...cift('TEK_YENI')),
    u('e-tam', 'Eski Tam', 'ziynet', ...cift('TEK_ESKI', 10, 0)),
    u('ata-lira', 'Ata Lira', 'ziynet', ...cift('ATA_ESKI')),
    u('ata-5li', "Ata 5'li", 'ziynet', k('ATA5_ESKI', 'alis', 1, 100), k('ATA5_YENI', 'satis', 1, -1000)),
    u('y-gremse', 'Yeni Gremse', 'ziynet', ...cift('GREMESE_YENI', 40, 25)),
    u('e-gremse', 'Eski Gremse', 'ziynet', ...cift('GREMESE_ESKI', 0, 110)),
  ],
});
