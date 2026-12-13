import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Loading, PlaceName, Seats, Window } from '../components/ui'
import { api, formatDate, rideCreatedAt, type Ride } from '../lib/api'
import { useAuth } from '../lib/auth'
import { toPoint } from '../lib/geo'

export function MyRides() {
  const { userId } = useAuth()
  const navigate = useNavigate()
  const [rides, setRides] = useState<Ride[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .myRides()
      .then((list) => setRides([...list].sort((a, b) => b.id.localeCompare(a.id))))
      .catch((e) => setError((e as Error).message))
  }, [])

  return (
    <>
      <div className="page-head">
        <div>
          <span className="mono dim">History</span>
          <h1 className="display">My rides</h1>
        </div>
        <p>Every ride you've offered or joined. Your own start and end are shown for each.</p>
      </div>

      <Window title="Rides" flush aside={rides ? `${rides.length} total` : undefined}>
        {error ? (
          <p className="note note--error" style={{ padding: '0 18px 18px' }} role="alert">
            {error}
          </p>
        ) : rides === null ? (
          <div className="empty">
            <Loading label="Loading rides" />
          </div>
        ) : rides.length === 0 ? (
          <div className="empty">
            <h3 className="display">Nothing yet</h3>
            <p>
              <Link to="/">Find a ride</Link> or <Link to="/offer">offer one</Link>, and it'll show up here.
            </p>
          </div>
        ) : (
          <>
            <div className="list-head mono" aria-hidden="true">
              <span>Route</span>
              <span>Car</span>
              <span>Seats</span>
              <span>Status</span>
              <span>Created</span>
            </div>
            {rides.map((r) => {
              const driving = r.users[0] === userId
              return (
                <button type="button" key={r.id} className="list-row" onClick={() => navigate(`/ride/${r.id}`)}>
                  <div className="route">
                    <span className="route__name">
                      <PlaceName point={toPoint(r.from[0])} /> → <PlaceName point={toPoint(r.to[0])} />
                    </span>
                    <span className="mono dim">{driving ? 'Driving' : 'Passenger'}</span>
                  </div>
                  <span className="soft" style={{ fontSize: 14 }}>
                    {r.model}
                  </span>
                  <Seats taken={r.users.length} total={r.totalPassengers} />
                  <span className={`status mono ${r.status === 'ONGOING' ? 'status--live' : 'status--done'}`}>
                    {r.status === 'ONGOING' ? 'Ongoing' : 'Complete'}
                  </span>
                  <span className="mono dim">{formatDate(rideCreatedAt(r.id))}</span>
                </button>
              )
            })}
          </>
        )}
      </Window>
    </>
  )
}
