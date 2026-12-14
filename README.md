# Akın Kuyumculuk fiyat ekranı

Fiyatları ekranın tarayıcısı doğrudan Harem Altın canlı akışından alır (Harem sunucu IP'lerini engelliyor); sunucu yalnızca sayfayı ve panelde girilen kuralları dağıtır.

- **Başlatma:** `baslat.bat` dosyasına çift tıklayın.
- **Ekran:** http://localhost:3000
- **Panel:** http://localhost:3000/panel (şifre `.env` dosyasındaki `PANEL_SIFRE`)
- **Test:** `npm test`

## Yayın (Railway)
Başlatma komutu `npm start`. Değişkenler: `PANEL_SIFRE`, `TRUST_PROXY=1`.
Panel ayarlarının kalıcı olması için bir Volume ekleyin. Tek kopya (replica) çalıştırın.
