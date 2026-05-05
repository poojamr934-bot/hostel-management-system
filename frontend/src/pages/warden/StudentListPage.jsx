import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { studentApi } from '../../api/services'

const STATUS_COLORS = {
  active:   'badge-approved',
  on_leave: 'badge-pending',
  exited:   'badge-rejected',
}

export default function StudentListPage() {
  const queryClient = useQueryClient()
  const [search, setSearch]   = useState('')
  const [status, setStatus]   = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['students', search, status],
    queryFn:  () => studentApi.list({
      search: search || undefined,
      status: status || undefined,
    }).then((r) => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => studentApi.softDelete(id),
    onSuccess: () => {
      toast.success('Student exited successfully')
      queryClient.invalidateQueries({ queryKey: ['students'] })
    },
    onError: () => toast.error('Failed to exit student'),
  })

  const students = data?.results ?? data ?? []

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Students</h1>
        <Link to="/warden/students/add" className="btn-primary">+ Add Student</Link>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Search by name, roll no, room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field w-48"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="on_leave">On Leave</option>
            <option value="exited">Exited</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Roll No', 'Name', 'Room', 'Course', 'Year', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">
                    No students found
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-medium text-blue-600">
                      {s.roll_number}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {s.full_name}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{s.room_number}</td>
                    <td className="px-4 py-3 text-gray-600">{s.course}</td>
                    <td className="px-4 py-3 text-gray-600">Year {s.year_of_study}</td>
                    <td className="px-4 py-3">
                      <span className={STATUS_COLORS[s.status] || 'badge-pending'}>
                        {s.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                           <Link
                               to={`/warden/students/${s.id}/edit`}
                               className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                           >
                          ✏️ Edit
                           </Link>
                           <button
                            onClick={() => {
                               if (window.confirm(`Exit student ${s.roll_number}?`)) {
                                    deleteMutation.mutate(s.id)
                                }
                                }}
                               className="text-red-600 hover:text-red-800 text-xs font-medium"
                            >
                            Exit
                          </button>
                       </div>
                     </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}