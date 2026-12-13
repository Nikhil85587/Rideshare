import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Loading, Row, Window } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'

export function Account() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const leave = () => {
    signOut()
    navigate('/login', { replace: true })
  }

  async function remove(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    if (!confirm('Delete your account for good? This cannot be undone.')) return
    setBusy(true)
    setError(null)
    try {
      await api.deleteAccount(user.username, password)
      signOut()
      navigate('/register', { replace: true })
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="mono dim">Settings</span>
          <h1 className="display">Account</h1>
        </div>
      </div>

      <div className="grid-2 grid-2--even">
        <Window
          title="Profile"
          footer={
            <>
              <span className="mono dim">Signed in</span>
              <button type="button" className="btn btn--ghost btn--small" onClick={leave}>
                Sign out
              </button>
            </>
          }
        >
          {!user ? (
            <div className="empty">
              <Loading label="Loading profile" />
            </div>
          ) : (
            <>
              <Row label="Username">{user.username}</Row>
              <Row label="Email">{user.email}</Row>
              <Row label="Gender">{user.gender === 'FEMALE' ? 'Female' : 'Male'}</Row>
            </>
          )}
        </Window>

        <form onSubmit={remove}>
          <Window
            title="Delete account"
            footer={
              <>
                <span className="soft" style={{ fontSize: 13.5 }}>
                  Not possible while you're in an ongoing ride.
                </span>
                <button className="btn btn--danger btn--small" disabled={busy || !password || !user}>
                  {busy ? 'Deleting…' : 'Delete account'}
                </button>
              </>
            }
          >
            <p className="note" style={{ marginTop: 14 }}>
              Your login and profile are removed. Finished rides keep a placeholder so the other riders' fares still add up.
            </p>
            <Row label="Password" htmlFor="del-password">
              <input
                id="del-password"
                className="input"
                type="password"
                autoComplete="current-password"
                placeholder="Confirm with your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Row>
            {error && (
              <p className="note note--error" role="alert">
                {error}
              </p>
            )}
          </Window>
        </form>
      </div>
    </>
  )
}
