import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { registrationApi } from '../../api/services'

export default function RegistrationsPage() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['registrations'],
    queryFn: () => registrationApi.list().then((r) => r.data),
  })

  const mutation = useMutation({
    mutationFn: ({ id, action }) => registrationApi.action(id, { action }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      queryClient.invalidateQueries({ queryKey: ['registrations'] })
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['warden-dashboard'] })
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Action failed'),
  })

  const requests = Array.isArray(data) ? data : data?.results ?? []

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Registration Requests</h1>
        <p className="text-gray-500 text-sm mt-1">
          Verify each student before approving. Approved students can log in immediately.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
        </div>
      ) : requests.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">No pending registrations</div>
      ) : (
        <div className="space-y-4">
          {requests.map((s) => (
            <div key={s.id} className="card space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-900 text-lg">{s.full_name}</p>
                  <p className="text-sm text-blue-600 font-mono">{s.roll_number}</p>
                </div>
                <span className="badge-pending">pending</span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                {[
                  ['Room', s.room_number],
                  ['Course', s.course],
                  ['Year', `Year ${s.year_of_study}`],
                  ['Username', s.user?.username],
                  ['Email', s.user?.email],
                  ['Phone', s.user?.phone || '—'],
                  ['Parent phone', s.parent_phone || '—'],
                ].map(([label, value]) => (
                  <div key={label} className="bg-gray-50 rounded-lg p-2">
                    <p className="text-xs text-gray-400 uppercase">{label}</p>
                    <p className="text-gray-900 font-medium">{value}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-2 border-t">
                <button
                  onClick={() => mutation.mutate({ id: s.id, action: 'approve' })}
                  disabled={mutation.isPending}
                  className="btn-success"
                >
                  ✅ Approve
                </button>
                <button
                  onClick={() => {
                    if (window.confirm(`Reject registration of ${s.full_name}?`)) {
                      mutation.mutate({ id: s.id, action: 'reject' })
                    }
                  }}
                  disabled={mutation.isPending}
                  className="btn-danger"
                >
                  ❌ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}