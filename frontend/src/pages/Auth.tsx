import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { PhotoFigure, Row, ThemeToggle, Logo, Window } from '../components/ui'
import { ApiError, api } from '../lib/api'
import { pendingVerification, useAuth } from '../lib/auth'
import { photos, type Photo } from '../lib/photos'

function AuthLayout({ photo, children }: { photo: Photo; children: ReactNode }) {
  return (
    <div className="auth">
      <PhotoFigure photo={photo} className="auth__photo" eager />
      <div className="auth__panel">
        <div className="auth__top">
          <Link to="/login" className="wordmark">
            <Logo />
            RideShare
          </Link>
          <ThemeToggle />
        </div>
        <div className="auth__content">{children}</div>
        <p className="auth__legal mono">Split the fuel, not the bill</p>
      </div>
    </div>
  )
}

function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, setError, run }
}

export function Login() {
  const { token, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run } = useSubmit()

  const state = location.state as { from?: string; notice?: string } | null
  const from = state?.from ?? '/'
  if (token) return <Navigate to={from} replace />

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      try {
        const res = await api.login(username.trim(), password)
        signIn(res.token, res.userId)
        navigate(from, { replace: true })
      } catch (err) {
        // 403 with a userId means the password was right but the email isn't verified yet.
        const unverifiedId = err instanceof ApiError && err.status === 403 ? (err.data as { userId?: string } | null)?.userId : undefined
        if (unverifiedId) {
          pendingVerification.set(unverifiedId)
          navigate('/verify', { state: { notice: 'Verify your email to finish signing in.' } })
          return
        }
        throw err
      }
    })
  }

  return (
    <AuthLayout photo={photos.underpassNight}>
      <h1 className="display">Share the drive</h1>
      <p>Find someone heading your way, or fill the empty seats in your car and split the fuel.</p>
      <form onSubmit={submit}>
        <Window
          title="Sign in"
          footer={
            <>
              <span className="soft" style={{ fontSize: 14 }}>
                New here? <Link to="/register">Create an account</Link>
              </span>
              <button className="btn" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </>
          }
        >
          <Row label="Username" htmlFor="username">
            <input id="username" className="input" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
          </Row>
          <Row label="Password" htmlFor="password">
            <input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Row>
          {error && <p className="note note--error" role="alert">{error}</p>}
          {!error && state?.notice && <p className="note" role="status">{state.notice}</p>}
        </Window>
      </form>
    </AuthLayout>
  )
}

export function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '', gender: '' })
  const { busy, error, setError, run } = useSubmit()
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.gender) {
      setError('Please choose a gender. It decides whether women-only rides are available to you.')
      return
    }
    run(async () => {
      const text = await api.register(form)
      const id = /UserId is:\s*(\S+)/i.exec(text)?.[1]
      if (!id) throw new Error(text)
      pendingVerification.set(id)
      navigate('/verify', { state: { notice: `We sent a 4-digit code to ${form.email}.` } })
    })
  }

  return (
    <AuthLayout photo={photos.expresswayNight}>
      <h1 className="display">Get on board</h1>
      <p>One account for both sides: offer seats when you drive, book one when you don't.</p>
      <form onSubmit={submit}>
        <Window
          title="New account"
          footer={
            <>
              <span className="soft" style={{ fontSize: 14 }}>
                Have an account? <Link to="/login">Sign in</Link>
              </span>
              <button className="btn" disabled={busy}>
                {busy ? 'Creating…' : 'Create account'}
              </button>
            </>
          }
        >
          <Row label="Username" htmlFor="r-username">
            <input id="r-username" className="input" autoComplete="username" required value={form.username} onChange={set('username')} />
          </Row>
          <Row label="Email" htmlFor="r-email">
            <input id="r-email" className="input" type="email" autoComplete="email" required placeholder="you@email.com" value={form.email} onChange={set('email')} />
          </Row>
          <Row label="Password" htmlFor="r-password">
            <input id="r-password" className="input" type="password" autoComplete="new-password" required maxLength={12} placeholder="Up to 12 characters" value={form.password} onChange={set('password')} />
          </Row>
          <Row label="Gender">
            <div className="segmented" role="group" aria-label="Gender">
              {['female', 'male'].map((g) => (
                <button key={g} type="button" aria-pressed={form.gender === g} onClick={() => setForm({ ...form, gender: g })}>
                  {g === 'female' ? 'Female' : 'Male'}
                </button>
              ))}
            </div>
          </Row>
          {error && <p className="note note--error" role="alert">{error}</p>}
        </Window>
      </form>
    </AuthLayout>
  )
}

export function Verify() {
  const navigate = useNavigate()
  const location = useLocation()
  const userId = pendingVerification.get()
  const [otp, setOtp] = useState('')
  const [notice, setNotice] = useState<string | null>((location.state as { notice?: string } | null)?.notice ?? null)
  const { busy, error, setError, run } = useSubmit()
  const [resending, setResending] = useState(false)

  if (!userId) return <Navigate to="/register" replace />

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      await api.verify(userId, otp.trim())
      pendingVerification.clear()
      navigate('/login', { replace: true, state: { notice: 'Email verified. Sign in to start riding.' } })
    })
  }

  const resend = async () => {
    setResending(true)
    setError(null)
    try {
      setNotice(await api.resendOtp(userId))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resend the code')
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout photo={photos.expresswayNight}>
      <h1 className="display">Check your inbox</h1>
      <p>{notice ?? 'Enter the 4-digit code we emailed you.'} Codes expire after 5 minutes.</p>
      <form onSubmit={submit}>
        <Window
          title="Verify email"
          footer={
            <>
              <button type="button" className="link-btn" onClick={resend} disabled={resending}>
                {resending ? 'Sending…' : 'Send a new code'}
              </button>
              <button className="btn" disabled={busy || otp.trim().length !== 4}>
                {busy ? 'Checking…' : 'Verify'}
              </button>
            </>
          }
        >
          <Row label="Code" htmlFor="otp">
            <input
              id="otp"
              className="input tabular"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{4}"
              maxLength={4}
              required
              placeholder="0000"
              style={{ fontFamily: 'var(--font-mono)', letterSpacing: '.4em', fontSize: 18 }}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            />
          </Row>
          {error && <p className="note note--error" role="alert">{error}</p>}
        </Window>
      </form>
    </AuthLayout>
  )
}
