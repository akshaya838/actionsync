import api from './api';

export const getUsers = (q) => api.get('/admin/users', { params: { q } }).then((r) => r.data);
export const setUserStatus = (id, isActive) => api.put(`/admin/users/${id}/status`, { isActive }).then((r) => r.data);
export const getAllMeetings = () => api.get('/admin/meetings').then((r) => r.data);
