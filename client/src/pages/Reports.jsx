import { Download, FileBarChart, Printer } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { api, getApiError } from '../services/api.js';
import { formatDate, formatDateTime } from '../utils/formatters.js';

const colors = ['#dc2626', '#059669', '#d97706', '#2563eb', '#64748b'];

export default function Reports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadReport = async () => {
      try {
        const { data } = await api.get('/reports');
        setReport(data);
      } catch (requestError) {
        setError(getApiError(requestError));
      } finally {
        setLoading(false);
      }
    };

    loadReport();
  }, []);

  const csvHref = useMemo(() => {
    if (!report?.inventoryByLocation?.length) return null;
    const headers = ['Location', 'Total Assets', 'Available', 'Borrowed', 'Total Quantity'];
    const rows = report.inventoryByLocation.map((row) => [
      row.location,
      row.total_assets,
      row.available_assets,
      row.borrowed_assets,
      row.total_quantity,
    ]);
    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  }, [report]);

  if (loading) {
    return <LoadingState label="Generating reports..." />;
  }

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Inventory Reports"
        description={report?.generatedAt ? `Generated ${formatDateTime(report.generatedAt)}` : 'Generate operational reports for inventory reviews.'}
        actions={
          <div className="flex flex-wrap gap-2">
            {csvHref ? (
              <a className="btn-secondary" href={csvHref} download="stockit-inventory-by-location.csv">
                <Download className="h-4 w-4" aria-hidden="true" />
                Export CSV
              </a>
            ) : null}
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print report
            </button>
          </div>
        }
      />

      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <Alert type="error" message={error} onClose={() => setError('')} />

        <section className="grid gap-6 xl:grid-cols-2">
          <div className="surface p-5">
            <div className="mb-4 flex items-center gap-2">
              <FileBarChart className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-950">Inventory by location</h2>
            </div>
            {report?.inventoryByLocation?.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.inventoryByLocation} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="location" stroke="#64748b" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="total_assets" name="Total assets" fill="#dc2626" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No inventory report data" message="Add assets and assign locations to populate this report." />
            )}
          </div>

          <div className="surface p-5">
            <h2 className="text-base font-bold text-slate-950">Borrow status breakdown</h2>
            <p className="text-sm text-slate-500">Current request state distribution</p>
            {report?.borrowStatusBreakdown?.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={report.borrowStatusBreakdown} dataKey="count" nameKey="status" innerRadius={55} outerRadius={92} paddingAngle={3}>
                      {report.borrowStatusBreakdown.map((entry, index) => (
                        <Cell key={entry.status} fill={colors[index % colors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No borrow status data" message="Borrow requests will populate this chart." />
            )}
          </div>
        </section>

        <section className="surface overflow-hidden">
          <div className="border-b border-slate-200 p-5">
            <h2 className="text-base font-bold text-slate-950">Inventory by location table</h2>
            <p className="mt-1 text-sm text-slate-500">Printable summary for administrative reviews.</p>
          </div>
          {report?.inventoryByLocation?.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3">Total assets</th>
                    <th className="px-5 py-3">Available</th>
                    <th className="px-5 py-3">Borrowed</th>
                    <th className="px-5 py-3">Total quantity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {report.inventoryByLocation.map((row) => (
                    <tr key={row.location}>
                      <td className="px-5 py-3 font-semibold text-slate-950">{row.location}</td>
                      <td className="px-5 py-3 text-slate-600">{row.total_assets || 0}</td>
                      <td className="px-5 py-3 text-slate-600">{row.available_assets || 0}</td>
                      <td className="px-5 py-3 text-slate-600">{row.borrowed_assets || 0}</td>
                      <td className="px-5 py-3 text-slate-600">{row.total_quantity || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No report rows" message="Inventory rows will appear after assets are created." />
            </div>
          )}
        </section>

        <section className="grid gap-6 xl:grid-cols-2">
          <div className="surface overflow-hidden">
            <div className="border-b border-slate-200 p-5">
              <h2 className="text-base font-bold text-slate-950">Overdue returns</h2>
            </div>
            {report?.overdueRequests?.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {report.overdueRequests.map((request) => (
                      <tr key={request.id}>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-950">{request.asset_name || 'Deleted asset'}</p>
                          <p className="text-xs text-slate-500">{request.requested_by_name || 'Deleted user'}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">Due {formatDate(request.expected_return_date)}</td>
                        <td className="px-5 py-4">
                          <StatusBadge value="Overdue" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-5">
                <EmptyState title="No overdue returns" message="There are currently no overdue approved borrow requests." />
              </div>
            )}
          </div>

          <div className="surface overflow-hidden">
            <div className="border-b border-slate-200 p-5">
              <h2 className="text-base font-bold text-slate-950">Low-stock assets</h2>
            </div>
            {report?.lowStockAssets?.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {report.lowStockAssets.map((asset) => (
                      <tr key={asset.id}>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-950">{asset.asset_name}</p>
                          <p className="text-xs text-slate-500">{asset.asset_tag}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{asset.location_name || 'Unassigned'}</td>
                        <td className="px-5 py-4 font-semibold text-slate-700">Qty {asset.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-5">
                <EmptyState title="No low-stock assets" message="Assets with quantity 2 or below will appear here." />
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
