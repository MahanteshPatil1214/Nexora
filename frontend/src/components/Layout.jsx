import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { roleLabel } from '../utils/roles.js'

const NAV_BY_ROLE = {
  REQUESTER: [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/requests', label: 'My Requests', end: true },
    { to: '/requests/new', label: 'New Request' },
  ],
  TECHNICIAN: [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/tasks', label: 'My Tasks', end: true },
  ],
  ADMIN: [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/requests', label: 'All Requests', end: true },
    { to: '/users', label: 'Users' },
    { to: '/departments', label: 'Departments' },
    { to: '/categories', label: 'Categories' },
    { to: '/reports', label: 'Reports' },
  ],
}

function navLinksFor(role) {
  return NAV_BY_ROLE[role] || []
}

function linkClass({ isActive }) {
  return [
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  ].join(' ')
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const links = navLinksFor(user?.role)

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-xl font-bold tracking-tight text-indigo-600">
              Nexora
            </Link>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {user && (
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden items-center gap-2 text-sm sm:flex">
                <Link
                  to="/profile"
                  className="font-medium text-slate-700 hover:text-indigo-600"
                  title="Profile"
                >
                  {user.name}
                </Link>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  {roleLabel(user.role)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Logout
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 md:hidden"
                aria-label="Toggle navigation"
                aria-expanded={menuOpen}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                  {menuOpen ? (
                    <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                  ) : (
                    <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
                  )}
                </svg>
              </button>
            </div>
          )}
        </div>

        {menuOpen && (
          <nav className="border-t border-slate-200 bg-white px-4 py-2 md:hidden" aria-label="Mobile navigation">
            {links.map((link) => (
              <NavLink
                key={`${link.to}-${link.label}`}
                to={link.to}
                end={link.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/profile"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              Profile
            </NavLink>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
