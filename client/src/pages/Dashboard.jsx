import { AlertTriangle, Boxes, ClipboardCheck, PackageCheck, TimerReset } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { api, getApiError } from '../services/api.js';
import { formatDate, numberFormat } from '../utils/formatters.js';

const chartColors = ['#dc2626', '#2563eb', '#059669', '#d97706', '#7c3aed', '#475569'];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data } = await api.get('/dashboard/summary');
        setSummary(data);
      } catch (requestError) {
        setError(getApiError(requestError));
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) {
    return <LoadingState label="Loading dashboard analytics..." />;
  }

  const cards = summary?.cards || {};

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title="Inventory Overview"
        description="Monitor asset availability, borrow activity, overdue returns, and stock alerts from one operational view."
      />

      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <Alert type="error" message={error} onClose={() => setError('')} />

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Boxes} label="Total assets" value={numberFormat.format(cards.totalAssets || 0)} helper="All tracked inventory records" />
          <StatCard icon={PackageCheck} label="Available assets" value={numberFormat.format(cards.availableAssets || 0)} tone="green" helper="Ready for staff requests" />
          <StatCard icon={ClipboardCheck} label="Borrowed assets" value={numberFormat.format(cards.borrowedAssets || 0)} tone="amber" helper="Currently checked out" />
          <StatCard icon={TimerReset} label="Overdue returns" value={numberFormat.format(cards.overdueReturns || 0)} tone="red" helper="Approved requests past due" />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="surface p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-950">Monthly borrow activity</h2>
                <p className="text-sm text-slate-500">Request volume over the last 12 months</p>
              </div>
            </div>
            {summary?.monthlyBorrowActivity?.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary.monthlyBorrowActivity} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="requests" stroke="#dc2626" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No borrow activity yet" message="Borrow request trends will appear after staff submit requests." />
            )}
          </div>

          <div className="surface p-5">
            <h2 className="text-base font-bold text-slate-950">Assets by condition</h2>
            <p className="text-sm text-slate-500">Quality mix across tracked assets</p>
            {summary?.assetsByCondition?.length ? (
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={summary.assetsByCondition} dataKey="value" nameKey="name" innerRadius={55} outerRadius={92} paddingAngle={3}>
                      {summary.assetsByCondition.map((entry, index) => (
                        <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No condition data" message="Add assets with condition values to populate this chart." />
            )}
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="surface p-5">
            <h2 className="text-base font-bold text-slate-950">Assets by category</h2>
            <p className="text-sm text-slate-500">Inventory distribution by asset type</p>
            {summary?.assetsByCategory?.length ? (
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.assetsByCategory} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#dc2626" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No category data" message="Create categories and assign assets to them." />
            )}
          </div>

          <div className="surface overflow-hidden">
            <div className="border-b border-slate-200 p-5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-brand-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-950">Low-stock and unavailable alerts</h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">Assets with quantity at or below 2, retired status, or active unavailability.</p>
            </div>
            {summary?.lowStockAssets?.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Asset</th>
                      <th className="px-5 py-3">Qty</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Location</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {summary.lowStockAssets.map((asset) => (
                      <tr key={asset.id}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{asset.asset_name}</p>
                          <p className="text-xs text-slate-500">{asset.asset_tag}</p>
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-700">{asset.quantity}</td>
                        <td className="px-5 py-3">
                          <StatusBadge value={asset.status} />
                        </td>
                        <td className="px-5 py-3 text-slate-600">{asset.location_name || 'Unassigned'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-5">
                <EmptyState title="No active alerts" message="All tracked assets are currently stocked and available." />
              </div>
            )}
          </div>
        </section>

        <section className="surface overflow-hidden">
          <div className="border-b border-slate-200 p-5">
            <h2 className="text-base font-bold text-slate-950">Recent borrow requests</h2>
            <p className="mt-1 text-sm text-slate-500">Latest request activity across the organization.</p>
          </div>
          {summary?.recentRequests?.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Asset</th>
                    <th className="px-5 py-3">Requested by</th>
                    <th className="px-5 py-3">Borrow date</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {summary.recentRequests.map((request) => (
                    <tr key={request.id}>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900">{request.asset_name || 'Deleted asset'}</p>
                        <p className="text-xs text-slate-500">{request.asset_tag || 'No tag'}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{request.requested_by_name || 'Deleted user'}</td>
                      <td className="px-5 py-3 text-slate-600">{formatDate(request.borrow_date)}</td>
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
              <EmptyState title="No recent requests" message="Borrow requests will appear here after staff submit them." />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
