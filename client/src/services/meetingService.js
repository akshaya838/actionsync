import api from './api';

export const createMeeting = (data) => api.post('/meetings', data).then((r) => r.data);
export const getMeetings = (params) => api.get('/meetings', { params }).then((r) => r.data);
export const getMeeting = (id) => api.get(`/meetings/${id}`).then((r) => r.data);
export const appendTranscript = (id, segment) => api.post(`/meetings/${id}/transcript`, segment).then((r) => r.data);
export const finalizeMeeting = (id) => api.post(`/meetings/${id}/finalize`).then((r) => r.data);
