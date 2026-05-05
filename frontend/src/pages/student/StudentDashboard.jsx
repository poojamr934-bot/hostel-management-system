import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { dashboardApi, mealApi } from '../../api/services'
import { format } from 'date-fns'

function MealButton({ label, mealType, marked, windowOpen, onLeave, onMark, onCancel, loading }) {
  const canMark   = !marked && windowOpen && !onLeave && !loading
  const canCancel = marked && windowOpen && !onLeave && !loading

  let subtitle = ''
  if (onLeave)        subtitle = 'You are on leave'
  else if (marked && windowOpen)  subtitle = 'Marked ✓ — tap to cancel'
  else if (marked && !windowOpen) subtitle = 'Marked ✓'
  else if (!windowOpen)           subtitle = 'Window closed'
  else                            subtitle = 'Tap to mark attendance'

  return (
    <div className={`flex-1 rounded-xl border-2 overflow-hidden transition-all ${
      marked
        ? 'border-green-400 bg-green-50'
        : !windowOpen || onLeave
        ? 'border-gray-200 bg-gray-50 opacity-60'
        : 'border-blue-400 bg-blue-50'
    }`}>
      {/* Main mark button */}
      <button
        onClick={() => canMark && onMark(mealType)}
        disabled={!canMark}
        className="w-full p-5 text-left"
      >
        <div className="text-3xl mb-2">
          {mealType === 'tiffin' ? '🍳' : '🍽️'}
        </div>
        <div className="font-semibold text-gray-900">{label}</div>
        <div className="text-xs text-gray-500 mt-1">{subtitle}</div>
        <div className="text-xs text-gray-400 mt-1">
          Deadline: {mealType === 'tiffin' ? '7:30 AM' : '7:00 PM'}
        </div>
      </button>

      {/* Cancel button — only shows if marked and window still open */}
      {canCancel && (
        <button
          onClick={() => {
            if (window.confirm(
              `Cancel your ${mealType} attendance for today?`
            )) {
              onCancel(mealType)
            }
          }}
          disabled={loading}
          className="w-full py-2 bg-red-50 hover:bg-red-100 border-t border-red-200 text-red-600 text-xs font-medium transition-colors"
        >
          ✕ Cancel {mealType === 'tiffin' ? 'Tiffin' : 'Dinner'}
        </button>
      )}
    </div>
  )
}

export default function StudentDashboard() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: () => dashboardApi.student().then((r) => r.data),
    refetchInterval: 60_000,
  })

  const markMeal = useMutation({
    mutationFn: (mealType) => mealApi.mark(mealType),
    onSuccess: (_, mealType) => {
      toast.success(`${mealType === 'tiffin' ? '🍳 Tiffin' : '🍽️ Dinner'} marked successfully!`)
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] })
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to mark attendance')
    },
  })

  const cancelMeal = useMutation({
  mutationFn: (mealType) => mealApi.cancel(mealType),
  onSuccess: (_, mealType) => {
    toast.success(`${mealType === 'tiffin' ? '🍳 Tiffin' : '🍽️ Dinner'} attendance cancelled`)
    queryClient.invalidateQueries({ queryKey: ['student-dashboard'] })
  },
  onError: (err) => {
    toast.error(err.response?.data?.detail || 'Failed to cancel attendance')
  },
})


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  const { student, meal_today, active_leave, announcements, menu_today } = data || {}
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {greeting}, {student?.user?.first_name}! 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* On leave alert */}
      {active_leave && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <span className="text-2xl">✈️</span>
          <div>
            <p className="font-semibold text-amber-800">You are currently on approved leave</p>
            <p className="text-amber-600 text-sm mt-1">
              Destination: <strong>{active_leave.destination}</strong> &nbsp;·&nbsp;
              Returns: <strong>{active_leave.end_date}</strong>
            </p>
          </div>
        </div>
      )}

      {/* Meal attendance */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">🍱 Today's Meal Attendance</h2>
        <div className="flex gap-4">
          <MealButton
            label="Tiffin (Breakfast)"
            mealType="tiffin"
            marked={meal_today?.tiffin_marked}
            windowOpen={meal_today?.tiffin_window_open}
            onLeave={meal_today?.on_leave}
           onMark={(t) => markMeal.mutate(t)}
            onCancel={(t) => cancelMeal.mutate(t)}
            loading={markMeal.isPending || cancelMeal.isPending}
           />
        <MealButton
            label="Dinner"
            mealType="dinner"
            marked={meal_today?.dinner_marked}
            windowOpen={meal_today?.dinner_window_open}
            onLeave={meal_today?.on_leave}
            onMark={(t) => markMeal.mutate(t)}
            onCancel={(t) => cancelMeal.mutate(t)}
            loading={markMeal.isPending || cancelMeal.isPending}
           />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Today's menu */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">📋 Today's Menu</h2>
          {menu_today?.length > 0 ? (
            <div className="space-y-3">
              {menu_today.map((m) => (
                <div key={m.id} className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-semibold text-blue-600 uppercase mb-1">
                    {m.meal_type === 'tiffin' ? '🍳 Tiffin' : '🍽️ Dinner'}
                  </p>
                  <p className="text-gray-800 text-sm">{m.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm">No menu posted for today.</p>
          )}
        </div>

        {/* Quick actions */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">⚡ Quick Actions</h2>
          <div className="space-y-2">
            <Link
              to="/student/leave/new"
              className="flex items-center gap-3 p-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <span className="text-xl">📝</span>
              <div>
                <p className="font-medium text-sm text-gray-900">Apply for Leave</p>
                <p className="text-xs text-gray-500">Submit a new leave request</p>
              </div>
            </Link>
            <Link
              to="/student/leave/history"
              className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <span className="text-xl">📋</span>
              <div>
                <p className="font-medium text-sm text-gray-900">Leave History</p>
                <p className="text-xs text-gray-500">View all your leave requests</p>
              </div>
            </Link>
            <Link
              to="/student/profile"
              className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <span className="text-xl">👤</span>
              <div>
                <p className="font-medium text-sm text-gray-900">My Profile</p>
                <p className="text-xs text-gray-500">
                  {student?.roll_number} · Room {student?.room_number}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Announcements */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">📢 Announcements</h2>
        {announcements?.length > 0 ? (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className={`p-4 rounded-lg border ${
                  a.is_pinned
                    ? 'border-blue-200 bg-blue-50'
                    : 'border-gray-100 bg-gray-50'
                }`}
              >
                <div className="flex items-start justify-between">
                  <p className="font-medium text-gray-900 text-sm">
                    {a.is_pinned && <span className="text-blue-600 mr-1">📌</span>}
                    {a.title}
                  </p>
                  <span className="text-xs text-gray-400 ml-4 shrink-0">
                    {format(new Date(a.created_at), 'MMM d')}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mt-1">{a.content}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-400 text-sm">No announcements at this time.</p>
        )}
      </div>
    </div>
  )
}