import { CalendarDays, X } from 'lucide-react';
import { useState } from 'react';

import Alert from './Alert.jsx';
import { api, getApiError } from '../services/api.js';

const today = new Date().toISOString().slice(0, 10);

export default function BorrowRequestModal({ asset, open, onClose, onSuccess }) {
  const [form, setForm] = useState({
    purpose: '',
    borrow_date: today,
    expected_return_date: today,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open || !asset) return null;

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.purpose.trim().length < 5) {
      setError('Purpose must be at least 5 characters.');
      return;
    }

    if (form.expected_return_date < form.borrow_date) {
      setError('Expected return date must be after the borrow date.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/borrow-requests', {
        asset_id: asset.id,
        ...form,
      });
      onSuccess?.();
      onClose();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <form className="w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-soft" onSubmit={submit}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Borrow request</p>
            <h2 className="mt-1 text-lg font-bold text-slate-950">{asset.asset_name}</h2>
            <p className="mt-1 text-sm text-slate-500">{asset.asset_tag}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close borrow request form">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-4 p-5">
          <Alert type="error" message={error} onClose={() => setError('')} />
          <label className="block space-y-1.5">
            <span className="form-label">Purpose</span>
            <textarea
              name="purpose"
              className="form-input min-h-24"
              value={form.purpose}
              onChange={updateField}
              placeholder="Example: Presentation setup for department seminar"
              required
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="form-label">Borrow date</span>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input type="date" name="borrow_date" className="form-input pl-9" value={form.borrow_date} onChange={updateField} required />
              </div>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Expected return date</span>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input type="date" name="expected_return_date" className="form-input pl-9" value={form.expected_return_date} onChange={updateField} required />
              </div>
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 p-4">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit request'}
          </button>
        </div>
      </form>
    </div>
  );
}
