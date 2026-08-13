import api from './api';

export const getActionItems = (params) => api.get('/action-items', { params }).then((r) => r.data);
export const createActionItem = (data) => api.post('/action-items', data).then((r) => r.data);
export const updateActionItem = (id, data) => api.put(`/action-items/${id}`, data).then((r) => r.data);
