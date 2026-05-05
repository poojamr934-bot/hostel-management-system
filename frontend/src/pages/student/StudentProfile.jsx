import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { studentApi } from '../../api/services'

export default function StudentProfile() {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})

  const { data: student, isLoading } = useQuery({
    queryKey: ['my-profile'],
    queryFn: () => studentApi.me().then((r) => r.data),
  })

  const mutation = useMutation({
    mutationFn: (data) => studentApi.updateMe(data),
    onSuccess: () => {
      toast.success('Profile updated successfully!')
      queryClient.invalidateQueries({ queryKey: ['my-profile'] })
      setEditing(false)
    },
    onError: (err) => {
      const data = err.response?.data
      const msg  = typeof data === 'object'
        ? Object.values(data).flat().join(', ')
        : 'Failed to update profile'
      toast.error(msg)
    },
  })

  const startEditing = () => {
    setForm({
      first_name:   student?.user?.first_name  || '',
      last_name:    student?.user?.last_name   || '',
      email:        student?.user?.email       || '',
      phone:        student?.user?.phone       || '',
      parent_phone: student?.parent_phone      || '',
      address:      student?.address           || '',
    })
    setEditing(true)
  }

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    mutation.mutate(form)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        {!editing && (
          <button onClick={startEditing} className="btn-primary text-sm">
            ✏️ Edit Profile
          </button>
        )}
      </div>

      {/* Avatar + name */}
      <div className="card">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold">
            {student?.user?.first_name?.[0]}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {student?.full_name}
            </h2>
            <p className="text-gray-500 text-sm">{student?.user?.email}</p>
            <span className={`badge-${student?.status} mt-1 inline-block`}>
              {student?.status?.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Locked fields — always read-only */}
        <div className="mb-6">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
            🔒 Hostel Details (managed by warden)
          </p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Roll Number',   value: student?.roll_number },
              { label: 'Room Number',   value: student?.room_number },
              { label: 'Course',        value: student?.course },
              { label: 'Year of Study', value: `Year ${student?.year_of_study}` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                  {label}
                </p>
                <p className="text-gray-900 font-medium mt-1">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Editable fields */}
        {editing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-3">
              ✏️ Editable Info
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name
                </label>
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name
                </label>
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  className="input-field"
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
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="btn-primary"
              >
                {mutation.isPending ? 'Saving...' : '💾 Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div>
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-3">
              📋 Your Contact Info
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Phone',        value: student?.user?.phone       || '—' },
                { label: 'Parent Phone', value: student?.parent_phone      || '—' },
                { label: 'Email',        value: student?.user?.email       || '—' },
                { label: 'Address',      value: student?.address           || '—' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-blue-50 rounded-lg p-3">
                  <p className="text-xs text-blue-400 font-medium uppercase tracking-wide">
                    {label}
                  </p>
                  <p className="text-gray-900 font-medium mt-1 text-sm">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}