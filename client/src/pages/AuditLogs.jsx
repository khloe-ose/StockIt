import { History, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { api, getApiError } from '../services/api.js';
import { formatDateTime } from '../utils/formatters.js';

const parseDetails = (details) => {
  if (!details) return 'No details';

  if (typeof details === 'object') {
    return JSON.stringify(details, null, 2);
  }

  try {
    return JSON.stringify(JSON.parse(details), null, 2);
  } catch {
    return details;
  }
};

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ q: '', entity_type: '', action: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });
      const { data } = await api.get(`/audit-logs?${params.toString()}`);
      setLogs(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const updateFilter = (event) => {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Audit Logs"
        description="Review important authentication, CRUD, approval, and return events recorded by StockIt."
      />

      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Alert type="error" message={error} onClose={() => setError('')} />

        <section className="surface p-4">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <History className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Log filters
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="form-label">Search</span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input className="form-input pl-9" name="q" value={filters.q} onChange={updateFilter} placeholder="Action, entity, or user" />
              </div>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Entity type</span>
              <select className="form-input" name="entity_type" value={filters.entity_type} onChange={updateFilter}>
                <option value="">All entities</option>
                <option value="users">Users</option>
                <option value="assets">Assets</option>
                <option value="categories">Categories</option>
                <option value="locations">Locations</option>
                <option value="borrow_requests">Borrow requests</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Action</span>
              <input className="form-input" name="action" value={filters.action} onChange={updateFilter} placeholder="CREATE_ASSET" />
            </label>
          </div>
        </section>

        {loading ? (
          <LoadingState label="Loading audit logs..." />
        ) : logs.length ? (
          <section className="surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">User</th>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Entity</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {logs.map((log) => (
                    <tr key={log.id} className="align-top">
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDateTime(log.created_at)}</td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-950">{log.user_name || 'System'}</p>
                        <p className="text-xs text-slate-500">{log.user_email || log.ip_address || ''}</p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-brand-700">{log.action}</td>
                      <td className="px-5 py-4 text-slate-600">
                        {log.entity_type}
                        {log.entity_id ? ` #${log.entity_id}` : ''}
                      </td>
                      <td className="px-5 py-4">
                        <pre className="max-h-32 max-w-xl overflow-auto rounded-md bg-slate-950 p-3 text-xs leading-5 text-slate-100">
                          {parseDetails(log.details)}
                        </pre>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <EmptyState title="No audit logs found" message="System events matching the current filters will appear here." />
        )}
      </div>
    </>
  );
}
