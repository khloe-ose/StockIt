import { ArrowLeft, Boxes } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-8 text-center shadow-soft">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Boxes className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-brand-600">404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">The StockIt page you requested does not exist or you may not have access to it.</p>
        <Link className="btn-primary mt-6" to="/dashboard">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>
      </section>
    </main>
  );
}
