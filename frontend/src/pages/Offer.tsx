import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { RouteFields, toParams } from '../components/RouteForm'
import { PhotoFigure, Row, Window } from '../components/ui'
import { api } from '../lib/api'
import type { Point } from '../lib/geo'
import { useOngoingRide } from '../lib/hooks'
import { photos } from '../lib/photos'

export function Offer() {
  const navigate = useNavigate()
  const ongoing = useOngoingRide()
  const [from, setFrom] = useState<Point | null>(null)
  const [to, setTo] = useState<Point | null>(null)
  const [models, setModels] = useState<string[]>([])
  const [maxPassengers, setMaxPassengers] = useState(5)
  const [model, setModel] = useState('')
  const [seats, setSeats] = useState(3)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .models()
      .then((m) => {
        setModels(m.models)
        setMaxPassengers(m.maxPassengers)
      })
      .catch((e) => setError((e as Error).message))
  }, [])

  const ready = from && to && model && !ongoing

  async function publish() {
    if (!from || !to || !model) return
    setBusy(true)
    setError(null)
    try {
      const ride = await api.createRide({ ...toParams(from, to), model, totalPassengers: seats })
      navigate(`/ride/${ride.id}`)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const seatOptions = Array.from({ length: Math.max(0, maxPassengers - 1) }, (_, i) => i + 2)

  return (
    <>
      <div className="page-head">
        <div>
          <span className="mono dim">Driver</span>
          <h1 className="display">Offer a ride</h1>
        </div>
        <p>Post where you're driving. People heading the same way join, and the fuel is split when the ride ends.</p>
      </div>

      {ongoing && (
        <div className="banner" style={{ marginBottom: 24 }}>
          <span>You're already in a ride. Complete it before offering a new one.</span>
          <Link to={`/ride/${ongoing.id}`} className="btn btn--small btn--ghost">
            Open ride
          </Link>
        </div>
      )}

      <div className="grid-2">
        <Window
          title="New ride"
          flush
          footer={
            <>
              {error ? (
                <span className="note note--error" role="alert" style={{ margin: 0 }}>
                  {error}
                </span>
              ) : (
                <span className="mono dim">{ready ? 'Ready to publish' : 'Route, seats and car'}</span>
              )}
              <button type="button" className="btn" disabled={!ready || busy} onClick={publish}>
                {busy ? 'Publishing…' : 'Publish ride'}
              </button>
            </>
          }
        >
          <RouteFields
            from={from}
            to={to}
            onChange={(f, t) => {
              setFrom(f)
              setTo(t)
            }}
          >
            <Row label="People">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div className="segmented" role="group" aria-label="People in the car, including you">
                  {seatOptions.map((n) => (
                    <button key={n} type="button" aria-pressed={seats === n} onClick={() => setSeats(n)}>
                      {n}
                    </button>
                  ))}
                </div>
                <span className="mono dim">Including you</span>
              </div>
            </Row>
            <Row label="Car" htmlFor="model">
              <select id="model" className="input" value={model} onChange={(e) => setModel(e.target.value)} required>
                <option value="" disabled>
                  {models.length ? 'Choose your car' : 'Loading cars…'}
                </option>
                {models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Row>
          </RouteFields>
        </Window>

        <div className="stack">
          <PhotoFigure photo={photos.expresswayDay} className="offer-photo" />
          <Window title="How the fare works">
            <ol className="steps">
              <li>
                <span className="mono">01</span>
                <p>
                  Fuel per km is <strong>₹100 ÷ your car's mileage</strong>. That's why the car model matters.
                </p>
              </li>
              <li>
                <span className="mono">02</span>
                <p>The cost of your own route is split equally between everyone in the car, you included.</p>
              </li>
              <li>
                <span className="mono">03</span>
                <p>Each passenger also covers the extra distance their pickup and drop-off add.</p>
              </li>
              <li>
                <span className="mono">04</span>
                <p>You receive what the passengers pay. No one makes a profit.</p>
              </li>
            </ol>
          </Window>
        </div>
      </div>
    </>
  )
}
