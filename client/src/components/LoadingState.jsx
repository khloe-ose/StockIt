import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

export default function LoadingState({ label = 'Loading...', fullScreen = false }) {
  return (
    <div className={clsx('flex items-center justify-center', fullScreen ? 'min-h-screen bg-slate-50' : 'min-h-48')}>
      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 shadow-sm">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  );
}
