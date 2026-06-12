import { useParams } from 'react-router-dom';

import AssetForm from '../components/AssetForm.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function EditAsset() {
  const { id } = useParams();

  return (
    <>
      <PageHeader
        eyebrow="Asset catalog"
        title="Edit Asset"
        description="Update asset metadata, stock quantity, current availability, and condition tracking."
      />
      <div className="p-4 sm:p-6 lg:p-8">
        <AssetForm assetId={id} />
      </div>
    </>
  );
}
