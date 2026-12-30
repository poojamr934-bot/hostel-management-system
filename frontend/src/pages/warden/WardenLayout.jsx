import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'


const navItems = [
  { to: '/warden',               label: 'Dashboard',      icon: '🏠', end: true },
  { to: '/warden/students',      label: 'Students',       icon: '🎓' },
  { to: '/warden/leaves',        label: 'Leave Requests', icon: '📝' },
  { to: '/warden/menu',          label: 'Meal Menu',      icon: '🍽️' },
  { to: '/warden/announcements', label: 'Announcements',  icon: '📢' },
  { to: '/warden/reports',       label: 'Reports',        icon: '📊' },
  { to: '/warden/wardens',       label: 'Manage Wardens', icon: '👩‍💼' },
    { to: '/warden/registrations', label: 'Registrations', icon: '🆕' },
]

export default function WardenLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-blue-900 text-white flex flex-col shadow-xl">
        <div className="p-6 border-b border-blue-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-lg font-bold">
              {user?.fullName?.[0] ?? 'W'}
            </div>
            <div>
              <p className="font-semibold text-sm leading-tight">{user?.fullName}</p>
              <p className="text-blue-300 text-xs">Warden</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-blue-200 hover:bg-blue-800 hover:text-white'
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-blue-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-blue-200 hover:bg-blue-800 hover:text-white transition-colors"
          >
            <span>🚪</span> Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}