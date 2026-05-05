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

export default function MyLeavesPage() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['my-leaves'],
    queryFn: () => leaveApi.list().then((r) => r.data),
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
                <div className="text-right text-sm text-gray-500">
                  <p>{leave.start_date}</p>
                  <p>to {leave.end_date}</p>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-2">
                <span className="font-medium">Reason:</span> {leave.reason}
              </p>

              {leave.warden_remarks && (
                <div className="bg-gray-50 rounded-lg px-3 py-2 text-sm">
                  <span className="font-medium text-gray-700">
                    Warden Remarks:
                  </span>
                  <span className="text-gray-600"> {leave.warden_remarks}</span>
                </div>
              )}

              {leave.early_return_date && (
                <div className="bg-blue-50 rounded-lg px-3 py-2 text-sm mt-2">
                  <span className="font-medium text-blue-700">
                    ✅ Early Return Confirmed: {leave.early_return_date}
                  </span>
                </div>
              )}

              {/* Early return request button — only for approved leaves */}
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
                          'Are you sure you want to notify the warden that you are returning early?'
                        )) {
                          requestReturnMutation.mutate(leave.id)
                        }
                      }}
                      disabled={requestReturnMutation.isPending}
                      className="btn-primary text-sm py-2"
                    >
                      🏠 I'm Returning Early — Notify Warden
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