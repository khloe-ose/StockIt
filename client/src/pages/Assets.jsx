import { Edit, Eye, Filter, Plus, QrCode, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import BorrowRequestModal from '../components/BorrowRequestModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, getApiError } from '../services/api.js';
import { canManageInventory } from '../utils/permissions.js';

const initialFilters = {
  q: '',
  category_id: '',
  location_id: '',
  status: '',
  asset_condition: '',
};

export default function Assets() {
  const { user } = useAuth();
  const canManage = canManageInventory(user.role);
  const [assets, setAssets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [borrowTarget, setBorrowTarget] = useState(null);
  const [working, setWorking] = useState(false);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });
      const { data } = await api.get(`/assets?${params.toString()}`);
      setAssets(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [categoryResponse, locationResponse] = await Promise.all([api.get('/categories'), api.get('/locations')]);
        setCategories(categoryResponse.data);
        setLocations(locationResponse.data);
      } catch (requestError) {
        setError(getApiError(requestError));
      }
    };

    loadLookups();
  }, []);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const updateFilter = (event) => {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const resetFilters = () => {
    setFilters(initialFilters);
  };

  const deleteAsset = async () => {
    if (!deleteTarget) return;
    setWorking(true);
    try {
      await api.delete(`/assets/${deleteTarget.id}`);
      setMessage(`${deleteTarget.asset_name} was deleted.`);
      setDeleteTarget(null);
      await loadAssets();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Asset catalog"
        title="Assets"
        description="Search, filter, request, and manage tracked inventory items with status and condition visibility."
        actions={
          canManage ? (
            <Link className="btn-primary" to="/assets/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add asset
            </Link>
          ) : null
        }
      />

      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Alert type="success" message={message} onClose={() => setMessage('')} />
        <Alert type="error" message={error} onClose={() => setError('')} />

        <section className="surface p-4">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Filter className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Filters
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
            <label className="block space-y-1.5 xl:col-span-2">
              <span className="form-label">Search assets</span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input className="form-input pl-9" name="q" value={filters.q} onChange={updateFilter} placeholder="Name, tag, or description" />
              </div>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Category</span>
              <select className="form-input" name="category_id" value={filters.category_id} onChange={updateFilter}>
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Location</span>
              <select className="form-input" name="location_id" value={filters.location_id} onChange={updateFilter}>
                <option value="">All locations</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Availability</span>
              <select className="form-input" name="status" value={filters.status} onChange={updateFilter}>
                <option value="">All statuses</option>
                <option value="Available">Available</option>
                <option value="Borrowed">Borrowed</option>
                <option value="Under Maintenance">Under Maintenance</option>
                <option value="Retired">Retired</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Condition</span>
              <select className="form-input" name="asset_condition" value={filters.asset_condition} onChange={updateFilter}>
                <option value="">All conditions</option>
                <option value="New">New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Damaged">Damaged</option>
              </select>
            </label>
          </div>
          <div className="mt-3 flex justify-end">
            <button type="button" className="btn-secondary" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        </section>

        {loading ? (
          <LoadingState label="Loading assets..." />
        ) : assets.length ? (
          <>
            <section className="surface hidden overflow-hidden lg:block">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Asset</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3">Location</th>
                      <th className="px-5 py-3">Qty</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Condition</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {assets.map((asset) => (
                      <tr key={asset.id}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                              <QrCode className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-950">{asset.asset_name}</p>
                              <p className="text-xs text-slate-500">{asset.asset_tag}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{asset.category_name || 'Unassigned'}</td>
                        <td className="px-5 py-4 text-slate-600">{asset.location_name || 'Unassigned'}</td>
                        <td className="px-5 py-4 font-semibold text-slate-700">{asset.quantity}</td>
                        <td className="px-5 py-4">
                          <StatusBadge value={asset.status} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge value={asset.asset_condition} type="condition" />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <Link className="icon-btn" to={`/assets/${asset.id}`} title="View Asset Details" aria-label={`View ${asset.asset_name}`} data-tooltip="View Asset Details">
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            {!canManage && asset.status === 'Available' && asset.quantity > 0 ? (
                              <button type="button" className="btn-secondary" onClick={() => setBorrowTarget(asset)}>
                                Request
                              </button>
                            ) : null}
                            {canManage ? (
                              <>
                                <Link className="icon-btn" to={`/assets/${asset.id}/edit`} title="Edit Asset" aria-label={`Edit ${asset.asset_name}`} data-tooltip="Edit Asset">
                                  <Edit className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                <button type="button" className="icon-btn" onClick={() => setDeleteTarget(asset)} title="Delete Asset" aria-label={`Delete ${asset.asset_name}`} data-tooltip="Delete Asset">
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-4 lg:hidden">
              {assets.map((asset) => (
                <article key={asset.id} className="surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-950">{asset.asset_name}</p>
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{asset.asset_tag}</p>
                    </div>
                    <StatusBadge value={asset.status} />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Category</dt>
                      <dd className="mt-1 text-slate-700">{asset.category_name || 'Unassigned'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Location</dt>
                      <dd className="mt-1 text-slate-700">{asset.location_name || 'Unassigned'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Quantity</dt>
                      <dd className="mt-1 font-semibold text-slate-700">{asset.quantity}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Condition</dt>
                      <dd className="mt-1">
                        <StatusBadge value={asset.asset_condition} type="condition" />
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link className="btn-secondary" to={`/assets/${asset.id}`}>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      Details
                    </Link>
                    {!canManage && asset.status === 'Available' && asset.quantity > 0 ? (
                      <button type="button" className="btn-primary" onClick={() => setBorrowTarget(asset)}>
                        Request
                      </button>
                    ) : null}
                    {canManage ? (
                      <>
                        <Link className="btn-secondary" to={`/assets/${asset.id}/edit`}>
                          <Edit className="h-4 w-4" aria-hidden="true" />
                          Edit
                        </Link>
                        <button type="button" className="btn-secondary" onClick={() => setDeleteTarget(asset)}>
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Delete
                        </button>
                      </>
                    ) : null}
                  </div>
                </article>
              ))}
            </section>
          </>
        ) : (
          <EmptyState title="No assets found" message="Try changing filters or create a new asset record." />
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete asset"
        description={deleteTarget ? `Delete ${deleteTarget.asset_name}? Existing borrow history will keep a deleted-asset reference.` : ''}
        confirmLabel="Delete asset"
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteAsset}
        loading={working}
      />

      <BorrowRequestModal
        asset={borrowTarget}
        open={Boolean(borrowTarget)}
        onClose={() => setBorrowTarget(null)}
        onSuccess={() => {
          setMessage('Borrow request submitted for approval.');
          loadAssets();
        }}
      />
    </>
  );
}
