import QRCode from 'qrcode';

import { query } from '../config/db.js';

const getClientUrl = () => {
  const [clientUrl] = (process.env.CLIENT_URL || '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);

  return clientUrl || 'http://localhost:5173';
};

export const generateAssetQr = async (asset) => {
  const clientUrl = getClientUrl();
  const payload = {
    system: 'StockIt',
    assetId: asset.id,
    assetTag: asset.asset_tag,
    assetName: asset.asset_name,
    url: `${clientUrl}/assets/${asset.id}`,
  };

  return QRCode.toDataURL(JSON.stringify(payload), {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 260,
  });
};

export const saveAssetQr = async (asset) => {
  const qrCode = await generateAssetQr(asset);
  await query('UPDATE assets SET qr_code = ? WHERE id = ?', [qrCode, asset.id]);
  return qrCode;
};

export const ensureAssetQr = async (asset) => {
  if (asset.qr_code) {
    return asset;
  }

  const qrCode = await saveAssetQr(asset);
  return { ...asset, qr_code: qrCode };
};

export const generateMissingAssetQrs = async () => {
  const assets = await query(
    `SELECT id, asset_name, asset_tag
     FROM assets
     WHERE qr_code IS NULL OR qr_code = ''`,
  );

  for (const asset of assets) {
    await saveAssetQr(asset);
  }

  return assets.length;
};
