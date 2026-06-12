import clsx from 'clsx';

const statusStyles = {
  Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Borrowed: 'bg-amber-50 text-amber-700 ring-amber-200',
  'Under Maintenance': 'bg-sky-50 text-sky-700 ring-sky-200',
  Retired: 'bg-slate-100 text-slate-700 ring-slate-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
  Returned: 'bg-slate-100 text-slate-700 ring-slate-200',
  Overdue: 'bg-red-50 text-red-700 ring-red-200',
  Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Inactive: 'bg-slate-100 text-slate-700 ring-slate-200',
};

const conditionStyles = {
  New: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Good: 'bg-blue-50 text-blue-700 ring-blue-200',
  Fair: 'bg-amber-50 text-amber-700 ring-amber-200',
  Damaged: 'bg-red-50 text-red-700 ring-red-200',
};

export default function StatusBadge({ value, type = 'status' }) {
  const styles = type === 'condition' ? conditionStyles : statusStyles;

  return (
    <span className={clsx('inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset', styles[value] || 'bg-slate-100 text-slate-700 ring-slate-200')}>
      {value || 'Unknown'}
    </span>
  );
}
