import { ArrowRight, Boxes, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: 'admin@stockit.local', password: 'Password123!' });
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
    setLoading(true);
    const result = await login(form);
    setLoading(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
  };

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1fr_0.9fr]">
      <section className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
              <Boxes className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-black tracking-normal text-slate-950">StockIt</p>
              <p className="text-sm font-medium text-slate-500">Inventory & Asset Management</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Secure access</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">Sign in to manage inventory</h1>
            <p className="mt-2 text-sm text-slate-500">Use your assigned account to manage assets, requests, reports, and audit history.</p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={submit}>
            <Alert type="error" message={error} onClose={() => setError('')} />
            <label className="block space-y-1.5">
              <span className="form-label">Email address</span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input
                  className="form-input pl-9"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField}
                  placeholder="admin@stockit.local"
                  required
                />
              </div>
            </label>
            <label className="block space-y-1.5">
              <span className="form-label">Password</span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input
                  className="form-input pl-9"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={updateField}
                  placeholder="Enter your password"
                  required
                />
              </div>
            </label>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 rounded-lg border border-red-100 bg-brand-50 p-4 text-sm text-brand-900">
            <p className="font-bold">Seeded demo accounts</p>
            <p className="mt-1">Admin: admin@stockit.local</p>
            <p>Manager: manager@stockit.local</p>
            <p>Staff: staff@stockit.local</p>
            <p className="mt-1">Password: Password123!</p>
          </div>

          <p className="mt-6 text-sm text-slate-500">
            Need a staff account?{' '}
            <Link className="font-semibold text-brand-700 hover:text-brand-800" to="/register">
              Register here
            </Link>
          </p>
        </div>
      </section>

      <section className="hidden border-l border-red-100 bg-brand-700 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-red-100">Portfolio-ready business system</p>
          <h2 className="mt-4 max-w-xl text-4xl font-black leading-tight tracking-normal">Track office assets from request to return with clean audit visibility.</h2>
        </div>
        <div className="grid gap-4">
          {[
            ['Role-based control', 'Admin, Inventory Manager, and Staff workflows stay separated.'],
            ['QR asset identity', 'Each asset can carry a scannable record linked to its details page.'],
            ['Operational reports', 'Dashboard cards, charts, overdue alerts, and audit logs support reviews.'],
          ].map(([title, description]) => (
            <div key={title} className="rounded-lg border border-white/20 bg-white/10 p-4 backdrop-blur">
              <p className="font-bold">{title}</p>
              <p className="mt-1 text-sm text-red-50">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
