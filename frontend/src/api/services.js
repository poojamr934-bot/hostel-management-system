import api from './axios'

// Auth
export const authApi = {
  login:  (credentials) => api.post('/auth/login/', credentials),
  logout: (refresh)     => api.post('/auth/logout/', { refresh }),
  signup: (data)        => api.post('/auth/signup/', data),
}

// Dashboard
export const dashboardApi = {
  warden:  () => api.get('/dashboard/warden/'),
  student: () => api.get('/dashboard/student/'),
  login:  (credentials) => api.post('/auth/login/', credentials),
  logout: (refresh)     => api.post('/auth/logout/', { refresh }),
  signup: (data)        => api.post('/auth/signup/', data),
}

// Students
export const studentApi = {
  list:       (params)   => api.get('/students/', { params }),
  get:        (id)       => api.get(`/students/${id}/`),
  create:     (data)     => api.post('/students/', data),
  update:     (id, data) => api.patch(`/students/${id}/`, data),
  softDelete: (id)       => api.delete(`/students/${id}/`),
  me:         ()         => api.get('/me/'),
  updateMe:   (data)     => api.patch('/me/', data),
}

// Leaves
export const leaveApi = {
  list:               (params)   => api.get('/leaves/', { params }),
  get:                (id)       => api.get(`/leaves/${id}/`),
  submit:             (data)     => api.post('/leaves/', data),
  action:             (id, data) => api.post(`/leaves/${id}/action/`, data),
  earlyReturn:        (id, data) => api.post(`/leaves/${id}/return/`, data),
  requestEarlyReturn: (id)       => api.post(`/leaves/${id}/request-return/`),
  delete:             (id)       => api.delete(`/leaves/${id}/`),
  reportOverstay:     (id, data) => api.post(`/leaves/${id}/overstay/`, data),
  overstayList:       ()         => api.get('/leaves/overstays/'),
}

// Meals
export const mealApi = {
  list:   (params)    => api.get('/meals/', { params }),
  mark:   (meal_type) => api.post('/meals/mark/', { meal_type }),
  today:  ()          => api.get('/meals/today/'),
  cancel: (meal_type) => api.delete('/meals/cancel/', { data: { meal_type } }),
}

// Announcements
export const announcementApi = {
  list:   (params)   => api.get('/announcements/', { params }),
  create: (data)     => api.post('/announcements/', data),
  update: (id, data) => api.patch(`/announcements/${id}/`, data),
  delete: (id)       => api.delete(`/announcements/${id}/`),
}

// Menu
export const menuApi = {
  list:   (params)   => api.get('/menu/', { params }),
  create: (data)     => api.post('/menu/', data),
  update: (id, data) => api.patch(`/menu/${id}/`, data),
  delete: (id)       => api.delete(`/menu/${id}/`),
}

// Reports
export const reportApi = {
  leaveHistory:   (params) => api.get('/reports/leave-history/',
                               { params, responseType: 'blob' }),
  mealAttendance: (params) => api.get('/reports/meal-attendance/',
                               { params, responseType: 'blob' }),
}

// Helper: trigger browser file download
export function downloadBlob(response, filename) {
  const url  = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href  = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export const wardenApi = {
  list:   ()         => api.get('/wardens/'),
  create: (data)     => api.post('/wardens/', data),
  delete: (id)       => api.delete(`/wardens/${id}/`),
}

export const registrationApi = {
  list:   ()         => api.get('/registrations/'),
  action: (id, data) => api.post(`/registrations/${id}/action/`, data),
}