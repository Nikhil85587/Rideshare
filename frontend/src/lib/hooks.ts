import { useEffect, useState } from 'react'
import { api, type Ride } from './api'
import type { Point } from './geo'

/** The ride the user is currently in, if any. The backend allows only one ongoing ride at a time. */
export function useOngoingRide() {
  const [ride, setRide] = useState<Ride | null | undefined>(undefined)
  useEffect(() => {
    let alive = true
    api
      .myRides()
      .then((rides) => alive && setRide(rides.find((r) => r.status === 'ONGOING') ?? null))
      .catch(() => alive && setRide(null))
    return () => {
      alive = false
    }
  }, [])
  return ride
}

/** Browser geolocation as a one-shot request. */
export function useMyLocation() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const locate = (onFound: (p: Point) => void) => {
    if (!navigator.geolocation) {
      setError("This browser can't share your location")
      return
    }
    setBusy(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false)
        onFound({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      () => {
        setBusy(false)
        setError('Location permission was denied')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }
  return { busy, error, locate }
}
