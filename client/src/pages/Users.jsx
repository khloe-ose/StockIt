import { Edit, Plus, Save, Trash2, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, getApiError } from '../services/api.js';
import { formatDate } from '../utils/formatters.js';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'Staff',
  status: 'Active',
};

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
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

    if (!form.name.trim() || !form.email.trim()) {
      setError('Name and email are required.');
      return;
    }

    if (!editing && form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form };
      if (editing && !payload.password) {
        delete payload.password;
      }

      if (editing) {
        await api.put(`/users/${editing.id}`, payload);
        setMessage('User updated.');
      } else {
        await api.post('/users', payload);
        setMessage('User created.');
      }
      resetForm();
      await loadUsers();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (user) => {
    setEditing(user);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      status: user.status,
    });
  };

  const deleteUser = async () => {
    setSaving(true);
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      setMessage('User deleted.');
      setDeleteTarget(null);
      await loadUsers();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Create staff accounts, assign roles, disable access, and maintain user records."
      />

      <div className="grid gap-6 p-4 sm:p-6 xl:grid-cols-[420px_1fr] lg:p-8">
        <section className="surface p-5">
          <div className="mb-5 flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">{editing ? 'Edit user' : 'Add user'}</h2>
          </div>
          <form className="space-y-4" onSubmit={submit}>
            <Alert type="error" message={error} onClose={() => setError('')} />
            <Alert type="success" message={message} onClose={() => setMessage('')} />
            <label className="block space-y-1.5">
              <span className="form-label">Full name</span>
              <input className="form-input" name="name" value={form.name} onChange={updateField} placeholder="Mika Reyes" required />
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Email address</span>
              <input className="form-input" type="email" name="email" value={form.email} onChange={updateField} placeholder="user@stockit.local" required />
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">{editing ? 'New password (optional)' : 'Password'}</span>
              <input className="form-input" type="password" name="password" value={form.password} onChange={updateField} placeholder="At least 8 characters" required={!editing} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="form-label">Role</span>
                <select className="form-input" name="role" value={form.role} onChange={updateField}>
                  <option value="Admin">Admin</option>
                  <option value="Inventory Manager">Inventory Manager</option>
                  <option value="Staff">Staff</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="form-label">Status</span>
                <select className="form-input" name="status" value={form.status} onChange={updateField}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                {editing ? <Save className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Add user'}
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
            <LoadingState label="Loading users..." />
          ) : users.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">User</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Created</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-950">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{user.role}</td>
                      <td className="px-5 py-4">
                        <StatusBadge value={user.status} />
                      </td>
                      <td className="px-5 py-4 text-slate-600">{formatDate(user.created_at)}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button type="button" className="icon-btn" onClick={() => startEdit(user)} title="Edit User" aria-label={`Edit ${user.name}`} data-tooltip="Edit User">
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setDeleteTarget(user)}
                            title="Delete User"
                            aria-label={`Delete ${user.name}`}
                            data-tooltip="Delete User"
                            disabled={Number(user.id) === Number(currentUser.id)}
                          >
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
              <EmptyState title="No users found" message="Create accounts for administrators, inventory managers, and staff." />
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete user"
        description={deleteTarget ? `Delete ${deleteTarget.name}? Borrow and audit history will retain deleted-user references.` : ''}
        confirmLabel="Delete user"
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteUser}
        loading={saving}
      />
    </>
  );
}
