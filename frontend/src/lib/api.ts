// Thin client for the Spring Boot API. The backend reads @RequestParam values,
// so POST sends a form body and GET/PUT send a query string.

export type Status = 'ONGOING' | 'COMPLETED'

export interface LatLng {
  latitude: number
  longitude: number
}

export interface Ride {
  id: string
  from: LatLng[]
  to: LatLng[]
  totalPassengers: number
  status: Status
  model: string
  users: string[]
}

export interface User {
  id: string
  username: string
  email: string
  gender: 'MALE' | 'FEMALE'
}

export interface Member {
  userId: string
  username: string | null
  role: 'driver' | 'passenger'
  you: boolean
}

export class ApiError extends Error {
  readonly status: number
  readonly data: unknown

  constructor(status: number, message: string, data: unknown) {
    super(message)
    this.status = status
    this.data = data
  }
}

const TOKEN_KEY = 'jwtToken'
const USER_ID_KEY = 'userId'

export const session = {
  token: () => sessionStorage.getItem(TOKEN_KEY),
  userId: () => sessionStorage.getItem(USER_ID_KEY),
  save(token: string, userId: string) {
    sessionStorage.setItem(TOKEN_KEY, token)
    sessionStorage.setItem(USER_ID_KEY, userId)
  },
  clear() {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(USER_ID_KEY)
  },
}

/** Fired when the server rejects our token, so the app can sign out. */
export const UNAUTHORIZED_EVENT = 'rideshare:unauthorized'

type Params = Record<string, string | number | boolean | undefined>

function encode(params: Params = {}) {
  const out = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) out.append(k, String(v))
  }
  return out
}

async function request<T>(method: 'GET' | 'POST' | 'PUT', path: string, params?: Params): Promise<T> {
  const headers: Record<string, string> = {}
  const token = session.token()
  if (token) headers.Authorization = `Bearer ${token}`

  let url = path
  let body: string | undefined
  if (method === 'POST') {
    headers['Content-Type'] = 'application/x-www-form-urlencoded'
    body = encode(params).toString()
  } else if (params) {
    url += `?${encode(params).toString()}`
  }

  let res: Response
  try {
    res = await fetch(url, { method, headers, body })
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.", null)
  }

  // Replies are JSON on success, and plain text or JSON on error.
  const raw = await res.text()
  let data: unknown = raw
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    /* plain text */
  }

  if (!res.ok) {
    if (res.status === 401 && token) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    const message =
      typeof data === 'string' && data
        ? data
        : (data as { message?: string } | null)?.message ?? `Request failed (${res.status})`
    throw new ApiError(res.status, message, data)
  }
  return data as T
}

export const api = {
  register: (p: { username: string; email: string; password: string; gender: string }) =>
    request<string>('POST', '/auth/register', p),
  verify: (userId: string, otp: string) => request<string>('POST', '/auth/verify', { userId, otp }),
  resendOtp: (userId: string) => request<string>('POST', '/auth/resend-otp', { userId }),
  login: (username: string, password: string) =>
    request<{ token: string; userId: string }>('POST', '/auth/login', { username, password }),
  me: () => request<User>('GET', '/auth/getdetailes'),
  deleteAccount: (username: string, password: string) =>
    request<string>('POST', '/auth/deleteaccount', { username, password }),

  models: () => request<{ models: string[]; maxPassengers: number }>('GET', '/rides/models'),
  ride: (rideId: string) => request<Ride>('GET', '/rides/', { rideId }),
  members: (rideId: string) => request<Member[]>('GET', '/rides/members', { rideId }),
  myRides: () => request<Ride[]>('GET', '/rides/mine'),
  findRides: (p: { fromlatitude: number; fromlongitude: number; tolatitude: number; tolongitude: number; safety: boolean }) =>
    request<Ride[]>('GET', '/rides/find', p),
  createRide: (p: {
    totalPassengers: number
    model: string
    fromlatitude: number
    fromlongitude: number
    tolatitude: number
    tolongitude: number
  }) => request<Ride>('POST', '/rides/', p),
  joinRide: (p: { rideId: string; fromlatitude: number; fromlongitude: number; tolatitude: number; tolongitude: number }) =>
    request<Ride>('PUT', '/rides/add', p),
  costs: (rideId: string) => request<Record<string, number>>('GET', '/rides/cost', { rideId }),
  completeRide: (rideId: string) => request<Ride>('PUT', '/rides/update/status', { rideId }),
}

/** MongoDB ObjectIds start with a 4-byte creation timestamp. */
export function rideCreatedAt(id: string): Date | null {
  const seconds = parseInt(id.slice(0, 8), 16)
  return Number.isFinite(seconds) ? new Date(seconds * 1000) : null
}

export function formatDate(d: Date | null) {
  if (!d) return '—'
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatRupees(n: number) {
  return `₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
