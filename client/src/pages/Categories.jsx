import { Edit, FolderTree, Plus, Save, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { api, getApiError } from '../services/api.js';

const emptyForm = { name: '', description: '' };

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadCategories = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories');
      setCategories(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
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
      setError('Category name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.put(`/categories/${editing.id}`, form);
        setMessage('Category updated.');
      } else {
        await api.post('/categories', form);
        setMessage('Category created.');
      }
      resetForm();
      await loadCategories();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (category) => {
    setEditing(category);
    setForm({ name: category.name, description: category.description || '' });
  };

  const deleteCategory = async () => {
    setSaving(true);
    try {
      await api.delete(`/categories/${deleteTarget.id}`);
      setMessage('Category deleted.');
      setDeleteTarget(null);
      await loadCategories();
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
        title="Categories"
        description="Organize assets by type so inventory searches, reports, and charts stay clean."
      />

      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[380px_1fr] lg:p-8">
        <section className="surface p-5">
          <div className="mb-5 flex items-center gap-2">
            <FolderTree className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">{editing ? 'Edit category' : 'Add category'}</h2>
          </div>
          <form className="space-y-4" onSubmit={submit}>
            <Alert type="error" message={error} onClose={() => setError('')} />
            <Alert type="success" message={message} onClose={() => setMessage('')} />
            <label className="block space-y-1.5">
              <span className="form-label">Category name</span>
              <input className="form-input" name="name" value={form.name} onChange={updateField} placeholder="Laptops" required />
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Description</span>
              <textarea className="form-input min-h-28" name="description" value={form.description} onChange={updateField} placeholder="Short category description" />
            </label>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                {editing ? <Save className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Add category'}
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
            <LoadingState label="Loading categories..." />
          ) : categories.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3">Assets</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td className="px-5 py-4 font-semibold text-slate-950">{category.name}</td>
                      <td className="px-5 py-4 text-slate-600">{category.description || 'No description'}</td>
                      <td className="px-5 py-4 font-semibold text-slate-700">{category.asset_count || 0}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button type="button" className="icon-btn" onClick={() => startEdit(category)} title="Edit Category" aria-label={`Edit ${category.name}`} data-tooltip="Edit Category">
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button type="button" className="icon-btn" onClick={() => setDeleteTarget(category)} title="Delete Category" aria-label={`Delete ${category.name}`} data-tooltip="Delete Category">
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
              <EmptyState title="No categories yet" message="Create categories such as Laptops, Peripherals, or Furniture." />
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete category"
        description={deleteTarget ? `Delete ${deleteTarget.name}? You must move assets out of this category first.` : ''}
        confirmLabel="Delete category"
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteCategory}
        loading={saving}
      />
    </>
  );
}
