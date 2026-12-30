import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { wardenApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'

export default function WardenManagePage() {
  const { user }    = useAuth()
  const queryClient = useQueryClient()

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    username:   '',
    password:   '',
    first_name: '',
    last_name:  '',
    email:      '',
    phone:      '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['wardens'],
    queryFn:  () => wardenApi.list().then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => wardenApi.create(data),
    onSuccess: () => {
      toast.success('New warden account created!')
      setForm({
        username: '', password: '', first_name: '',
        last_name: '', email: '', phone: '',
      })
      setShowForm(false)
      queryClient.invalidateQueries({ queryKey: ['wardens'] })
    },
    onError: (err) => {
      const data = err.response?.data
      const msg  = typeof data === 'object'
        ? Object.values(data).flat().join(', ')
        : 'Failed to create warden'
      toast.error(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => wardenApi.delete(id),
    onSuccess: () => {
      toast.success('Warden removed successfully')
      queryClient.invalidateQueries({ queryKey: ['wardens'] })
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to remove warden')
    },
  })

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    createMutation.mutate(form)
  }

  const wardens = data?.results ?? data ?? []

  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Warden Management
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Add or remove warden accounts for this hostel
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          {showForm ? 'Cancel' : '+ Add Warden'}
        </button>
      </div>

      {/* ── Add Warden Form ── */}
      {showForm && (
        <div className="card border-blue-200">
          <h2 className="font-semibold text-gray-900 mb-4 pb-2 border-b">
            👤 New Warden Account
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="e.g. warden2"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Min 8 characters"
                  required
                />
              </div>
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
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
              ℹ️ The new warden will be able to log in immediately with these credentials.
              Share the username and password with them securely.
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="btn-primary"
              >
                {createMutation.isPending ? 'Creating...' : '✅ Create Warden'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Warden List ── */}
      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">
            All Wardens ({wardens.length})
          </h2>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
          </div>
        ) : wardens.length === 0 ? (
          <p className="text-center text-gray-400 py-10">No wardens found</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {wardens.map((warden) => {
              const isMe = warden.id === user.userId
              return (
                <div
                  key={warden.id}
                  className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-sm">
                      {warden.first_name?.[0]}{warden.last_name?.[0]}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {warden.first_name} {warden.last_name}
                        {isMe && (
                          <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-normal">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-gray-500">
                        @{warden.username} · {warden.email}
                      </p>
                      {warden.phone && (
                        <p className="text-xs text-gray-400">{warden.phone}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      warden.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {warden.is_active ? 'Active' : 'Inactive'}
                    </span>

                    {!isMe && (
                      <button
                        onClick={() => {
                          if (window.confirm(
                            `Remove warden ${warden.first_name} ${warden.last_name}? They will no longer be able to log in.`
                          )) {
                            deleteMutation.mutate(warden.id)
                          }
                        }}
                        disabled={deleteMutation.isPending}
                        className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-1 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        🗑️ Remove
                      </button>
                    )}

                    {isMe && (
                      <span className="text-xs text-gray-400 italic">
                        Cannot remove yourself
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}