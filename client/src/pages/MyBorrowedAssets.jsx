import { ArrowRight, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { api, getApiError } from '../services/api.js';
import { formatDate } from '../utils/formatters.js';

export default function MyBorrowedAssets() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/borrow-requests/mine');
      setRequests(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const returnAsset = async (id) => {
    setWorkingId(id);
    setError('');
    try {
      await api.patch(`/borrow-requests/${id}/return`);
      setMessage('Asset marked as returned.');
      await loadRequests();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="My assets"
        title="My Borrowed Assets"
        description="Review your request history, due dates, return status, and currently borrowed items."
        actions={
          <Link className="btn-primary" to="/assets">
            Browse assets
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Alert type="success" message={message} onClose={() => setMessage('')} />
        <Alert type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <LoadingState label="Loading your borrow history..." />
        ) : requests.length ? (
          <section className="grid gap-4 xl:grid-cols-2">
            {requests.map((request) => {
              const effectiveStatus = request.display_status || request.status;
              return (
                <article key={request.id} className="surface p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-950">{request.asset_name || 'Deleted asset'}</h2>
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{request.asset_tag || 'No tag'}</p>
                    </div>
                    <StatusBadge value={effectiveStatus} />
                  </div>
                  <p className="mt-4 text-sm text-slate-600">{request.purpose}</p>
                  <dl className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Borrow date</dt>
                      <dd className="mt-1 text-sm text-slate-700">{formatDate(request.borrow_date)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Expected return</dt>
                      <dd className="mt-1 text-sm text-slate-700">{formatDate(request.expected_return_date)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Actual return</dt>
                      <dd className="mt-1 text-sm text-slate-700">{formatDate(request.actual_return_date)}</dd>
                    </div>
                  </dl>
                  {['Approved', 'Overdue'].includes(effectiveStatus) ? (
                    <button type="button" className="btn-secondary mt-5" onClick={() => returnAsset(request.id)} disabled={workingId === request.id}>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {workingId === request.id ? 'Returning...' : 'Return asset'}
                    </button>
                  ) : null}
                </article>
              );
            })}
          </section>
        ) : (
          <EmptyState title="No borrowed assets yet" message="Browse the asset catalog and submit a borrow request for available items." />
        )}
      </div>
    </>
  );
}
