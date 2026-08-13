import api from './api';

export const getStats = () => api.get('/dashboard/stats').then((r) => r.data);
export const getActivity = () => api.get('/dashboard/activity').then((r) => r.data);
