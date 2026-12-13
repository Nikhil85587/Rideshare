import { useState, type ReactNode } from 'react'
import type { Point } from '../lib/geo'
import { useMyLocation } from '../lib/hooks'
import { PickerMap, type End } from './maps'
import { PlaceField, Row } from './ui'

/** FROM / TO rows plus a map, shared by Find and Offer. */
export function RouteFields({
  from,
  to,
  onChange,
  showRadius,
  children,
}: {
  from: Point | null
  to: Point | null
  onChange: (from: Point | null, to: Point | null) => void
  showRadius?: boolean
  children?: ReactNode
}) {
  const [active, setActive] = useState<End>('from')
  const geo = useMyLocation()

  const set = (end: End, p: Point) => {
    if (end === 'from') {
      onChange(p, to)
      if (!to) setActive('to')
    } else {
      onChange(from, p)
    }
  }

  return (
    <>
      <div style={{ padding: '4px 18px 0' }}>
        <Row label="From" htmlFor="route-from">
          <PlaceField id="route-from" value={from} placeholder="Search a place, or click the map" onPick={(p) => set('from', p)} onFocus={() => setActive('from')} />
        </Row>
        <Row label="To" htmlFor="route-to">
          <PlaceField id="route-to" value={to} placeholder="Where are you going?" onPick={(p) => set('to', p)} onFocus={() => setActive('to')} />
        </Row>
        {children}
      </div>
      <div className="map__hint">
        <div className="segmented" role="group" aria-label="Map click sets">
          <button type="button" aria-pressed={active === 'from'} onClick={() => setActive('from')}>
            A · Start
          </button>
          <button type="button" aria-pressed={active === 'to'} onClick={() => setActive('to')}>
            B · End
          </button>
        </div>
        <button type="button" className="link-btn" disabled={geo.busy} onClick={() => geo.locate((p) => set('from', p))}>
          {geo.busy ? 'Locating…' : geo.error ?? 'Start from my location'}
        </button>
      </div>
      <PickerMap from={from} to={to} active={active} onSet={set} showRadius={showRadius} />
    </>
  )
}

export function toParams(from: Point, to: Point) {
  return { fromlatitude: from.lat, fromlongitude: from.lng, tolatitude: to.lat, tolongitude: to.lng }
}
