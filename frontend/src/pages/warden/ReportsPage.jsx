import { useState } from 'react'
import toast from 'react-hot-toast'
import { reportApi, downloadBlob } from '../../api/services'

export default function ReportsPage() {
  const today = new Date().toISOString().split('T')[0]

  const [leaveFrom, setLeaveFrom] = useState(today)
  const [leaveTo,   setLeaveTo]   = useState(today)
  const [mealFrom,  setMealFrom]  = useState(today)
  const [mealTo,    setMealTo]    = useState(today)
  const [mealType,  setMealType]  = useState('')
  const [loading,   setLoading]   = useState('')

  const downloadLeave = async () => {
    setLoading('leave')
    try {
      const res = await reportApi.leaveHistory({
        from_date: leaveFrom,
        to_date:   leaveTo,
      })
      downloadBlob(res, `leave_history_${leaveFrom}_to_${leaveTo}.xlsx`)
      toast.success('Leave history report downloaded!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to download report')
    } finally {
      setLoading('')
    }
  }

  const downloadMeal = async () => {
    setLoading('meal')
    try {
      const res = await reportApi.mealAttendance({
        from_date:  mealFrom,
        to_date:    mealTo,
        meal_type:  mealType || undefined,
      })
      downloadBlob(res, `meal_attendance_${mealFrom}_to_${mealTo}.xlsx`)
      toast.success('Meal attendance report downloaded!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to download report')
    } finally {
      setLoading('')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900">📊 Reports</h1>
      <p className="text-gray-500 text-sm">
        Download Excel reports for leave history and meal attendance.
        Select a date range and click the download button.
      </p>

      {/* ── Leave History Report ── */}
      <div className="card space-y-5">
        <div className="flex items-center gap-3 border-b pb-3">
          <span className="text-2xl">📝</span>
          <div>
            <h2 className="font-semibold text-gray-900">Leave History Report</h2>
            <p className="text-xs text-gray-500">
              Downloads all leave requests within the selected date range
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={leaveFrom}
              onChange={(e) => setLeaveFrom(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={leaveTo}
              min={leaveFrom}
              onChange={(e) => setLeaveTo(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
          📋 This report includes: Student name, Roll number, Room, Destination,
          Start date, End date, Duration, Status, Warden remarks, Submitted on.
        </div>

        <button
          onClick={downloadLeave}
          disabled={loading === 'leave'}
          className="btn-primary flex items-center gap-2"
        >
          {loading === 'leave' ? (
            <>
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
              Generating...
            </>
          ) : (
            <>📥 Download Leave History Excel</>
          )}
        </button>
      </div>

      {/* ── Meal Attendance Report ── */}
      <div className="card space-y-5">
        <div className="flex items-center gap-3 border-b pb-3">
          <span className="text-2xl">🍽️</span>
          <div>
            <h2 className="font-semibold text-gray-900">Meal Attendance Report</h2>
            <p className="text-xs text-gray-500">
              Downloads meal attendance records within the selected date range
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={mealFrom}
              onChange={(e) => setMealFrom(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={mealTo}
              min={mealFrom}
              onChange={(e) => setMealTo(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Meal Type (optional)
          </label>
          <select
            value={mealType}
            onChange={(e) => setMealType(e.target.value)}
            className="input-field"
          >
            <option value="">All Meals (Tiffin + Dinner)</option>
            <option value="tiffin">🍳 Tiffin Only</option>
            <option value="dinner">🍽️ Dinner Only</option>
          </select>
        </div>

        <div className="bg-green-50 border border-green-100 rounded-lg p-3 text-xs text-green-700">
          📋 This report includes: Date, Meal type, Roll number,
          Student name, Room number, Present status, Time marked.
        </div>

        <button
          onClick={downloadMeal}
          disabled={loading === 'meal'}
          className="btn-success flex items-center gap-2"
        >
          {loading === 'meal' ? (
            <>
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
              Generating...
            </>
          ) : (
            <>📥 Download Meal Attendance Excel</>
          )}
        </button>
      </div>

      {/* ── Info box ── */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs text-gray-500 space-y-1">
        <p className="font-medium text-gray-700">ℹ️ About these reports</p>
        <p>• Reports are generated as formatted Excel (.xlsx) files with styled headers.</p>
        <p>• Files download directly to your computer's Downloads folder.</p>
        <p>• Only warden accounts can access and download reports.</p>
        <p>• Reports include all records within the date range — including rejected and overstayed leaves.</p>
      </div>
    </div>
  )
}