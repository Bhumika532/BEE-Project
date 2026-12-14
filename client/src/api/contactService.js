import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Attach Authorization header automatically to every outgoing request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('contactflow_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401 expired sessions
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if server rejected credentials / token expired
      if (localStorage.getItem('contactflow_token')) {
        localStorage.removeItem('contactflow_token');
        localStorage.removeItem('contactflow_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Centralized contact API endpoints
export const contactService = {
  // GET /api/contacts with optional { search, category, favorite }
  getAll: async (params = {}) => {
    const response = await apiClient.get('/contacts', { params });
    return response.data;
  },

  // GET /api/contacts/:id
  getById: async (id) => {
    const response = await apiClient.get(`/contacts/${id}`);
    return response.data;
  },

  // POST /api/contacts
  create: async (contactData) => {
    const response = await apiClient.post('/contacts', contactData);
    return response.data;
  },

  // PUT /api/contacts/:id
  update: async (id, contactData) => {
    const response = await apiClient.put(`/contacts/${id}`, contactData);
    return response.data;
  },

  // DELETE /api/contacts/:id
  delete: async (id) => {
    const response = await apiClient.delete(`/contacts/${id}`);
    return response.data;
  },

  // PATCH /api/contacts/:id/favorite
  toggleFavorite: async (id) => {
    const response = await apiClient.patch(`/contacts/${id}/favorite`);
    return response.data;
  },

  // GET /api/contacts/check-duplicate?email=&phone=&excludeId=
  checkDuplicate: async (params = {}) => {
    const response = await apiClient.get('/contacts/check-duplicate', { params });
    return response.data;
  },

  // --- CONTACT NOTES APIS ---
  // GET /api/contacts/:contactId/notes
  getNotes: async (contactId) => {
    const response = await apiClient.get(`/contacts/${contactId}/notes`);
    return response.data;
  },

  // POST /api/contacts/:contactId/notes
  createNote: async (contactId, content) => {
    const response = await apiClient.post(`/contacts/${contactId}/notes`, { content });
    return response.data;
  },

  // PUT /api/contacts/:contactId/notes/:noteId
  updateNote: async (contactId, noteId, content) => {
    const response = await apiClient.put(`/contacts/${contactId}/notes/${noteId}`, { content });
    return response.data;
  },

  // DELETE /api/contacts/:contactId/notes/:noteId
  deleteNote: async (contactId, noteId) => {
    const response = await apiClient.delete(`/contacts/${contactId}/notes/${noteId}`);
    return response.data;
  },

  // --- FOLLOW-UP REMINDERS APIS ---
  // GET /api/reminders with optional { status, contactId, timeframe }
  getReminders: async (params = {}) => {
    const response = await apiClient.get('/reminders', { params });
    return response.data;
  },

  // GET /api/reminders/:id
  getReminderById: async (id) => {
    const response = await apiClient.get(`/reminders/${id}`);
    return response.data;
  },

  // POST /api/reminders
  createReminder: async (reminderData) => {
    const response = await apiClient.post('/reminders', reminderData);
    return response.data;
  },

  // PUT /api/reminders/:id
  updateReminder: async (id, reminderData) => {
    const response = await apiClient.put(`/reminders/${id}`, reminderData);
    return response.data;
  },

  // PATCH /api/reminders/:id/status
  toggleReminderStatus: async (id, status = null) => {
    const response = await apiClient.patch(`/reminders/${id}/status`, status ? { status } : {});
    return response.data;
  },

  // DELETE /api/reminders/:id
  deleteReminder: async (id) => {
    const response = await apiClient.delete(`/reminders/${id}`);
    return response.data;
  },

  // --- DASHBOARD REAL DATA STATS ---
  // GET /api/dashboard/stats
  getDashboardStats: async () => {
    const response = await apiClient.get('/dashboard/stats');
    return response.data;
  },

  // POST /api/contacts/claim-legacy (Migrate unassigned legacy contacts)
  claimLegacy: async () => {
    const response = await apiClient.post('/contacts/claim-legacy');
    return response.data;
  },

  // --- CE-2: PROFILE PICTURE UPLOADS & FILE MANAGEMENT ---
  // POST /api/contacts/:contactId/avatar
  uploadAvatar: async (contactId, file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await apiClient.post(`/contacts/${contactId}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return response.data;
  },

  // DELETE /api/contacts/:contactId/avatar
  removeAvatar: async (contactId) => {
    const response = await apiClient.delete(`/contacts/${contactId}/avatar`);
    return response.data;
  },

  // --- CE-2: CSV IMPORT & EXPORT ---
  // GET /api/contacts/export/csv
  exportCsv: async () => {
    const response = await apiClient.get('/contacts/export/csv', {
      responseType: 'blob',
    });
    return response.data;
  },

  // POST /api/contacts/import/csv
  importCsv: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/contacts/import/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return response.data;
  },

  // GET /api/health
  checkHealth: async () => {
    const response = await apiClient.get('/health');
    return response.data;
  },
};

export default contactService;
