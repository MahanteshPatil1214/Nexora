import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AuditLogPage from './pages/AuditLogPage.jsx'
import CategoriesPage from './pages/CategoriesPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DepartmentsPage from './pages/DepartmentsPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginLandingPage from './pages/LoginLandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NewRequestPage from './pages/NewRequestPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ReportsPage from './pages/ReportsPage.jsx'
import RequestDetailPage from './pages/RequestDetailPage.jsx'
import RequestsPage from './pages/RequestsPage.jsx'
import TechnicianTasksPage from './pages/TechnicianTasksPage.jsx'
import UsersPage from './pages/UsersPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginLandingPage />} />
      <Route path="/login/student" element={<LoginPage portal="student" />} />
      <Route path="/login/technician" element={<LoginPage portal="technician" />} />
      <Route path="/login/admin" element={<LoginPage portal="admin" />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/requests/:id" element={<RequestDetailPage />} />

          <Route element={<ProtectedRoute roles={['REQUESTER']} />}>
            <Route path="/requests/new" element={<NewRequestPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['TECHNICIAN']} />}>
            <Route path="/tasks" element={<TechnicianTasksPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/users" element={<UsersPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/audit-logs" element={<AuditLogPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
