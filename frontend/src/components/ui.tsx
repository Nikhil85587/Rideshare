import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cachedPlaceName, formatCoords, placeName, searchPlaces, type PlaceResult, type Point } from '../lib/geo'
import type { Photo } from '../lib/photos'
import { useTheme } from '../lib/theme'

/** The OS-style card used for every panel. */
export function Window({
  title,
  aside,
  footer,
  flush,
  children,
  className = '',
}: {
  title: string
  aside?: ReactNode
  footer?: ReactNode
  flush?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`window ${className}`} aria-label={title}>
      <div className="window__bar">
        <div className="window__lights" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <h2 className="window__title">{title}</h2>
        {aside && <div className="window__aside">{aside}</div>}
      </div>
      <div className={flush ? 'window__body window__body--flush' : 'window__body'}>{children}</div>
      {footer && <div className="window__foot">{footer}</div>}
    </section>
  )
}

/** A label-column row, like the header lines of a mail message. */
export function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="row">
      <label className="row__label" htmlFor={htmlFor}>
        {label}
      </label>
      <div className="row__value">{children}</div>
    </div>
  )
}

export function PhotoFigure({ photo, className = '', eager }: { photo: Photo; className?: string; eager?: boolean }) {
  return (
    <figure className={`photo ${className}`}>
      <img src={photo.src} alt={photo.alt} loading={eager ? 'eager' : 'lazy'} />
      <figcaption>
        {photo.place} · Photo{' '}
        <a href={photo.source} target="_blank" rel="noreferrer">
          {photo.author}
        </a>
        ,{' '}
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
          {photo.license}
        </a>
      </figcaption>
    </figure>
  )
}

export function Seats({ taken, total }: { taken: number; total: number }) {
  return (
    <span className="seats" role="img" aria-label={`${taken} of ${total} seats taken`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < taken ? 'taken' : ''} />
      ))}
    </span>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <span className="dots-loading" role="status" aria-label={label}>
      <span />
      <span />
      <span />
    </span>
  )
}

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <line x1="9" y1="23" x2="23" y2="9" stroke="currentColor" strokeWidth="2" strokeDasharray="2 3" strokeLinecap="round" />
      <circle cx="8" cy="24" r="4" fill="currentColor" />
      <circle cx="24" cy="8" r="4" fill="currentColor" />
    </svg>
  )
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <button type="button" className="theme-toggle mono" onClick={toggle} aria-label="Toggle colour theme">
      <span className="theme-toggle__icon" aria-hidden="true" />
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  )
}

/** A place name for a point, looked up from OpenStreetMap; falls back to coordinates. */
export function PlaceName({ point }: { point: Point }) {
  const [name, setName] = useState(() => cachedPlaceName(point))

  useEffect(() => {
    let alive = true
    const cached = cachedPlaceName(point)
    setName(cached)
    if (!cached) {
      placeName(point)
        .then((n) => alive && setName(n))
        .catch(() => alive && setName(formatCoords(point)))
    }
    return () => {
      alive = false
    }
  }, [point.lat, point.lng])

  return <span title={formatCoords(point)}>{name ?? formatCoords(point)}</span>
}

/**
 * Search box for a place. Shows the chosen point's name; typing and pressing Enter
 * searches OpenStreetMap (searching on every keystroke is against Nominatim's policy).
 */
export function PlaceField({
  id,
  value,
  placeholder,
  onPick,
  onFocus,
}: {
  id: string
  value: Point | null
  placeholder: string
  onPick: (p: Point) => void
  onFocus?: () => void
}) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(false)
  const [results, setResults] = useState<PlaceResult[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listId = useId()
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setResults(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  async function search() {
    const q = query.trim()
    if (!q) return
    setBusy(true)
    setError(null)
    try {
      const found = await searchPlaces(q)
      setResults(found)
      if (!found.length) setError('No places found')
    } catch {
      setError("Couldn't search places right now")
    } finally {
      setBusy(false)
    }
  }

  function pick(r: PlaceResult) {
    onPick({ lat: r.lat, lng: r.lng })
    setResults(null)
    setEditing(false)
    setQuery('')
  }

  const showName = value && !editing

  return (
    <div className="place" ref={wrap}>
      {showName ? (
        <button
          type="button"
          id={id}
          className="input"
          style={{ textAlign: 'left', border: 0, background: 'none' }}
          onClick={() => {
            setEditing(true)
            onFocus?.()
          }}
        >
          <PlaceName point={value} />
        </button>
      ) : (
        <input
          id={id}
          className="input"
          autoFocus={editing}
          value={query}
          placeholder={placeholder}
          aria-controls={listId}
          aria-expanded={!!results?.length}
          onFocus={onFocus}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={() => !query && setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              search()
            }
            if (e.key === 'Escape') {
              setResults(null)
              setEditing(false)
            }
          }}
        />
      )}
      {busy && (
        <div className="coords" style={{ position: 'absolute', right: 0, top: 16 }}>
          <Loading label="Searching" />
        </div>
      )}
      {error && !results?.length && <div className="coords" style={{ paddingBottom: 8 }}>{error}</div>}
      {results && results.length > 0 && (
        <ul className="place__results" id={listId}>
          {results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button type="button" onClick={() => pick(r)}>
                {r.name}
                <small>{r.detail}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
