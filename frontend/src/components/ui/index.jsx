import { useEffect } from 'react';

// ── Button ────────────────────────────────────────────────────────────────────
export const Button = ({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  type = 'button',
}) => {
  const base =
    'inline-flex items-center gap-2 font-mono font-medium transition-all duration-150 focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-teal-500 text-slate-950 hover:bg-teal-400 active:scale-95',
    danger: 'bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30 active:scale-95',
    ghost: 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 active:scale-95',
    outline: 'bg-transparent text-teal-400 border border-teal-500/50 hover:bg-teal-500/10 active:scale-95',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded',
    md: 'px-4 py-2 text-sm rounded-md',
    lg: 'px-6 py-3 text-base rounded-md',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};

// ── Badge ─────────────────────────────────────────────────────────────────────
export const Badge = ({ children, color = 'slate' }) => {
  const colors = {
    teal: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
    red: 'bg-red-500/15 text-red-400 border-red-500/30',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    slate: 'bg-slate-700/50 text-slate-400 border-slate-600/40',
    green: 'bg-green-500/15 text-green-400 border-green-500/30',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-mono rounded border ${colors[color]}`}>
      {children}
    </span>
  );
};

// ── Spinner ───────────────────────────────────────────────────────────────────
export const Spinner = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className="animate-spin"
    style={{ minWidth: size }}
  >
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.2" />
    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// ── Modal ─────────────────────────────────────────────────────────────────────
export const Modal = ({ open, onClose, title, children }) => {
  useEffect(() => {
    const handler = (e) => e.key === 'Escape' && onClose();
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700/60 rounded-xl shadow-2xl w-full max-w-md mx-4 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-slate-100 font-mono">{title}</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors text-xl leading-none">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

// ── Toast ─────────────────────────────────────────────────────────────────────
export const ToastContainer = ({ toasts }) => (
  <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 items-end">
    {toasts.map((t) => {
      const styles = {
        success: 'border-teal-500/50 bg-teal-950/90 text-teal-300',
        error: 'border-red-500/50 bg-red-950/90 text-red-300',
        info: 'border-slate-600/50 bg-slate-900/90 text-slate-300',
      };
      return (
        <div
          key={t.id}
          className={`px-4 py-2.5 rounded-lg border text-sm font-mono shadow-xl backdrop-blur animate-fade-in ${styles[t.type]}`}
        >
          {t.message}
        </div>
      );
    })}
  </div>
);

// ── EmptyState ────────────────────────────────────────────────────────────────
export const EmptyState = ({ icon, title, subtitle }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="text-4xl mb-3 opacity-40">{icon}</div>
    <p className="text-slate-400 font-mono text-sm font-medium">{title}</p>
    {subtitle && <p className="text-slate-600 text-xs mt-1">{subtitle}</p>}
  </div>
);

// ── Input ─────────────────────────────────────────────────────────────────────
export const Input = ({ label, error, className = '', ...props }) => (
  <div className="flex flex-col gap-1">
    {label && <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">{label}</label>}
    <input
      className={`bg-slate-800 border ${error ? 'border-red-500/60' : 'border-slate-700'} text-slate-200 text-sm font-mono rounded-md px-3 py-2 focus:outline-none focus:border-teal-500/60 placeholder:text-slate-600 transition-colors ${className}`}
      {...props}
    />
    {error && <span className="text-xs text-red-400 font-mono">{error}</span>}
  </div>
);

// ── Card ──────────────────────────────────────────────────────────────────────
export const Card = ({ children, className = '' }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-xl p-5 ${className}`}>
    {children}
  </div>
);
