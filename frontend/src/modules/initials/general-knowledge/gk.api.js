import api from '../../../api/client';

export const gkApi = {
  getModules: () => api.get('/initials/gk/modules').then(r => r.data),
  startPractice: (moduleNumber = 1) => api.get('/initials/gk/practice', { params: { module: moduleNumber } }).then(r => r.data),
  submitPractice: payload => api.post('/initials/gk/submit', payload).then(r => r.data),
  getSummary: () => api.get('/initials/summary').then(r => r.data)
};
