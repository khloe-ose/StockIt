import { ArrowRight, Boxes, Lock, Mail, User } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    const result = await register(form);
    setLoading(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    navigate('/dashboard', { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
            <Boxes className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-2xl font-black tracking-normal text-slate-950">StockIt</p>
            <p className="text-sm font-medium text-slate-500">Create a staff account</p>
          </div>
        </div>

        <h1 className="text-2xl font-bold tracking-normal text-slate-950">Register for access</h1>
        <p className="mt-2 text-sm text-slate-500">New public registrations are assigned the Staff role. Admins can change roles from User Management.</p>

        <form className="mt-8 space-y-5" onSubmit={submit}>
          <Alert type="error" message={error} onClose={() => setError('')} />
          <label className="block space-y-1.5">
            <span className="form-label">Full name</span>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <input className="form-input pl-9" name="name" value={form.name} onChange={updateField} placeholder="Jordan Lee" required />
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Email address</span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <input className="form-input pl-9" type="email" name="email" value={form.email} onChange={updateField} placeholder="you@organization.edu" required />
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Password</span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <input className="form-input pl-9" type="password" name="password" value={form.password} onChange={updateField} placeholder="At least 8 characters" required />
            </div>
          </label>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-500">
          Already have an account?{' '}
          <Link className="font-semibold text-brand-700 hover:text-brand-800" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
