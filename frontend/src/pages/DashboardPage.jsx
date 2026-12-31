import { useAuth } from '../context/AuthContext.jsx'
import AdminDashboardPage from './AdminDashboardPage.jsx'
import RequesterDashboardPage from './RequesterDashboardPage.jsx'
import TechnicianDashboardPage from './TechnicianDashboardPage.jsx'

export default function DashboardPage() {
  const { user } = useAuth()

  if (user?.role === 'ADMIN') {
    return <AdminDashboardPage />
  }
  if (user?.role === 'TECHNICIAN') {
    return <TechnicianDashboardPage />
  }
  if (user?.role === 'REQUESTER') {
    return <RequesterDashboardPage />
  }
  return null
}
