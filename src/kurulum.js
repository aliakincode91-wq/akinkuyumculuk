'use strict';
// İlk çalıştırmada rastgele panel şifresi üretir.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const f = path.join(__dirname, '..', '.env');
if (!fs.existsSync(f)) {
  fs.writeFileSync(f, `PANEL_SIFRE=${crypto.randomBytes(9).toString('base64url')}\nPORT=3000\n`);
  console.log('Panel şifresi .env dosyasına yazıldı.');
}
