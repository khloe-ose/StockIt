import QRCode from 'qrcode';

export const generateAssetQr = async (asset) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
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
