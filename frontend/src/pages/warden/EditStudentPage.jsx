import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { studentApi } from '../../api/services'

export default function EditStudentPage() {
  const { id }      = useParams()
  const navigate    = useNavigate()
  const queryClient = useQueryClient()

  const [form, setForm] = useState({
    room_number:   '',
    course:        '',
    year_of_study: '',
    parent_phone:  '',
    address:       '',
    status:        'active',
  })

  const { data: student, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn:  () => studentApi.get(id).then((r) => r.data),
  })

  // Pre-fill form when student data loads
  useEffect(() => {
    if (student) {
      setForm({
        room_number:   student.room_number   || '',
        course:        student.course        || '',
        year_of_study: student.year_of_study || '',
        parent_phone:  student.parent_phone  || '',
        address:       student.address       || '',
        status:        student.status        || 'active',
      })
    }
  }, [student])

  const mutation = useMutation({
    mutationFn: (data) => studentApi.update(id, data),
    onSuccess: () => {
      toast.success('Student profile updated!')
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['student', id] })
      navigate('/warden/students')
    },
    onError: (err) => {
      const data = err.response?.data
      const msg  = typeof data === 'object'
        ? Object.values(data).flat().join(', ')
        : 'Failed to update student'
      toast.error(msg)
    },
  })

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    mutation.mutate({
      ...form,
      year_of_study: Number(form.year_of_study),
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-secondary">
          ← Back
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Student</h1>
          <p className="text-gray-500 text-sm">
            {student?.full_name} · {student?.roll_number}
          </p>
        </div>
      </div>

      {/* Read-only info box */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
        <p className="text-sm font-semibold text-blue-800 mb-2">
          ℹ️ Student Account Info (Read-only)
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm text-blue-700">
          <p><span className="font-medium">Name:</span> {student?.full_name}</p>
          <p><span className="font-medium">Roll No:</span> {student?.roll_number}</p>
          <p><span className="font-medium">Email:</span> {student?.user?.email}</p>
          <p><span className="font-medium">Phone:</span> {student?.user?.phone || '—'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-5">
        <h2 className="font-semibold text-gray-900 border-b pb-2">
          🏠 Hostel Details
        </h2>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Room Number
            </label>
            <input
              name="room_number"
              value={form.room_number}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Course
            </label>
            <input
              name="course"
              value={form.course}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Year of Study
            </label>
            <input
              type="number"
              name="year_of_study"
              value={form.year_of_study}
              onChange={handleChange}
              className="input-field"
              min={1}
              max={6}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Parent Phone
            </label>
            <input
              name="parent_phone"
              value={form.parent_phone}
              onChange={handleChange}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className="input-field"
            >
              <option value="active">Active (In Hostel)</option>
              <option value="on_leave">On Leave</option>
              <option value="exited">Exited</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Address
          </label>
          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            className="input-field"
            rows={3}
          />
        </div>

        <div className="flex gap-4 pt-2">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="btn-primary px-8"
          >
            {mutation.isPending ? 'Saving...' : '💾 Save Changes'}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}