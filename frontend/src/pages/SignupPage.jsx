import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { authApi } from '../api/services'

function Field({ label, name, type = 'text', required = true, value, onChange, placeholder }) {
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
        placeholder={placeholder}
      />
    </div>
  )
}

export default function SignupPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '',
    roll_number: '', room_number: '', course: '', year_of_study: '',
    parent_phone: '', address: '',
    username: '', password: '', confirm: '',
  })

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      const { confirm, ...payload } = form
      await authApi.signup({ ...payload, year_of_study: Number(form.year_of_study) })
      setDone(true)
    } catch (err) {
      const data = err.response?.data
      let msg
      if (!err.response) {
        msg = 'Cannot reach the server. Is Django running?'
      } else if (data && typeof data === 'object') {
        msg = Object.values(data).flat().join(' ')
      } else {
        msg = `Server error (${err.response.status}). Check the Django terminal.`
      }
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 text-center">
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Request submitted</h1>
          <p className="text-gray-500 mb-6">
            Your registration is waiting for warden approval. You can log in
            with your username and password once it is approved.
          </p>
          <button onClick={() => navigate('/login')} className="btn-primary w-full py-3">
            Back to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-8 my-6">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Student Registration</h1>
          <p className="text-gray-500 text-sm mt-1">
            Fill in your details. The warden will approve your request.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h2 className="font-semibold text-gray-900 border-b pb-2 mb-4">Personal details</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="First Name" name="first_name" value={form.first_name} onChange={handleChange} />
              <Field label="Last Name (with initials)" name="last_name" value={form.last_name} onChange={handleChange} />
              <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} />
              <Field label="Phone" name="phone" required={false} value={form.phone} onChange={handleChange} />
            </div>
          </div>

          <div>
            <h2 className="font-semibold text-gray-900 border-b pb-2 mb-4">Hostel details</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Roll Number / USN" name="roll_number" value={form.roll_number} onChange={handleChange} />
              <Field label="Room Number" name="room_number" value={form.room_number} onChange={handleChange} />
              <Field label="Course" name="course" value={form.course} onChange={handleChange} />
              <Field label="Year of Study" name="year_of_study" type="number" value={form.year_of_study} onChange={handleChange} />
              <Field label="Parent Phone" name="parent_phone" required={false} value={form.parent_phone} onChange={handleChange} />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                className="input-field"
                rows={2}
              />
            </div>
          </div>

          <div>
            <h2 className="font-semibold text-gray-900 border-b pb-2 mb-4">Login details</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Username" name="username" value={form.username} onChange={handleChange} />
              <div />
              <Field label="Password" name="password" type="password" placeholder="Min 8 characters" value={form.password} onChange={handleChange} />
              <Field label="Confirm Password" name="confirm" type="password" value={form.confirm} onChange={handleChange} />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
            {loading ? 'Submitting...' : 'Submit Registration'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-5">
          Already registered?{' '}
          <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}