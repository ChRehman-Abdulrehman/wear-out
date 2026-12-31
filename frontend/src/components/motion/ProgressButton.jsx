export default function ProgressButton({
  loading = false,
  success = false,
  loadingText,
  successText,
  children,
  className = '',
  disabled = false,
  ...rest
}) {
  return (
    <button
      {...rest}
      type={rest.type || 'button'}
      disabled={disabled || loading || success}
      aria-busy={loading || undefined}
      className={`relative overflow-hidden ${className}`}
      data-state={success ? 'success' : loading ? 'loading' : 'idle'}
    >
      {loading && <span className="wo-progress-bar" aria-hidden="true" />}
      {success ? (
        <span className="relative z-[1] inline-flex items-center justify-center gap-2">
          <svg className="wo-check h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path pathLength="1" d="M4 12.5l5.2 5.2L20 6.8" />
          </svg>
          <span>{successText || children}</span>
        </span>
      ) : (
        <span className="relative z-[1] inline-flex items-center justify-center gap-2">
          {loading && <span className="wo-spinner h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
          <span>{loading ? loadingText || children : children}</span>
        </span>
      )}
    </button>
  );
}
