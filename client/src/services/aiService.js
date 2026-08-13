import api from './api';

export const analyzeTranscript = (meetingId) => api.post('/ai/analyze-transcript', { meetingId }).then((r) => r.data);
export const generateFinalMinutes = (meetingId) => api.post('/ai/generate-final-minutes', { meetingId }).then((r) => r.data);
