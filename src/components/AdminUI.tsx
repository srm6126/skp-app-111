import React, { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { uploadImageToCloudinary } from '../lib/adminStore';

export const SectionHeader: React.FC<{
  number: number;
  title: string;
  description: string;
  actions?: React.ReactNode;
}> = ({ number, title, description, actions }) => (
  <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
    <div>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Section {number} of 35</p>
      <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        {title}
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">{description}</p>
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
  </div>
);

export const Panel: React.FC<{
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, actions, children, className = '' }) => (
  <section
    className={`rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${className}`}
  >
    {(title || subtitle || actions) && (
      <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          {title && (
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {actions ? <div className="flex items-center gap-2 shrink-0">{actions}</div> : null}
      </div>
    )}
    <div className="p-5">{children}</div>
  </section>
);

export const ToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-b-0 dark:border-slate-800/70">
    <div className="min-w-0">
      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{label}</div>
      {description && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</div>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
        checked ? 'bg-violet-600' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const Field: React.FC<{
  label: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, hint, children }) => (
  <label className="block space-y-1.5">
    <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">{label}</span>
    {children}
    {hint && <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
  </label>
);

export const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500';

export const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-violet-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export const btnSecondary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

export const btnDanger =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-rose-700 transition-colors disabled:opacity-50 cursor-pointer';

export const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
}> = ({ label, value, onChange }) => (
  <Field label={label}>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-12 cursor-pointer rounded-md border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} font-mono uppercase`}
      />
    </div>
  </Field>
);

export const CloudinaryUploadField: React.FC<{
  label: string;
  value: string;
  onChange: (url: string) => void;
  adminToken: string | null;
  onError: (msg: string) => void;
  onSuccess: (msg: string) => void;
}> = ({ label, value, onChange, adminToken, onError, onSuccess }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToCloudinary(file, adminToken);
      onChange(url);
      onSuccess(`Uploaded to Cloudinary: ${file.name}`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Cloudinary upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Field label={label} hint="Uses Cloudinary (zero Firebase Storage usage). Paste a URL or upload directly.">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://res.cloudinary.com/..."
          className={inputCls}
        />
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className={btnSecondary}
        >
          <Upload className="h-4 w-4" />
          <span>{uploading ? 'Uploading…' : 'Upload'}</span>
        </button>
      </div>
      {value && (
        <div className="mt-2 flex items-center gap-3">
          <img
            src={value}
            alt={label}
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
          />
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-xs text-rose-600 hover:underline dark:text-rose-400"
          >
            Remove
          </button>
        </div>
      )}
    </Field>
  );
};

export const StatusText: React.FC<{
  status: string;
}> = ({ status }) => {
  const s = status.toLowerCase();
  let cls = 'text-slate-600 dark:text-slate-400';
  if (s === 'connected' || s === 'active' || s === 'approved' || s === 'paid' || s === 'resolved' || s === 'delivered' || s === 'success' || s === 'completed' || s === 'sent') {
    cls = 'text-emerald-700 dark:text-emerald-400';
  } else if (s === 'not configured' || s === 'pending' || s === 'warn' || s === 'suspended' || s === 'processing' || s === 'format valid' || s === 'replied' || s === 'open' || s === 'scheduled') {
    cls = 'text-amber-700 dark:text-amber-400';
  } else if (s === 'error' || s === 'banned' || s === 'rejected' || s === 'failed' || s === 'locked' || s === 'cancelled' || s === 'terminated') {
    cls = 'text-rose-700 dark:text-rose-400';
  }
  return <span className={`text-xs font-semibold ${cls}`}>{status}</span>;
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}> = ({ open, onClose, title, children, wide }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${
          wide ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

export const PaginationBar: React.FC<{
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}> = ({ page, pageSize, total, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
      <span className="tabular-nums">
        Showing {start}–{end} of {total} (20/page Firestore limit)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={btnSecondary}
        >
          Previous
        </button>
        <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={btnSecondary}
        >
          Next
        </button>
      </div>
    </div>
  );
};
