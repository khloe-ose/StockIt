import { CheckCircle2, RotateCcw, Search, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, getApiError } from '../services/api.js';
import { formatDate } from '../utils/formatters.js';
import { canManageInventory } from '../utils/permissions.js';

export default function BorrowRequests() {
  const { user } = useAuth();
  const canManage = canManageInventory(user.role);
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = status ? `?status=${encodeURIComponent(status)}` : '';
      const { data } = await api.get(`/borrow-requests${params}`);
      setRequests(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const runAction = async (id, action, successMessage) => {
    setWorkingId(id);
    setError('');
    try {
      await api.patch(`/borrow-requests/${id}/${action}`);
      setMessage(successMessage);
      await loadRequests();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setWorkingId(null);
    }
  };

  const rows = requests.map((request) => ({
    ...request,
    effectiveStatus: request.display_status || request.status,
  }));

  return (
    <>
      <PageHeader
        eyebrow="Borrow workflow"
        title={canManage ? 'Borrow Requests' : 'My Borrow Requests'}
        description={canManage ? 'Review pending requests, approve asset loans, reject requests, and confirm returns.' : 'Track your own borrow requests and return approved assets.'}
      />

      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Alert type="success" message={message} onClose={() => setMessage('')} />
        <Alert type="error" message={error} onClose={() => setError('')} />

        <section className="surface p-4">
          <label className="block max-w-xs space-y-1.5">
            <span className="form-label">Filter by status</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <select className="form-input pl-9" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All requests</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Returned">Returned</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </label>
        </section>

        {loading ? (
          <LoadingState label="Loading borrow requests..." />
        ) : rows.length ? (
          <section className="surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Asset</th>
                    <th className="px-5 py-3">Requested by</th>
                    <th className="px-5 py-3">Purpose</th>
                    <th className="px-5 py-3">Borrow</th>
                    <th className="px-5 py-3">Expected return</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {rows.map((request) => (
                    <tr key={request.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-950">{request.asset_name || 'Deleted asset'}</p>
                        <p className="text-xs text-slate-500">{request.asset_tag || 'No tag'}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <p className="font-semibold text-slate-800">{request.requested_by_name || 'Deleted user'}</p>
                        <p className="text-xs text-slate-500">{request.requested_by_email || ''}</p>
                      </td>
                      <td className="max-w-xs px-5 py-4 text-slate-600">{request.purpose}</td>
                      <td className="px-5 py-4 text-slate-600">{formatDate(request.borrow_date)}</td>
                      <td className="px-5 py-4 text-slate-600">{formatDate(request.expected_return_date)}</td>
                      <td className="px-5 py-4">
                        <StatusBadge value={request.effectiveStatus} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {canManage && request.status === 'Pending' ? (
                            <>
                              <button
                                type="button"
                                className="icon-btn"
                                onClick={() => runAction(request.id, 'approve', 'Borrow request approved.')}
                                disabled={workingId === request.id}
                                title="Approve Request"
                                aria-label="Approve request"
                                data-tooltip="Approve Request"
                              >
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                onClick={() => runAction(request.id, 'reject', 'Borrow request rejected.')}
                                disabled={workingId === request.id}
                                title="Reject Request"
                                aria-label="Reject request"
                                data-tooltip="Reject Request"
                              >
                                <XCircle className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </>
                          ) : null}
                          {(canManage || Number(request.user_id) === Number(user.id)) && ['Approved', 'Overdue'].includes(request.effectiveStatus) ? (
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => runAction(request.id, 'return', 'Asset marked as returned.')}
                              disabled={workingId === request.id}
                            >
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                              Return
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <EmptyState title="No borrow requests found" message="Requests matching this status will appear here." />
        )}
      </div>
    </>
  );
}
