import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

// ── Students ──────────────────────────────────────────────────────────────────
export const getStudents = () => api.get('/students');
export const getStudent = (id) => api.get(`/students/${id}`);
export const createStudent = (data) => api.post('/students', data);
export const updateStudent = (id, data) => api.put(`/students/${id}`, data);
export const deleteStudent = (id) => api.delete(`/students/${id}`);
export const registerDevice = (id, data) => api.post(`/students/${id}/register-device`, data);
export const unregisterDevice = (id) => api.delete(`/students/${id}/register-device`);

// ── Classes ───────────────────────────────────────────────────────────────────
export const getClasses = () => api.get('/classes');
export const getClass = (id) => api.get(`/classes/${id}`);
export const createClass = (data) => api.post('/classes', data);
export const updateClass = (id, data) => api.put(`/classes/${id}`, data);
export const deleteClass = (id) => api.delete(`/classes/${id}`);
export const enrollStudents = (classId, studentIds) =>
  api.post(`/classes/${classId}/students`, { studentIds });
export const removeStudentFromClass = (classId, studentId) =>
  api.delete(`/classes/${classId}/students/${studentId}`);

// ── Attendance ────────────────────────────────────────────────────────────────
export const getSessions = (params) => api.get('/attendance', { params });
export const getSession = (id) => api.get(`/attendance/${id}`);
export const startSession = (classId) => api.post('/attendance/start', { classId });
export const submitScan = (sessionId, detectedDeviceIds) =>
  api.post(`/attendance/${sessionId}/scan`, { detectedDeviceIds });
export const endSession = (sessionId) => api.post(`/attendance/${sessionId}/end`);
export const getReport = (classId) => api.get(`/attendance/report/${classId}`);

export default api;
