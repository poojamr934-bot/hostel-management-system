import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { leaveApi } from '../../api/services'

export default function LeaveFormPage() {
  const navigate    = useNavigate()
  const queryClient = useQueryClient()
  const today = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    reason: '',
    destination: '',
    start_date: today,
    end_date: today,
  })

  const mutation = useMutation({
    mutationFn: (data) => leaveApi.submit(data),
    onSuccess: () => {
      toast.success('Leave request submitted successfully!')
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] })
      navigate('/student/leave/history')
    },
    onError: (err) => {
      const data = err.response?.data
      const msg = typeof data === 'object'
        ? Object.values(data).flat().join(', ')
        : 'Failed to submit leave request'
      toast.error(msg)
    },
  })

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.reason.trim() || !form.destination.trim()) {
      toast.error('Please fill in all fields')
      return
    }
    if (form.end_date < form.start_date) {
      toast.error('End date must be after start date')
      return
    }
    mutation.mutate(form)
  }

  const days = form.start_date && form.end_date
    ? Math.max(0, Math.ceil(
        (new Date(form.end_date) - new Date(form.start_date)) / (1000 * 60 * 60 * 24)
      ) + 1)
    : 0

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-secondary">← Back</button>
        <h1 className="text-2xl font-bold text-gray-900">Apply for Leave</h1>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-5">

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              name="start_date"
              value={form.start_date}
              min={today}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              name="end_date"
              value={form.end_date}
              min={form.start_date}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
        </div>

        {days > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-sm text-blue-700">
            📅 Duration: <strong>{days} day{days > 1 ? 's' : ''}</strong>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Destination
          </label>
          <input
            type="text"
            name="destination"
            value={form.destination}
            onChange={handleChange}
            className="input-field"
            placeholder="e.g. Mumbai, Maharashtra"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Reason for Leave
          </label>
          <textarea
            name="reason"
            value={form.reason}
            onChange={handleChange}
            className="input-field"
            rows={4}
            placeholder="Please provide the reason for your leave request..."
            required
          />
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-700">
          ⚠️ Once approved, you will be automatically excluded from meal attendance during your leave period.
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="btn-primary px-8"
          >
            {mutation.isPending ? 'Submitting...' : '📤 Submit Request'}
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
