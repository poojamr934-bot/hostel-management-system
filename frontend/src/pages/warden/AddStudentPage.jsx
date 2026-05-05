import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { studentApi } from '../../api/services'

// ✅ Field component defined OUTSIDE so it never re-mounts on keystroke
function Field({ label, name, type = 'text', required = true, value, onChange }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        className="input-field"
        required={required}
      />
    </div>
  )
}

export default function AddStudentPage() {
  const navigate    = useNavigate()
  const queryClient = useQueryClient()

  const [form, setForm] = useState({
    username:     '',
    password:     '',
    first_name:   '',
    last_name:    '',
    email:        '',
    phone:        '',
    roll_number:  '',
    room_number:  '',
    course:       '',
    year_of_study:'',
    parent_phone: '',
    address:      '',
  })

  const mutation = useMutation({
    mutationFn: (data) => studentApi.create(data),
    onSuccess: () => {
      toast.success('Student added successfully!')
      queryClient.invalidateQueries({ queryKey: ['students'] })
      navigate('/warden/students')
    },
    onError: (err) => {
      const data = err.response?.data
      const msg  = typeof data === 'object'
        ? Object.values(data).flat().join(', ')
        : 'Failed to add student'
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

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-secondary">
          ← Back
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Add New Student</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Account Details */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-900 border-b pb-2">
            👤 Account Details
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Username"
              name="username"
              value={form.username}
              onChange={handleChange}
            />
            <Field
              label="Password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
            />
            <Field
              label="First Name"
              name="first_name"
              value={form.first_name}
              onChange={handleChange}
            />
            <Field
              label="Last Name"
              name="last_name"
              value={form.last_name}
              onChange={handleChange}
            />
            <Field
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
            />
            <Field
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              required={false}
            />
          </div>
        </div>

        {/* Hostel Details */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-900 border-b pb-2">
            🏠 Hostel Details
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Roll Number"
              name="roll_number"
              value={form.roll_number}
              onChange={handleChange}
            />
            <Field
              label="Room Number"
              name="room_number"
              value={form.room_number}
              onChange={handleChange}
            />
            <Field
              label="Course"
              name="course"
              value={form.course}
              onChange={handleChange}
            />
            <Field
              label="Year of Study"
              name="year_of_study"
              type="number"
              value={form.year_of_study}
              onChange={handleChange}
            />
            <Field
              label="Parent Phone"
              name="parent_phone"
              value={form.parent_phone}
              onChange={handleChange}
              required={false}
            />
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
              placeholder="Student's home address"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="btn-primary px-8"
          >
            {mutation.isPending ? 'Adding...' : '+ Add Student'}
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