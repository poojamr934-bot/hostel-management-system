import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { leaveApi } from '../../api/services'
import { format } from 'date-fns'


function StatusBadge({ status }) {
  return (
    <span className={`badge-${status}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

 function OverstayModal({ leave, onSubmit, loading }) {
  const [open, setOpen]         = useState(false)
  const [extraDays, setExtraDays] = useState(1)
  const [reason, setReason]     = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!reason.trim()) {
      toast.error('Please provide a reason for overstay')
      return
    }
    onSubmit(leave.id, { extra_days: extraDays, reason })
    setOpen(false)
    setReason('')
    setExtraDays(1)
  }

  // Only show button if leave end date has passed
  const today    = new Date()
  today.setHours(0, 0, 0, 0)
  const endDate  = new Date(leave.end_date)
  const isPastDue = today > endDate

  if (!isPastDue) return null

  return (
    <div className="mt-3 pt-3 border-t border-gray-100">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="w-full py-2 px-4 bg-orange-50 hover:bg-orange-100 border border-orange-300 text-orange-700 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
        >
          ⚠️ I am Overstaying — Inform Warden
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-3"
        >
          <p className="font-semibold text-orange-800 text-sm">
            ⚠️ Report Overstay to Warden
          </p>
          <p className="text-xs text-orange-600">
            Your leave ended on <strong>{leave.end_date}</strong>.
            Please inform the warden how many extra days you need.
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Number of extra days needed
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setExtraDays(Math.max(1, extraDays - 1))}
                className="w-8 h-8 rounded-lg bg-orange-200 text-orange-800 font-bold hover:bg-orange-300 transition-colors"
              >
                −
              </button>
              <span className="text-2xl font-bold text-orange-800 w-8 text-center">
                {extraDays}
              </span>
              <button
                type="button"
                onClick={() => setExtraDays(Math.min(30, extraDays + 1))}
                className="w-8 h-8 rounded-lg bg-orange-200 text-orange-800 font-bold hover:bg-orange-300 transition-colors"
              >
                +
              </button>
              <span className="text-sm text-gray-500">
                day{extraDays > 1 ? 's' : ''}
                — new return date: <strong>
                  {new Date(
                    new Date(leave.end_date).getTime() +
                    extraDays * 86400000
                  ).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}
                </strong>
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason for overstay
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-field"
              rows={3}
              placeholder="e.g. Family function extended, travel delays, medical reasons..."
              required
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary text-sm flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
                  Sending...
                </>
              ) : (
                '📤 Inform Warden'
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-secondary text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default function MyLeavesPage() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['my-leaves'],
    queryFn:  () => leaveApi.list().then((r) => r.data),
  })

  const requestReturnMutation = useMutation({
    mutationFn: (id) => leaveApi.requestEarlyReturn(id),
    onSuccess: () => {
      toast.success('Early return request sent to warden!')
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] })
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to send request')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => leaveApi.delete(id),
    onSuccess: () => {
      toast.success('Leave request deleted successfully!')
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] })
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] })
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to delete leave request')
    },
  })
   
    const overstayMutation = useMutation({
    mutationFn: ({ id, data }) => leaveApi.reportOverstay(id, data),
    onSuccess: (res) => {
      toast.success(res.data.detail || 'Overstay reported to warden!')
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] })
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to report overstay')
    },
  })


  const leaves = data?.results ?? data ?? []

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My Leave History</h1>
        <Link to="/student/leave/new" className="btn-primary">
          + Apply Leave
        </Link>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
        </div>
      ) : leaves.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-400 text-lg mb-4">No leave requests yet</p>
          <Link to="/student/leave/new" className="btn-primary">
            Apply for your first leave
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {leaves.map((leave) => (
            <div key={leave.id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <StatusBadge status={leave.status} />
                    <span className="text-sm text-gray-500">
                      {leave.duration_days} day{leave.duration_days > 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="font-semibold text-gray-900">
                    📍 {leave.destination}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">{leave.start_date}</p>
                  <p className="text-sm text-gray-500">to {leave.end_date}</p>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-2">
                <span className="font-medium">Reason:</span> {leave.reason}
              </p>

              {leave.warden_remarks && (
                <div className="bg-gray-50 rounded-lg px-3 py-2 text-sm mb-2">
                  <span className="font-medium text-gray-700">
                    Warden Remarks:
                  </span>
                  <span className="text-gray-600"> {leave.warden_remarks}</span>
                </div>
              )}

              {leave.early_return_date && (
                <div className="bg-blue-50 rounded-lg px-3 py-2 text-sm mb-2">
                  <span className="font-medium text-blue-700">
                    ✅ Early Return Confirmed: {leave.early_return_date}
                  </span>
                </div>
              )}

              {/* ── Delete button — only for PENDING leaves ── */}
              {leave.status === 'pending' && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2 flex-1 mr-3">
                      <span>⏳</span>
                      <p className="text-sm text-yellow-700">
                        Waiting for warden approval
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        if (window.confirm(
                          'Are you sure you want to delete this leave request? This cannot be undone.'
                        )) {
                          deleteMutation.mutate(leave.id)
                        }
                      }}
                      disabled={deleteMutation.isPending}
                      className="btn-danger text-sm py-2 px-4 flex items-center gap-2"
                    >
                      {deleteMutation.isPending ? (
                        <>
                          <div className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
                          Deleting...
                        </>
                      ) : (
                        <>🗑️ Delete Request</>
                      )}
                    </button>
                  </div>
                </div>
              )}
                  
            {/* ── Overstay report — only for approved leaves ── */}
            {leave.status === 'approved' && !leave.overstay_reported && (
               <OverstayModal
                leave={leave}
                onSubmit={(id, data) => overstayMutation.mutate({ id, data })}
                loading={overstayMutation.isPending}
                />
            )}

           {/* Show overstay info if already reported */}
          {leave.overstay_reported && (
            <div className="mt-3 pt-3 border-t border-orange-100">
                 <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                 <p className="font-semibold text-orange-800 text-sm mb-1">
                 ⚠️ Overstay Reported
                 </p>
                  <p className="text-sm text-orange-700">
                  You reported <strong>{leave.overstay_extra_days} extra day(s)</strong>
                  </p>
                   <p className="text-sm text-orange-700">
                   New expected return: <strong>{leave.overstay_new_return_date}</strong>
                  </p>
                    <p className="text-xs text-orange-500 mt-1">
                            Reported on {leave.overstay_reported_at
                     ? new Date(leave.overstay_reported_at).toLocaleString()
                       : ''}
                     </p>
               </div>
               </div>
             )}
                  

              {/* ── Early return button — only for APPROVED leaves ── */}
              {leave.status === 'approved' && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  {leave.early_return_requested ? (
                    <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <span>⏳</span>
                      <p className="text-sm text-amber-700 font-medium">
                        Early return request sent — waiting for warden confirmation
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        if (window.confirm(
                          'Notify the warden that you are returning early?'
                        )) {
                          requestReturnMutation.mutate(leave.id)
                        }
                      }}
                      disabled={requestReturnMutation.isPending}
                      className="btn-primary text-sm py-2"
                    >
                      🏠 I am Returning Early — Notify Warden
                    </button>
                  )}
                </div>
              )}

              <p className="text-xs text-gray-400 mt-3">
                Submitted on {format(new Date(leave.created_at), 'MMM d, yyyy')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}