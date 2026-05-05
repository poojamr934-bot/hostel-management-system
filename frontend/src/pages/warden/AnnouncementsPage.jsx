import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { announcementApi } from '../../api/services'
import { format } from 'date-fns'

export default function AnnouncementsPage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    title: '',
    content: '',
    is_pinned: false,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['announcements'],
    queryFn: () => announcementApi.list().then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => announcementApi.create(data),
    onSuccess: () => {
      toast.success('Announcement posted!')
      setForm({ title: '', content: '', is_pinned: false })
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
    onError: () => toast.error('Failed to post announcement'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => announcementApi.delete(id),
    onSuccess: () => {
      toast.success('Announcement deleted')
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
    onError: () => toast.error('Failed to delete'),
  })

  const announcements = data?.results ?? data ?? []

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Please fill in all fields')
      return
    }
    createMutation.mutate(form)
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>

      {/* Post new announcement */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">📢 Post New Announcement</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="Announcement title"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="input-field"
              rows={4}
              placeholder="Write your announcement here..."
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_pinned"
              checked={form.is_pinned}
              onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
              className="w-4 h-4 text-blue-600"
            />
            <label htmlFor="is_pinned" className="text-sm font-medium text-gray-700">
              📌 Pin this announcement
            </label>
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="btn-primary"
          >
            {createMutation.isPending ? 'Posting...' : '📤 Post Announcement'}
          </button>
        </form>
      </div>

      {/* Announcements list */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">📋 All Announcements</h2>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
          </div>
        ) : announcements.length === 0 ? (
          <p className="text-gray-400 text-center py-8">No announcements yet</p>
        ) : (
          <div className="space-y-3">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className={`p-4 rounded-xl border ${
                  ann.is_pinned
                    ? 'border-blue-200 bg-blue-50'
                    : 'border-gray-100 bg-gray-50'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">
                      {ann.is_pinned && <span className="text-blue-600 mr-1">📌</span>}
                      {ann.title}
                    </p>
                    <p className="text-gray-600 text-sm mt-1">{ann.content}</p>
                    <p className="text-gray-400 text-xs mt-2">
                      Posted by {ann.posted_by_name} &nbsp;·&nbsp;
                      {format(new Date(ann.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      if (window.confirm('Delete this announcement?')) {
                        deleteMutation.mutate(ann.id)
                      }
                    }}
                    className="text-red-500 hover:text-red-700 ml-4 text-sm"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}