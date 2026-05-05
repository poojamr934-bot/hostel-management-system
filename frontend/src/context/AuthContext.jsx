import { createContext, useCallback, useContext, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('hostel_user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(false)

  const saveSession = useCallback((data) => {
    localStorage.setItem('hostel_access',  data.access)
    localStorage.setItem('hostel_refresh', data.refresh)
    const userInfo = {
      userId:    data.user_id,
      username:  data.username,
      fullName:  data.full_name,
      role:      data.role,
      studentId: data.student_id ?? null,
    }
    localStorage.setItem('hostel_user', JSON.stringify(userInfo))
    setUser(userInfo)
  }, [])

  const logout = useCallback(async () => {
    try {
      const refresh = localStorage.getItem('hostel_refresh')
      if (refresh) await api.post('/auth/logout/', { refresh })
    } catch (_) {}
    localStorage.removeItem('hostel_access')
    localStorage.removeItem('hostel_refresh')
    localStorage.removeItem('hostel_user')
    setUser(null)
  }, [])

  const login = useCallback(async (username, password) => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login/', { username, password })
      saveSession(data)
      return null
    } catch (err) {
      return (
        err.response?.data?.detail ||
        err.response?.data?.non_field_errors?.[0] ||
        'Login failed. Please check your credentials.'
      )
    } finally {
      setLoading(false)
    }
  }, [saveSession])

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}