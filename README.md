# Akın Kuyumculuk fiyat ekranı

Harem Altın'ın canlı akışını okur, ürün kurallarını uygular ve dükkân ekranına anlık yayınlar.

- **Başlatma:** `baslat.bat` dosyasına çift tıklayın.
- **Ekran:** http://localhost:3000
- **Panel:** http://localhost:3000/panel (şifre `.env` dosyasındaki `PANEL_SIFRE`)
- **Test:** `npm test`

## Yayın (Railway)
Başlatma komutu `npm start`. Değişkenler: `PANEL_SIFRE`, `TRUST_PROXY=1`.
Panel ayarlarının kalıcı olması için bir Volume ekleyin. Tek kopya (replica) çalıştırın.
