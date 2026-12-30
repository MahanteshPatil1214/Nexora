export default function ErrorAlert({ message, onRetry, className = '' }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className={`rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{message}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-semibold text-red-700 underline underline-offset-2 hover:text-red-800"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  )
}
