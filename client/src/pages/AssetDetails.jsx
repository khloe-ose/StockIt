import { ArrowLeft, Calendar, Edit, MapPin, Package, QrCode } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import BorrowRequestModal from '../components/BorrowRequestModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, getApiError } from '../services/api.js';
import { formatDate } from '../utils/formatters.js';
import { canManageInventory } from '../utils/permissions.js';

export default function AssetDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = canManageInventory(user.role);
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [borrowOpen, setBorrowOpen] = useState(false);

  const loadAsset = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/assets/${id}`);
      setAsset(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAsset();
  }, [loadAsset]);

  if (loading) {
    return <LoadingState label="Loading asset details..." />;
  }

  if (!asset) {
    return (
      <>
        <PageHeader title="Asset Not Found" description="The requested asset does not exist or was removed." />
        <div className="p-4 sm:p-6 lg:p-8">
          <Alert type="error" message={error || 'Asset not found.'} />
          <Link className="btn-secondary mt-4" to="/assets">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to assets
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Asset details"
        title={asset.asset_name}
        description={`${asset.asset_tag} · ${asset.category_name || 'Uncategorized'} · ${asset.location_name || 'Unassigned location'}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link className="btn-secondary" to="/assets">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Link>
            {canManage ? (
              <Link className="btn-primary" to={`/assets/${asset.id}/edit`}>
                <Edit className="h-4 w-4" aria-hidden="true" />
                Edit asset
              </Link>
            ) : asset.status === 'Available' && asset.quantity > 0 ? (
              <button type="button" className="btn-primary" onClick={() => setBorrowOpen(true)}>
                Request to borrow
              </button>
            ) : null}
          </div>
        }
      />

      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <Alert type="success" message={message} onClose={() => setMessage('')} />
        <Alert type="error" message={error} onClose={() => setError('')} />

        <section className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="surface p-5">
            <div className="flex flex-wrap gap-2">
              <StatusBadge value={asset.status} />
              <StatusBadge value={asset.asset_condition} type="condition" />
            </div>

            <dl className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Asset tag/code</dt>
                <dd className="mt-1 font-semibold text-slate-900">{asset.asset_tag}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Quantity</dt>
                <dd className="mt-1 font-semibold text-slate-900">{asset.quantity}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Category</dt>
                <dd className="mt-1 flex items-center gap-2 text-slate-700">
                  <Package className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {asset.category_name || 'Unassigned'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Location</dt>
                <dd className="mt-1 flex items-center gap-2 text-slate-700">
                  <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {asset.location_name || 'Unassigned'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Date added</dt>
                <dd className="mt-1 flex items-center gap-2 text-slate-700">
                  <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {formatDate(asset.date_added)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Room</dt>
                <dd className="mt-1 text-slate-700">
                  {[asset.location_building, asset.location_room].filter(Boolean).join(' · ') || 'Not specified'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Description</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{asset.description || 'No description provided.'}</dd>
              </div>
            </dl>
          </div>

          <aside className="surface p-5">
            <div className="mb-4 flex items-center gap-2">
              <QrCode className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-950">Asset QR code</h2>
            </div>
            {asset.qr_code ? (
              <img className="mx-auto h-64 w-64 rounded-lg border border-slate-200 bg-white p-3" src={asset.qr_code} alt={`QR code for ${asset.asset_name}`} />
            ) : (
              <EmptyState title="QR code unavailable" message="Refresh this asset or update it to retry QR generation." />
            )}
            <p className="mt-4 text-sm text-slate-500">The QR payload includes the StockIt asset ID, tag, name, and detail page URL.</p>
          </aside>
        </section>

        <section className="surface overflow-hidden">
          <div className="border-b border-slate-200 p-5">
            <h2 className="text-base font-bold text-slate-950">Active borrow activity</h2>
            <p className="mt-1 text-sm text-slate-500">Pending, approved, or overdue requests connected to this asset.</p>
          </div>
          {asset.active_requests?.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Requested by</th>
                    <th className="px-5 py-3">Purpose</th>
                    <th className="px-5 py-3">Borrow date</th>
                    <th className="px-5 py-3">Expected return</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {asset.active_requests.map((request) => (
                    <tr key={request.id}>
                      <td className="px-5 py-3 font-semibold text-slate-900">{request.requested_by_name || 'Deleted user'}</td>
                      <td className="px-5 py-3 text-slate-600">{request.purpose}</td>
                      <td className="px-5 py-3 text-slate-600">{formatDate(request.borrow_date)}</td>
                      <td className="px-5 py-3 text-slate-600">{formatDate(request.expected_return_date)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge value={request.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No active requests" message="This asset has no pending, approved, or overdue borrow activity." />
            </div>
          )}
        </section>
      </div>

      <BorrowRequestModal
        asset={asset}
        open={borrowOpen}
        onClose={() => setBorrowOpen(false)}
        onSuccess={() => {
          setMessage('Borrow request submitted for approval.');
          loadAsset();
        }}
      />
    </>
  );
}
