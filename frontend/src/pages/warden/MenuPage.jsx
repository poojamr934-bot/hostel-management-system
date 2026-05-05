import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { menuApi } from '../../api/services'

export default function MenuPage() {
  const queryClient = useQueryClient()
  const today = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    date: today,
    meal_type: 'tiffin',
    description: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['menu'],
    queryFn: () => menuApi.list().then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => menuApi.create(data),
    onSuccess: () => {
      toast.success('Menu posted successfully!')
      setForm({ date: today, meal_type: 'tiffin', description: '' })
      queryClient.invalidateQueries({ queryKey: ['menu'] })
    },
   onError: (err) => {
  const data = err.response?.data
  if (data?.non_field_errors) {
    toast.error('A menu for this date and meal type already exists. Delete it first or choose a different date/meal.')
  } else {
    toast.error(data?.detail || 'Failed to post menu')
  }
},
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => menuApi.delete(id),
    onSuccess: () => {
      toast.success('Menu deleted')
      queryClient.invalidateQueries({ queryKey: ['menu'] })
    },
    onError: () => toast.error('Failed to delete menu'),
  })

  const menus = data?.results ?? data ?? []

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.description.trim()) {
      toast.error('Please enter menu description')
      return
    }
    createMutation.mutate(form)
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900">Meal Menu</h1>

      {/* Post new menu */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">📋 Post New Menu</h2>
           <p className="text-xs text-gray-500 mb-4 -mt-2">
               ⚠️ Only one menu per date per meal type is allowed. Delete existing entry first to update.
            </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Meal Type</label>
              <select
                value={form.meal_type}
                onChange={(e) => setForm({ ...form, meal_type: e.target.value })}
                className="input-field"
              >
                <option value="tiffin">🍳 Tiffin (Breakfast)</option>
                <option value="dinner">🍽️ Dinner</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Menu Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
              rows={3}
              placeholder="e.g. Idli, Sambar, Coconut Chutney, Tea/Coffee"
              required
            />
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="btn-primary"
          >
            {createMutation.isPending ? 'Posting...' : '📤 Post Menu'}
          </button>
        </form>
      </div>

      {/* Menu list */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">📅 Posted Menus</h2>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
          </div>
        ) : menus.length === 0 ? (
          <p className="text-gray-400 text-center py-8">No menus posted yet</p>
        ) : (
          <div className="space-y-3">
            {menus.map((menu) => (
              <div
                key={menu.id}
                className="flex items-start justify-between p-4 bg-gray-50 rounded-xl"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-blue-600">
                      {menu.date}
                    </span>
                    <span className="badge-approved">
                      {menu.meal_type === 'tiffin' ? '🍳 Tiffin' : '🍽️ Dinner'}
                    </span>
                  </div>
                  <p className="text-gray-700 text-sm">{menu.description}</p>
                  <p className="text-gray-400 text-xs mt-1">
                    Posted by {menu.posted_by_name}
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (window.confirm('Delete this menu entry?')) {
                      deleteMutation.mutate(menu.id)
                    }
                  }}
                  className="text-red-500 hover:text-red-700 text-sm ml-4"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}