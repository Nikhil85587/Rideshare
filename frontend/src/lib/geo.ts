// Place names via OpenStreetMap's Nominatim service.
// Its usage policy allows at most 1 request per second and asks for caching,
// so every request goes through one queue and results are kept in localStorage.

export interface Point {
  lat: number
  lng: number
}

export interface PlaceResult extends Point {
  name: string
  detail: string
}

const NOMINATIM = 'https://nominatim.openstreetmap.org'
const CACHE_PREFIX = 'place:'

let queue: Promise<unknown> = Promise.resolve()

function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task)
  queue = run.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1100)))
  return run
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } })
  if (!res.ok) throw new Error(`Place lookup failed (${res.status})`)
  return res.json() as Promise<T>
}

interface NominatimPlace {
  lat: string
  lon: string
  name?: string
  display_name: string
  address?: Record<string, string>
}

/** "Indiranagar, Bengaluru" rather than a full postal address. */
function shortName(p: NominatimPlace): { name: string; detail: string } {
  const a = p.address ?? {}
  const local = p.name || a.neighbourhood || a.suburb || a.quarter || a.road || a.village || a.town
  const city = a.city || a.town || a.village || a.county || a.state_district || a.state
  const parts = [local, city].filter((x, i, arr) => x && arr.indexOf(x) === i)
  const name = parts.length ? parts.join(', ') : p.display_name.split(',').slice(0, 2).join(',')
  return { name, detail: p.display_name }
}

export function cacheKey(p: Point) {
  return `${CACHE_PREFIX}${p.lat.toFixed(4)},${p.lng.toFixed(4)}`
}

export function cachedPlaceName(p: Point): string | null {
  return localStorage.getItem(cacheKey(p))
}

export async function placeName(p: Point): Promise<string> {
  const cached = cachedPlaceName(p)
  if (cached) return cached
  const data = await throttled(() =>
    getJson<NominatimPlace & { error?: string }>(
      `${NOMINATIM}/reverse?format=jsonv2&zoom=16&addressdetails=1&lat=${p.lat}&lon=${p.lng}`,
    ),
  )
  const name = data.error ? formatCoords(p) : shortName(data).name
  try {
    localStorage.setItem(cacheKey(p), name)
  } catch {
    /* storage full: skip caching */
  }
  return name
}

export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const data = await throttled(() =>
    getJson<NominatimPlace[]>(
      `${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`,
    ),
  )
  return data.map((p) => {
    const point = { lat: Number(p.lat), lng: Number(p.lon) }
    const { name, detail } = shortName(p)
    try {
      localStorage.setItem(cacheKey(point), name)
    } catch {
      /* ignore */
    }
    return { ...point, name, detail }
  })
}

export function formatCoords(p: Point) {
  return `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`
}

export const toPoint = (l: { latitude: number; longitude: number }): Point => ({ lat: l.latitude, lng: l.longitude })
