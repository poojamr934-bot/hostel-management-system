import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { leaveApi } from '../../api/services'

function StatusBadge({ status }) {
  return <span className={`badge-${status}`}>{status.replace('_', ' ')}</span>
}

export default function LeavePanelPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('')
  const [remarks, setRemarks]           = useState({})
  const [returnDates, setReturnDates]   = useState({})

  const { data, isLoading } = useQuery({
    queryKey: ['leaves', statusFilter],
    queryFn:  () => leaveApi.list(
      statusFilter ? { status: statusFilter } : {}
    ).then((r) => r.data),
  })

  const actionMutation = useMutation({
    mutationFn: ({ id, action, remark }) =>
      leaveApi.action(id, { action, remarks: remark }),
    onSuccess: (_, { action }) => {
      toast.success(`Leave ${action}d successfully`)
      queryClient.invalidateQueries({ queryKey: ['leaves'] })
    },
    onError: () => toast.error('Action failed'),
  })

  const returnMutation = useMutation({
    mutationFn: ({ id, return_date }) =>
      leaveApi.earlyReturn(id, { return_date }),
    onSuccess: () => {
      toast.success('Early return marked successfully')
      queryClient.invalidateQueries({ queryKey: ['leaves'] })
    },
    onError: () => toast.error('Failed to mark early return'),
  })

  const leaves = data?.results ?? data ?? []

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Leave Requests</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-48"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="returned_early">Returned Early</option>
          <option value="overstayed">Overstayed</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
        </div>
      ) : leaves.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          No leave requests found
        </div>
      ) : (
        <div className="space-y-4">
          {leaves.map((leave) => (
            <div key={leave.id} className="card space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-gray-900">{leave.student_name}</p>
                    <span className="text-sm text-blue-600 font-mono">{leave.student_roll}</span>
                    <StatusBadge status={leave.status} />
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    📍 {leave.destination} &nbsp;|&nbsp;
                    📅 {leave.start_date} → {leave.end_date} &nbsp;|&nbsp;
                    {leave.duration_days} days
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    <span className="font-medium">Reason:</span> {leave.reason}
                  </p>
                  {leave.warden_remarks && (
                    <p className="text-sm text-gray-500 mt-1">
                      <span className="font-medium">Remarks:</span> {leave.warden_remarks}
                    </p>
                  )}
                </div>
              </div>

              {/* Actions for pending leaves */}
              {leave.status === 'pending' && (
                <div className="border-t pt-4 space-y-3">
                  <input
                    type="text"
                    placeholder="Add remarks (optional)"
                    value={remarks[leave.id] || ''}
                    onChange={(e) => setRemarks({ ...remarks, [leave.id]: e.target.value })}
                    className="input-field"
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={() => actionMutation.mutate({
                        id: leave.id,
                        action: 'approve',
                        remark: remarks[leave.id] || '',
                      })}
                      disabled={actionMutation.isPending}
                      className="btn-success"
                    >
                      ✅ Approve
                    </button>
                    <button
                      onClick={() => actionMutation.mutate({
                        id: leave.id,
                        action: 'reject',
                        remark: remarks[leave.id] || '',
                      })}
                      disabled={actionMutation.isPending}
                      className="btn-danger"
                    >
                      ❌ Reject
                    </button>
                  </div>
                </div>
              )}

              {/* Early return for approved leaves */}
{leave.status === 'approved' && (
  <div className="border-t pt-4 space-y-3">

    {/* Student requested early return alert */}
    {leave.early_return_requested && (
      <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
        <span>🔔</span>
        <p className="text-sm text-amber-700 font-medium">
          Student has indicated they are returning early — please confirm below
        </p>
      </div>
    )}

    <div className="flex items-center gap-3">
      <input
        type="date"
        value={returnDates[leave.id] || ''}
        onChange={(e) =>
          setReturnDates({ ...returnDates, [leave.id]: e.target.value })
        }
        className="input-field w-48"
        max={new Date().toISOString().split('T')[0]}
      />
      <button
        onClick={() => {
          if (!returnDates[leave.id]) {
            toast.error('Please select return date')
            return
          }
          returnMutation.mutate({
            id: leave.id,
            return_date: returnDates[leave.id],
          })
        }}
        disabled={returnMutation.isPending}
        className={leave.early_return_requested ? 'btn-success' : 'btn-primary'}
      >
        ✅ Confirm Early Return
      </button>
    </div>
  </div>
)}
              
            </div>
          ))}
        </div>
      )}
    </div>
  )
}