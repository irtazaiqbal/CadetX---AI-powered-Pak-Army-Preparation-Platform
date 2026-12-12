import api from '../../../shared/services/client';

export const academicApi = {
  startPractice: () => api.get('/initials/academic/practice').then(r => r.data),
  submitPractice: payload => api.post('/initials/academic/submit', payload).then(r => r.data),
  getSummary: () => api.get('/initials/summary').then(r => r.data)
};
