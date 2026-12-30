import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { dashboardApi, mealApi , leaveApi} from '../../api/services'

function StatCard({ label, value, color, icon }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  )
}

function MealAttendanceModal({ mealType, date, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['meal-list', mealType, date],
    queryFn: () =>
      mealApi.list({ meal_type: mealType, date }).then((r) => r.data),
  })

  const records = data?.results ?? data ?? []

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {mealType === 'tiffin' ? '🍳 Tiffin' : '🍽️ Dinner'} Attendance
            </h2>
            <p className="text-sm text-gray-500">{date}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
            </div>
          ) : records.length === 0 ? (
            <p className="text-center text-gray-400 py-8">
              No attendance marked yet
            </p>
          ) : (
            <div className="space-y-2">
              {records.map((r, i) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">
                        {r.student_roll}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="badge-approved">Present</span>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(r.marked_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50 rounded-b-2xl">
          <p className="text-sm text-gray-500 text-center">
            Total present: <strong>{records.length}</strong>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function WardenDashboard() {
  const [modal, setModal] = useState(null) // { mealType, date }

  const { data, isLoading } = useQuery({
    queryKey: ['warden-dashboard'],
    queryFn: () => dashboardApi.warden().then((r) => r.data),
    refetchInterval: 60_000,
  })

  const { data: overstays } = useQuery({
  queryKey: ['overstays'],
  queryFn:  () => leaveApi.overstayList().then((r) => r.data),
  refetchInterval: 60_000,
})

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  const { students, meal_counts_today, leave_requests, date , pending_registrations} = data || {}

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">

      {/* Modal */}
      {modal && (
        <MealAttendanceModal
          mealType={modal.mealType}
          date={modal.date}
          onClose={() => setModal(null)}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Warden Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">{date}</p>
        </div>
        <Link to="/warden/students/add" className="btn-primary">
          + Add Student
        </Link>
      </div>

      {/* Student stats */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Occupancy Summary
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Students" value={students?.total ?? 0}
            icon="🎓" color="bg-blue-100" />
          <StatCard label="In Hostel"      value={students?.active ?? 0}
            icon="✅" color="bg-green-100" />
          <StatCard label="On Leave"       value={students?.on_leave ?? 0}
            icon="✈️" color="bg-yellow-100" />
          <StatCard label="Exited"         value={students?.exited ?? 0}
            icon="🚪" color="bg-gray-100" />
        </div>
      </div>

      {/* Meal counts — clickable */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Today's Meal Count
          <span className="ml-2 text-xs font-normal text-blue-500">
            (click to see list)
          </span>
        </h2>
        <div className="grid grid-cols-2 gap-4">

          {/* Tiffin card */}
          <button
            onClick={() => setModal({ mealType: 'tiffin', date })}
            className="card flex items-center gap-4 hover:shadow-md transition-shadow text-left w-full"
          >
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-2xl">
              🍳
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold text-gray-900">
                {meal_counts_today?.tiffin ?? 0}
              </p>
              <p className="text-sm text-gray-500">Tiffin Attendance</p>
            </div>
            <span className="text-blue-400 text-sm">View →</span>
          </button>

          {/* Dinner card */}
          <button
            onClick={() => setModal({ mealType: 'dinner', date })}
            className="card flex items-center gap-4 hover:shadow-md transition-shadow text-left w-full"
          >
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center text-2xl">
              🍽️
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold text-gray-900">
                {meal_counts_today?.dinner ?? 0}
              </p>
              <p className="text-sm text-gray-500">Dinner Attendance</p>
            </div>
            <span className="text-blue-400 text-sm">View →</span>
          </button>

        </div>
      </div>



       {/* New registration requests */}
      {pending_registrations > 0 && (
        <Link
          to="/warden/registrations"
          className="card flex items-center gap-4 border-blue-200 bg-blue-50 hover:shadow-md transition-shadow"
        >
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-2xl">
            🆕
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{pending_registrations}</p>
            <p className="text-sm text-blue-700 font-medium">
              New registration requests, click to review
            </p>
          </div>
        </Link>
      )}
       

      {/* Leave alerts */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Leave Alerts
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <Link
            to="/warden/leaves?status=pending"
            className="card hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center text-2xl">
                ⏳
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {leave_requests?.pending ?? 0}
                </p>
                <p className="text-sm text-yellow-600 font-medium">
                  Pending Approvals
                </p>
              </div>
            </div>
          </Link>
          <Link
            to="/warden/leaves?status=overstayed"
            className="card hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center text-2xl">
                ⚠️
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {leave_requests?.overstayed ?? 0}
                </p>
                <p className="text-sm text-red-600 font-medium">Overstayed</p>
              </div>
            </div>
          </Link>
        </div>
      </div>
       {/* Overstay Reports from Students */}
{overstays?.length > 0 && (
  <div>
    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
      ⚠️ Student Overstay Reports
      <span className="ml-2 bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full font-normal">
        {overstays.length} student{overstays.length > 1 ? 's' : ''}
      </span>
    </h2>
    <div className="space-y-3">
      {overstays.map((o) => (
        <div
          key={o.leave_id}
          className="card border-orange-200 bg-orange-50 space-y-2"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-gray-900">
                  {o.student_name}
                </span>
                <span className="text-xs font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  {o.student_roll}
                </span>
                <span className="text-xs text-gray-500">
                  Room {o.room_number}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                📍 Was at: <strong>{o.destination}</strong>
              </p>
            </div>
            <div className="text-right shrink-0 ml-4">
              <p className="text-xs text-gray-500">Reported</p>
              <p className="text-xs font-medium text-gray-700">
                {o.reported_at}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-lg p-3 text-center border border-orange-100">
              <p className="text-xs text-gray-500">Original end date</p>
              <p className="font-semibold text-gray-900 text-sm mt-1">
                {o.original_end_date}
              </p>
            </div>
            <div className="bg-orange-100 rounded-lg p-3 text-center border border-orange-200">
              <p className="text-xs text-orange-700">Extra days</p>
              <p className="font-bold text-orange-800 text-2xl mt-1">
                +{o.extra_days}
              </p>
            </div>
            <div className="bg-white rounded-lg p-3 text-center border border-orange-100">
              <p className="text-xs text-gray-500">New return date</p>
              <p className="font-semibold text-gray-900 text-sm mt-1">
                {o.new_return_date}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-lg px-3 py-2 border border-orange-100">
            <p className="text-xs text-gray-500 mb-1">Reason given by student</p>
            <p className="text-sm text-gray-700">"{o.overstay_reason}"</p>
          </div>
        </div>
      ))}
    </div>
  </div>
)}

{overstays?.length === 0 && (
  <div>
    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
      ⚠️ Student Overstay Reports
    </h2>
    <div className="card bg-green-50 border-green-200 text-center py-6">
      <p className="text-green-700 font-medium">✅ No overstay reports</p>
      <p className="text-green-600 text-sm mt-1">
        All students are within their approved leave dates
      </p>
    </div>
  </div>
)}

      {/* Quick links */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { to: '/warden/students',       label: 'View Students',  icon: '🎓' },
            { to: '/warden/leaves',         label: 'Manage Leaves',  icon: '📝' },
            { to: '/warden/menu',           label: 'Post Menu',      icon: '🍽️' },
            { to: '/warden/announcements',  label: 'Announcements',  icon: '📢' },
          ].map(({ to, label, icon }) => (
            <Link
              key={to}
              to={to}
              className="card hover:shadow-md transition-shadow text-center"
            >
              <div className="text-3xl mb-2">{icon}</div>
              <p className="text-sm font-medium text-gray-700">{label}</p>
            </Link>
          ))}
        </div>
      </div>

    </div>
  )
}