import { Edit, MapPin, Plus, Save, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { api, getApiError } from '../services/api.js';

const emptyForm = { name: '', building: '', room: '', description: '' };

export default function Locations() {
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadLocations = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/locations');
      setLocations(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLocations();
  }, []);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Location name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.put(`/locations/${editing.id}`, form);
        setMessage('Location updated.');
      } else {
        await api.post('/locations', form);
        setMessage('Location created.');
      }
      resetForm();
      await loadLocations();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (location) => {
    setEditing(location);
    setForm({
      name: location.name || '',
      building: location.building || '',
      room: location.room || '',
      description: location.description || '',
    });
  };

  const deleteLocation = async () => {
    setSaving(true);
    try {
      await api.delete(`/locations/${deleteTarget.id}`);
      setMessage('Location deleted.');
      setDeleteTarget(null);
      await loadLocations();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Setup"
        title="Locations"
        description="Maintain physical inventory locations for offices, labs, storage rooms, and service areas."
      />

      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[380px_1fr] lg:p-8">
        <section className="surface p-5">
          <div className="mb-5 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">{editing ? 'Edit location' : 'Add location'}</h2>
          </div>
          <form className="space-y-4" onSubmit={submit}>
            <Alert type="error" message={error} onClose={() => setError('')} />
            <Alert type="success" message={message} onClose={() => setMessage('')} />
            <label className="block space-y-1.5">
              <span className="form-label">Location name</span>
              <input className="form-input" name="name" value={form.name} onChange={updateField} placeholder="IT Storage" required />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="form-label">Building</span>
                <input className="form-input" name="building" value={form.building} onChange={updateField} placeholder="Main Building" />
              </label>
              <label className="block space-y-1.5">
                <span className="form-label">Room</span>
                <input className="form-input" name="room" value={form.room} onChange={updateField} placeholder="IT-102" />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="form-label">Description</span>
              <textarea className="form-input min-h-28" name="description" value={form.description} onChange={updateField} placeholder="Access notes or location details" />
            </label>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                {editing ? <Save className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Add location'}
              </button>
              {editing ? (
                <button type="button" className="btn-secondary" onClick={resetForm} disabled={saving}>
                  <X className="h-4 w-4" aria-hidden="true" />
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="surface overflow-hidden">
          {loading ? (
            <LoadingState label="Loading locations..." />
          ) : locations.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Building</th>
                    <th className="px-5 py-3">Room</th>
                    <th className="px-5 py-3">Assets</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {locations.map((location) => (
                    <tr key={location.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-950">{location.name}</p>
                        <p className="text-xs text-slate-500">{location.description || 'No description'}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{location.building || 'Not set'}</td>
                      <td className="px-5 py-4 text-slate-600">{location.room || 'Not set'}</td>
                      <td className="px-5 py-4 font-semibold text-slate-700">{location.asset_count || 0}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button type="button" className="icon-btn" onClick={() => startEdit(location)} title="Edit Location" aria-label={`Edit ${location.name}`} data-tooltip="Edit Location">
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button type="button" className="icon-btn" onClick={() => setDeleteTarget(location)} title="Delete Location" aria-label={`Delete ${location.name}`} data-tooltip="Delete Location">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No locations yet" message="Add rooms, offices, labs, and storage areas used by your organization." />
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete location"
        description={deleteTarget ? `Delete ${deleteTarget.name}? You must move assets out of this location first.` : ''}
        confirmLabel="Delete location"
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteLocation}
        loading={saving}
      />
    </>
  );
}
