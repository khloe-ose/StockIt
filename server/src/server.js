import dotenv from 'dotenv';
import app from './app.js';
import { generateMissingAssetQrs } from './utils/qr.js';

dotenv.config();

const port = Number(process.env.PORT || 5000);

app.listen(port, () => {
  console.log(`StockIt API running on port ${port}`);
  generateMissingAssetQrs()
    .then((count) => {
      if (count > 0) {
        console.log(`Generated QR codes for ${count} existing asset${count === 1 ? '' : 's'}.`);
      }
    })
    .catch((error) => {
      console.error('Unable to generate missing asset QR codes:', error.message);
    });
});
