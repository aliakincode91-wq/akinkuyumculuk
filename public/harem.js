/* Harem Altın canlı akışı, tarayıcıdan doğrudan.
   Harem veri merkezi (Railway vb.) IP'lerini reddediyor; normal ziyaretçi bağlantısını kabul ediyor.
   İki bağımsız kanal açılır: biri koparsa ya da takılırsa diğeri veriyi taşır. ES5, eski TV'ler için. */
(function (kok) {
  'use strict';
  var ADRES = 'wss://hrmsocketonly.haremaltin.com/socket.io/?EIO=4&transport=websocket';
  var TAKILMA_MS = 30000;

  // Engine.io v4 / Socket.IO v4 çerçeveleri: "0" açılış, "2" ping, "40" bağlandı, "41" çıkarıldı, "42[...]" olay.
  function coz(m) {
    m = String(m);
    if (m === '2') return { tur: 'ping' };
    if (m.charAt(0) === '0') return { tur: 'ac' };
    if (m.indexOf('40') === 0) return { tur: 'bagli' };
    if (m === '41' || m.charAt(0) === '1') return { tur: 'kapat' };
    if (m.indexOf('42') === 0) {
      try {
        var o = JSON.parse(m.slice(2));
        if (o && o[0] === 'price_changed' && o[1] && typeof o[1].data === 'object') return { tur: 'fiyat', veri: o[1] };
      } catch (e) {}
    }
    return { tur: 'diger' };
  }

  function baglan(onVeri, Soket) {
    Soket = Soket || kok.WebSocket;
    var durum = { bagli: false, sonVeri: 0, hataSayisi: 0, kanallar: [] };
    function guncelle() {
      var b = false;
      for (var i = 0; i < durum.kanallar.length; i++) if (durum.kanallar[i].bagli) b = true;
      durum.bagli = b;
    }
    function Kanal(no) { this.no = no; this.bagli = false; this.sonVeri = 0; this.sonDeneme = 0; this.deneme = 0; this.ws = null; this.zaman = null; }
    Kanal.prototype.ac = function () {
      var k = this, ws;
      clearTimeout(k.zaman);
      k.sonDeneme = Date.now();
      try { ws = new Soket(ADRES); } catch (e) { k.tekrar(); return; }
      k.ws = ws;
      ws.onmessage = function (e) {
        if (ws !== k.ws) return;
        var c = coz(e.data);
        if (c.tur === 'ac') ws.send('40');
        else if (c.tur === 'ping') ws.send('3');
        else if (c.tur === 'bagli') { k.bagli = true; k.deneme = 0; guncelle(); }
        else if (c.tur === 'kapat') ws.close();
        else if (c.tur === 'fiyat') {
          var simdi = Date.now(), t = Number(c.veri.meta && c.veri.meta.time);
          k.sonVeri = simdi;
          durum.sonVeri = Math.max(durum.sonVeri, isFinite(t) && t > 0 ? Math.min(t, simdi) : simdi);
          onVeri(c.veri.data, simdi);
        }
      };
      ws.onerror = function () { durum.hataSayisi++; };
      ws.onclose = function () { if (ws === k.ws) { k.ws = null; k.bagli = false; guncelle(); k.tekrar(); } };
    };
    Kanal.prototype.tekrar = function () {
      var k = this;
      k.deneme++;
      clearTimeout(k.zaman);
      k.zaman = setTimeout(function () { k.ac(); }, Math.min(1000 * k.deneme, 5000));
    };
    Kanal.prototype.tazele = function () {
      var ws = this.ws;
      this.ws = null; this.bagli = false; guncelle();
      if (ws) { ws.onclose = null; try { ws.close(); } catch (e) {} }
      this.ac();
    };

    for (var no = 1; no <= 2; no++) durum.kanallar.push(new Kanal(no));
    durum.kanallar[0].ac();
    setTimeout(function () { durum.kanallar[1].ac(); }, 500);

    // Bağlı görünüp veri gelmeyen kanal tazelenir; kanallar aynı anda tazelenmez.
    durum.zamanlayici = setInterval(function () {
      var simdi = Date.now(), ks = durum.kanallar;
      for (var i = 0; i < ks.length; i++) {
        var k = ks[i];
        if (!k.ws || simdi - Math.max(k.sonVeri, k.sonDeneme) <= TAKILMA_MS) continue;
        var digeriYeni = false;
        for (var j = 0; j < ks.length; j++) if (j !== i && simdi - ks[j].sonDeneme < 5000) digeriYeni = true;
        if (!digeriYeni) k.tazele();
      }
    }, 5000);
    durum.kapat = function () {
      clearInterval(durum.zamanlayici);
      for (var i = 0; i < durum.kanallar.length; i++) {
        var k = durum.kanallar[i]; clearTimeout(k.zaman);
        if (k.ws) { k.ws.onclose = null; k.ws.close(); k.ws = null; }
      }
    };
    return durum;
  }

  var api = { baglan: baglan, coz: coz };
  if (typeof module === 'object' && module.exports) module.exports = api; else kok.Harem = api;
})(this);
