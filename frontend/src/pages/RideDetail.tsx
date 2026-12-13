import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { RideMap } from '../components/maps'
import { Loading, PlaceName, Row, Seats, Window } from '../components/ui'
import { api, formatDate, formatRupees, rideCreatedAt, type Member, type Ride } from '../lib/api'
import { useAuth } from '../lib/auth'
import { toPoint } from '../lib/geo'

const POLL_MS = 3000

export function RideDetail() {
  const { id = '' } = useParams()
  const { userId } = useAuth()
  const [ride, setRide] = useState<Ride | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [error, setError] = useState<string | null>(null)
  const [completing, setCompleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const [r, m] = await Promise.all([api.ride(id), api.members(id)])
      setRide(r)
      setMembers(m)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  // While the ride is open, keep seats and people up to date. Skip polls when the tab is hidden.
  const ongoing = ride?.status === 'ONGOING'
  useEffect(() => {
    if (!ongoing) return
    const t = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    return () => clearInterval(t)
  }, [ongoing, load])

  const from = useMemo(() => ride?.from.map(toPoint) ?? [], [ride])
  const to = useMemo(() => ride?.to.map(toPoint) ?? [], [ride])

  if (error && !ride) {
    return (
      <div className="empty">
        <h1 className="display">Can't open this ride</h1>
        <p>
          {error} <Link to="/my-rides">Back to my rides</Link>
        </p>
      </div>
    )
  }
  if (!ride) {
    return (
      <div className="empty">
        <Loading label="Loading ride" />
      </div>
    )
  }

  const myIndex = ride.users.indexOf(userId ?? '')
  const isDriver = myIndex === 0
  const openSeats = ride.totalPassengers - ride.users.length

  async function complete() {
    if (!confirm('Close this ride? Nobody else will be able to join, and the fare will be worked out.')) return
    setCompleting(true)
    try {
      setRide(await api.completeRide(id))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCompleting(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="mono dim">
            Ride · {id.slice(-6)} · {formatDate(rideCreatedAt(id))}
          </span>
          <h1 className="display">{ongoing ? 'Filling seats' : 'Ride complete'}</h1>
        </div>
        <p>
          {ongoing
            ? isDriver
              ? 'People can join until every seat is taken. You can also close the ride early.'
              : 'You are on this ride. It closes when the seats fill up or the driver closes it.'
            : 'This ride is closed. Here is how the fuel cost was split.'}
        </p>
      </div>

      {error && (
        <p className="note note--error" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </p>
      )}

      <div className="grid-2">
        <Window title="Route" flush aside={ride.model}>
          <div style={{ padding: '4px 18px 0' }}>
            <Row label="From">
              <PlaceName point={from[Math.max(myIndex, 0)]} />
            </Row>
            <Row label="To">
              <PlaceName point={to[Math.max(myIndex, 0)]} />
            </Row>
          </div>
          <div className="map__hint">
            <span className="mono dim">A → B is the driver's route · dots are passengers</span>
          </div>
          <RideMap from={from} to={to} highlight={myIndex > 0 ? myIndex : undefined} />
        </Window>

        <div className="stack">
          <Window
            title="People"
            aside={`${ride.users.length} / ${ride.totalPassengers}`}
            footer={
              ongoing ? (
                <>
                  <span className={`status mono status--live`}>
                    {openSeats > 0 ? `${openSeats} seat${openSeats === 1 ? '' : 's'} open` : 'Full'}
                  </span>
                  {isDriver && (
                    <button type="button" className="btn btn--small" disabled={completing} onClick={complete}>
                      {completing ? 'Closing…' : 'Complete ride'}
                    </button>
                  )}
                </>
              ) : undefined
            }
          >
            <ul className="people">
              {members.map((m) => (
                <li key={m.userId}>
                  <span className="people__name">
                    <span className="avatar" aria-hidden="true">
                      {(m.username ?? '?').charAt(0).toUpperCase()}
                    </span>
                    <span>
                      {m.username ?? 'Deleted account'}
                      {m.you && <span className="dim"> (you)</span>}
                    </span>
                  </span>
                  <span className="mono dim">{m.role}</span>
                </li>
              ))}
            </ul>
            <div style={{ paddingTop: 12 }}>
              <Seats taken={ride.users.length} total={ride.totalPassengers} />
            </div>
          </Window>

          {!ongoing && <Settlement rideId={id} members={members} />}
        </div>
      </div>
    </>
  )
}

function Settlement({ rideId, members }: { rideId: string; members: Member[] }) {
  const [costs, setCosts] = useState<Record<string, number> | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .costs(rideId)
      .then(setCosts)
      .catch((e) => setError((e as Error).message))
  }, [rideId])

  const me = members.find((m) => m.you)?.username
  const mine = costs && me ? costs[me] : undefined

  return (
    <Window title="Settlement" aside="₹100 / litre">
      {error ? (
        <p className="note note--error" role="alert">
          {error}
        </p>
      ) : !costs ? (
        <div className="empty" style={{ padding: 24 }}>
          <Loading label="Working out the fare" />
        </div>
      ) : (
        <>
          {mine !== undefined && (
            <div className="settle-total">
              <span className="mono dim">{mine > 0 ? 'You pay' : mine < 0 ? 'You receive' : 'You owe'}</span>
              <div className="display tabular">{formatRupees(mine)}</div>
            </div>
          )}
          <ul className="people">
            {Object.entries(costs).map(([name, amount]) => (
              <li key={name}>
                <span>
                  {name}
                  {name === me && <span className="dim"> (you)</span>}
                </span>
                <span className="amount tabular">
                  <span className="dim">{amount > 0 ? 'pays ' : amount < 0 ? 'receives ' : ''}</span>
                  {formatRupees(amount)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Window>
  )
}
