import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { RouteFields, toParams } from '../components/RouteForm'
import { Loading, PhotoFigure, PlaceName, Row, Seats, Window } from '../components/ui'
import { api, formatDate, rideCreatedAt, type Ride } from '../lib/api'
import { useAuth } from '../lib/auth'
import { toPoint, type Point } from '../lib/geo'
import { useOngoingRide } from '../lib/hooks'
import { photos } from '../lib/photos'

export function Find() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const ongoing = useOngoingRide()
  const [from, setFrom] = useState<Point | null>(null)
  const [to, setTo] = useState<Point | null>(null)
  const [womenOnly, setWomenOnly] = useState(true)
  const [results, setResults] = useState<Ride[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [joining, setJoining] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isFemale = user?.gender === 'FEMALE'
  const safety = isFemale && womenOnly

  async function search() {
    if (!from || !to) return
    setSearching(true)
    setError(null)
    try {
      setResults(await api.findRides({ ...toParams(from, to), safety }))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSearching(false)
    }
  }

  async function join(ride: Ride) {
    if (!from || !to) return
    setJoining(ride.id)
    setError(null)
    try {
      const joined = await api.joinRide({ rideId: ride.id, ...toParams(from, to) })
      navigate(`/ride/${joined.id}`)
    } catch (e) {
      setError((e as Error).message)
      setJoining(null)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="mono dim">Passenger</span>
          <h1 className="display">Find a ride</h1>
        </div>
        <p>Rides show up here when their start and end are both within 2.5 km of yours.</p>
      </div>

      {ongoing && (
        <div className="banner" style={{ marginBottom: 24 }}>
          <span>You're already in a ride. You can join another once it's complete.</span>
          <Link to={`/ride/${ongoing.id}`} className="btn btn--small btn--ghost">
            Open ride
          </Link>
        </div>
      )}

      <div className="grid-2">
        <Window
          title="Your route"
          flush
          footer={
            <>
              <span className="mono dim">{from && to ? 'Ready' : 'Set A and B'}</span>
              <button type="button" className="btn" disabled={!from || !to || searching} onClick={search}>
                {searching ? 'Searching…' : 'Search rides'}
              </button>
            </>
          }
        >
          <RouteFields
            from={from}
            to={to}
            showRadius
            onChange={(f, t) => {
              setFrom(f)
              setTo(t)
              setResults(null)
            }}
          >
            {isFemale && (
              <Row label="Safety" htmlFor="women-only">
                <label className="switch">
                  <input id="women-only" type="checkbox" checked={womenOnly} onChange={(e) => setWomenOnly(e.target.checked)} />
                  <span className="switch__track" aria-hidden="true" />
                  <span style={{ fontSize: 14 }}>Only show rides with women</span>
                </label>
              </Row>
            )}
          </RouteFields>
        </Window>

        <div className="stack">
          {error && <p className="note note--error" role="alert" style={{ margin: 0 }}>{error}</p>}
          {results === null ? (
            searching ? (
              <Window title="Matches">
                <div className="empty">
                  <Loading label="Searching rides" />
                </div>
              </Window>
            ) : (
              <PhotoFigure photo={photos.signalDusk} className="find-photo" />
            )
          ) : (
            <Window title="Matches" aside={`${results.length} found`}>
              {results.length === 0 ? (
                <div className="empty">
                  <h3 className="display">No rides yet</h3>
                  <p>
                    Nobody is driving this way right now. <Link to="/offer">Offer the ride yourself</Link> and let others join you.
                  </p>
                </div>
              ) : (
                results.map((r) => (
                  <article className="result" key={r.id}>
                    <div>
                      <div className="route">
                        <div className="route__line">
                          <span className="mono">From</span>
                          <span className="route__name">
                            <PlaceName point={toPoint(r.from[0])} />
                          </span>
                        </div>
                        <div className="route__line">
                          <span className="mono">To</span>
                          <span className="route__name">
                            <PlaceName point={toPoint(r.to[0])} />
                          </span>
                        </div>
                      </div>
                      <div className="result__meta mono">
                        <span>{r.model}</span>
                        <Seats taken={r.users.length} total={r.totalPassengers} />
                        <span>{formatDate(rideCreatedAt(r.id))}</span>
                      </div>
                    </div>
                    <button type="button" className="btn btn--small" disabled={!!ongoing || joining !== null} onClick={() => join(r)}>
                      {joining === r.id ? 'Joining…' : 'Join'}
                    </button>
                  </article>
                ))
              )}
            </Window>
          )}
        </div>
      </div>
    </>
  )
}
