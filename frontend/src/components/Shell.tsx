import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../lib/auth'
import { Logo, ThemeToggle } from './ui'

export function RequireAuth() {
  const { token } = useAuth()
  const location = useLocation()
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export function Shell() {
  const { user } = useAuth()
  const initial = user?.username?.trim().charAt(0).toUpperCase()

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="wordmark">
          <Logo />
          RideShare
        </Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>
            Find
          </NavLink>
          <NavLink to="/offer">Offer</NavLink>
          <NavLink to="/my-rides">My rides</NavLink>
          <NavLink to="/account">Account</NavLink>
        </nav>
        <div className="topbar__right">
          <ThemeToggle />
          <Link to="/account" className="avatar" aria-label="Your account" title={user?.username}>
            {initial || '·'}
          </Link>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer mono">
        <span>Fuel shared at ₹100 / litre</span>
        <span>
          Maps ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>{' '}
          contributors
        </span>
      </footer>
    </div>
  )
}
