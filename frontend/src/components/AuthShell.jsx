import { Link } from 'react-router-dom'

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-12 text-white lg:flex">
        <Link to="/" className="text-2xl font-bold tracking-tight">
          Nexora
        </Link>
        <div>
          <h2 className="max-w-md text-4xl font-bold leading-tight">
            One platform. Smarter operations.
          </h2>
          <p className="mt-4 max-w-md text-indigo-100">
            Report issues, track progress and keep every request moving from open to closed.
          </p>
        </div>
        <p className="text-sm text-indigo-200">Organization operations, simplified.</p>
      </div>

      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <span className="text-2xl font-bold text-indigo-600">Nexora</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </div>
    </div>
  )
}
