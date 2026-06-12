import { format, parseISO } from 'date-fns';

export const formatDate = (value) => {
  if (!value) return 'Not set';
  return format(parseISO(String(value).slice(0, 10)), 'MMM d, yyyy');
};

export const formatDateTime = (value) => {
  if (!value) return 'Not set';
  return format(new Date(value), 'MMM d, yyyy h:mm a');
};

export const numberFormat = new Intl.NumberFormat('en-US');
