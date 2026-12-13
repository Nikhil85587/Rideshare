import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import { Circle, MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { Point } from '../lib/geo'

const BENGALURU: [number, number] = [12.9716, 77.5946]
const MATCH_RADIUS_M = 2500 // the backend matches rides whose start and end are within 2.5 km

const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Standard OpenStreetMap tiles; CSS turns them greyscale (and inverts them in dark mode)
// so the map matches the monochrome UI.
function Tiles() {
  return <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution={ATTRIBUTION} maxZoom={19} />
}

const pinCache = new Map<string, L.DivIcon>()
function pin(label: string, variant = '') {
  const key = label + variant
  if (!pinCache.has(key)) {
    const size = variant.includes('small') ? 14 : 26
    pinCache.set(
      key,
      L.divIcon({
        className: '',
        html: `<div class="map-pin ${variant}">${label}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      }),
    )
  }
  return pinCache.get(key)!
}

const ll = (p: Point): [number, number] => [p.lat, p.lng]

/** Keeps every given point in view as they change. */
function FitTo({ points }: { points: Point[] }) {
  const map = useMap()
  const key = points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join('|')
  useEffect(() => {
    if (points.length === 1) map.setView(ll(points[0]), Math.max(map.getZoom(), 13))
    if (points.length > 1) map.fitBounds(L.latLngBounds(points.map(ll)), { padding: [40, 40], maxZoom: 15 })
  }, [key])
  return null
}

function ClickToSet({ onClick }: { onClick: (p: Point) => void }) {
  useMapEvents({ click: (e) => onClick({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

export type End = 'from' | 'to'

/** Map for choosing a start (A) and end (B). Click sets the active end; pins can be dragged. */
export function PickerMap({
  from,
  to,
  active,
  onSet,
  showRadius,
}: {
  from: Point | null
  to: Point | null
  active: End
  onSet: (end: End, p: Point) => void
  showRadius?: boolean
}) {
  const points = [from, to].filter((p): p is Point => !!p)
  const drag = (end: End) => ({
    dragend: (e: L.LeafletEvent) => {
      const { lat, lng } = (e.target as L.Marker).getLatLng()
      onSet(end, { lat, lng })
    },
  })

  return (
    <div className="map" style={{ cursor: 'crosshair' }}>
      <MapContainer center={BENGALURU} zoom={12} scrollWheelZoom={false}>
        <Tiles />
        <ClickToSet onClick={(p) => onSet(active, p)} />
        <FitTo points={points} />
        {from && to && <Polyline positions={[ll(from), ll(to)]} pathOptions={{ color: 'currentColor', weight: 1.5, dashArray: '4 6', className: 'route-line' }} />}
        {from && showRadius && <Circle center={ll(from)} radius={MATCH_RADIUS_M} pathOptions={{ color: 'currentColor', weight: 1, fillOpacity: 0.05, dashArray: '2 4' }} />}
        {to && showRadius && <Circle center={ll(to)} radius={MATCH_RADIUS_M} pathOptions={{ color: 'currentColor', weight: 1, fillOpacity: 0.05, dashArray: '2 4' }} />}
        {from && <Marker position={ll(from)} icon={pin('A')} draggable eventHandlers={drag('from')} title="Start" />}
        {to && <Marker position={ll(to)} icon={pin('B', 'map-pin--hollow')} draggable eventHandlers={drag('to')} title="End" />}
      </MapContainer>
    </div>
  )
}

/** Read-only map of a ride: the driver's route, plus each passenger's start and end. */
export function RideMap({ from, to, highlight }: { from: Point[]; to: Point[]; highlight?: number }) {
  const all = useMemo(() => [...from, ...to], [from, to])
  return (
    <div className="map">
      <MapContainer center={BENGALURU} zoom={12} scrollWheelZoom={false}>
        <Tiles />
        <FitTo points={all} />
        {from[0] && to[0] && <Polyline positions={[ll(from[0]), ll(to[0])]} pathOptions={{ color: 'currentColor', weight: 1.5, dashArray: '4 6', className: 'route-line' }} />}
        {from.map((p, i) =>
          i === 0 ? (
            <Marker key={`f${i}`} position={ll(p)} icon={pin('A')} title="Driver start" />
          ) : (
            <Marker key={`f${i}`} position={ll(p)} icon={pin('', i === highlight ? 'map-pin--small' : 'map-pin--small map-pin--hollow')} title={`Passenger ${i} pickup`} />
          ),
        )}
        {to.map((p, i) =>
          i === 0 ? (
            <Marker key={`t${i}`} position={ll(p)} icon={pin('B', 'map-pin--hollow')} title="Driver end" />
          ) : (
            <Marker key={`t${i}`} position={ll(p)} icon={pin('', i === highlight ? 'map-pin--small' : 'map-pin--small map-pin--hollow')} title={`Passenger ${i} drop-off`} />
          ),
        )}
      </MapContainer>
    </div>
  )
}
