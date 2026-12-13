import { Link, Route, Routes } from 'react-router'
import { RequireAuth, Shell } from './components/Shell'
import { Account } from './pages/Account'
import { Login, Register, Verify } from './pages/Auth'
import { Find } from './pages/Find'
import { MyRides } from './pages/MyRides'
import { Offer } from './pages/Offer'
import { RideDetail } from './pages/RideDetail'

// Keep these paths in sync with AppController.java, which serves index.html for each of them.
export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify" element={<Verify />} />
      <Route element={<RequireAuth />}>
        <Route element={<Shell />}>
          <Route path="/" element={<Find />} />
          <Route path="/offer" element={<Offer />} />
          <Route path="/my-rides" element={<MyRides />} />
          <Route path="/ride/:id" element={<RideDetail />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}

function NotFound() {
  return (
    <div className="empty">
      <h1 className="display">Wrong turn</h1>
      <p>
        There's nothing at this address. <Link to="/">Back to finding a ride</Link>
      </p>
    </div>
  )
}
