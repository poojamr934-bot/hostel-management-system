import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

import LoginPage          from './pages/LoginPage'
import SignupPage         from './pages/SignupPage'
import LandingPage from './pages/LandingPage'

import WardenLayout       from './pages/warden/WardenLayout'
import WardenDashboard    from './pages/warden/WardenDashboard'
import StudentListPage    from './pages/warden/StudentListPage'
import AddStudentPage     from './pages/warden/AddStudentPage'
import EditStudentPage    from './pages/warden/EditStudentPage'
import LeavePanelPage     from './pages/warden/LeavePanelPage'
import MenuPage           from './pages/warden/MenuPage'
import AnnouncementsPage  from './pages/warden/AnnouncementsPage'
import ReportsPage        from './pages/warden/ReportsPage'
import WardenManagePage   from './pages/warden/WardenManagePage'
import RegistrationsPage  from './pages/warden/RegistrationsPage'

import StudentLayout      from './pages/student/StudentLayout'
import StudentDashboard   from './pages/student/StudentDashboard'
import LeaveFormPage      from './pages/student/LeaveFormPage'
import MyLeavesPage       from './pages/student/MyLeavesPage'
import StudentProfile     from './pages/student/StudentProfile'

function RequireAuth({ children, role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role)
    return <Navigate to={user.role === 'warden' ? '/warden' : '/student'} replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      {/* Public */}
      <Route
        path="/login"
        element={
          user
            ? <Navigate to={user.role === 'warden' ? '/warden' : '/student'} replace />
            : <LoginPage />
        }
      />
      <Route
        path="/signup"
        element={
          user
            ? <Navigate to={user.role === 'warden' ? '/warden' : '/student'} replace />
            : <SignupPage />
        }
      />

      {/* Warden routes */}
      <Route path="/warden" element={
        <RequireAuth role="warden"><WardenLayout /></RequireAuth>
      }>
        <Route index                    element={<WardenDashboard />} />
        <Route path="students"          element={<StudentListPage />} />
        <Route path="students/add"      element={<AddStudentPage />} />
        <Route path="students/:id/edit" element={<EditStudentPage />} />
        <Route path="leaves"            element={<LeavePanelPage />} />
        <Route path="menu"              element={<MenuPage />} />
        <Route path="announcements"     element={<AnnouncementsPage />} />
        <Route path="reports"           element={<ReportsPage />} />
        <Route path="wardens"           element={<WardenManagePage />} />
        <Route path="registrations"     element={<RegistrationsPage />} />
      </Route>

      {/* Student routes */}
      <Route path="/student" element={
        <RequireAuth role="student"><StudentLayout /></RequireAuth>
      }>
        <Route index                  element={<StudentDashboard />} />
        <Route path="leave/new"       element={<LeaveFormPage />} />
        <Route path="leave/history"   element={<MyLeavesPage />} />
        <Route path="profile"         element={<StudentProfile />} />
      </Route>

      {/* Default */}
      <Route path="/" element={
        user
          ? <Navigate to={user.role === 'warden' ? '/warden' : '/student'} replace />
          : <LandingPage />
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}