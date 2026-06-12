import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import clsx from 'clsx';

const styles = {
  error: 'border-red-200 bg-red-50 text-red-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-slate-200 bg-white text-slate-700',
};

export default function Alert({ type = 'info', message, onClose }) {
  if (!message) return null;

  const Icon = type === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <div className={clsx('flex items-start gap-3 rounded-lg border px-4 py-3 text-sm', styles[type])}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="flex-1">{message}</p>
      {onClose ? (
        <button type="button" className="rounded p-0.5 hover:bg-white/70" onClick={onClose} aria-label="Dismiss message">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
