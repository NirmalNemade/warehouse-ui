import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { can } from './auth/roles'
import { Layout } from './components/Layout'
import { Loading, NoAccess } from './components/common'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import ShuttlePage from './pages/ShuttlePage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'

export default function App() {
  const { user, initialising } = useAuth()
  if (initialising) return <Loading label="Restoring your session…" />
  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    )
  }
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/shuttle" element={<ShuttlePage />} />
        <Route path="/dashboard" element={can.viewDashboard(user.role) ? <DashboardPage /> : <NoAccess what="the auditor dashboard" />} />
        <Route path="/users" element={can.manageUsers(user.role) ? <UsersPage /> : <NoAccess what="user administration" />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
