import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import PageLoader from './components/Loading'
import ProtectedRoute from './components/ProtectedRoute'
import MainLayout from './layouts/MainLayout'
import ShowcaseLayout from './layouts/ShowcaseLayout'
import Home from './pages/Home'

// Hanya beranda dan navigasi publik yang perlu dimuat di awal.
const EventDetail = lazy(() => import('./pages/EventDetail'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Concierge = lazy(() => import('./pages/Concierge'))
const Profile = lazy(() => import('./pages/customer/Profile'))
const Checkout = lazy(() => import('./pages/customer/Checkout'))
const MyOrders = lazy(() => import('./pages/customer/MyOrders'))
const PaymentStatus = lazy(() => import('./pages/customer/PaymentStatus'))
const MyTickets = lazy(() => import('./pages/customer/MyTickets'))

const AdminLayout = lazy(() => import('./layouts/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const EventForm = lazy(() => import('./pages/admin/EventForm'))
const AdminEvents = lazy(() => import('./pages/admin/Events'))
const TicketTypes = lazy(() => import('./pages/admin/TicketTypes'))
const AdminOrders = lazy(() => import('./pages/admin/Orders'))
const Scanner = lazy(() => import('./pages/admin/Scanner'))

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/events/:slug" element={<EventDetail />} />
        <Route element={<ShowcaseLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/asisten" element={<Concierge />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/lupa-kata-sandi" element={<ForgotPassword />} />
          <Route path="/reset-kata-sandi" element={<ResetPassword />} />
          <Route path="/verifikasi-email/:id/:hash" element={<VerifyEmail />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<MyOrders />} />
          <Route path="/orders/:code" element={<PaymentStatus />} />
          <Route path="/my-tickets" element={<MyTickets />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute role="admin" />}>
        <Route
          element={
            <Suspense fallback={<PageLoader />}>
              <AdminLayout />
            </Suspense>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="events/new" element={<EventForm />} />
          <Route path="events/:id/edit" element={<EventForm />} />
          <Route path="ticket-types" element={<TicketTypes />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="scanner" element={<Scanner />} />
        </Route>
      </Route>
    </Routes>
  )
}
