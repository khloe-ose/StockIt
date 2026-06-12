import PageHeader from '../components/PageHeader.jsx';
import AssetForm from '../components/AssetForm.jsx';

export default function AddAsset() {
  return (
    <>
      <PageHeader
        eyebrow="Asset catalog"
        title="Add Asset"
        description="Create an inventory record with category, location, condition, availability, and QR tracking."
      />
      <div className="p-4 sm:p-6 lg:p-8">
        <AssetForm />
      </div>
    </>
  );
}
